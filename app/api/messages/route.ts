import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import type { ConversationSummary } from "@/lib/messages";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

// GET /api/messages?userId= → { conversations: ConversationSummary[] }
export async function GET(request: Request) {
  const userId = new URL(request.url).searchParams.get("userId") ?? "";
  if (!UUID_RE.test(userId)) return badRequest("Please pick a user from the menu first.");

  try {
    const supabase = getSupabase();
    const { data: matches, error: matchError } = await supabase
      .from("matches")
      .select("id, listing_id, giver_id, requester_id, status, created_at")
      .or(`giver_id.eq.${userId},requester_id.eq.${userId}`)
      .order("created_at", { ascending: false });
    if (matchError) {
      return NextResponse.json({ error: matchError.message }, { status: 500 });
    }

    if (matches.length === 0) return NextResponse.json({ conversations: [] });

    const listingIds = [...new Set(matches.map((match) => match.listing_id as string))];
    const otherUserIds = [
      ...new Set(
        matches.map((match) =>
          match.giver_id === userId ? (match.requester_id as string) : (match.giver_id as string),
        ),
      ),
    ];
    const matchIds = matches.map((match) => match.id as string);
    const [listingsResult, usersResult, messagesResult] = await Promise.all([
      supabase
        .from("listings")
        .select("id, title, category, grade, image_url, handover_place, availability, status")
        .in("id", listingIds),
      supabase.from("users").select("id, name").in("id", otherUserIds),
      supabase
        .from("messages")
        .select("id, match_id, sender_id, content, created_at")
        .in("match_id", matchIds)
        .order("created_at", { ascending: false }),
    ]);

    if (listingsResult.error) {
      return NextResponse.json({ error: listingsResult.error.message }, { status: 500 });
    }
    if (usersResult.error) {
      return NextResponse.json({ error: usersResult.error.message }, { status: 500 });
    }
    if (messagesResult.error) {
      return NextResponse.json({ error: messagesResult.error.message }, { status: 500 });
    }

    const listingsById = new Map(
      listingsResult.data.map((listing) => [listing.id as string, listing]),
    );
    const usersById = new Map(usersResult.data.map((user) => [user.id as string, user.name as string]));
    const latestMessageByMatch = new Map<
      string,
      (typeof messagesResult.data)[number]
    >();
    for (const message of messagesResult.data) {
      if (!latestMessageByMatch.has(message.match_id as string)) {
        latestMessageByMatch.set(message.match_id as string, message);
      }
    }

    const conversations: ConversationSummary[] = matches.flatMap((match) => {
      const listing = listingsById.get(match.listing_id as string);
      const otherUserId =
        match.giver_id === userId ? (match.requester_id as string) : (match.giver_id as string);
      const otherUserName = usersById.get(otherUserId);
      if (!listing || !otherUserName) return [];

      const latestMessage = latestMessageByMatch.get(match.id as string);
      return [
        {
          id: match.id as string,
          otherUserId,
          otherUserName,
          role: match.giver_id === userId ? "giver" : "requester",
          listingTitle: listing.title as string,
          category: listing.category as ConversationSummary["category"],
          grade: listing.grade as ConversationSummary["grade"],
          imageUrl: (listing.image_url as string | null) ?? null,
          handoverPlace: listing.handover_place as string,
          availability: listing.availability as string,
          listingStatus: listing.status as ConversationSummary["listingStatus"],
          matchStatus: match.status as ConversationSummary["matchStatus"],
          latestMessage: (latestMessage?.content as string | undefined) ?? "Your chat is ready.",
          latestMessageAt: (latestMessage?.created_at as string | undefined) ??
            (match.created_at as string),
          latestSenderId: (latestMessage?.sender_id as string | null | undefined) ?? null,
        },
      ];
    });

    return NextResponse.json({ conversations });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
