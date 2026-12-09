import { NextResponse } from "next/server";
import { CATEGORY_LABELS, isBulky, type MatchResult, type UsableGrade } from "@/lib/contracts";
import { aiEnabled, aiStep } from "@/lib/chat/ai-flow";
import { describeCondition, step, type StepResult } from "@/lib/chat/demo-flow";
import {
  initialChatState,
  type ChatEvent,
  type ChatMessage,
  type ChatResponse,
  type ChatState,
  type NearbyShop,
} from "@/lib/chat/types";
import { directionsUrl } from "@/lib/map-labels";
import { getNearestPoints } from "@/lib/map-points";
import { createListingAndMatch } from "@/lib/matching";
import { getSupabase } from "@/lib/supabase/server";
import { getTown } from "@/lib/towns";

// POST /api/chat  { userId, state, event }  →  { messages, state }
//
// One turn of the device chat. Replies come from Claude (lib/chat/ai-flow.ts)
// when ANTHROPIC_API_KEY is set, else from the fixed demo flow
// (lib/chat/demo-flow.ts), which is also the fallback if the AI fails.
// When the flow reaches "listing", this route creates the listing and runs
// matching (hand-off 1 and 2 in SPEC §10a) and replies with the MatchCard.
// Saving the chat to assessments / ai_messages is best effort: if it fails,
// the chat carries on.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Photos normally arrive as a Storage URL. If the upload failed, the browser
// sends a small data: URL instead so the chat can still show it; those are
// capped here and never written to the database.
const MAX_DATA_URL = 1_500_000;

function readImageUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  if (/^https?:\/\//i.test(raw)) return raw.slice(0, 2000);
  if (raw.startsWith("data:image/") && raw.length <= MAX_DATA_URL) return raw;
  return null;
}

/** The photo URL to save: Storage URLs only, not inline data: URLs. */
function storableUrl(url: string | null): string | null {
  return url && /^https?:\/\//i.test(url) ? url : null;
}

function readEvent(raw: unknown): ChatEvent | null {
  if (!raw || typeof raw !== "object") return null;
  const e = raw as Record<string, unknown>;
  if (e.type === "photo" && typeof e.fileName === "string") {
    const imageUrl = readImageUrl(e.imageUrl);
    return { type: "photo", imageUrl, fileName: e.fileName.slice(0, 200) };
  }
  if (e.type === "reply" && typeof e.value === "string" && typeof e.label === "string") {
    return { type: "reply", value: e.value.slice(0, 100), label: e.label.slice(0, 200) };
  }
  if (e.type === "text" && typeof e.text === "string" && e.text.trim()) {
    return { type: "text", text: e.text.trim().slice(0, 500) };
  }
  return null;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const userId = typeof body?.userId === "string" ? body.userId : "";
  if (!UUID_RE.test(userId)) {
    return NextResponse.json({ error: "Please pick a user from the menu first." }, { status: 400 });
  }
  const event = readEvent(body?.event);
  if (!event) return NextResponse.json({ error: "Nothing to send." }, { status: 400 });

  const prev: ChatState =
    body?.state && typeof body.state === "object"
      ? { ...initialChatState(), ...(body.state as ChatState) }
      : initialChatState();

  let turn: StepResult;
  try {
    turn = await runTurn(prev, event);
  } catch (err) {
    console.error("The AI turn failed:", err);
    return NextResponse.json({ error: "the assistant is having trouble right now" }, { status: 502 });
  }
  let { state, messages } = turn;

  // Keep the same assessment for the whole chat; a new photo starts a new one.
  state.assessmentId = event.type === "photo" ? await createAssessment(userId, state) : prev.assessmentId;

  if (state.stage === "listing") {
    ({ state, messages } = await createListing(userId, state, messages));
  }

  messages = await addNearbyShops(state, messages);

  await saveTurn(state, event, messages);

  const response: ChatResponse = { state, messages };
  return NextResponse.json(response);
}

// ---------------------------------------------------------------------------
// AI or demo flow
// ---------------------------------------------------------------------------

/**
 * A new photo uses the AI when a key is set, and falls back to the demo flow
 * if the AI call fails (SPEC §5.4). The chat then stays in that mode. A failed
 * AI turn mid-chat throws, so the user can try the same answer again.
 */
async function runTurn(prev: ChatState, event: ChatEvent): Promise<StepResult> {
  // "Try again" after a failed listing: no new AI reply, just retry the listing.
  if (event.type !== "photo" && prev.mode === "ai" && prev.stage === "listing") {
    return { state: structuredClone(prev), messages: [] };
  }

  const useAi = aiEnabled() && (event.type === "photo" || prev.mode === "ai");
  if (useAi) {
    try {
      return await aiStep(prev, event);
    } catch (err) {
      if (event.type !== "photo") throw err;
      console.error("The AI couldn't look at the photo; using the demo flow:", err);
    }
  }
  const result = step(prev, event);
  result.state.mode = "demo";
  return result;
}

// ---------------------------------------------------------------------------
// RepairCard: the nearest 2–3 places that fix this kind of device (task A7,
// hand-off 4). Best effort: without a town or map data, the card just links
// to the map.
// ---------------------------------------------------------------------------

async function addNearbyShops(s: ChatState, messages: ChatMessage[]): Promise<ChatMessage[]> {
  const town = getTown(s.areaTown ?? s.handoverTown);
  if (!town || !s.category || !messages.some((m) => m.card?.type === "repair")) return messages;

  let shops: NearbyShop[];
  try {
    const points = await getNearestPoints({
      types: ["repair_shop"],
      accepts: s.category,
      lat: town.lat,
      lng: town.lng,
      limit: 3,
    });
    shops = points.map((p) => ({
      name: p.name,
      address: p.address,
      kind: p.subtype === "repair_kopitiam" ? "repair_kopitiam" : "shop",
      distanceKm: p.distanceKm ?? null,
      directionsHref: directionsUrl(p),
      url: p.url,
    }));
  } catch (err) {
    console.error("Couldn't load nearby repair shops:", err);
    return messages;
  }
  if (shops.length === 0) return messages;

  return messages.map((m) =>
    m.card?.type === "repair" ? { ...m, card: { ...m.card, shops } } : m,
  );
}

// ---------------------------------------------------------------------------
// listing_ready → createListingAndMatch → MatchCard
// ---------------------------------------------------------------------------

async function createListing(
  userId: string,
  state: ChatState,
  messages: ChatMessage[],
): Promise<ChatResponse> {
  const s = structuredClone(state);
  const out = [...messages];
  const grade = (s.grade === "A" || s.grade === "B" ? s.grade : "C") as UsableGrade;
  const category = s.category!;

  try {
    const result: MatchResult = await createListingAndMatch({
      assessmentId: s.assessmentId,
      giverId: userId,
      title: s.title ?? CATEGORY_LABELS[category],
      description: s.conditionNotes ?? describeCondition(s),
      category,
      grade,
      imageUrl: storableUrl(s.imageUrl) ?? "",
      handoverPlace: s.handoverPlace ?? "",
      handoverTown: s.handoverTown,
      availability: s.availability ?? "",
    });

    s.stage = "done";
    s.pendingReplies = [];
    const item = CATEGORY_LABELS[category].toLowerCase();
    const text =
      result.status === "matched"
        ? `Matched! Your ${item} has been assigned to **${result.requester.name}** in ${result.requester.areaName}.`
        : "Your listing is up. No one has asked for one yet, so we'll match it as soon as someone does.";
    out.push({
      id: crypto.randomUUID(),
      role: "assistant",
      text,
      card: { type: "match", title: s.title ?? CATEGORY_LABELS[category], result },
    });
  } catch (err) {
    console.error("Creating the listing failed:", err);
    s.stage = "listing";
    s.pendingReplies = [{ value: "retry", label: "Try again" }];
    out.push({
      id: crypto.randomUUID(),
      role: "assistant",
      text: "Sorry, I couldn't save your listing just now. Please try again.",
      replies: s.pendingReplies,
    });
  }
  return { state: s, messages: out };
}

// ---------------------------------------------------------------------------
// Saving the chat (best effort)
// ---------------------------------------------------------------------------

async function createAssessment(userId: string, s: ChatState): Promise<string | null> {
  try {
    const { data, error } = await getSupabase()
      .from("assessments")
      .insert({ user_id: userId, stage: s.stage, category: s.category, image_url: storableUrl(s.imageUrl) })
      .select("id")
      .single();
    if (error) throw error;
    return data.id as string;
  } catch (err) {
    console.error("Couldn't save the assessment:", err);
    return null;
  }
}

async function saveTurn(s: ChatState, event: ChatEvent, messages: ChatMessage[]): Promise<void> {
  if (!s.assessmentId) return;
  try {
    const supabase = getSupabase();
    const town = getTown(s.handoverTown);
    const userText =
      event.type === "photo" ? "" : event.type === "reply" ? event.label : event.text;
    const rows = [
      {
        assessment_id: s.assessmentId,
        role: "user",
        content: userText,
        image_url: event.type === "photo" ? storableUrl(event.imageUrl) : null,
      },
      ...messages.map((m) => ({
        assessment_id: s.assessmentId,
        role: "assistant",
        content: m.text,
        card_type: m.card?.type ?? null,
        card_payload: m.card ?? null,
      })),
    ];
    const [insert, update] = await Promise.all([
      supabase.from("ai_messages").insert(rows),
      supabase
        .from("assessments")
        .update({
          stage: s.stage,
          status: s.stage === "done" ? "done" : "in_progress",
          category: s.category,
          model: s.title,
          grade: s.grade,
          verdict: s.verdict,
          likely_fault: s.likelyFault,
          needs_transport: s.category ? isBulky(s.category) : false,
          answers: s.answers,
          handover_place: s.handoverPlace,
          handover_lat: town?.lat ?? null,
          handover_lng: town?.lng ?? null,
          availability: s.availability,
        })
        .eq("id", s.assessmentId),
    ]);
    if (insert.error) throw insert.error;
    if (update.error) throw update.error;
  } catch (err) {
    console.error("Couldn't save the chat turn:", err);
  }
}
