import {
  CATEGORIES,
  CATEGORY_LABELS,
  MAP_ACCEPTS,
  type Category,
  type MapAccepts,
  type MapLinkParams,
  type MapPoint,
  type MapPointType,
} from "@/lib/contracts";

// Words and colours for the map. Safe to use in the browser.

export const MAP_POINT_TYPES: readonly MapPointType[] = ["alba_bin", "recycler", "repair_shop"];

export const TYPE_LABELS: Record<MapPointType, string> = {
  alba_bin: "ALBA bins",
  recycler: "Other recyclers",
  repair_shop: "Repair shops",
};

export const TYPE_COLOURS: Record<MapPointType, string> = {
  alba_bin: "#16a34a", // green
  recycler: "#2563eb", // blue
  repair_shop: "#ea580c", // orange
};

export const SUBTYPE_LABELS: Record<string, string> = {
  "3-in-1": "ALBA 3-in-1 e-waste bin",
  battery_bulb: "ALBA Battery & Bulb bin",
  battery_only: "ALBA Battery-only bin",
  manned: "ALBA manned collection point (ask the staff)",
  depot: "ALBA e-waste depot",
  kgs: "KGS e-waste bin",
  shell_metalo: "Shell-Metalo e-waste bin",
  virogreen: "Virogreen e-waste bin",
  sg_ewaste: "SG E-Waste Recycle bin",
  shop: "Repair shop",
  repair_kopitiam: "Repair Kopitiam: free repairs, last Sunday of the month, 10am to 4pm",
};

export const ACCEPTS_LABELS: Record<MapAccepts, string> = {
  ict: "Phones, tablets, laptops, computers, printers, routers, power banks, small TVs and monitors",
  battery: "Household batteries",
  lamp: "Light bulbs and lamps (not long tubes)",
  small_appliance:
    "Small home and kitchen appliances, consoles, audio, power supplies, cables, chargers and toys",
  damaged_battery: "Swollen, damaged or leaking batteries (hand them to staff)",
};

/** Short words for the "Showing places that take …" banner. */
export const ACCEPTS_SHORT: Record<MapAccepts, string> = {
  ict: "phones, laptops and other ICT",
  battery: "batteries",
  lamp: "bulbs and lamps",
  small_appliance: "small appliances",
  damaged_battery: "damaged batteries",
};

export function subtypeLabel(point: Pick<MapPoint, "type" | "subtype">): string {
  if (point.subtype && SUBTYPE_LABELS[point.subtype]) return SUBTYPE_LABELS[point.subtype];
  return TYPE_LABELS[point.type];
}

/** What a point takes (bins, recyclers) or fixes (repair shops), in words. */
export function acceptsLabels(point: Pick<MapPoint, "type" | "accepts">): string[] {
  return point.accepts.map((key) => {
    if (point.type === "repair_shop" && (CATEGORIES as readonly string[]).includes(key)) {
      return CATEGORY_LABELS[key as Category];
    }
    return ACCEPTS_LABELS[key as MapAccepts] ?? key;
  });
}

/** Google Maps directions to a point (opens the app on a phone). */
export function directionsUrl(point: Pick<MapPoint, "lat" | "lng">): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${point.lat},${point.lng}`;
}

const isAccepts = (v: string | null): v is MapAccepts =>
  v != null && (MAP_ACCEPTS as readonly string[]).includes(v);

/** Read ?types=&accepts=&lat=&lng= (the format mapUrl() builds). Bad values are ignored. */
export function parseMapParams(params: { get(name: string): string | null }): MapLinkParams {
  const types = (params.get("types") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter((t): t is MapPointType => (MAP_POINT_TYPES as readonly string[]).includes(t));
  const accepts = params.get("accepts");
  const lat = Number(params.get("lat"));
  const lng = Number(params.get("lng"));
  const hasLocation =
    params.get("lat") != null &&
    params.get("lng") != null &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180;

  return {
    types: types.length > 0 ? types : undefined,
    accepts: isAccepts(accepts) ? accepts : undefined,
    lat: hasLocation ? lat : undefined,
    lng: hasLocation ? lng : undefined,
  };
}
