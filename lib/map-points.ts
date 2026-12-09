import "server-only";
import type { MapPoint, MapPointType } from "@/lib/contracts";
import { getSupabase } from "@/lib/supabase/server";
import { distanceKm } from "@/lib/towns";

// Map points for the map screen (C2) and for A's cards (SPEC §10a, hand-off 4).
// Server only: it reads the database with the secret key.

export interface MapPointQuery {
  /** Layers to include. Left out or empty = all. */
  types?: MapPointType[];
  /**
   * Only points that list this value in `accepts`: a MapAccepts key for bins and
   * recyclers (e.g. "small_appliance"), or a category for repair shops (e.g. "smartphone").
   */
  accepts?: string;
  /** With both lat and lng, every point gets distanceKm and the list is sorted nearest first. */
  lat?: number;
  lng?: number;
  /** Keep only the first `limit` points (after sorting). */
  limit?: number;
}

interface MapPointRow {
  id: string;
  type: MapPointType;
  subtype: string | null;
  name: string;
  address: string;
  lat: number;
  lng: number;
  accepts: string[] | null;
  url: string | null;
}

/** All map points that match the query; nearest first when lat/lng are given. */
export async function getMapPoints(query: MapPointQuery = {}): Promise<MapPoint[]> {
  let select = getSupabase()
    .from("map_points")
    .select("id, type, subtype, name, address, lat, lng, accepts, url");
  if (query.types && query.types.length > 0) select = select.in("type", query.types);
  // accepts is jsonb: pass the filter as a JSON string. (An array would be sent
  // as a Postgres array literal, {x}, which jsonb rejects as invalid JSON.)
  if (query.accepts) select = select.contains("accepts", JSON.stringify([query.accepts]));

  const { data, error } = await select.limit(5000);
  if (error) throw new Error(error.message);

  let points: MapPoint[] = (data as MapPointRow[]).map((row) => ({
    id: row.id,
    type: row.type,
    subtype: row.subtype,
    name: row.name,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    accepts: row.accepts ?? [],
    url: row.url,
  }));

  if (query.lat != null && query.lng != null) {
    const from = { lat: query.lat, lng: query.lng };
    points = points
      .map((p) => ({ ...p, distanceKm: Math.round(distanceKm(from, p) * 100) / 100 }))
      .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
  }
  if (query.limit != null) points = points.slice(0, Math.max(0, query.limit));
  return points;
}

/**
 * The nearest points, for the RecycleCard ("nearest point") and the RepairCard
 * ("nearest 2–3 repair shops"). Returns [] if nothing matches.
 *
 * Example: getNearestPoints({ accepts: "small_appliance", lat: 1.324, lng: 103.93, limit: 1 })
 */
export function getNearestPoints({
  types,
  accepts,
  lat,
  lng,
  limit = 3,
}: MapPointQuery & { lat: number; lng: number }): Promise<MapPoint[]> {
  return getMapPoints({ types, accepts, lat, lng, limit });
}
