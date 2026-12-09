// Typical repair costs in Singapore for the RepairCard (task A7 / B7).
// ESTIMATES until Person D's real shop quotes go into the repair_prices table:
// the card labels them as estimates. Keep the keys in sync with demo-flow.ts.

import type { Category } from "@/lib/contracts";

export type Fault = "screen" | "battery" | "general";

export const FAULT_LABELS: Record<Fault, string> = {
  screen: "Screen replacement",
  battery: "Battery replacement",
  general: "Diagnosis and repair",
};

type Group = "phone" | "tablet" | "computer" | "appliance";

const GROUP: Record<Category, Group> = {
  smartphone: "phone",
  tablet: "tablet",
  laptop: "computer",
  desktop: "computer",
  monitor: "computer",
  printer: "computer",
  tv: "appliance",
  fridge: "appliance",
  washing_machine: "appliance",
  air_con: "appliance",
  kitchen_appliance: "appliance",
  fan: "appliance",
  accessories: "appliance",
  other: "appliance",
};

const PRICES: Record<Group, Partial<Record<Fault, [number, number]>>> = {
  phone: { screen: [80, 350], battery: [50, 120], general: [30, 150] },
  tablet: { screen: [120, 350], battery: [80, 180], general: [40, 180] },
  computer: { screen: [150, 400], battery: [100, 220], general: [50, 250] },
  appliance: { screen: [150, 400], general: [30, 150] },
};

export function getRepairPrice(category: Category, fault: Fault): { minSgd: number; maxSgd: number } {
  const range = PRICES[GROUP[category]][fault] ?? PRICES[GROUP[category]].general ?? [30, 150];
  return { minSgd: range[0], maxSgd: range[1] };
}

export function worthRepairing(category: Category, fault: Fault): string {
  const group = GROUP[category];
  if (group === "appliance") {
    return "Small appliances are often fixed free at a Repair Kopitiam session (you pay for parts).";
  }
  if (fault === "battery") {
    return "Usually worth it: a new battery is cheap compared with a new device.";
  }
  return "Usually worth it if the device is under about 5 years old; for older ones, compare with the price of a replacement.";
}

export const REPAIR_KOPITIAM_URL = "https://go.gov.sg/repair-kopitiam";
