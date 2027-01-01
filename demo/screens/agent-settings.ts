import type { AgentSettingsProps, SettingsAgent } from "@/components/screens/agent-settings";
import { agentEfforts, agentModels, worstAgentModels } from "@/demo/agent-composer";
import { worstCompany, worstLabel, worstNames, worstTitle } from "@/demo/worst";

/** Meridian Works' agents, each with its own model, access and limits. */
export const settingsAgents: SettingsAgent[] = [
  {
    access: [
      { id: "invoices", label: "Invoices", mode: "auto" },
      { id: "mail", label: "Mail", mode: "ask" },
      { id: "bookings", label: "Bookings", mode: "off" },
      { id: "contracts", label: "Contracts", mode: "off" },
    ],
    dailyRuns: 12,
    effort: "medium",
    id: "ledger",
    instructions: "Chase invoices 7 days late. Be warm on the first reminder, firm on the third. Never message Halden Health.",
    model: "cadence-2",
    name: "Ledger",
    on: true,
    role: "Collections",
    sendLimit: 20,
  },
  {
    access: [
      { id: "invoices", label: "Invoices", mode: "off" },
      { id: "mail", label: "Mail", mode: "auto" },
      { id: "bookings", label: "Bookings", mode: "auto" },
      { id: "contracts", label: "Contracts", mode: "off" },
    ],
    dailyRuns: 30,
    effort: "low",
    id: "concierge",
    instructions: "Answer room and desk requests at Atlas House and Riverside. Offer the nearest free slot when a room is taken.",
    model: "cadence-2-swift",
    name: "Concierge",
    on: true,
    role: "Front desk",
    sendLimit: 40,
  },
  {
    access: [
      { id: "invoices", label: "Invoices", mode: "ask" },
      { id: "mail", label: "Mail", mode: "ask" },
      { id: "bookings", label: "Bookings", mode: "off" },
      { id: "contracts", label: "Contracts", mode: "ask" },
    ],
    dailyRuns: 4,
    effort: "high",
    id: "scout",
    instructions: "Qualify new leads for Canal Studio. Draft a quote from the price list and hold it for review.",
    model: "cadence-2",
    name: "Scout",
    on: false,
    role: "Sales",
    sendLimit: 5,
  },
  {
    access: [
      { id: "invoices", label: "Invoices", mode: "off" },
      { id: "mail", label: "Mail", mode: "ask" },
      { id: "bookings", label: "Bookings", mode: "ask" },
      { id: "contracts", label: "Contracts", mode: "auto" },
    ],
    dailyRuns: 6,
    effort: "medium",
    id: "clerk",
    instructions: "Prepare renewals 30 days before a contract ends. Send for signature only after a yes.",
    model: "cadence-1",
    name: "Clerk",
    on: true,
    role: "Contracts",
    sendLimit: 10,
  },
];

export const agentSettings: Omit<AgentSettingsProps, "className" | "onSave"> = {
  agents: settingsAgents,
  efforts: agentEfforts,
  models: agentModels,
};

/** Long names, a long role, a long area, zero limits and a model that can't be picked, for the worst-case toggle. */
export const worstAgentSettings: Omit<AgentSettingsProps, "className" | "onSave"> = {
  agents: [
    {
      access: [
        { id: "invoices", label: worstLabel, mode: "auto" },
        { id: "mail", label: "Mail to members, leads and every location's front desk", mode: "ask" },
        { id: "bookings", label: "Bookings", mode: "off" },
        { id: "contracts", label: "Contracts", mode: "off" },
        { id: "refunds", label: "Refunds", mode: "off" },
        { id: "members", label: "Member accounts", mode: "ask" },
      ],
      dailyRuns: 50,
      effort: "max",
      id: "long",
      instructions: "",
      model: "w1",
      name: worstCompany,
      on: true,
      role: worstTitle,
      sendLimit: 0,
    },
    ...settingsAgents.map((a, i) => ({ ...a, id: `w-${a.id}`, name: worstNames[i + 4] ?? a.name })),
    { access: [], dailyRuns: 1, effort: "low", id: "jo", instructions: "", model: "retired-model", name: "Jo", on: false, role: "", sendLimit: 1 },
  ],
  efforts: agentEfforts,
  models: worstAgentModels,
};
