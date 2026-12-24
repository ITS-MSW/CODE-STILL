import type { AgentCrewProps } from "@/components/screens/agent-crew";

/** Three agents preparing the January renewals pack, Dec 24, 2026. */
export const agentCrew: Omit<AgentCrewProps, "className"> = {
  agents: [
    { id: "plan", name: "Atlas", role: "Plans the work" },
    { id: "research", name: "Ledger", role: "Reads the accounts" },
    { id: "write", name: "Quill", role: "Writes to members" },
  ],
  handoffs: [
    { at: 9, from: "plan", note: "Four contracts renew in January. Check each account.", to: "research" },
    { at: 31, from: "research", note: "Lotus Commerce is at risk. The other three look safe.", to: "plan" },
    { at: 36, from: "plan", note: "Draft four renewal notes, a softer one for Lotus.", to: "write" },
    { at: 54, from: "write", note: "Four drafts ready for review.", to: "plan" },
  ],
  length: 60,
  segments: [
    { agent: "plan", from: 0, kind: "think", label: "Reading the request", to: 5 },
    { agent: "plan", from: 5, kind: "tool", label: "Search contracts", to: 9 },
    { agent: "plan", from: 9, kind: "wait", label: "Waiting for Ledger", to: 31 },
    { agent: "plan", from: 31, kind: "think", label: "Choosing the tone", to: 36 },
    { agent: "plan", from: 36, kind: "wait", label: "Waiting for Quill", to: 54 },
    { agent: "plan", from: 54, kind: "write", label: "Summary for Salma", to: 60 },
    { agent: "research", from: 9, kind: "tool", label: "Badge use, 90 days", to: 16 },
    { agent: "research", from: 16, kind: "tool", label: "Invoice history", to: 23 },
    { agent: "research", from: 23, kind: "think", label: "Scoring renewal risk", to: 31 },
    { agent: "write", from: 36, kind: "write", label: "Bosphorus Systems note", to: 41 },
    { agent: "write", from: 41, kind: "write", label: "Synergy Tech note", to: 45 },
    { agent: "write", from: 45, kind: "write", label: "Vistula Software note", to: 49 },
    { agent: "write", from: 49, kind: "write", label: "Lotus Commerce note", to: 54 },
  ],
  task: "January renewals pack",
};
