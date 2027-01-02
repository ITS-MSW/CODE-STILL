import type { AgentHomeAgent, AgentHomeApproval, AgentHomeChat, AgentHomeProps } from "@/components/screens/agent-home";
import { agentModels, agentRecords, agentSources, worstAgentModels, worstAgentRecords, worstAgentSkills } from "@/demo/agent-composer";
import { worstCompany, worstNames, worstTitle } from "@/demo/worst";

/** Meridian Works' agents, as Inès sees them on a Saturday morning. */
export const homeAgents: AgentHomeAgent[] = [
  {
    aura: "violet",
    example: "Which members renew in January?",
    id: "ledger",
    model: "cadence-2",
    name: "Ledger",
    sources: agentSources,
    role: "Finance",
    skills: [
      { hint: "Oldest first, one email each", id: "chase-invoices", name: "Chase invoices" },
      { hint: "Usage and late payments", id: "renewal-risk", name: "Check renewal risk" },
      { hint: "Per location, last month", id: "month-close", name: "Close the month" },
    ],
    suggestions: [
      { id: "l1", label: "Chase Fjord Robotics", prompt: "Chase what @Fjord Robotics owes, start with @MW-2377", skill: "chase-invoices" },
      { id: "l2", label: "January renewals", prompt: "Who renews in January, and who looks at risk?", skill: "renewal-risk" },
      { id: "l3", label: "Close December", prompt: "Close December for Riverside", skill: "month-close" },
    ],
    working: true,
  },
  {
    aura: "tide",
    example: "Is the Boardroom free on Tuesday at 10?",
    id: "concierge",
    model: "cadence-2-swift",
    name: "Concierge",
    sources: agentSources,
    role: "Front desk",
    skills: [
      { hint: "Seats, screen, location", id: "find-room", name: "Find a room" },
      { hint: "Badge, desk and a welcome", id: "guest-pass", name: "Set up a guest" },
    ],
    suggestions: [
      { id: "c1", label: "Room for 6, Tuesday", prompt: "Find a room for 6 at Riverside on Tuesday afternoon, with a screen", skill: "find-room" },
      { id: "c2", label: "Guest pass, Halden Health", prompt: "Set up a guest pass for @Halden Health on Monday at 09:00", skill: "guest-pass" },
    ],
  },
  {
    aura: "moss",
    example: "What's open on the Riverside maintenance list?",
    id: "keeper",
    name: "Keeper",
    sources: agentSources,
    role: "Facilities",
    skills: [
      { hint: "Sensors, tickets, vendors", id: "building-issue", name: "Look into an issue" },
      { hint: "Rooms and desks, this week", id: "cleaning-rota", name: "Plan the cleaning" },
    ],
    suggestions: [
      { id: "k1", label: "Cold in office 3.2", prompt: "Why is it cold in office 3.2 at Atlas House?", skill: "building-issue" },
      { id: "k2", label: "Cleaning after Friday's event", prompt: "Plan the cleaning for Canal Studio after Friday's member event", skill: "cleaning-rota" },
    ],
  },
  {
    aura: "ember",
    id: "scout",
    name: "Scout",
    sources: agentSources,
    on: false,
    role: "Leads",
    skills: [{ hint: "After a tour or a call", id: "draft-follow-up", name: "Draft follow-up" }],
  },
];

/** What the agents stopped at this morning. */
export const homeApprovals: AgentHomeApproval[] = [
  {
    agent: "ledger",
    id: "ap-1",
    targets: [
      { id: "karin@fjordrobotics.no", kind: "contact", label: "Karin Solberg" },
      { id: "MW-2377", kind: "invoice" },
      { id: "MW-2201", kind: "invoice" },
    ],
    title: "Send a reminder to Karin Solberg",
    when: "4 min",
  },
  {
    agent: "keeper",
    id: "ap-2",
    targets: [
      { id: "nordic-heating", kind: "company", label: "Nordic Heating" },
      { id: "OPS-479", kind: "issue" },
    ],
    title: "Book Nordic Heating for today at 14:00",
    when: "22 min",
  },
  {
    agent: "concierge",
    id: "ap-3",
    targets: [
      { id: "m-lotus", kind: "member", label: "Lotus Commerce" },
      { id: "r-2b", kind: "room", label: "Room 2B" },
    ],
    title: "Move Lotus Commerce's 13:00 to Room 2B",
    when: "1 h",
  },
  {
    agent: "ledger",
    id: "ap-4",
    targets: [
      { id: "m-halden", kind: "member", label: "Halden Health" },
      { id: "MW-2412", kind: "invoice" },
    ],
    title: "Credit €240 to Halden Health for the December no-show",
    when: "Yesterday",
  },
];

export const homeChats: AgentHomeChat[] = [
  { agent: "ledger", id: "ch-1", status: "working", title: "Close December for Riverside", when: "Now" },
  { agent: "ledger", id: "ch-2", status: "waiting", title: "Chase what Fjord Robotics owes", when: "09:36" },
  { agent: "keeper", id: "ch-3", status: "waiting", title: "Why is it cold in office 3.2?", when: "09:18" },
  { agent: "ledger", id: "ch-4", status: "done", title: "Which members renew in January?", when: "09:02" },
  { agent: "concierge", id: "ch-5", status: "done", title: "A room for 6 on Tuesday", when: "Yesterday" },
  { agent: "scout", id: "ch-6", status: "stopped", title: "Follow up with Kestrel Labs", when: "Dec 30" },
];

export const agentHome: Omit<AgentHomeProps, "className"> = {
  agents: homeAgents,
  approvals: homeApprovals,
  chats: homeChats,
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
      sources: agentSources,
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
  approvals: [
    {
      agent: "w1",
      id: "wa1",
      targets: [
        { id: "w-m1", kind: "member", label: worstCompany },
        { id: "MW-2026-12-000041872", kind: "invoice" },
        { id: "bartholomew.fitzgerald@northwind-industries-holdings.example.com", kind: "contact", label: worstNames[1] },
        { id: "MW-2201", kind: "invoice" },
        { id: "MW-2377", kind: "invoice" },
      ],
      title: `Send a third reminder to ${worstNames[1]} at ${worstCompany} about €1,284,560.40 across 14 invoices`,
      when: "Yesterday",
    },
    { agent: "w2", id: "wa2", title: "?", when: "Now" },
    { agent: "w3", id: "wa3", targets: [{ id: "r-lock", kind: "room", label: "Lock Keeper" }], title: "把周二的会议移到 Lock Keeper", when: "59 min" },
    { agent: "gone", id: "wa4", title: "Cancel the Riverside cleaning on Sunday", when: "3 d" },
    { agent: "w4", id: "wa5", targets: [{ id: "l-kestrel", kind: "lead" }], title: "Send the Kestrel Labs proposal", when: "Dec 28" },
    { agent: "w6", id: "wa6", title: "Reply to 12 desk requests", when: "Dec 27" },
    { agent: "w7", id: "wa7", title: "Refund €0.01 rounding to Lotus Commerce", when: "Dec 24" },
    { agent: "w9", id: "wa8", title: "Book a tour for Vistula Software", when: "Dec 23" },
    { agent: "w10", id: "wa9", title: "Renew the Synergy Tech contract for 36 months", when: "Dec 20" },
  ],
  chats: [
    { agent: "w1", id: "wc1", status: "working", title: `Chase everything ${worstCompany} owes across all three locations, oldest first`, when: "Now" },
    { agent: "w2", id: "wc2", status: "waiting", title: "?", when: "23:57" },
    { agent: "w3", id: "wc3", status: "done", title: "周二下午六个人的会议室", when: "23:40" },
    { agent: "gone", id: "wc4", status: "stopped", title: "Which members renew in January?", when: "Yesterday" },
    { agent: "w4", id: "wc5", status: "done", title: "🦊", when: "Dec 31" },
    { agent: "w6", id: "wc6", status: "done", title: "A room for 6", when: "Dec 30" },
    { agent: "w7", id: "wc7", status: "done", title: "Close November", when: "Dec 29" },
  ],
  models: worstAgentModels,
  now: new Date(2027, 0, 2, 23, 58),
  records: worstAgentRecords,
  you: "J",
};
