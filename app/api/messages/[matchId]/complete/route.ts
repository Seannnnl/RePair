import { NextResponse } from "next/server";
import type { MatchStatus } from "@/lib/contracts";
import { nextMatchStatus, type HandoverRole } from "@/lib/messages";
import { getSupabase } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

// POST /api/messages/:matchId/complete { userId } → { status: MatchStatus }
// Task C5. The giver taps "Mark as handed over", the requester taps "Mark as received".
// When both have tapped, the match is completed, the listing becomes handed_over
// and the request becomes received (SPEC §10a, hand-off 3).
export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
) {
  const { matchId } = await params;
  const body = (await request.json().catch(() => null)) as { userId?: unknown } | null;
  const userId = typeof body?.userId === "string" ? body.userId : "";
  if (!UUID_RE.test(userId) || !UUID_RE.test(matchId)) {
    return badRequest("Please pick a user from the menu first.");
  }

  try {
    const supabase = getSupabase();
    const { data: match, error: matchError } = await supabase
      .from("matches")
      .select("id, listing_id, request_id, giver_id, requester_id, status")
      .eq("id", matchId)
      .maybeSingle();
    if (matchError) return NextResponse.json({ error: matchError.message }, { status: 500 });
    if (!match || (match.giver_id !== userId && match.requester_id !== userId)) {
      return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
    }

    const role: HandoverRole = match.giver_id === userId ? "giver" : "requester";
    const before = match.status as MatchStatus;
    const after = nextMatchStatus(role, before);
    if (!after) return NextResponse.json({ status: before }); // already tapped: nothing to do

    // Only update if nobody changed the status since we read it (both tapping at once).
    const { data: updated, error: updateError } = await supabase
      .from("matches")
      .update({ status: after })
      .eq("id", matchId)
      .eq("status", before)
      .select("id");
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
    if (!updated || updated.length === 0) {
      return NextResponse.json(
        { error: "The other person just updated this handover. Please try again." },
        { status: 409 },
      );
    }

    const { data: user } = await supabase.from("users").select("name").eq("id", userId).single();
    const name = (user?.name as string | undefined) ?? "Someone";
    const systemMessages = [
      role === "giver"
        ? `${name} marked the device as handed over.`
        : `${name} marked the device as received.`,
    ];

    if (after === "completed") {
      const [listing, req] = await Promise.all([
        supabase.from("listings").update({ status: "handed_over" }).eq("id", match.listing_id),
        supabase.from("requests").update({ status: "received" }).eq("id", match.request_id),
      ]);
      if (listing.error) return NextResponse.json({ error: listing.error.message }, { status: 500 });
      if (req.error) return NextResponse.json({ error: req.error.message }, { status: 500 });
      systemMessages.push("🎉 Device re-homed! Thank you for giving it a second life.");
    }

    // System messages (sender_id = null) so the other person sees it on their next poll.
    // Inserted one at a time so they keep their order.
    for (const content of systemMessages) {
      const { error } = await supabase
        .from("messages")
        .insert({ match_id: matchId, sender_id: null, content });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ status: after });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
