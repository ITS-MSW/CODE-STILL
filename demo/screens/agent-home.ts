import type { AgentHomeAgent, AgentHomeProps } from "@/components/screens/agent-home";
import { agentEfforts, agentModels, agentRecords, worstAgentModels, worstAgentRecords, worstAgentSkills } from "@/demo/agent-composer";
import { worstCompany, worstNames, worstTitle } from "@/demo/worst";

/** Meridian Works' agents, as Inès sees them on a Saturday morning. */
export const homeAgents: AgentHomeAgent[] = [
  {
    example: "Which members renew in January?",
    id: "ledger",
    model: "cadence-2",
    name: "Ledger",
    role: "Finance",
    skills: [
      { hint: "Oldest first, one email each", id: "chase-invoices", name: "Chase invoices" },
      { hint: "Usage and late payments", id: "renewal-risk", name: "Check renewal risk" },
      { hint: "Per location, last month", id: "month-close", name: "Close the month" },
    ],
    suggestions: [
      { id: "l1", label: "Chase what Fjord Robotics owes", prompt: "Chase what @Fjord Robotics owes, start with @MW-2377", skill: "chase-invoices" },
      { id: "l2", label: "Who renews in January?", skill: "renewal-risk" },
      { id: "l3", label: "Close December for Riverside", prompt: "Close December for Riverside", skill: "month-close" },
    ],
    working: true,
  },
  {
    example: "Is the Boardroom free on Tuesday at 10?",
    id: "concierge",
    model: "cadence-2-swift",
    name: "Concierge",
    role: "Front desk",
    skills: [
      { hint: "Seats, screen, location", id: "find-room", name: "Find a room" },
      { hint: "Badge, desk and a welcome", id: "guest-pass", name: "Set up a guest" },
    ],
    suggestions: [
      { id: "c1", label: "A room for 6 on Tuesday", prompt: "Find a room for 6 at Riverside on Tuesday afternoon, with a screen", skill: "find-room" },
      { id: "c2", label: "Guest for Halden Health", prompt: "Set up a guest pass for @Halden Health on Monday at 09:00", skill: "guest-pass" },
    ],
  },
  {
    id: "keeper",
    name: "Keeper",
    role: "Facilities",
    skills: [{ hint: "Sensors, tickets, vendors", id: "building-issue", name: "Look into an issue" }],
    suggestions: [{ id: "k1", label: "Why is it cold in office 3.2?", skill: "building-issue" }],
  },
  {
    id: "scout",
    name: "Scout",
    on: false,
    role: "Leads",
    skills: [{ hint: "After a tour or a call", id: "draft-follow-up", name: "Draft follow-up" }],
  },
];

export const agentHome: Omit<AgentHomeProps, "className"> = {
  agents: homeAgents,
  efforts: agentEfforts,
  models: agentModels,
  now: new Date(2027, 0, 2, 9, 40),
  records: agentRecords,
  you: "Inès Laurent",
};

/** Long names and roles, many agents, a first name that's one letter and an agent that's all off. */
export const worstAgentHome: Omit<AgentHomeProps, "className"> = {
  agents: [
    {
      example: `Chase everything ${worstCompany} owes across all three locations, oldest first`,
      id: "w1",
      name: "Accounts Receivable and Collections",
      role: worstTitle,
      skills: worstAgentSkills,
      suggestions: [
        { id: "ws1", label: `Chase what ${worstCompany} owes`, skill: "w-s1" },
        { id: "ws2", label: "?" },
        { id: "ws3", label: "Which of the 1,284 members renew between January and the end of March?" },
      ],
      working: true,
    },
    { id: "w2", name: "Jo", role: "Front desk" },
    { id: "w3", name: "王秀英", working: true },
    { id: "w4", name: "🦊 Fox", role: "Leads" },
    { id: "w5", name: worstNames[0], on: false, role: "Facilities" },
    { id: "w6", name: "Concierge", role: "Front desk, Riverside, Canal Studio and Atlas House" },
    { id: "w7", name: "Ledger", role: "Finance" },
    { id: "w8", name: "Keeper", on: false },
    { id: "w9", name: "Scout", role: "Leads" },
    { id: "w10", name: "Archivist", role: "Contracts" },
  ],
  efforts: agentEfforts,
  models: worstAgentModels,
  now: new Date(2027, 0, 2, 23, 58),
  records: worstAgentRecords,
  you: "J",
};
