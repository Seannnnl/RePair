// Hard-coded chat flow (task A2): the stages in SPEC §5.1 with fixed replies,
// so the demo works with no AI. The real AI (task A5) will replace step(),
// returning the same ChatMessage / ChatState shapes.
//
// step() is a pure function: (state, what the user did) → (new state, replies).
// It never touches the database. When it sets stage = "listing", the API route
// creates the listing and runs matching.

import {
  CATEGORIES,
  CATEGORY_LABELS,
  isBulky,
  mapUrl,
  type Category,
  type Grade,
} from "@/lib/contracts";
import { getRecyclingRoute, SAFETY_ADVICE } from "@/lib/chat/recycling";
import { FAULT_LABELS, getRepairPrice, worthRepairing, type Fault } from "@/lib/chat/repair-prices";
import {
  type Card,
  type ChatEvent,
  type ChatMessage,
  type ChatState,
  type Hazard,
  type Reply,
  initialChatState,
} from "@/lib/chat/types";
import { findTownInText, getTown } from "@/lib/towns";

// ---------------------------------------------------------------------------
// Demo photos. Until the real AI is in, the device is "recognised" from the
// photo's file name (e.g. laptop.jpg). Name the demo photos to match, or edit
// these to match the photos Person D takes. Order matters: first match wins.
// ---------------------------------------------------------------------------

interface DemoDevice {
  keywords: string[];
  category: Category;
  title: string;
  hazard?: Hazard;
}

export const DEMO_DEVICES: DemoDevice[] = [
  { keywords: ["swollen", "bloated"], category: "smartphone", title: "Smartphone", hazard: "battery" },
  { keywords: ["laptop", "thinkpad", "notebook"], category: "laptop", title: "Lenovo ThinkPad T480 (~2018)" },
  { keywords: ["rice", "cooker"], category: "kitchen_appliance", title: "Rice cooker" },
  { keywords: ["crack", "phone", "iphone", "samsung", "android"], category: "smartphone", title: "Smartphone" },
  { keywords: ["tablet", "ipad"], category: "tablet", title: "Tablet" },
];

function recognise(fileName: string): DemoDevice | null {
  const name = fileName.toLowerCase();
  return DEMO_DEVICES.find((d) => d.keywords.some((k) => name.includes(k))) ?? null;
}

// ---------------------------------------------------------------------------
// Condition questions
// ---------------------------------------------------------------------------

interface Question {
  id: string;
  text: string;
  options: Reply[];
}

const Q_POWER: Question = {
  id: "power",
  text: "Does it turn on and work?",
  options: [
    { value: "yes", label: "Yes, works fine" },
    { value: "issues", label: "Yes, but with problems" },
    { value: "no", label: "No, it's dead" },
  ],
};
const Q_SCREEN: Question = {
  id: "screen",
  text: "How's the screen?",
  options: [
    { value: "perfect", label: "Like new" },
    { value: "scratches", label: "Light scratches" },
    { value: "cracked", label: "Cracked" },
    { value: "dead", label: "Not working" },
  ],
};
const Q_BATTERY: Question = {
  id: "battery",
  text: "How's the battery?",
  options: [
    { value: "good", label: "Holds charge well" },
    { value: "drains", label: "Drains fast" },
    { value: "dead", label: "Won't hold a charge" },
    { value: "unsure", label: "Not sure" },
  ],
};
const Q_CHARGER: Question = {
  id: "charger",
  text: "Is the charger included?",
  options: [
    { value: "yes", label: "Yes" },
    { value: "no", label: "No" },
  ],
};
const Q_BODY: Question = {
  id: "body",
  text: "Any damage to it?",
  options: [
    { value: "none", label: "Looks fine" },
    { value: "cosmetic", label: "Scratches or dents" },
    { value: "broken", label: "Broken or missing parts" },
  ],
};

const Q_SAFETY: Reply[] = [
  { value: "none", label: "None of these" },
  { value: "battery", label: "Swollen battery" },
  { value: "burn", label: "Burn marks or smell" },
  { value: "leak", label: "Leaking or exposed wires" },
];

function questionsFor(category: Category): Question[] {
  switch (category) {
    case "smartphone":
    case "tablet":
    case "laptop":
      return [Q_POWER, Q_BATTERY, Q_SCREEN, Q_CHARGER];
    case "monitor":
    case "tv":
      return [Q_POWER, Q_SCREEN, Q_BODY];
    default:
      return [Q_POWER, Q_BODY];
  }
}

// ---------------------------------------------------------------------------
// Verdict
// ---------------------------------------------------------------------------

function decideVerdict(s: ChatState): void {
  const a = s.answers;

  if (a.power === "no" || a.body === "broken") {
    s.verdict = "not_usable";
    s.grade = "D";
    s.likelyFault = null;
    return;
  }

  let fault: Fault | null = null;
  if (a.screen === "cracked" || a.screen === "dead") fault = "screen";
  else if (a.battery === "drains" || a.battery === "dead") fault = "battery";
  else if (a.power === "issues") fault = "general";

  if (fault) {
    s.verdict = "fixable";
    s.grade = "C"; // used if they give it away anyway
    s.likelyFault = fault;
    return;
  }

  let minus = 0;
  if (a.screen === "scratches") minus++;
  if (a.battery === "unsure") minus++;
  if (a.charger === "no") minus++;
  if (a.body === "cosmetic") minus++;
  s.verdict = "usable";
  s.grade = (minus === 0 ? "A" : minus <= 2 ? "B" : "C") as Grade;
  s.likelyFault = null;
}

function verdictReason(s: ChatState): string {
  const a = s.answers;
  if (s.hazard) return SAFETY_ADVICE[s.hazard].title + ".";
  if (s.verdict === "not_usable") {
    return a.power === "no" ? "It doesn't turn on any more." : "It has broken or missing parts.";
  }
  if (s.verdict === "fixable") {
    return `Likely needs: ${FAULT_LABELS[s.likelyFault as Fault].toLowerCase()}.`;
  }
  return describeCondition(s);
}

/** "Turns on and works, battery OK, light scratches, charger included" (also the listing description). */
export function describeCondition(s: ChatState): string {
  const a = s.answers;
  const parts: string[] = [];
  if (a.power === "yes") parts.push("Turns on and works");
  if (a.power === "issues") parts.push("Turns on, with problems");
  if (a.battery === "good") parts.push("battery OK");
  if (a.battery === "unsure") parts.push("battery not checked");
  if (a.battery === "drains") parts.push("battery drains fast");
  if (a.screen === "perfect") parts.push("screen like new");
  if (a.screen === "scratches") parts.push("light scratches");
  if (a.screen === "cracked") parts.push("cracked screen");
  if (a.body === "none") parts.push("no damage");
  if (a.body === "cosmetic") parts.push("scratches or dents");
  if (a.charger === "yes") parts.push("charger included");
  if (a.charger === "no") parts.push("no charger");
  const text = parts.join(", ");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "Condition checked in the RePair chat";
}

// ---------------------------------------------------------------------------
// Data wipe
// ---------------------------------------------------------------------------

export function wipeSteps(category: Category): string[] | null {
  switch (category) {
    case "smartphone":
    case "tablet":
      return [
        "Back up your photos, chats and contacts",
        "Sign out of your Apple ID or Google account (this turns off the activation lock)",
        "Remove your SIM and memory cards",
        "Factory reset: iPhone/iPad: Settings → General → Transfer or Reset → Erase All Content and Settings. Android: Settings → System → Reset options → Erase all data",
      ];
    case "laptop":
    case "desktop":
      return [
        "Back up your files",
        "Sign out of your browsers, cloud storage and Microsoft/Apple account",
        "Windows: Settings → System → Recovery → Reset this PC → Remove everything. Mac: System Settings → General → Transfer or Reset → Erase All Content and Settings",
        "Check it starts up to a fresh setup screen",
      ];
    case "tv":
    case "printer":
    case "monitor":
      return [
        "Sign out of any streaming apps and accounts",
        "Factory reset it from the settings menu (this clears saved Wi-Fi passwords)",
      ];
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const newId = () => crypto.randomUUID();

function say(text: string, extra: Partial<ChatMessage> = {}): ChatMessage {
  return { id: newId(), role: "assistant", text, ...extra };
}

function ask(s: ChatState, text: string, replies: Reply[], extra: Partial<ChatMessage> = {}): ChatMessage {
  s.pendingReplies = replies;
  return say(text, { replies, ...extra });
}

function askText(s: ChatState, text: string, placeholder: string, replies: Reply[] = []): ChatMessage {
  s.pendingReplies = replies;
  return say(text, { expectsText: true, placeholder, replies: replies.length ? replies : undefined });
}

/** "laptop", "smartphone": the category in a sentence. */
function noun(s: ChatState): string {
  return s.category ? CATEGORY_LABELS[s.category].toLowerCase() : "device";
}

/** A device title inside a sentence: model names (with a number) keep their capitals, "Rice cooker" doesn't. */
function inSentence(title: string): string {
  return /\d/.test(title) ? title : title.toLowerCase();
}

const PLURALS: Partial<Record<Category, string>> = {
  kitchen_appliance: "Kitchen appliances",
  fan: "Fans",
  accessories: "Cables and chargers",
  other: "Items like this",
};

/** Turn a typed answer into one of the buttons on offer, if it clearly matches. */
function matchTyped(text: string, replies: Reply[]): Reply | null {
  const t = text.trim().toLowerCase();
  if (!t) return null;
  return (
    replies.find((r) => r.label.toLowerCase() === t || r.value.toLowerCase() === t) ??
    replies.find((r) => r.label.toLowerCase().startsWith(t) || t.startsWith(r.label.toLowerCase())) ??
    null
  );
}

const ROUTE_REPLIES: Record<string, Reply> = {
  give: { value: "give", label: "Give it away" },
  give_anyway: { value: "give", label: "Give it away anyway" },
  repair: { value: "repair", label: "Repair it" },
  recycle: { value: "recycle", label: "Recycle it" },
};

const AREA_REPLIES: Reply[] = [{ value: "skip", label: "Skip" }];

const AVAILABILITY_REPLIES: Reply[] = [
  { value: "Weekday evenings", label: "Weekday evenings" },
  { value: "Weekends", label: "Weekends" },
  { value: "Weekday daytime", label: "Weekday daytime" },
  { value: "Flexible", label: "I'm flexible" },
];

// ---------------------------------------------------------------------------
// The flow
// ---------------------------------------------------------------------------

export interface StepResult {
  state: ChatState;
  messages: ChatMessage[];
}

export function step(prev: ChatState, event: ChatEvent): StepResult {
  // A new photo always starts a new device.
  if (event.type === "photo") return onPhoto(event.imageUrl, event.fileName);

  const s: ChatState = structuredClone(prev);
  const out: ChatMessage[] = [];

  // Work out which button the user meant (typed text can match a button too).
  let value: string | null = null;
  let text: string | null = null;
  if (event.type === "reply") {
    value = event.value;
  } else {
    text = event.text.trim();
    value = matchTyped(text, s.pendingReplies)?.value ?? null;
  }

  switch (s.stage) {
    case "start":
      out.push(
        say("Send me a photo of your device to get started. Tap 📷 below, or try one of the samples."),
      );
      break;

    case "identify":
      if (value === "yes") {
        if (s.hazard) startHazard(s, out);
        else startQuestions(s, out);
      } else if (value === "no") {
        askCategory(s, out, "No problem. What is it?");
      } else {
        out.push(ask(s, `Is it a ${inSentence(s.title!)}?`, s.pendingReplies));
      }
      break;

    case "pick_category": {
      const picked =
        (value && (CATEGORIES as readonly string[]).includes(value) ? (value as Category) : null) ??
        (text ? guessCategory(text) : null);
      if (!picked) {
        askCategory(s, out, "Sorry, I didn't catch that. Which of these is closest?");
        break;
      }
      s.category = picked;
      s.title = CATEGORY_LABELS[picked];
      s.identifiedByPhoto = false;
      s.hazard = null; // a hazard guessed from the photo no longer applies; the safety question asks again
      out.push(
        ask(
          s,
          `Got it, a ${CATEGORY_LABELS[picked].toLowerCase()}. First, a safety check: do you see any of these?`,
          Q_SAFETY,
        ),
      );
      s.stage = "safety";
      break;
    }

    case "safety":
      if (value === "battery" || value === "burn" || value === "leak") {
        s.hazard = value;
        startHazard(s, out);
      } else if (value === "none") {
        startQuestions(s, out);
      } else {
        out.push(ask(s, "Please tap one of the options so I can check it's safe.", Q_SAFETY));
      }
      break;

    case "questions": {
      const questions = questionsFor(s.category!);
      const q = questions[s.questionIndex];
      if (!value || !q.options.some((o) => o.value === value)) {
        out.push(ask(s, `Sorry, I didn't catch that. ${q.text}`, q.options));
        break;
      }
      s.answers[q.id] = value;
      s.questionIndex++;
      const stopEarly = (q.id === "power" && value === "no") || (q.id === "body" && value === "broken");
      if (!stopEarly && s.questionIndex < questions.length) {
        const next = questions[s.questionIndex];
        out.push(ask(s, next.text, next.options));
      } else {
        decideVerdict(s);
        showVerdict(s, out);
      }
      break;
    }

    case "verdict":
    case "done":
      if (value === "give" || value === "repair" || value === "recycle") {
        chooseRoute(s, out, value);
      } else if (s.stage === "done") {
        out.push(say("Want to check another device? Tap **New chat** or send a new photo."));
      } else {
        out.push(ask(s, "What would you like to do with it?", s.pendingReplies));
      }
      break;

    case "wipe":
      if (value === "done") {
        askLocation(s, out);
      } else {
        out.push(ask(s, "Tap **Done** once you've wiped it.", [{ value: "done", label: "Done, it's wiped" }]));
      }
      break;

    case "location":
      if (!text) {
        askLocation(s, out);
        break;
      }
      s.handoverPlace = text;
      s.handoverTown = findTownInText(text)?.id ?? null;
      s.stage = "availability";
      out.push(askText(s, "When are you usually free?", "e.g. Weekday evenings", AVAILABILITY_REPLIES));
      break;

    case "availability": {
      const availability = value ?? text;
      if (!availability) {
        out.push(askText(s, "When are you usually free?", "e.g. Weekday evenings", AVAILABILITY_REPLIES));
        break;
      }
      s.availability = availability;
      s.stage = "listing"; // listing_ready: the API route creates the listing and matches
      s.pendingReplies = [];
      break;
    }

    case "listing":
      // Only reached when creating the listing failed and the user taps Try again.
      s.pendingReplies = [];
      break;

    case "area": {
      const town = text && value !== "skip" ? findTownInText(text) : null;
      if (text && value !== "skip" && !town) {
        out.push(
          askText(
            s,
            "I couldn't find that town. Try a town name like Tampines or Jurong West, or tap Skip.",
            "e.g. Tampines",
            AREA_REPLIES,
          ),
        );
        break;
      }
      s.areaTown = town?.id ?? null; // the API route uses it to find the nearest shops
      finishRoute(s, out, s.areaTown);
      break;
    }
  }

  return { state: s, messages: out };
}

// ---------------------------------------------------------------------------
// Stage helpers
// ---------------------------------------------------------------------------

function onPhoto(imageUrl: string | null, fileName: string): StepResult {
  const s = initialChatState();
  s.imageUrl = imageUrl;
  const out: ChatMessage[] = [];
  const device = recognise(fileName);

  if (!device) {
    askCategory(s, out, "Thanks! I can't tell what this is from the photo. What kind of device is it?");
    return { state: s, messages: out };
  }

  s.category = device.category;
  s.title = device.title;
  s.hazard = device.hazard ?? null;
  s.identifiedByPhoto = true;
  s.stage = "identify";
  const name = inSentence(device.title);
  const looksLike =
    device.hazard === "battery"
      ? `Looks like a **${name}**, and the battery looks swollen. Right?`
      : `Looks like a **${name}**. Right?`;
  out.push(
    ask(
      s,
      looksLike,
      [
        { value: "yes", label: "Yes" },
        { value: "no", label: "No, it's something else" },
      ],
      { card: { type: "identify", imageUrl, title: device.title } },
    ),
  );
  return { state: s, messages: out };
}

function askCategory(s: ChatState, out: ChatMessage[], text: string): void {
  s.stage = "pick_category";
  out.push(
    ask(
      s,
      text,
      CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] })),
    ),
  );
}

function guessCategory(text: string): Category | null {
  const t = text.toLowerCase();
  const synonyms: [string, Category][] = [
    ["phone", "smartphone"],
    ["iphone", "smartphone"],
    ["ipad", "tablet"],
    ["macbook", "laptop"],
    ["notebook", "laptop"],
    ["computer", "desktop"],
    ["pc", "desktop"],
    ["television", "tv"],
    ["washer", "washing_machine"],
    ["aircon", "air_con"],
    ["air con", "air_con"],
    ["cooker", "kitchen_appliance"],
    ["kettle", "kitchen_appliance"],
    ["microwave", "kitchen_appliance"],
    ["charger", "accessories"],
    ["cable", "accessories"],
  ];
  for (const c of CATEGORIES) {
    if (t.includes(CATEGORY_LABELS[c].toLowerCase())) return c;
  }
  return synonyms.find(([word]) => t.includes(word))?.[1] ?? null;
}

function startQuestions(s: ChatState, out: ChatMessage[]): void {
  s.stage = "questions";
  s.questionIndex = 0;
  const q = questionsFor(s.category!)[0];
  out.push(ask(s, `Great. A few quick questions. ${q.text}`, q.options));
}

function startHazard(s: ChatState, out: ChatMessage[]): void {
  const advice = SAFETY_ADVICE[s.hazard!];
  s.verdict = "not_usable";
  s.grade = "D";
  s.route = "recycle";
  out.push(
    say("⚠️ Safety first. This device isn't safe to use or give away.", {
      card: { type: "safety", title: advice.title, steps: advice.steps },
    }),
  );
  if (getRecyclingRoute(s.category!, s.hazard).accepts) askArea(s, out, "drop-off point");
  else finishRoute(s, out, null);
}

function showVerdict(s: ChatState, out: ChatMessage[]): void {
  s.stage = "verdict";
  const card = {
    type: "verdict" as const,
    verdict: s.verdict!,
    grade: s.grade!,
    title: s.title!,
    reason: verdictReason(s),
  };
  if (s.verdict === "usable") {
    out.push(
      ask(s, `Good news: it's usable (Grade ${s.grade}). Want to give it to someone who needs it?`, [
        ROUTE_REPLIES.give,
        ROUTE_REPLIES.recycle,
      ], { card }),
    );
  } else if (s.verdict === "fixable") {
    out.push(
      ask(s, `It still works, but it has a fixable problem. ${FAULT_LABELS[s.likelyFault as Fault]} should sort it out.`, [
        ROUTE_REPLIES.repair,
        ROUTE_REPLIES.give_anyway,
        ROUTE_REPLIES.recycle,
      ], { card }),
    );
  } else {
    out.push(
      ask(s, "This one isn't usable any more, so let's recycle it the right way.", [ROUTE_REPLIES.recycle], {
        card,
      }),
    );
  }
}

function chooseRoute(s: ChatState, out: ChatMessage[], route: "give" | "repair" | "recycle"): void {
  s.route = route;
  if (route === "give") {
    if (s.verdict === "not_usable") {
      out.push(ask(s, "Sorry, this one can't be given away, but it can be recycled.", [ROUTE_REPLIES.recycle]));
      return;
    }
    const steps = wipeSteps(s.category!);
    if (steps) {
      s.stage = "wipe";
      out.push(
        ask(s, "Lovely! Before anyone else gets it, let's wipe your data.", [{ value: "done", label: "Done, it's wiped" }], {
          card: { type: "wipe_checklist", title: `Wipe your ${noun(s)}`, steps },
        }),
      );
    } else {
      askLocation(s, out);
    }
    return;
  }
  if (route === "recycle" && !getRecyclingRoute(s.category!, s.hazard).accepts) {
    finishRoute(s, out, null);
    return;
  }
  askArea(s, out, route === "repair" ? "repair shops" : "drop-off point");
}

function askLocation(s: ChatState, out: ChatMessage[]): void {
  s.stage = "location";
  const transport = isBulky(s.category!)
    ? " Since it's bulky, the receiver will arrange transport."
    : "";
  out.push(
    askText(
      s,
      `Where do you want to hand it over? A public spot like an MRT exit works best.${transport}`,
      "e.g. Tampines MRT exit A",
    ),
  );
}

function askArea(s: ChatState, out: ChatMessage[], what: string): void {
  s.stage = "area";
  out.push(askText(s, `Which area are you in? I'll find the nearest ${what}.`, "e.g. Tampines", AREA_REPLIES));
}

// ---------------------------------------------------------------------------
// Cards built from the lookup tables. Shared with the AI flow (ai-flow.ts),
// so the AI never makes up prices or recycling rules.
// ---------------------------------------------------------------------------

function near(townId: string | null) {
  const town = getTown(townId);
  return { town, where: town ? { lat: town.lat, lng: town.lng } : {} };
}

export function repairCard(category: Category, fault: Fault, townId: string | null): Extract<Card, { type: "repair" }> {
  const { town, where } = near(townId);
  return {
    type: "repair",
    fault: FAULT_LABELS[fault],
    ...getRepairPrice(category, fault),
    worthIt: worthRepairing(category, fault),
    mapHref: mapUrl({ types: ["repair_shop"], ...where }),
    areaName: town?.name ?? null,
  };
}

export function recycleCard(category: Category, hazard: Hazard | null, townId: string | null): Extract<Card, { type: "recycle" }> {
  const { town, where } = near(townId);
  const route = getRecyclingRoute(category, hazard);
  return {
    type: "recycle",
    channel: route.channel,
    note: route.note,
    steps: route.steps,
    mapHref: route.accepts ? mapUrl({ types: route.types, accepts: route.accepts, ...where }) : null,
    link: route.link,
    areaName: town?.name ?? null,
  };
}

function finishRoute(s: ChatState, out: ChatMessage[], townId: string | null): void {
  s.stage = "done";

  if (s.route === "repair") {
    const fault = (s.likelyFault as Fault) ?? "general";
    const card = repairCard(s.category!, fault, townId);
    out.push(
      ask(
        s,
        `${FAULT_LABELS[fault]} is typically S$${card.minSgd}–${card.maxSgd}.`,
        [ROUTE_REPLIES.give_anyway, ROUTE_REPLIES.recycle],
        { card },
      ),
    );
    return;
  }

  // Recycle
  const route = getRecyclingRoute(s.category!, s.hazard);
  const items =
    s.identifiedByPhoto && s.title !== CATEGORY_LABELS[s.category!]
      ? `${s.title}s`
      : (PLURALS[s.category!] ?? `${CATEGORY_LABELS[s.category!]}s`);
  let text: string;
  if (s.hazard === "battery") {
    text = "Damaged batteries must **not** go in a public bin. Here's where to take it:";
  } else if (route.accepts === "small_appliance") {
    text = `${items} **aren't accepted in ALBA bins**. Use a general e-waste recycler's bin instead:`;
  } else if (!route.accepts) {
    text = "Large appliances go through doorstep collection, not a bin:";
  } else {
    text = "This goes in an **ALBA 3-in-1 e-waste bin**:";
  }
  s.pendingReplies = [];
  out.push(say(text, { card: recycleCard(s.category!, s.hazard, townId) }));
}
