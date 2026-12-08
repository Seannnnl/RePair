import "server-only";
import { getSupabase } from "@/lib/supabase/server";
import {
  isBulky,
  type MatchResult,
  type NeedType,
  type NewListingInput,
} from "@/lib/contracts";
import { getTown } from "@/lib/towns";

// Matching (task B3, SPEC §7). The filters, score and match creation run
// inside the database (supabase/sql/005_matching.sql) so they happen in one
// step. These functions are what the rest of the app calls.

/**
 * Hand-off 1 → 2 (SPEC §10a): save a new listing and match it to the best
 * open request. Person A calls this when the chat reaches "listing_ready".
 */
export async function createListingAndMatch(input: NewListingInput): Promise<MatchResult> {
  const supabase = getSupabase();
  const town = getTown(input.handoverTown);
  const needsTransport = isBulky(input.category);

  const { data: listing, error } = await supabase
    .from("listings")
    .insert({
      assessment_id: input.assessmentId,
      giver_id: input.giverId,
      title: input.title,
      description: input.description,
      category: input.category,
      grade: input.grade,
      image_url: input.imageUrl,
      handover_place: input.handoverPlace,
      handover_lat: town?.lat ?? null,
      handover_lng: town?.lng ?? null,
      availability: input.availability,
      needs_transport: needsTransport,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Couldn't save the listing: ${error.message}`);

  const { data: matchId, error: matchError } = await supabase.rpc("match_listing", {
    p_listing_id: listing.id,
  });
  if (matchError) throw new Error(`Matching failed: ${matchError.message}`);

  if (!matchId) {
    return { status: "waiting", listingId: listing.id, needsTransport };
  }

  return {
    status: "matched",
    listingId: listing.id,
    matchId: matchId as string,
    needsTransport,
    requester: await loadRequester(matchId as string),
  };
}

/**
 * Run after a new request is saved (task B4): if a waiting listing fits,
 * match it now. Returns the match id, or null if the request stays open.
 */
export async function matchNewRequest(requestId: string): Promise<string | null> {
  const { data, error } = await getSupabase().rpc("match_request", {
    p_request_id: requestId,
  });
  if (error) throw new Error(`Matching failed: ${error.message}`);
  return (data as string | null) ?? null;
}

/** The requester details the MatchCard shows (SPEC §10a hand-off 2). */
async function loadRequester(matchId: string) {
  const supabase = getSupabase();

  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("request_id, requester_id")
    .eq("id", matchId)
    .single();
  if (matchError) throw new Error(`Couldn't load the match: ${matchError.message}`);

  const [{ data: request, error: requestError }, { data: user, error: userError }] =
    await Promise.all([
      supabase
        .from("requests")
        .select("need_type, purpose, referred_by, area")
        .eq("id", match.request_id)
        .single(),
      supabase.from("users").select("name").eq("id", match.requester_id).single(),
    ]);
  if (requestError) throw new Error(`Couldn't load the request: ${requestError.message}`);
  if (userError) throw new Error(`Couldn't load the requester: ${userError.message}`);

  return {
    name: user.name as string,
    areaName: getTown(request.area)?.name ?? (request.area as string),
    needType: request.need_type as NeedType,
    purpose: request.purpose as string,
    referredBy: (request.referred_by as string | null) ?? null,
  };
}