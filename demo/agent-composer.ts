import type { ModelOption } from "@/components/base/model-picker";
import type { DepthSource } from "@/lib/agent-depth";
import type { AgentRecord, AgentSkill, AgentSuggestion } from "@/components/blocks/agent-composer";
import { worstCompany } from "@/demo/worst";

/** The models Meridian's agents can run on. The names are made up for the demo. */
export const agentModels: ModelOption[] = [
  { hint: "Balanced, for most work", id: "cadence-2", name: "Cadence 2" },
  { hint: "Fast, for quick lookups", id: "cadence-2-swift", name: "Cadence 2 Swift" },
  { badge: "New", disabled: "On the Scale plan", hint: "Best for long work", id: "cadence-2-deep", name: "Cadence 2 Deep" },
  { hint: "Kept for older runs", id: "cadence-1", name: "Cadence 1" },
];

/** What Meridian's agents read, and the words that point to each. */
export const agentSources: DepthSource[] = [
  { id: "invoices", label: "Invoices", words: ["invoice", "owe", "paid", "pay", "chase", "revenue", "overdue", "bill"] },
  { id: "mail", label: "Mail", words: ["mail", "email", "reply", "send", "remind", "draft", "write"] },
  { id: "contracts", label: "Contracts", words: ["contract", "renew", "term", "notice", "lease"] },
  { id: "bookings", label: "Bookings", words: ["room", "book", "free", "meeting", "desk", "move"] },
];

/** Long names and a long reason, for the worst-case toggle. */
export const worstAgentModels: ModelOption[] = [
  { badge: "Preview", hint: "Balanced for most back-office work, with long context", id: "w1", name: "Cadence 2.5 Long Context Reasoning Preview" },
  { hint: "Fast", id: "w2", name: "C2" },
  { disabled: "Your workspace admin turned this model off for Riverside and Canal Studio", id: "w3", name: "Cadence Deep Research Experimental" },
];

/** What the agent can be pointed at with @ at Meridian Works. */
export const agentRecords: AgentRecord[] = [
  { hint: "Canal Studio · 15 seats", id: "m-fjord", kind: "member", label: "Fjord Robotics" },
  { hint: "Atlas House · 32 seats", id: "m-northwind", kind: "member", label: "Northwind Analytics" },
  { hint: "Riverside · 8 seats", id: "m-halden", kind: "member", label: "Halden Health" },
  { hint: "Riverside · 12 seats", id: "m-lotus", kind: "member", label: "Lotus Commerce" },
  { hint: "€5,760 · 118 days late", id: "MW-2377", kind: "invoice", label: "MW-2377" },
  { hint: "€4,420 · 96 days late", id: "MW-2201", kind: "invoice", label: "MW-2201" },
  { hint: "€1,180 · due Jan 4", id: "MW-2412", kind: "invoice", label: "MW-2412" },
  { hint: "Tue 10:00 · Boardroom", id: "b-881", kind: "booking", label: "Vistula renewal call" },
  { hint: "Tour on Monday", id: "l-kestrel", kind: "lead", label: "Kestrel Labs" },
  { hint: "Renews Jan 31", id: "ct-1042", kind: "contract", label: "Vistula Software contract" },
  { hint: "Atlas House · 14 seats", id: "r-boardroom", kind: "room", label: "Boardroom" },
  { hint: "Riverside · 8 seats", id: "r-wharf", kind: "room", label: "Wharf" },
  { hint: "Canal Studio · 6 seats", id: "r-lock", kind: "room", label: "Lock Keeper" },
];

export const agentSkills: AgentSkill[] = [
  { hint: "Oldest first, one email each", id: "chase-invoices", name: "Chase invoices", tone: "ember" },
  { hint: "After a tour or a call", id: "draft-follow-up", name: "Draft follow-up", tone: "tide" },
  { hint: "Seats, screen, location", id: "find-room", name: "Find a room", tone: "moss" },
  { hint: "Usage and late payments", id: "renewal-risk", name: "Check renewal risk", tone: "dusk" },
];

export const agentSuggestions: AgentSuggestion[] = [
  { id: "s1", label: "Chase what Fjord Robotics owes", prompt: "Chase what @Fjord Robotics owes, start with @MW-2377", skill: "chase-invoices" },
  { id: "s2", label: "A room for 6 on Tuesday", prompt: "Find a room for 6 at Riverside on Tuesday afternoon, with a screen", skill: "find-room" },
  { id: "s3", label: "Follow up with Kestrel Labs", prompt: "Draft a follow-up to @Kestrel Labs after Monday's tour", skill: "draft-follow-up" },
  { id: "s4", label: "Who renews in January?" },
];

export const agentExample = "Which members renew in January?";

/** Long labels and hints, for the worst-case toggle. */
export const worstAgentRecords: AgentRecord[] = [
  { hint: "Canal Studio, Riverside and Atlas House · 1,284 seats", id: "w-m1", kind: "member", label: worstCompany },
  { hint: "€1,284,560.40 · 1,096 days late", id: "w-i1", kind: "invoice", label: "MW-2026-12-000041872" },
  { id: "w-x1", kind: "parking", label: "Bay 3" },
  { hint: "Wed 08:00", id: "w-b1", kind: "booking", label: "Q1 board review with Aleksandra Wiśniewska-Kowalczyk" },
];

export const worstAgentSkills: AgentSkill[] = [
  { hint: "Reads every open invoice across all three locations, oldest first, then drafts one reminder per billing contact", id: "w-s1", name: "Chase overdue invoices across every location" },
  { id: "w-s2", name: "Q" },
];

export const worstAgentSuggestions: AgentSuggestion[] = [
  { id: "w1", label: `Chase what ${worstCompany} owes`, skill: "w-s1" },
  { id: "w2", label: "?" },
];
