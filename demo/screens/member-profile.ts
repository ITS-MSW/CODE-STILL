import { checkIns } from "@/demo/charts";
import type { MemberProfileProps } from "@/components/screens/member-profile";

/** Fjord Robotics, a dedicated-desk member at Riverside, before its renewal. */
export const memberProfile: Omit<MemberProfileProps, "className"> = {
  checkIns,
  contact: { email: "tomas@fjord.no", name: "Tomás Lindqvist", role: "Procurement Lead" },
  desks: { paid: 18, used: 11 },
  invoices: [
    { amount: "€5,760", due: "Dec 1", id: "INV-2026-1188", status: "late" },
    { amount: "€5,760", due: "Nov 1", id: "INV-2026-1043", status: "paid" },
    { amount: "€5,760", due: "Oct 1", id: "INV-2026-0911", status: "paid" },
  ],
  location: "Riverside, floor 2",
  memberSince: "Mar 2024",
  monthly: "€5,760",
  name: "Fjord Robotics",
  owner: "Lena Fischer",
  people: ["Tomás Lindqvist", "Astrid Berg", "Jonas Eide", "Mei Chen", "Oskar Dahl", "Ingrid Moe", "Lars Holm", "Sofie Bakke", "Erik Lund", "Nora Vik", "Hanne Riis"],
  plan: "Dedicated desk",
  renewal: { date: "Feb 28, 2027", daysLeft: 66 },
  signals: [
    { action: "Offer to resize to 12 desks before they ask", effect: 34, label: "Desk use fell 18% since September", tone: "bad" },
    { action: "Send the card update link again", effect: 22, label: "December invoice is 23 days late", tone: "bad" },
    { action: "Close the heating ticket and tell them", effect: 12, label: "2 open facilities tickets", tone: "bad" },
    { action: "Ask Tomás for a quote you can use", effect: -14, label: "Rated their last visit 9 out of 10", tone: "good" },
    { action: "Invite them to the hardware meetup", effect: -9, label: "Booked the Harbour room 6 times this month", tone: "good" },
  ],
};
