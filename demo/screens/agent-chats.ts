import type { AgentChatSummary, AgentChatsProps } from "@/components/screens/agent-chats";
import { worstCompany, worstLabel, worstNames } from "@/demo/worst";

type AgentChatsData = Pick<AgentChatsProps, "chats" | "agents" | "now">;

/** Saturday morning, 2 January 2027, at Meridian Works. */
const NOW = "2027-01-02T09:40:00Z";

const agents: AgentChatsData["agents"] = [
  { aura: "violet", id: "ledger", name: "Ledger" },
  { aura: "tide", id: "concierge", name: "Concierge" },
  { aura: "moss", id: "keeper", name: "Keeper" },
];

/** A workspace's agent chats: Ledger chases money, Concierge runs the front desk. */
const chats: AgentChatSummary[] = [
  {
    agent: "ledger",
    id: "c-halden-overdue",
    pinned: true,
    preview: "Draft to accounts@haldenhealth.example is ready. Send it?",
    status: "waiting",
    title: "Halden Health, INV-2291 overdue 14 days",
    updatedAt: "2027-01-02T09:12:00Z",
  },
  {
    agent: "concierge",
    id: "c-atlas-hold",
    preview: "Checking Atlas House floor 3 for Tuesday 10:00 to 12:00",
    status: "working",
    title: "Hold the Loft for Fjord Robotics",
    updatedAt: "2027-01-02T09:38:00Z",
  },
  {
    agent: "ledger",
    id: "c-december-close",
    preview: "All 63 December invoices are issued. €41,280 outstanding.",
    status: "done",
    title: "December close",
    updatedAt: "2027-01-02T08:05:00Z",
  },
  {
    agent: "concierge",
    id: "c-tour-monday",
    preview: "Tour booked, Canal Studio, Monday 14:30. Confirmation sent.",
    status: "done",
    title: "Tour for Aurelia Labs",
    updatedAt: "2027-01-02T07:51:00Z",
  },
  {
    agent: "ledger",
    id: "c-northwind-renewal",
    preview: "Renewal quote at €2,150 a month needs your approval.",
    status: "waiting",
    title: "Northwind Analytics renewal",
    updatedAt: "2027-01-01T17:24:00Z",
  },
  {
    agent: "keeper",
    id: "c-guest-wifi",
    preview: "Stopped by you before it messaged 48 members.",
    status: "stopped",
    title: "Guest wifi change, Riverside",
    updatedAt: "2027-01-01T15:02:00Z",
  },
  {
    agent: "concierge",
    id: "c-parcel",
    pinned: true,
    preview: "Front desk notified when a parcel waits more than a day.",
    status: "done",
    title: "Parcel reminders",
    updatedAt: "2026-12-28T10:15:00Z",
  },
  {
    agent: "ledger",
    id: "c-card-declined",
    preview: "Card ending 4417 declined twice. Asked for a new one.",
    status: "done",
    title: "Declined card, Brightline Studio",
    updatedAt: "2026-12-31T16:40:00Z",
  },
  {
    agent: "concierge",
    id: "c-nye-access",
    preview: "Atlas House closes at 18:00 on 31 December. Notice posted.",
    status: "done",
    title: "New Year's Eve opening hours",
    updatedAt: "2026-12-30T11:20:00Z",
  },
  {
    agent: "ledger",
    id: "c-credit-note",
    preview: "Which invoice should the €320 credit go against?",
    status: "waiting",
    title: "Credit note for Halden Health",
    updatedAt: "2026-12-29T14:08:00Z",
  },
  {
    agent: "concierge",
    id: "c-meeting-room-clash",
    preview: "Moved the Orion room booking to 15:00. Both sides agreed.",
    status: "done",
    title: "Room clash, Riverside",
    updatedAt: "2026-12-28T09:47:00Z",
  },
  {
    agent: "ledger",
    id: "c-vat-q4",
    preview: "Q4 VAT summary exported for the accountant.",
    status: "done",
    title: "Q4 VAT summary",
    updatedAt: "2026-12-22T12:30:00Z",
  },
  {
    agent: "keeper",
    id: "c-locker-waitlist",
    preview: "Stopped: the waitlist sheet was locked.",
    status: "stopped",
    title: "Locker waitlist, Canal Studio",
    updatedAt: "2026-12-18T16:55:00Z",
  },
  {
    agent: "ledger",
    id: "c-late-fees",
    preview: "Late fees applied to 3 invoices over 30 days.",
    status: "done",
    title: "Late fees, November",
    updatedAt: "2026-12-04T10:00:00Z",
  },
];

export const agentChats: AgentChatsData = { agents, chats, now: NOW };

const worstAgents: AgentChatsData["agents"] = [
  ...agents,
  { id: "long", name: worstLabel },
  { id: "person", name: worstNames[0] },
  { id: "emoji", name: worstNames[5] },
];
const STATUSES: AgentChatSummary["status"][] = ["done", "waiting", "stopped", "working"];

/** Long names and titles, every status, empty lines, and a long list. */
export const worstAgentChats: AgentChatsData = {
  agents: worstAgents,
  chats: [
    {
      agent: "long",
      id: "w-long",
      pinned: true,
      preview: `Reconciling every open invoice for ${worstCompany} against the bank feed, including the ones paid twice in December and the partial refunds.`,
      status: "waiting",
      title: `${worstCompany}: overdue invoices, credit notes and the renewal quote that never came back signed`,
      updatedAt: "2027-01-02T09:39:00Z",
    },
    { agent: "person", id: "w-empty", preview: "", status: "working", title: "", updatedAt: "2027-01-02T09:40:00Z" },
    { agent: "emoji", id: "w-emoji", preview: "🦊 Booked the 🦊 den for Friday 🎉", status: "done", title: "🦊 Fox den 🎉🎉🎉", updatedAt: "2027-01-01T23:59:00Z" },
    { agent: "missing-agent", id: "w-orphan", preview: "The agent for this chat was removed.", status: "stopped", title: "Chat from a removed agent", updatedAt: "2026-06-30T08:00:00Z" },
    { agent: "ledger", id: "w-future", preview: "Clock skew: this one is dated after now.", status: "done", title: "From the future", updatedAt: "2027-01-03T08:00:00Z" },
    ...Array.from({ length: 36 }, (_, i): AgentChatSummary => ({
      agent: worstAgents[i % worstAgents.length]?.id ?? "ledger",
      id: `w-${i}`,
      pinned: i % 11 === 0,
      preview: `${worstNames[i % worstNames.length]} asked about invoice INV-${3000 + i}, ${i % 3 === 0 ? "still unpaid after three reminders and a phone call" : "paid"}.`,
      status: STATUSES[i % STATUSES.length] ?? "done",
      title: `Invoice INV-${3000 + i} for ${worstNames[(i + 3) % worstNames.length]}`,
      updatedAt: new Date(Date.parse("2027-01-02T09:00:00Z") - i * 9 * 3_600_000).toISOString(),
    })),
  ],
  now: NOW,
};
