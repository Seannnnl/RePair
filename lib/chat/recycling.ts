// Singapore recycling routing (SPEC §6). The chat never invents recycling
// rules: it looks them up here. Checked against NEA's e-waste pages on
// 7 Dec 2026. If you change a rule, change SPEC §6 too.

import type { Category, MapAccepts, MapPointType } from "@/lib/contracts";
import type { Hazard } from "@/lib/chat/types";

export const NEA_EWASTE_URL =
  "https://www.nea.gov.sg/our-services/waste-management/3r-programmes-and-resources/e-waste-management/where-to-recycle-e-waste";

export interface RecyclingRoute {
  channel: string;
  note: string | null;
  steps: string[];
  accepts: MapAccepts | null; // null = no map layer (large appliances)
  types: MapPointType[];
  link: { href: string; label: string } | null;
}

const DATA_STEPS = [
  "Back up and wipe your data, and sign out of your accounts",
  "Remove SIM and memory cards",
  "Don't take it apart; drop it in whole",
];

const ICT: RecyclingRoute = {
  channel: "ALBA 3-in-1 e-waste bin",
  note:
    "It must fit through the 500 mm × 250 mm slot, and don't leave items outside the bin. Too big? Use an ALBA collection drive, the ALBA depot (20 Tuas Loop) or doorstep collection.",
  steps: DATA_STEPS,
  accepts: "ict",
  types: ["alba_bin"],
  link: null,
};

const LARGE_APPLIANCE: RecyclingRoute = {
  channel: "ALBA free doorstep collection for large household appliances",
  note:
    "Free since 1 Jan 2025 (weekend or express slots may cost extra). You can also use your town council's bulky item removal, or the retailer's take-back when you buy a new one.",
  steps: [
    "Unplug it and empty it (and defrost a fridge a day before)",
    "Book a collection slot",
    "Keep it whole: don't remove parts or gas pipes",
  ],
  accepts: null,
  types: [],
  link: { href: NEA_EWASTE_URL, label: "How to book (NEA)" },
};

const SMALL_APPLIANCE: RecyclingRoute = {
  channel: "A voluntary e-waste recycler's bin (e.g. Shell-Metalo, KGS, Virogreen / SG E-Waste Recycle)",
  note: "These aren't accepted in ALBA bins, but the voluntary recyclers take all e-waste.",
  steps: [
    "Unplug it and let it cool down",
    "Empty and clean it",
    "Don't take it apart; drop it in whole",
  ],
  accepts: "small_appliance",
  types: ["recycler"],
  link: null,
};

const ROUTES: Record<Category, RecyclingRoute> = {
  smartphone: ICT,
  laptop: ICT,
  tablet: ICT,
  desktop: ICT,
  monitor: ICT,
  printer: ICT,
  tv: {
    ...ICT,
    note:
      "Small TVs go in the ALBA 3-in-1 bin if they fit the 500 mm × 250 mm slot. Large TVs: book ALBA's free doorstep collection instead.",
    link: { href: NEA_EWASTE_URL, label: "Large TVs: doorstep collection (NEA)" },
  },
  fridge: LARGE_APPLIANCE,
  washing_machine: LARGE_APPLIANCE,
  air_con: LARGE_APPLIANCE,
  kitchen_appliance: SMALL_APPLIANCE,
  fan: SMALL_APPLIANCE,
  accessories: {
    ...SMALL_APPLIANCE,
    note: "Cables, chargers and adapters aren't on the ALBA 3-in-1 list, so use a voluntary recycler's bin.",
    steps: ["Bundle cables together", "Tape the ends of any loose batteries"],
  },
  other: {
    ...SMALL_APPLIANCE,
    note: "Not sure it fits ALBA's list? The voluntary recyclers take all e-waste.",
  },
};

const DAMAGED_BATTERY: RecyclingRoute = {
  channel: "An ALBA e-waste collection drive or the ALBA depot (20 Tuas Loop)",
  note: "Not a public bin: damaged batteries can catch fire.",
  steps: [
    "Don't charge, press or puncture it",
    "Tape over the battery terminals",
    "Seal it in a leak-proof bag",
  ],
  accepts: "damaged_battery",
  types: ["alba_bin"],
  link: { href: NEA_EWASTE_URL, label: "Where to recycle e-waste (NEA)" },
};

export function getRecyclingRoute(category: Category, hazard: Hazard | null): RecyclingRoute {
  if (hazard === "battery") return DAMAGED_BATTERY;
  return ROUTES[category];
}

export const SAFETY_ADVICE: Record<Hazard, { title: string; steps: string[] }> = {
  battery: {
    title: "Swollen battery: handle with care",
    steps: [
      "Stop using and charging it",
      "Don't press, bend or puncture it",
      "Keep it away from heat and anything flammable",
      "Tape the terminals and seal it in a leak-proof bag",
    ],
  },
  burn: {
    title: "Burn marks or a burning smell",
    steps: [
      "Unplug it and don't switch it on again",
      "Let it cool down somewhere away from anything flammable",
      "Don't try to repair it yourself",
    ],
  },
  leak: {
    title: "Leaking or exposed wires",
    steps: [
      "Unplug it and don't use it",
      "Don't touch any leaking fluid with bare hands",
      "Don't try to repair it yourself",
    ],
  },
};
