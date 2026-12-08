import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import {
  CATEGORIES,
  MIN_CONDITIONS,
  NEED_TYPES,
  isBulky,
} from "@/lib/contracts";
import { matchNewRequest } from "@/lib/matching";
import type { MyRequest } from "@/lib/requests";
import { getTown } from "@/lib/towns";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

// GET /api/requests?userId=  →  { requests: MyRequest[] }  (newest first)
export async function GET(request: Request) {
  const userId = new URL(request.url).searchParams.get("userId") ?? "";
  if (!UUID_RE.test(userId)) return badRequest("Please pick a user from the menu first.");

  try {
    const supabase = getSupabase();

    const { data: rows, error } = await supabase
      .from("requests")
      .select("id, category, need_type, purpose, referred_by, area, min_grade, status, created_at")
      .eq("requester_id", userId)
      .order("created_at", { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // Matches for these requests, plus the listing title and giver's name.
    const ids = rows.map((r) => r.id as string);
    const { data: matches, error: matchError } = ids.length
      ? await supabase
          .from("matches")
          .select("id, request_id, listing_id, giver_id, created_at")
          .in("request_id", ids)
          .order("created_at", { ascending: false })
      : { data: [], error: null };
    if (matchError) return NextResponse.json({ error: matchError.message }, { status: 500 });

    const listingIds = [...new Set(matches.map((m) => m.listing_id as string))];
    const giverIds = [...new Set(matches.map((m) => m.giver_id as string))];
    const [listings, givers] = await Promise.all([
      listingIds.length
        ? supabase.from("listings").select("id, title").in("id", listingIds)
        : Promise.resolve({ data: [], error: null }),
      giverIds.length
        ? supabase.from("users").select("id, name").in("id", giverIds)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (listings.error) return NextResponse.json({ error: listings.error.message }, { status: 500 });
    if (givers.error) return NextResponse.json({ error: givers.error.message }, { status: 500 });

    const titleById = new Map((listings.data ?? []).map((l) => [l.id as string, l.title as string]));
    const nameById = new Map((givers.data ?? []).map((u) => [u.id as string, u.name as string]));
    const latestMatchByRequest = new Map<string, (typeof matches)[number]>();
    for (const m of matches) {
      if (!latestMatchByRequest.has(m.request_id as string)) {
        latestMatchByRequest.set(m.request_id as string, m);
      }
    }

    const requests: MyRequest[] = rows.map((r) => {
      const m = latestMatchByRequest.get(r.id as string);
      return {
        id: r.id,
        category: r.category,
        needType: r.need_type,
        purpose: r.purpose,
        referredBy: r.referred_by,
        areaName: getTown(r.area)?.name ?? r.area,
        minCondition: r.min_grade,
        status: r.status,
        createdAt: r.created_at,
        match: m
          ? {
              id: m.id as string,
              listingTitle: titleById.get(m.listing_id as string) ?? "a device",
              giverName: nameById.get(m.giver_id as string) ?? "Someone",
            }
          : null,
      };
    });

    return NextResponse.json({ requests });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/requests
// { userId, category, needType, purpose, referredBy?, area, minCondition?, canTransport? }
// → { requestId, matchId }  (matchId is set if a waiting listing was matched straight away)
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return badRequest("Something went wrong. Please try again.");

  const userId = text(body.userId);
  const purpose = text(body.purpose);
  const referredBy = text(body.referredBy);
  const town = getTown(text(body.area));
  const minCondition = body.minCondition ?? "any";

  if (!UUID_RE.test(userId)) return badRequest("Please pick a user from the menu first.");
  if (!isOneOf(CATEGORIES, body.category)) return badRequest("Please choose a category.");
  if (!isOneOf(NEED_TYPES, body.needType)) return badRequest("Please choose what it's for.");
  if (purpose.length < 3 || purpose.length > 200) {
    return badRequest("Please add a short description of what it's for.");
  }
  if (referredBy.length > 100) return badRequest("Please shorten the organisation name.");
  if (!town) return badRequest("Please choose your area.");
  if (!isOneOf(MIN_CONDITIONS, minCondition)) return badRequest("Please choose a minimum condition.");

  const category = body.category;
  const canTransport = isBulky(category) && body.canTransport === true;

  try {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from("requests")
      .insert({
        requester_id: userId,
        category,
        need_type: body.needType,
        purpose,
        referred_by: referredBy || null,
        can_transport: canTransport,
        area: town.id,
        lat: town.lat,
        lng: town.lng,
        min_grade: minCondition,
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23503") return badRequest("Please pick a user from the menu first.");
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // The request is saved either way; matching only decides if it's matched now.
    let matchId: string | null = null;
    try {
      matchId = await matchNewRequest(data.id);
    } catch (err) {
      console.error("Matching a new request failed:", err);
    }

    return NextResponse.json({ requestId: data.id, matchId }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}