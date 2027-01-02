import type { AgentChatProps } from "@/components/screens/agent-chat";
import { agentModels, agentRecords, agentSources } from "@/demo/agent-composer";

/** Meridian's agents, as Inès sees them. */
export const agentChat: Omit<AgentChatProps, "className"> = {
  agents: [
    {
      access: [
        { id: "invoices", label: "Invoices", mode: "auto" },
        { id: "members", label: "Member accounts", mode: "auto" },
        { id: "email", label: "Send email", mode: "ask" },
        { id: "refunds", label: "Refunds", mode: "off" },
      ],
      aura: "violet",
      id: "ledger",
      name: "Ledger",
      sources: agentSources,
      prompts: [
        {
          label: "Chase what Fjord Robotics owes",
          sources: ["MW-2201", "MW-2377", "Fjord Robotics"],
          steps: [
            {
              kind: "think",
              text: "Fjord has two invoices open and has been reminded twice with no reply. A third reminder should go to Karin directly and offer a split, since the total is large for a 15-seat member.",
            },
            { input: "customer: Fjord Robotics, status: overdue", kind: "tool", name: "Search invoices", result: "2 invoices, €10,180, oldest 118 days" },
            { input: "Fjord Robotics", kind: "tool", name: "Read the account", result: "Billing contact Karin Solberg, 15 seats at Canal Studio" },
            { input: "last 90 days", kind: "tool", name: "Check past reminders", result: "Reminded Nov 18 and Dec 3, no reply" },
            {
              action: "Send a reminder to karin@fjordrobotics.no",
              kind: "approve",
              preview: "Hi Karin,\n\nTwo invoices are still open: MW-2201 (€4,420) and MW-2377 (€5,760). Could you let me know when they'll be paid? We can split them if that helps.\n\nInès",
              targets: [
                { id: "karin@fjordrobotics.no", kind: "contact", label: "Karin Solberg" },
                { id: "MW-2201", kind: "invoice" },
                { id: "MW-2377", kind: "invoice" },
              ],
            },
            { kind: "text", text: "Sent to [[contact:Karin Solberg]]. I'll look for a reply on Monday and flag [[member:Fjord Robotics]] to Salma if nothing comes back by Dec 31." },
          ],
        },
        {
          label: "Which members renew in January?",
          sources: ["Contracts", "Badge use"],
          steps: [
            { input: "renewal between Jan 1 and Jan 31", kind: "tool", name: "Search contracts", result: "4 contracts, €38,400 a month" },
            { input: "4 accounts", kind: "tool", name: "Score renewal risk", result: "Lotus Commerce at risk, the others look safe" },
            {
              kind: "text",
              text: "Four members renew in January, **€38,400 a month** in all:\n\n- [[member:Bosphorus Systems]]\n- [[member:Lotus Commerce]], the one to watch: badge use is down 40% since October and their last invoice was late\n- [[member:Synergy Tech]]\n- [[member:Vistula Software]]",
            },
          ],
        },
      ],
      role: "Finance",
    },
    {
      access: [
        { id: "rooms", label: "Room bookings", mode: "auto" },
        { id: "issues", label: "Building issues", mode: "auto" },
        { id: "vendors", label: "Call vendors", mode: "ask" },
      ],
      aura: "moss",
      id: "keeper",
      name: "Keeper",
      prompts: [
        {
          label: "Why is it cold in office 3.2?",
          sources: ["OPS-479", "Riverside sensors"],
          steps: [
            { input: "room: 3.2, last 24h", kind: "tool", name: "Read sensors", result: "16°C since 06:10, the valve reports closed" },
            { input: "OPS-479", kind: "tool", name: "Open the issue", result: "Reported by Lotus Commerce at 08:40" },
            {
              action: "Book Nordic Heating for today 14:00",
              kind: "approve",
              preview: "Visit: Riverside, office 3.2\nProblem: radiator valve stuck closed since 06:10\nAccess: front desk badge, ask for Karim",
              targets: [
                { id: "nordic-heating", kind: "company", label: "Nordic Heating" },
                { id: "OPS-479", kind: "issue" },
              ],
            },
            { kind: "text", text: "Booked for 14:00. I told [[member:Lotus Commerce]], and moved their 13:00 meeting to [[room:Room 2B]], which is warm." },
          ],
        },
      ],
      role: "Facilities",
    },
  ],
  history: [
    { agent: "ledger", id: "h0", prompt: "Chase what Fjord Robotics owes", waiting: true, when: "Today" },
    { agent: "ledger", id: "h1", prompt: "Which members renew in January?", when: "Yesterday" },
    { agent: "keeper", id: "h2", prompt: "Why is it cold in office 3.2?", when: "Dec 21" },
  ],
  models: agentModels,
  records: agentRecords,
  you: "Inès Laurent",
};
