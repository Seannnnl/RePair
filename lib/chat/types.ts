// Types shared by the chat screen (client) and the chat API (server).
// The chat keeps its state in the browser and sends it with every turn, so
// the hard-coded demo flow and the real AI (task A5) can share one shape.

import type { Category, Grade, MatchResult, Verdict } from "@/lib/contracts";

export type Stage =
  | "start" // nothing yet: waiting for a photo
  | "identify" // "Looks like X. Right?"
  | "pick_category" // "No, it's…" → pick a category
  | "safety" // any hazards? (only when the device was picked by hand)
  | "questions" // condition questions, one at a time
  | "verdict" // usable / fixable / not usable
  | "wipe" // data-wipe checklist
  | "location" // where to hand it over
  | "availability" // when the giver is free
  | "listing" // listing_ready: create the listing and match (retry on error)
  | "area" // which area the user is in (repair / recycle routes)
  | "done";

export interface Reply {
  value: string;
  label: string;
}

/** A repair shop or Repair Kopitiam venue near the user, for the RepairCard. */
export interface NearbyShop {
  name: string;
  address: string;
  kind: "shop" | "repair_kopitiam";
  distanceKm: number | null;
  directionsHref: string;
  url: string | null;
}

export type Card =
  | { type: "identify"; imageUrl: string | null; title: string }
  | { type: "safety"; title: string; steps: string[] }
  | { type: "verdict"; verdict: Verdict; grade: Grade; title: string; reason: string }
  | { type: "wipe_checklist"; title: string; steps: string[] }
  | { type: "match"; title: string; result: MatchResult }
  | {
      type: "repair";
      fault: string;
      minSgd: number;
      maxSgd: number;
      worthIt: string;
      mapHref: string;
      areaName: string | null;
      shops?: NearbyShop[]; // nearest 2–3 places that fix this category; added by the API route
    }
  | {
      type: "recycle";
      channel: string;
      note: string | null;
      steps: string[];
      mapHref: string | null; // null = no map layer (large appliances)
      link: { href: string; label: string } | null;
      areaName: string | null;
    };

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  imageUrl?: string | null;
  card?: Card | null;
  replies?: Reply[]; // answer buttons (only the latest message's are active)
  expectsText?: boolean; // the assistant wants a typed answer
  placeholder?: string; // hint for the text box when expectsText
}

export type Route = "give" | "repair" | "recycle";
export type Hazard = "battery" | "burn" | "leak";

/** One line of the chat as the AI sees it (the history sent with each turn). */
export interface TranscriptLine {
  role: "user" | "assistant";
  text: string;
}

export interface ChatState {
  mode: "ai" | "demo"; // "ai" = Claude replies (ai-flow.ts); "demo" = the fixed flow (demo-flow.ts)
  transcript: TranscriptLine[]; // AI mode only: the chat so far, for the model's history
  conditionNotes: string | null; // AI mode: 1-line condition summary (listing description)
  areaTown: string | null; // town id the user gave for repair / recycle routes
  assessmentId: string | null;
  stage: Stage;
  category: Category | null;
  title: string | null; // "Lenovo ThinkPad T480 (~2018)"
  imageUrl: string | null;
  identifiedByPhoto: boolean; // false = the user picked the category by hand
  hazard: Hazard | null;
  answers: Record<string, string>;
  questionIndex: number;
  verdict: Verdict | null;
  grade: Grade | null;
  likelyFault: string | null; // repair-table key, e.g. "screen"
  route: Route | null;
  handoverPlace: string | null;
  handoverTown: string | null;
  availability: string | null;
  pendingReplies: Reply[]; // the buttons on offer, so typed answers can match them
}

export type ChatEvent =
  | { type: "photo"; imageUrl: string | null; fileName: string }
  | { type: "reply"; value: string; label: string }
  | { type: "text"; text: string };

export function initialChatState(): ChatState {
  return {
    mode: "demo",
    transcript: [],
    conditionNotes: null,
    areaTown: null,
    assessmentId: null,
    stage: "start",
    category: null,
    title: null,
    imageUrl: null,
    identifiedByPhoto: false,
    hazard: null,
    answers: {},
    questionIndex: 0,
    verdict: null,
    grade: null,
    likelyFault: null,
    route: null,
    handoverPlace: null,
    handoverTown: null,
    availability: null,
    pendingReplies: [],
  };
}

/** What POST /api/chat returns. */
export interface ChatResponse {
  messages: ChatMessage[];
  state: ChatState;
}
