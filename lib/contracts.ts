// Shared values and types used across the chat, matching, messages and map.
// The database only accepts these values, so keep them in sync with the SQL
// files in supabase/sql/ and agree any change with the whole team.

// ---------------------------------------------------------------------------
// Device categories
// ---------------------------------------------------------------------------

export const CATEGORIES = [
  "smartphone",
  "laptop",
  "tablet",
  "desktop",
  "monitor",
  "printer",
  "tv",
  "fridge",
  "washing_machine",
  "air_con",
  "kitchen_appliance",
  "fan",
  "accessories",
  "other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_LABELS: Record<Category, string> = {
  smartphone: "Smartphone",
  laptop: "Laptop",
  tablet: "Tablet",
  desktop: "Desktop",
  monitor: "Monitor",
  printer: "Printer",
  tv: "TV",
  fridge: "Fridge",
  washing_machine: "Washing machine",
  air_con: "Air-con",
  kitchen_appliance: "Kitchen appliance",
  fan: "Fan",
  accessories: "Accessories",
  other: "Other",
};

// Bulky items: the listing gets "Needs transport" and only matches requests
// that ticked "I can arrange transport".
// Decided in code from the category, not by the AI.
export const BULKY_CATEGORIES: readonly Category[] = [
  "fridge",
  "washing_machine",
  "tv",
  "air_con",
  "desktop",
];
export const isBulky = (category: Category): boolean =>
  BULKY_CATEGORIES.includes(category);

// ---------------------------------------------------------------------------
// What the request is for, and its bonus in the matching score
// ---------------------------------------------------------------------------

export const NEED_TYPES = [
  "school_work_job",
  "staying_in_touch",
  "health_accessibility",
  "other",
] as const;
export type NeedType = (typeof NEED_TYPES)[number];

export const NEED_TYPE_LABELS: Record<NeedType, string> = {
  school_work_job: "School / work / job search",
  staying_in_touch: "Staying in touch",
  health_accessibility: "Health or accessibility",
  other: "Other",
};

export const NEED_BONUS: Record<NeedType, number> = {
  school_work_job: 3,
  staying_in_touch: 2,
  health_accessibility: 3,
  other: 0,
};

// ---------------------------------------------------------------------------
// Condition: the device grade vs the request's minimum condition
// ---------------------------------------------------------------------------

export type Verdict = "usable" | "fixable" | "not_usable";
export type Grade = "A" | "B" | "C" | "D"; // A–C usable, D not usable
export type UsableGrade = Exclude<Grade, "D">;

export const MIN_CONDITIONS = ["any", "good", "like_new"] as const;
export type MinCondition = (typeof MIN_CONDITIONS)[number];

// Which device grades each "minimum condition" accepts.
export const GRADES_ACCEPTED: Record<MinCondition, readonly UsableGrade[]> = {
  any: ["A", "B", "C"],
  good: ["A", "B"],
  like_new: ["A"],
};

// ---------------------------------------------------------------------------
// New listing: passed to createListingAndMatch() when the chat reaches "listing_ready".
// ---------------------------------------------------------------------------

export interface NewListingInput {
  assessmentId: string | null; // null only for test listings (dev route)
  giverId: string;
  title: string; // e.g. "Lenovo ThinkPad T480 (~2018)"
  description: string; // 1–2 lines from the condition answers
  category: Category;
  grade: UsableGrade;
  imageUrl: string;
  handoverPlace: string; // exactly as the giver typed it, e.g. "Tampines MRT exit A"
  handoverTown: string | null; // town id from lib/towns.ts; null if unknown
  availability: string; // e.g. "Weekday evenings"
}
// needsTransport is NOT passed in: B sets it with isBulky(category).

// ---------------------------------------------------------------------------
// What createListingAndMatch() returns. The chat shows it as the MatchCard
// (card_payload = this object).
// ---------------------------------------------------------------------------

export type MatchResult =
  | {
      status: "matched";
      listingId: string;
      matchId: string;
      needsTransport: boolean;
      requester: {
        name: string; // "Aisha"
        areaName: string; // "Bedok"
        needType: NeedType;
        purpose: string; // "for my kid's home-based learning"
        referredBy: string | null; // "Bedok Family Service Centre" → shows "Referred"
      };
    }
  | {
      status: "waiting";
      listingId: string;
      needsTransport: boolean;
    };

export const conversationUrl = (matchId: string): string => `/messages/${matchId}`;

// ---------------------------------------------------------------------------
// Statuses for listings, requests and matches
// ---------------------------------------------------------------------------

export type ListingStatus = "waiting" | "matched" | "handed_over";
export type RequestStatus = "open" | "matched" | "received";
export type MatchStatus = "matched" | "handed_over" | "received" | "completed";
// messages.sender_id = null means a system message.

// ---------------------------------------------------------------------------
// Map links from the chat
// ---------------------------------------------------------------------------

export type MapPointType = "alba_bin" | "recycler" | "repair_shop";

// What a recycling point takes. One value per kind of drop-off point
// that has a map layer. Large appliances have no map layer (show a link instead).
export const MAP_ACCEPTS = [
  "ict", // phones, tablets, laptops, computers, printers, routers, power banks, small TVs, monitors → ALBA 3-in-1
  "battery", // household batteries → ALBA 3-in-1, Battery & Bulb, Battery-only
  "lamp", // bulbs and lamps (not long tubes) → ALBA 3-in-1, Battery & Bulb
  "small_appliance", // kitchen/home appliances, consoles, audio, power supplies, cables, chargers, toys → other recyclers
  "damaged_battery", // swollen/leaking batteries → ALBA collection drives or depot only
] as const;
export type MapAccepts = (typeof MAP_ACCEPTS)[number];

export interface MapLinkParams {
  types?: MapPointType[];
  accepts?: MapAccepts;
  lat?: number;
  lng?: number;
}

// Build the /map link. Example: mapUrl({ accepts: "small_appliance", lat: 1.35, lng: 103.94 })
// → "/map?accepts=small_appliance&lat=1.35000&lng=103.94000"
export function mapUrl({ types, accepts, lat, lng }: MapLinkParams): string {
  const query = new URLSearchParams();
  if (types && types.length > 0) query.set("types", types.join(","));
  if (accepts) query.set("accepts", accepts);
  if (lat != null && lng != null) {
    query.set("lat", lat.toFixed(5));
    query.set("lng", lng.toFixed(5));
  }
  const qs = query.toString();
  return qs ? `/map?${qs}` : "/map";
}

// A map point, as C's getNearestPoints() returns it to A for the
// RecycleCard ("nearest point") and RepairCard ("nearest 2–3 repair shops").
export interface MapPoint {
  id: string;
  type: MapPointType;
  subtype: string | null; // e.g. "3-in-1", "battery_bulb", "battery_only"
  name: string;
  address: string;
  lat: number;
  lng: number;
  accepts: string[]; // MapAccepts values for bins/recyclers; Category values for repair shops
  url: string | null;
  distanceKm?: number; // set when a lat/lng was given
}