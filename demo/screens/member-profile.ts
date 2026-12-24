import { checkIns } from "@/demo/charts";
import type { MemberProfileProps } from "@/components/screens/member-profile";

/** Fjord Robotics, a dedicated-desk member at Riverside, before its renewal. */
export const memberProfile: Omit<MemberProfileProps, "className"> = {
  activity: [
    { kind: "invoice", text: "Invoice INV-2026-1188 for €5,760 went 23 days late.", when: "Today" },
    { kind: "ticket", text: "Reported: office 3.2 heating not working (OPS-479).", when: "Yesterday" },
    { kind: "booking", text: "Booked the Harbour room for 6, Friday 10:00.", when: "Dec 21" },
    { kind: "email", text: "Lena sent the December invoice reminder. No reply yet.", when: "Dec 3" },
    { kind: "note", text: "Tomás mentioned they might hire 4 people in Q1.", when: "Nov 28" },
    { kind: "visit", text: "Rated their visit 9 out of 10: “quiet, fast wifi”.", when: "Nov 20" },
    { kind: "ticket", text: "Asked for a second monitor at desk 14. Done the same day.", when: "Nov 12" },
  ],
  card: { brand: "Visa", expired: true, last4: "4242", until: "11/26" },
  checkIns,
  contact: { email: "tomas@fjord.no", name: "Tomás Lindqvist", role: "Procurement Lead" },
  deskPrice: 320,
  desks: { paid: 18, used: 11 },
  invoices: [
    { amount: "€5,760", due: "Dec 1", id: "INV-2026-1188", status: "late" },
    { amount: "€5,760", due: "Nov 1", id: "INV-2026-1043", status: "paid" },
    { amount: "€5,760", due: "Oct 1", id: "INV-2026-0911", status: "paid" },
    { amount: "€5,760", due: "Sep 1", id: "INV-2026-0790", status: "paid" },
  ],
  location: "Riverside, floor 2",
  memberSince: "Mar 2024",
  name: "Fjord Robotics",
  owner: "Lena Fischer",
  people: [
    { name: "Tomás Lindqvist", role: "Procurement Lead", seen: "Today" },
    { name: "Astrid Berg", role: "CTO", seen: "Today" },
    { name: "Jonas Eide", role: "Engineer", seen: "Yesterday" },
    { name: "Mei Chen", role: "Engineer", seen: "Today" },
    { name: "Oskar Dahl", role: "Designer", seen: "Dec 18" },
    { name: "Ingrid Moe", role: "Engineer", seen: "Today" },
    { name: "Lars Holm", role: "Sales", seen: "Dec 9" },
    { name: "Sofie Bakke", role: "Engineer", seen: "Yesterday" },
    { name: "Erik Lund", role: "Operations", seen: "Nov 30" },
    { name: "Nora Vik", role: "Engineer", seen: "Today" },
    { name: "Hanne Riis", role: "Finance", seen: "Dec 20" },
  ],
  plan: "Dedicated desk",
  renewal: { date: "Feb 28, 2027", daysLeft: 66 },
  signals: [
    { action: "Offer to resize to 12 desks before they ask", effect: 34, label: "Desk use fell 18% since September", tone: "bad" },
    { action: "Send the card update link again", effect: 22, label: "December invoice is 23 days late", tone: "bad" },
    { action: "Close the heating ticket and tell them", effect: 12, label: "2 open facilities tickets", tone: "bad" },
    { action: "Ask Tomás for a quote you can use", effect: -14, label: "Rated their last visit 9 out of 10", tone: "good" },
    { action: "Invite them to the hardware meetup", effect: -9, label: "Booked the Harbour room 6 times this month", tone: "good" },
  ],
  staff: ["Lena Fischer", "Salma Idrissi", "Noah Berger", "Inès Laurent"],
  tags: ["Hardware", "Q1 hiring"],
};
