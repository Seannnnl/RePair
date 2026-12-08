import { NextResponse } from "next/server";
import { CATEGORIES, MAP_ACCEPTS } from "@/lib/contracts";
import { parseMapParams } from "@/lib/map-labels";
import { getMapPoints } from "@/lib/map-points";

// GET /api/map-points?types=&accepts=&lat=&lng=&limit=  →  { points: MapPoint[] }
// Every parameter is optional (same as the /map link, plus limit).
// accepts: a MapAccepts key, or a category to find repair shops that fix it.
// With lat and lng, points come nearest first with distanceKm.

const ACCEPTS_VALUES: readonly string[] = [...MAP_ACCEPTS, ...CATEGORIES];

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const { types, lat, lng } = parseMapParams(params);

  const accepts = params.get("accepts") ?? undefined;
  if (accepts && !ACCEPTS_VALUES.includes(accepts)) {
    return NextResponse.json({ error: `Unknown accepts value: ${accepts}` }, { status: 400 });
  }
  const limitParam = params.get("limit");
  const limit = limitParam ? Number.parseInt(limitParam, 10) : undefined;
  if (limit != null && !(limit > 0)) {
    return NextResponse.json({ error: "limit must be a positive number." }, { status: 400 });
  }

  try {
    const points = await getMapPoints({ types, accepts, lat, lng, limit });
    return NextResponse.json({ points });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Couldn't load map points.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
