import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import {
  CATEGORIES,
  MIN_CONDITIONS,
  NEED_TYPES,
  isBulky,
} from "@/lib/contracts";
import { matchNewRequest } from "@/lib/matching";
import { getTown } from "@/lib/towns";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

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