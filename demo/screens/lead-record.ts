import type { LeadRecordProps } from "@/components/screens/lead-record";
import { team } from "@/demo/team";

/** Halcyon Bio, a lab team of 14 looking at Canal Studio and Riverside, three days after Christmas 2026. */
export const leadRecord: Omit<LeadRecordProps, "className"> = {
  activity: [
    { at: "2026-12-27T16:05", by: "Salma Idrissi", id: "a1", kind: "email", text: "Sent desk and office pricing for 14 people at Canal Studio" },
    { at: "2026-12-27T15:40", by: "Salma Idrissi", id: "a2", kind: "call", minutes: 22, outcome: "connected", text: "Wants a closed room for wet-lab paperwork and a phone booth per 5 people" },
    { at: "2026-12-27T15:41", by: "Salma Idrissi", id: "a3", kind: "stage", text: "Moved to Contacted" },
    { at: "2026-12-24T11:12", by: "Salma Idrissi", id: "a4", kind: "call", minutes: 0, outcome: "voicemail", text: "Left a message about the tour slots" },
    { at: "2026-12-22T09:30", by: "Noah Berger", id: "a5", kind: "note", text: "Their lease at Sloterdijk ends March 31. They need to be in before then; parking for 3 cars matters." },
    { at: "2026-12-21T18:02", by: "Website", id: "a6", kind: "email", text: "Asked about private offices for 12–16 people from March" },
    { at: "2026-12-21T18:02", by: "Website", id: "a7", kind: "stage", text: "Came in from the website form" },
  ],
  currency: "EUR",
  lead: {
    contact: { email: "ines.varga@halcyon.bio", name: "Inés Varga", phone: "+31 6 1234 5678", role: "Head of Operations" },
    created: "2026-12-21",
    id: "ld-1042",
    kind: "company",
    name: "Halcyon Bio",
    needs: {
      budget: { max: 6000, min: 4500 },
      kinds: ["office", "meeting"],
      locations: ["Canal Studio", "Riverside"],
      moveIn: "2027-03-01",
      mustHaves: ["Parking", "Phone booths"],
      teamSize: 14,
    },
    next: { due: "2026-12-29", text: "Book a tour" },
    owner: "Salma Idrissi",
    source: "website",
    stage: "contacted",
    tags: ["Biotech", "Series A"],
    value: 5600,
    website: "halcyon.bio",
  },
  locations: [
    { city: "Casablanca", free: 14, name: "Atlas House" },
    { city: "Lisbon", free: 6, name: "Riverside" },
    { city: "Amsterdam", free: 22, name: "Canal Studio" },
  ],
  me: "Salma Idrissi",
  mustHaveOptions: ["Parking", "Phone booths", "24/7 access", "Lockers", "Bike storage", "Natural light", "Showers"],
  owners: team.map((p) => p.name),
  quotes: [
    { expires: "2027-01-27", id: "q2", monthly: 5600, number: "Q-2026-0418", plan: "Private office", seats: 14, status: "draft" },
    { expires: "2026-12-30", id: "q1", monthly: 4980, number: "Q-2026-0391", plan: "Dedicated desks", seats: 12, sent: "2026-12-22", status: "viewed" },
  ],
  tasks: [
    { due: "2026-12-27", id: "t1", owner: "Salma Idrissi", text: "Send floor plans for the Canal Studio 3rd floor" },
    { due: "2026-12-28", id: "t2", owner: "Salma Idrissi", text: "Check parking for 3 cars with the building" },
    { due: "2027-01-05", id: "t3", owner: "Noah Berger", text: "Ask about lab paperwork storage rules" },
    { done: true, due: "2026-12-22", id: "t4", owner: "Salma Idrissi", text: "Call to qualify" },
  ],
  today: "2026-12-28",
  tours: [
    { date: "2026-12-29", end: 11 * 60, label: "Brightloom", location: "Canal Studio", start: 10 * 60 },
    { date: "2026-12-29", end: 15 * 60, label: "Juniper Ledger", location: "Canal Studio", start: 14 * 60 },
    { date: "2026-12-30", end: 9 * 60 + 30, label: "Tidewater", location: "Canal Studio", start: 9 * 60 },
    { date: "2026-12-29", end: 12 * 60, label: "Halvard & Sons", location: "Riverside", start: 11 * 60 },
  ],
};
