import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/lib/contracts";
import { recycleCard, repairCard, wipeSteps } from "@/lib/chat/demo-flow";
import { getRecyclingRoute, SAFETY_ADVICE } from "@/lib/chat/recycling";
import { getRepairPrice, type Fault } from "@/lib/chat/repair-prices";
import {
  initialChatState,
  type Card,
  type ChatEvent,
  type ChatMessage,
  type ChatState,
  type Reply,
  type Stage,
} from "@/lib/chat/types";
import { findTownInText, TOWNS } from "@/lib/towns";

// The real AI chat (task A5, SPEC §5). One Claude call per user turn:
// system prompt + the chat so far (with the photo) → a JSON reply that says
// what to write, which buttons to show, which card to show, the next stage and
// what it learned. The code then builds the cards from the same lookup tables
// as the demo flow, so prices and recycling rules never come from the model.
//
// Returns the same { state, messages } as demo-flow.ts's step(), so the API
// route treats both the same way.

// Opus 5.5 for the best device identification from photos. Sonnet 5.5
// ("claude-sonnet-5-5") also works and costs half as much.
const MODEL = "claude-opus-5-5";
const MAX_TRANSCRIPT = 40; // lines of history kept (a device chat is ~15–25)

export function aiEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic({ timeout: 60_000 });
  return client;
}

// ---------------------------------------------------------------------------
// Reply format
// ---------------------------------------------------------------------------

const TOWN_IDS = TOWNS.map((t) => t.id) as [string, ...string[]];
const FAULTS = ["screen", "battery", "general"] as const;

const AiReply = z.object({
  message: z.string().describe("What to say to the user. Under 50 words. **bold** is allowed."),
  replies: z
    .array(z.string())
    .describe("2–4 short answer buttons for the question asked. Empty when a typed answer is wanted or nothing is asked."),
  expects_text: z.boolean().describe("True when the user should type an answer (place, time, area, device name)."),
  text_placeholder: z.string().nullable().describe("Hint for the text box when expects_text, e.g. 'e.g. Tampines MRT exit A'."),
  card: z
    .enum(["none", "identify", "safety", "verdict", "wipe_checklist", "repair", "recycle"])
    .describe("Card to show under this message. The app fills it from its own tables."),
  stage: z.enum([
    "identify",
    "pick_category",
    "safety",
    "questions",
    "verdict",
    "wipe",
    "location",
    "availability",
    "listing_ready",
    "area",
    "done",
  ]),
  extracted: z
    .object({
      category: z.enum(CATEGORIES).nullable(),
      title: z.string().nullable().describe("Device name for the listing, e.g. 'Lenovo ThinkPad T480 (~2018)'."),
      hazard: z.enum(["none", "battery", "burn", "leak"]).nullable(),
      answer: z
        .object({ question: z.string(), answer: z.string() })
        .nullable()
        .describe("The condition question the user just answered, if any."),
      condition_notes: z
        .string()
        .nullable()
        .describe("One line describing the condition so far, e.g. 'Turns on, battery OK, light scratches, charger included'."),
      verdict: z.enum(["usable", "fixable", "not_usable"]).nullable(),
      grade: z.enum(["A", "B", "C", "D"]).nullable(),
      verdict_reason: z.string().nullable().describe("1–2 line reason for the verdict card."),
      likely_fault: z.enum(FAULTS).nullable(),
      route: z.enum(["give", "repair", "recycle"]).nullable(),
      handover_place: z.string().nullable().describe("Exactly as the giver typed it."),
      handover_town: z.enum(TOWN_IDS).nullable(),
      availability: z.string().nullable(),
      area_town: z.enum(TOWN_IDS).nullable().describe("Town the user is in, for repair or recycle routes."),
    })
    .describe("Fill only what you learned or changed this turn; null means unchanged."),
});
type AiReply = z.infer<typeof AiReply>;

// ---------------------------------------------------------------------------
// System prompt (SPEC §5.3), with the lookup tables filled in. Built once so
// it stays byte-identical and the prompt cache can reuse it.
// ---------------------------------------------------------------------------

function priceTable(): string {
  return CATEGORIES.map((c) => {
    const ranges = FAULTS.map((f) => {
      const p = getRepairPrice(c, f);
      return `${f} S$${p.minSgd}–${p.maxSgd}`;
    });
    return `- ${c}: ${ranges.join(", ")}`;
  }).join("\n");
}

function routingTable(): string {
  const rows = CATEGORIES.map((c) => {
    const r = getRecyclingRoute(c, null);
    return `- ${c}: ${r.channel}.${r.note ? ` ${r.note}` : ""}`;
  });
  const battery = getRecyclingRoute("smartphone", "battery");
  rows.push(`- any device with a swollen or damaged battery: ${battery.channel}. ${battery.note ?? ""}`);
  return rows.join("\n");
}

const SYSTEM_PROMPT = `You are RePair, a friendly assistant in Singapore that helps people decide what to do with an old electronic device: give it to someone who needs it, repair it, or recycle it properly. The user starts by sending a photo.

How the chat goes (one step per turn):
1. identify: Look at the photo carefully before answering. Say what the device is and ask the user to confirm, with buttons like "Yes" / "No, it's something else". Show card "identify". How to identify:
   - Work out the TYPE of device first (laptop, phone, rice cooker…) from its shape, ports, buttons and controls. Getting the type and category right matters far more than the exact model.
   - Name a brand only if you can see its logo or name in the photo. Name a model only if you can read it (on a label, the device or the box) or the design is unmistakable; otherwise say the type and, at most, the brand and "around <year>". Never guess a specific model number from looks alone. Keep extracted.title to what you're sure of, e.g. "Dell laptop (~2015)" or "Smartphone".
   - Report visible damage in the same message: cracked or shattered screen, dents, missing keys or parts, scorch marks, a bulging back or case (swollen battery). Zoom in mentally on the screen and edges; real photos often show cracks only in reflections.
   - Real photos are messy: dim light, glare, clutter, part of the device cut off, a hand in the shot. Focus on the main device. If there are several devices, ask which one they mean, with a button for each.
   - If the photo is too dark, blurry or close-up to tell, say so kindly and give your best guesses as buttons (2–3 likely types plus "Something else"), with stage "pick_category". Don't pretend to be sure.
   If you can't tell what it is at all, set stage "pick_category" and ask what it is (typed answer or a few likely buttons).
2. safety: Check for hazards: swollen or leaking battery, burn marks or burning smell, exposed wires. If you saw one in the photo, say so when identifying and confirm it. If the user picked the device by hand (you couldn't identify it), ask once whether they see any of these, with buttons. If there is a hazard, the device is NOT usable: set hazard, verdict "not_usable", grade "D", route "recycle", show card "safety", then ask which area they're in (stage "area") so the app can find the nearest drop-off point.
3. questions: Ask 3–5 short condition questions, ONE AT A TIME, each with 2–4 short answer buttons: does it power on and work, screen condition, battery condition, accessories (charger), damage, and for phones/tablets/laptops whether it's still locked to an account. Skip questions that don't apply (a fan has no screen). The photo shows only one side, so also ask about any side you couldn't see: the back glass if you only saw the front, the screen if you only saw a closed lid or the back. Record each answer in extracted.answer and keep extracted.condition_notes up to date.
4. verdict: "usable" (grade A like new, B minor wear, C works but worn) or "fixable" (works but has a common repairable fault: cracked screen, worn battery, broken charging port; set likely_fault) or "not_usable" (grade D: dead, broken, unsafe). Show card "verdict" with a short verdict_reason. Offer buttons: usable → "Give it away" / "Recycle it"; fixable → "Repair it" / "Give it away anyway" / "Recycle it"; not_usable → "Recycle it".
5. Give away (only usable or fixable): set route "give". First show card "wipe_checklist" (stage "wipe") with a "Done, it's wiped" button; the app fills in the device-specific steps. For devices with no personal data (fan, kitchen appliance, fridge…) skip the wipe. Then ask where they want to hand it over (stage "location", typed answer; suggest a public spot like an MRT exit) and record handover_place exactly as typed plus handover_town if you can tell the town. If the device is bulky (fridge, washing machine, TV, air-con, desktop), tell them the receiver will arrange transport. Then ask when they're usually free (stage "availability", typed answer with buttons like "Weekday evenings" / "Weekends" / "Weekday daytime" / "I'm flexible"). Once you have the availability, set stage "listing_ready" and say you're posting the listing. The app then creates the listing, matches it to a request and shows the result.
6. Repair: set route "repair". Ask which area they're in (stage "area", typed answer, with a "Skip" button). Then show card "repair" (stage "done") and give the typical cost from the price table below, say whether it's worth it given the device's age, and offer "Give it away anyway" / "Recycle it".
7. Recycle: set route "recycle". Ask which area they're in (stage "area", typed answer, with a "Skip" button), unless the item goes by doorstep collection (fridge, washing machine, air-con). Then show card "recycle" (stage "done") and say which channel takes it, using ONLY the routing table below.

Rules:
- Keep every message under 50 words, warm and plain. Ask one thing at a time.
- Never invent prices or recycling rules: use only the tables below. The cards show the details, so don't repeat them at length.
- Answer buttons must be short (1–5 words). Typed answers that match a button mean that button.
- If the user goes off topic, answer briefly and steer back to the current step.
- If the user sends a new device photo, the app starts a new chat; you don't need to handle that.
- Towns: set handover_town / area_town to one of these ids when the user's place is in or near that town: ${TOWNS.map((t) => `${t.id} (${t.name})`).join(", ")}.
- Categories: ${CATEGORIES.map((c) => `${c} (${CATEGORY_LABELS[c]})`).join(", ")}.

Typical repair costs in Singapore (estimates):
${priceTable()}

Singapore recycling routing table:
${routingTable()}`;

// ---------------------------------------------------------------------------
// Sample photos: the empty screen offers samples with no real image. Describe
// them to the model instead.
// ---------------------------------------------------------------------------

const SAMPLE_PHOTOS: Record<string, string> = {
  laptop: "a black Lenovo ThinkPad T480 laptop (about 2018), lid open, light scratches on the palm rest",
  "cracked-phone": "a smartphone with a badly cracked screen; the display still lights up",
  "swollen-battery-phone": "a smartphone whose back cover is bulging and lifting off from a swollen battery",
  "rice-cooker": "a small white rice cooker; the inner pot is scratched",
};

// ---------------------------------------------------------------------------
// One turn
// ---------------------------------------------------------------------------

export interface AiStepResult {
  state: ChatState;
  messages: ChatMessage[];
}

export async function aiStep(prev: ChatState, event: ChatEvent): Promise<AiStepResult> {
  const s: ChatState = event.type === "photo" ? initialChatState() : structuredClone(prev);
  s.mode = "ai";

  let userLine: string;
  if (event.type === "photo") {
    s.imageUrl = event.imageUrl;
    const sample = event.imageUrl ? null : SAMPLE_PHOTOS[event.fileName];
    userLine = event.imageUrl
      ? "[Here's a photo of my device.]"
      : sample
        ? `[Sample photo, no image attached. It shows ${sample}.]`
        : "[I sent a photo, but it couldn't be loaded, so there is no image. Don't guess: say the photo didn't come through and ask what the device is.]";
  } else {
    userLine = event.type === "reply" ? event.label : event.text;
  }
  s.transcript = [...s.transcript, { role: "user" as const, text: userLine }].slice(-MAX_TRANSCRIPT);

  // The photo turn gets more effort: identifying the device is the hard part.
  const reply = await callClaude(s, event.type === "photo" ? "high" : "low");
  const message = applyReply(s, reply);

  s.transcript = [...s.transcript, { role: "assistant" as const, text: transcriptText(message) }].slice(
    -MAX_TRANSCRIPT,
  );
  return { state: s, messages: [message] };
}

async function callClaude(s: ChatState, effort: "low" | "high"): Promise<AiReply> {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort, format: betaZodOutputFormat(AiReply) },
    system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
    messages: [
      ...(await toMessages(s)),
      { role: "system", content: `Current state: ${JSON.stringify(stateSummary(s))}` },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error("The AI declined to answer.");
  if (response.stop_reason === "max_tokens") throw new Error("The AI reply was cut off.");
  if (!response.parsed_output) throw new Error("The AI reply wasn't valid JSON.");
  return response.parsed_output;
}

/** The transcript as Claude messages, with the photo on the first user line. */
async function toMessages(s: ChatState): Promise<Anthropic.Beta.BetaMessageParam[]> {
  const image = s.imageUrl ? await imageBlock(s.imageUrl) : null;
  return s.transcript.map((line, i) => {
    if (i === 0 && line.role === "user" && image) {
      return { role: "user", content: [image, { type: "text", text: line.text }] };
    }
    return { role: line.role, content: line.text };
  });
}

type ImageMedia = "image/jpeg" | "image/png" | "image/webp" | "image/gif";
const IMAGE_TYPES = new Set<string>(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_IMAGE_BYTES = 3_500_000; // stays under the API's 5 MB limit once base64-encoded

// Downloaded photos, so later turns of the same chat don't fetch it again.
const imageCache = new Map<string, Anthropic.Beta.BetaImageBlockParam>();

/**
 * The photo as an image block. We download it ourselves and send the bytes:
 * when Claude fetches a URL itself the download can fail ("Unable to download
 * the file"), and the photo turn then falls back to the scripted chat. If our
 * download fails too, we still try the URL.
 */
async function imageBlock(url: string): Promise<Anthropic.Beta.BetaImageBlockParam | null> {
  const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(url);
  if (m) return { type: "image", source: { type: "base64", media_type: m[1] as ImageMedia, data: m[2] } };
  if (!/^https?:\/\//i.test(url)) return null;

  const cached = imageCache.get(url);
  if (cached) return cached;
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "RePair/1.0 (device re-use app)" },
      signal: AbortSignal.timeout(10_000),
    });
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!res.ok || !IMAGE_TYPES.has(type)) throw new Error(`HTTP ${res.status} ${type}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_IMAGE_BYTES) throw new Error(`photo too large (${bytes.length} bytes)`);
    const block: Anthropic.Beta.BetaImageBlockParam = {
      type: "image",
      source: { type: "base64", media_type: type as ImageMedia, data: bytes.toString("base64") },
    };
    if (imageCache.size >= 20) imageCache.delete(imageCache.keys().next().value!);
    imageCache.set(url, block);
    return block;
  } catch (err) {
    console.warn("Couldn't download the photo; sending its URL instead:", err);
    return { type: "image", source: { type: "url", url } };
  }
}

/** What the app knows so far, so the model doesn't have to re-derive it from the history. */
function stateSummary(s: ChatState) {
  return {
    stage: s.stage,
    category: s.category,
    title: s.title,
    hazard: s.hazard,
    answers: s.answers,
    condition_notes: s.conditionNotes,
    verdict: s.verdict,
    grade: s.grade,
    likely_fault: s.likelyFault,
    route: s.route,
    handover_place: s.handoverPlace,
    availability: s.availability,
    area_town: s.areaTown,
  };
}

function transcriptText(m: ChatMessage): string {
  const parts = [m.text];
  if (m.card) parts.push(`[Showed card: ${m.card.type}]`);
  if (m.replies?.length) parts.push(`[Buttons: ${m.replies.map((r) => r.label).join(" | ")}]`);
  return parts.join("\n");
}

// ---------------------------------------------------------------------------
// Merge the reply into the state and build the message
// ---------------------------------------------------------------------------

function applyReply(s: ChatState, r: AiReply): ChatMessage {
  const x = r.extracted;
  if (x.category) {
    s.category = x.category;
    s.title ??= CATEGORY_LABELS[x.category];
  }
  if (x.title) s.title = x.title.slice(0, 120);
  if (x.hazard) s.hazard = x.hazard === "none" ? null : x.hazard;
  if (x.answer) s.answers = { ...s.answers, [x.answer.question.slice(0, 100)]: x.answer.answer.slice(0, 200) };
  if (x.condition_notes) s.conditionNotes = x.condition_notes.slice(0, 300);
  if (x.verdict) s.verdict = x.verdict;
  if (x.grade) s.grade = x.grade;
  if (x.likely_fault) s.likelyFault = x.likely_fault;
  if (x.route) s.route = x.route;
  if (x.handover_place) {
    s.handoverPlace = x.handover_place.slice(0, 200);
    s.handoverTown = x.handover_town ?? findTownInText(x.handover_place)?.id ?? null;
  } else if (x.handover_town) {
    s.handoverTown = x.handover_town;
  }
  if (x.availability) s.availability = x.availability.slice(0, 100);
  if (x.area_town) s.areaTown = x.area_town;
  if (s.hazard) {
    s.verdict = "not_usable";
    s.grade = "D";
  }
  // Keep grade and verdict consistent (the model sometimes leaves the grade out):
  // fixable devices are listed as C if given away anyway, as in the demo flow.
  if (s.verdict === "not_usable") s.grade = "D";
  else if (s.verdict === "fixable" && (!s.grade || s.grade === "D")) s.grade = "C";
  else if (s.verdict === "usable" && (!s.grade || s.grade === "D")) s.grade = "C";

  s.stage = nextStage(s, r.stage);

  const replies: Reply[] = r.replies
    .map((label) => label.trim().slice(0, 60))
    .filter(Boolean)
    .slice(0, 6)
    .map((label) => ({ value: label, label }));
  s.pendingReplies = s.stage === "listing" ? [] : replies;

  return {
    id: crypto.randomUUID(),
    role: "assistant",
    text: r.message.trim(),
    card: buildCard(s, r.card, x.verdict_reason),
    replies: s.pendingReplies.length ? s.pendingReplies : undefined,
    expectsText: r.expects_text || undefined,
    placeholder: r.expects_text ? (r.text_placeholder ?? undefined) : undefined,
  };
}

/** Map the model's stage to the app's, holding back "listing_ready" until the listing has what it needs. */
function nextStage(s: ChatState, stage: AiReply["stage"]): Stage {
  if (stage !== "listing_ready") return stage;
  const canList = s.category && s.verdict && s.verdict !== "not_usable" && !s.hazard;
  if (!canList) return "verdict";
  if (!s.handoverPlace) return "location";
  if (!s.availability) return "availability";
  return "listing";
}

function buildCard(s: ChatState, type: AiReply["card"], reason: string | null): Card | null {
  const category = s.category;
  switch (type) {
    case "identify":
      return s.title ? { type: "identify", imageUrl: s.imageUrl, title: s.title } : null;
    case "safety": {
      if (!s.hazard) return null;
      const advice = SAFETY_ADVICE[s.hazard];
      return { type: "safety", title: advice.title, steps: advice.steps };
    }
    case "verdict":
      if (!s.verdict || !s.grade || !s.title) return null;
      return {
        type: "verdict",
        verdict: s.verdict,
        grade: s.grade,
        title: s.title,
        reason: reason?.slice(0, 300) ?? s.conditionNotes ?? "",
      };
    case "wipe_checklist": {
      const steps = category ? wipeSteps(category) : null;
      return steps ? { type: "wipe_checklist", title: `Wipe your ${noun(category!)}`, steps } : null;
    }
    case "repair":
      if (!category) return null;
      return repairCard(category, (s.likelyFault as Fault | null) ?? "general", s.areaTown ?? s.handoverTown);
    case "recycle":
      if (!category) return null;
      return recycleCard(category, s.hazard, s.areaTown ?? s.handoverTown);
    default:
      return null;
  }
}

function noun(category: Category): string {
  return CATEGORY_LABELS[category].toLowerCase();
}
