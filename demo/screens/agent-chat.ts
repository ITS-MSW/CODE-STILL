import type { AgentChatProps } from "@/components/screens/agent-chat";

/** Meridian's finance agent, chasing what Fjord Robotics owes. */
export const agentChat: Omit<AgentChatProps, "className"> = {
  agent: "Ledger, finance agent",
  prompts: [
    {
      label: "Chase what Fjord Robotics owes",
      steps: [
        { input: "customer: Fjord Robotics, status: overdue", kind: "tool", name: "Search invoices", result: "2 invoices, €10,180, oldest 118 days" },
        { input: "Fjord Robotics", kind: "tool", name: "Read the account", result: "Billing contact Karin Solberg, 15 seats at Canal Studio" },
        { input: "last 90 days", kind: "tool", name: "Check past reminders", result: "Reminded Nov 18 and Dec 3, no reply" },
        {
          action: "Send a reminder to karin@fjordrobotics.no",
          kind: "approve",
          preview: "Hi Karin,\n\nTwo invoices are still open: MW-2201 (€4,420) and MW-2377 (€5,760). Could you let me know when they'll be paid? Happy to split them if that helps.\n\nInès",
        },
        { kind: "text", text: "Sent. I'll check for a reply on Monday and flag the account to Salma if nothing comes back by Dec 31." },
      ],
    },
    {
      label: "Which members renew in January?",
      steps: [
        { input: "renewal between Jan 1 and Jan 31", kind: "tool", name: "Search contracts", result: "4 contracts, €38,400 a month" },
        { input: "4 accounts", kind: "tool", name: "Score renewal risk", result: "Lotus Commerce at risk, the others look safe" },
        { kind: "text", text: "Four members renew in January: Bosphorus Systems, Lotus Commerce, Synergy Tech and Vistula Software. Lotus Commerce is the one to watch: badge use is down 40% since October and their last invoice was late." },
      ],
    },
  ],
  you: "Inès Laurent",
};
