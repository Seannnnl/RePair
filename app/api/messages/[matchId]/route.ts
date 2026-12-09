import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase/server";
import type { ChatMessage, ConversationDetails, ConversationSummary } from "@/lib/messages";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const badRequest = (error: string) => NextResponse.json({ error }, { status: 400 });

async function loadConversation(matchId: string, userId: string) {
  const supabase = getSupabase();
  const { data: match, error: matchError } = await supabase
    .from("matches")
    .select("id, listing_id, giver_id, requester_id, status, created_at")
    .eq("id", matchId)
    .maybeSingle();

  if (matchError) throw new Error(matchError.message);
  if (!match || (match.giver_id !== userId && match.requester_id !== userId)) {
    return { response: NextResponse.json({ error: "Conversation not found." }, { status: 404 }) };
  }

  const otherUserId = match.giver_id === userId ? match.requester_id : match.giver_id;
  const [listingResult, userResult, messagesResult] = await Promise.all([
    supabase
      .from("listings")
      .select("id, title, category, grade, image_url, handover_place, availability, status")
      .eq("id", match.listing_id)
      .single(),
    supabase.from("users").select("id, name").eq("id", otherUserId).single(),
    supabase
      .from("messages")
      .select("id, sender_id, content, created_at")
      .eq("match_id", matchId)
      .order("created_at", { ascending: true }),
  ]);
  if (listingResult.error) throw new Error(listingResult.error.message);
  if (userResult.error) throw new Error(userResult.error.message);
  if (messagesResult.error) throw new Error(messagesResult.error.message);

  const senderIds = [
    ...new Set(
      messagesResult.data
        .map((message) => message.sender_id as string | null)
        .filter((id): id is string => id !== null),
    ),
  ];
  const { data: senders, error: senderError } = senderIds.length
    ? await supabase.from("users").select("id, name").in("id", senderIds)
    : { data: [], error: null };
  if (senderError) throw new Error(senderError.message);

  const senderNames = new Map(senders.map((sender) => [sender.id as string, sender.name as string]));
  const messages: ChatMessage[] = messagesResult.data.map((message) => ({
    id: message.id as string,
    senderId: (message.sender_id as string | null) ?? null,
    senderName: message.sender_id ? senderNames.get(message.sender_id as string) ?? null : null,
    content: message.content as string,
    createdAt: message.created_at as string,
  }));
  const listing = listingResult.data;
  const summary: ConversationSummary = {
    id: match.id as string,
    otherUserId: otherUserId as string,
    otherUserName: userResult.data.name as string,
    role: match.giver_id === userId ? "giver" : "requester",
    listingTitle: listing.title as string,
    category: listing.category as ConversationSummary["category"],
    grade: listing.grade as ConversationSummary["grade"],
    imageUrl: (listing.image_url as string | null) ?? null,
    handoverPlace: listing.handover_place as string,
    availability: listing.availability as string,
    listingStatus: listing.status as ConversationSummary["listingStatus"],
    matchStatus: match.status as ConversationSummary["matchStatus"],
    latestMessage: messages.at(-1)?.content ?? "Your chat is ready.",
    latestMessageAt: messages.at(-1)?.createdAt ?? (match.created_at as string),
    latestSenderId: messages.at(-1)?.senderId ?? null,
  };
  const conversation: ConversationDetails = { ...summary, messages };
  return { conversation };
}

// GET /api/messages/:matchId?userId= → { conversation: ConversationDetails }
export async function GET(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
) {
  const userId = new URL(request.url).searchParams.get("userId") ?? "";
  const { matchId } = await params;
  if (!UUID_RE.test(userId) || !UUID_RE.test(matchId)) {
    return badRequest("Please pick a user from the menu first.");
  }

  try {
    const result = await loadConversation(matchId, userId);
    if (result.response) return result.response;
    return NextResponse.json({ conversation: result.conversation });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// POST /api/messages/:matchId { userId, content } → { message: ChatMessage }
export async function POST(
  request: Request,
  { params }: { params: Promise<{ matchId: string }> },
) {
  const { matchId } = await params;
  const body = (await request.json().catch(() => null)) as
    | { userId?: unknown; content?: unknown }
    | null;
  const userId = typeof body?.userId === "string" ? body.userId : "";
  const content = typeof body?.content === "string" ? body.content.trim() : "";

  if (!UUID_RE.test(userId) || !UUID_RE.test(matchId)) {
    return badRequest("Please pick a user from the menu first.");
  }
  if (!content || content.length > 2000) {
    return badRequest("Messages must be between 1 and 2,000 characters.");
  }

  try {
    const result = await loadConversation(matchId, userId);
    if (result.response) return result.response;

    const { data, error } = await getSupabase()
      .from("messages")
      .insert({ match_id: matchId, sender_id: userId, content })
      .select("id, sender_id, content, created_at")
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    return NextResponse.json(
      {
        message: {
          id: data.id,
          senderId: data.sender_id,
          senderName: null,
          content: data.content,
          createdAt: data.created_at,
        } satisfies ChatMessage,
      },
      { status: 201 },
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
