import type { LeadWizardProps } from "@/components/blocks/lead-wizard";
import { team } from "@/demo/team";

/** What adding a lead at Meridian Works offers, late December 2026. */
export const leadWizard: Pick<LeadWizardProps, "existing" | "locations" | "owners" | "me" | "mustHaveOptions" | "rates" | "currency" | "today" | "defaultCountry"> = {
  currency: "EUR",
  defaultCountry: "NL",
  existing: [
    { domain: "halcyon.bio", email: "ines.varga@halcyon.bio", id: "ld-1042", kind: "lead", name: "Halcyon Bio", owner: "Salma Idrissi" },
    { domain: "tidewater.io", email: "priya@tidewater.io", id: "ld-1031", kind: "lead", name: "Tidewater Analytics", owner: "Lena Fischer" },
    { domain: "northwind.io", email: "ops@northwind.io", id: "cl-204", kind: "client", name: "Northwind Analytics", owner: "Noah Berger" },
    { domain: "fjord-robotics.no", email: "hello@fjord-robotics.no", id: "cl-188", kind: "client", name: "Fjord Robotics", owner: "Karim Haddad" },
  ],
  locations: [
    { city: "Casablanca", free: 14, name: "Atlas House" },
    { city: "Lisbon", free: 6, name: "Riverside" },
    { city: "Amsterdam", free: 22, name: "Canal Studio" },
  ],
  me: "Salma Idrissi",
  mustHaveOptions: ["Parking", "Phone booths", "24/7 access", "Lockers", "Bike storage", "Natural light"],
  owners: team.map((p) => p.name),
  rates: { dedicated: 320, "hot-desk": 180, office: 400 },
  today: "2026-12-28",
};
