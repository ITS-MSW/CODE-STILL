import type { ClientWizardProps } from "@/components/blocks/client-wizard";
import { team } from "@/demo/team";

/** Options for adding a client company at Meridian Works, late December 2026. */
export const clientWizard: Pick<ClientWizardProps, "locations" | "owners" | "tags" | "seatRanges" | "plans" | "currency" | "today"> = {
  currency: "EUR",
  locations: [
    { city: "Casablanca", free: 14, id: "atlas", name: "Atlas House" },
    { city: "Lisbon", free: 6, id: "riverside", name: "Riverside" },
    { city: "Amsterdam", free: 22, id: "canal", name: "Canal Studio" },
  ],
  owners: team.map((p) => p.name),
  plans: [
    { name: "Hot desk", perSeat: 180 },
    { name: "Dedicated desk", perSeat: 320 },
    { name: "Private office", perSeat: 400 },
    { name: "Enterprise suite", perSeat: 350 },
  ],
  seatRanges: [
    { id: "1-5", max: 5, min: 1, plan: "Hot desk" },
    { id: "6-15", max: 15, min: 6, plan: "Dedicated desk" },
    { id: "16-40", max: 40, min: 16, plan: "Private office" },
    { id: "41+", max: null, min: 41, plan: "Enterprise suite" },
  ],
  tags: ["Key account", "Fintech", "Research", "Hardware", "Referral", "Startup"],
  today: "2026-12-28",
};
