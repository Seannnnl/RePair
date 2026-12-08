// Task C1: turn NEA's e-waste recycling points into supabase/sql/006_map_points_nea.sql.
//
// Usage (from the repo root, needs internet for the download):
//   node scripts/import-ewaste-points.mjs                 download from data.gov.sg
//   node scripts/import-ewaste-points.mjs path/to/file    use a file you downloaded
//   node scripts/import-ewaste-points.mjs --inspect [...] only print what's in the data
//
// Then run supabase/sql/006_map_points_nea.sql in the Supabase SQL Editor.
//
// It reads either format:
// - data.gov.sg's "E-waste Recycling (GEOJSON)" (dataset d_db40d004afeb5a7f0f555fdcc34934cc),
//   where each point's fields are in an HTML table in properties.Description, or
// - NEA's own JSON list (fields NAME, DESCRIPTION, ADDRESS..., LatLng).
//
// How a point is sorted (NEA's DESCRIPTION text tells us what it takes):
//   "Non-regulated products only"                     → recycler,  accepts small_appliance
//   "Drop-off ..." (ALBA's depot at 20 Tuas Loop)       → alba_bin / depot, also damaged_battery
//   "ICT equipment, Batteries and Lamps"               → alba_bin / 3-in-1
//   "Batteries and Lamps only"                         → alba_bin / battery_bulb
//   "Batteries only"                                   → alba_bin / battery_only
//   "Manned collection"                                → alba_bin / manned (accepts as listed)
//   "E-waste collection drive"                         → skipped (one-day events, usually past)

import { readFile, writeFile } from "node:fs/promises";

const DATASET_ID = "d_db40d004afeb5a7f0f555fdcc34934cc";
const OUT_FILE = "supabase/sql/006_map_points_nea.sql";

// ALBA's depot, added by hand if the data doesn't have it (SPEC §10a open point 2).
const DEPOT = {
  type: "alba_bin",
  subtype: "depot",
  name: "ALBA E-waste depot",
  address: "20 Tuas Loop, Singapore 637350",
  lat: 1.32038,
  lng: 103.63642,
  accepts: ["ict", "battery", "lamp", "damaged_battery"],
  url: "https://alba-ewaste.sg",
};

// ---------------------------------------------------------------------------
// Load
// ---------------------------------------------------------------------------

async function download() {
  const base = `https://api-open.data.gov.sg/v1/public/api/datasets/${DATASET_ID}`;
  console.log(`Downloading ${DATASET_ID} from data.gov.sg…`);
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(`${base}/poll-download`);
    const body = await res.json().catch(() => null);
    const url = body?.data?.url;
    if (url) {
      const file = await fetch(url);
      if (!file.ok) throw new Error(`Download failed: HTTP ${file.status}`);
      return file.json();
    }
    // Not ready yet: ask data.gov.sg to prepare it, then poll again.
    await fetch(`${base}/initiate-download`).catch(() => {});
    await new Promise((r) => setTimeout(r, 3000));
  }
  throw new Error(
    "data.gov.sg didn't return a download link. Download the GeoJSON by hand from " +
      `https://data.gov.sg/datasets/${DATASET_ID}/view and pass its path.`,
  );
}

const decodeHtml = (s) =>
  s
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();

// One raw point → { NAME, DESCRIPTION, ADDRESS..., lat, lng } with upper-case keys.
function normalise(item) {
  const fields = {};
  const props = item.properties ?? item;
  for (const [k, v] of Object.entries(props)) {
    if (typeof v === "string" || typeof v === "number") fields[k.toUpperCase()] = String(v);
  }
  // data.gov.sg GeoJSON: <th>FIELD</th> <td>value</td> rows inside Description.
  const html = props.Description ?? props.description;
  if (typeof html === "string" && html.includes("<th")) {
    const row = /<th[^>]*>((?:(?!<\/?th)[\s\S])*?)<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/gi;
    for (const m of html.matchAll(row)) fields[decodeHtml(m[1]).toUpperCase()] = decodeHtml(m[2]);
  }

  let lat;
  let lng;
  if (item.geometry?.type === "Point") {
    [lng, lat] = item.geometry.coordinates;
  } else if (fields.LATLNG) {
    [lat, lng] = fields.LATLNG.split(",").map(Number);
  } else if (fields.LATITUDE && fields.LONGITUDE) {
    lat = Number(fields.LATITUDE);
    lng = Number(fields.LONGITUDE);
  }
  return { ...fields, lat, lng };
}

async function load(path) {
  const data = path ? JSON.parse(await readFile(path, "utf8")) : await download();
  const items = Array.isArray(data) ? data : data.features;
  if (!Array.isArray(items)) throw new Error("Expected a GeoJSON FeatureCollection or a JSON list.");
  return items.map(normalise);
}

// ---------------------------------------------------------------------------
// Classify
// ---------------------------------------------------------------------------

const clean = (s) => (s ?? "").replace(/[^\x20-\x7E]/g, "").replace(/\s+/g, " ").trim();

const titleCase = (s) =>
  clean(s)
    .toLowerCase()
    .replace(/\b([a-z])/g, (c) => c.toUpperCase())
    .replace(/(\d)([a-z])/g, (_, d, c) => d + c.toUpperCase()) // "#01-16h" → "#01-16H"
    .replace(/\b(Mrt|Cc|Rc|Nea|Alba|Hdb|Ict|Imm|Arc|Ntuc|Ymca|Nus|Ntu|Smu|Sit|Ite)\b/g, (w) =>
      w.toUpperCase(),
    );

function acceptsFromText(text) {
  const accepts = [];
  if (/ict equipment/.test(text)) accepts.push("ict");
  if (/batter/.test(text)) accepts.push("battery");
  if (/lamp|bulb/.test(text)) accepts.push("lamp");
  return accepts;
}

function recyclerOperator(name) {
  const n = name.toLowerCase();
  if (n.includes("shell")) return "shell_metalo";
  if (n.includes("kgs")) return "kgs";
  if (n.includes("virogreen")) return "virogreen";
  if (n.includes("sg e-waste") || n.includes("sg ewaste")) return "sg_ewaste";
  return clean(name).split(" ")[0].toLowerCase() || null;
}

/** Returns a map point, or { skip: reason }. */
function classify(p) {
  const name = clean(p.NAME);
  const desc = clean(p.DESCRIPTION).toLowerCase();
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return { skip: "no location" };
  if (desc.includes("collection drive")) return { skip: "collection drive (one-day event)" };

  const building = clean(p.ADDRESSBUILDINGNAME);
  const street = clean(p.ADDRESSSTREETNAME);
  const postal = clean(p.ADDRESSPOSTALCODE);
  const base = {
    name: titleCase(building || street || name),
    address: [titleCase(street), postal ? `Singapore ${postal.padStart(6, "0")}` : ""]
      .filter(Boolean)
      .join(", "),
    lat: Number(p.lat.toFixed(6)),
    lng: Number(p.lng.toFixed(6)),
    url: clean(p.HYPERLINK).split(/[;\s]+/)[0] || null,
  };

  if (desc.includes("non-regulated")) {
    return { ...base, type: "recycler", subtype: recyclerOperator(name), accepts: ["small_appliance"] };
  }
  if (desc.includes("drop-off")) {
    return { ...DEPOT, lat: base.lat, lng: base.lng };
  }
  const accepts = acceptsFromText(desc);
  if (accepts.length === 0) return { skip: `unknown description: ${desc.slice(0, 60)}` };

  let subtype;
  if (desc.includes("manned")) subtype = "manned";
  else if (accepts.includes("ict")) subtype = "3-in-1";
  else if (accepts.includes("lamp")) subtype = "battery_bulb";
  else subtype = "battery_only";
  return { ...base, type: "alba_bin", subtype, accepts };
}

// ---------------------------------------------------------------------------
// Write SQL
// ---------------------------------------------------------------------------

const sqlText = (s) => (s == null ? "null" : `'${String(s).replace(/'/g, "''")}'`);

function toSql(points, source) {
  const rows = points.map(
    (p) =>
      `  (${sqlText(p.type)}, ${sqlText(p.subtype)}, ${sqlText(p.name)}, ${sqlText(p.address)}, ` +
      `${p.lat}, ${p.lng}, ${sqlText(JSON.stringify(p.accepts))}::jsonb, ${sqlText(p.url)})`,
  );
  return `-- ALBA e-waste bins and other e-waste recyclers (task C1).
-- GENERATED by scripts/import-ewaste-points.mjs. Don't edit by hand: re-run the script.
-- Source: ${source}
-- Generated: ${new Date().toISOString()}
-- Points: ${points.length}
--
-- Run the whole file in the Supabase SQL Editor after 003_tables.sql. Safe to run again:
-- it replaces every ALBA bin and recycler point (repair shops are in 007).

begin;

delete from public.map_points where type in ('alba_bin', 'recycler');

insert into public.map_points (type, subtype, name, address, lat, lng, accepts, url) values
${rows.join(",\n")};

commit;
`;
}

// ---------------------------------------------------------------------------

const args = process.argv.slice(2);
const inspect = args.includes("--inspect");
const path = args.find((a) => !a.startsWith("--"));

const raw = await load(path);

if (inspect) {
  const counts = new Map();
  for (const p of raw) {
    const key = `${clean(p.NAME)} | ${clean(p.DESCRIPTION)}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  console.log(`${raw.length} points. Distinct NAME | DESCRIPTION:`);
  for (const [k, n] of [...counts].sort((a, b) => b[1] - a[1])) console.log(`${String(n).padStart(5)}  ${k}`);
  process.exit(0);
}

const points = [];
const seen = new Set();
const skipped = new Map();
for (const p of raw) {
  const result = classify(p);
  if ("skip" in result) {
    skipped.set(result.skip, (skipped.get(result.skip) ?? 0) + 1);
    continue;
  }
  const key = `${result.type}|${result.subtype}|${result.lat}|${result.lng}`;
  if (seen.has(key)) continue;
  seen.add(key);
  points.push(result);
}
if (!points.some((p) => p.subtype === "depot")) points.push(DEPOT);

const summary = new Map();
for (const p of points) {
  const k = `${p.type} / ${p.subtype}`;
  summary.set(k, (summary.get(k) ?? 0) + 1);
}
console.log("Kept:");
for (const [k, n] of summary) console.log(`  ${String(n).padStart(4)}  ${k}`);
if (skipped.size) {
  console.log("Skipped:");
  for (const [k, n] of skipped) console.log(`  ${String(n).padStart(4)}  ${k}`);
}

const source = path ? `file ${path.replace(/\\/g, "/").split("/").pop()}` : `data.gov.sg dataset ${DATASET_ID}`;
await writeFile(OUT_FILE, toSql(points, source));
console.log(`Wrote ${points.length} points to ${OUT_FILE}`);
