import type { AgentSetupProps } from "@/components/screens/agent-setup";

/** Ledger, Meridian's finance agent, live as version 3 and being changed. */
export const agentSetup: Omit<AgentSetupProps, "className"> = {
  instructions: "Chase overdue invoices politely. Never offer discounts. Write as Noah, in short emails. If {member} has an open issue with us, say that we're on it.",
  knowledge: [
    { id: "rules", name: "House rules", on: true, synced: "2 h ago" },
    { id: "prices", name: "Price list 2027", on: true, synced: "Yesterday" },
    { id: "contracts", name: "Member contracts", on: true, synced: "10 min ago" },
    { id: "tone", name: "Email tone guide", on: false, synced: "Dec 2" },
  ],
  limits: { maxSends: 3, never: [], quietHours: true, spend: 0 },
  members: ["Fjord Robotics", "Vistula Software", "Heritage Manufacturing", "Oakline Studio", "Saffron Foods"],
  name: "Ledger",
  role: "Finance",
  samples: {
    firm: "Hi Erik,\n\nInvoice INV-2378 for €6,240 is now 24 days overdue. Please pay it this week from the member portal.\n\nNoah",
    neutral: "Hi Erik,\n\nA reminder that invoice INV-2378 for €6,240 was due on Nov 30. You can pay it from the member portal.\n\nNoah",
    warm: "Hi Erik,\n\nHope the week is going well. Invoice INV-2378 for €6,240 slipped past its Nov 30 due date. Could you take a look when you have a minute?\n\nThanks, Noah",
  },
  schedule: "weekly",
  tasks: [
    {
      id: "chase",
      label: "Chase this week's overdue invoices",
      steps: [
        { id: "s1", result: "5 invoices, €11,410", text: "Find invoices more than 7 days overdue", tool: "invoices" },
        { id: "s2", needs: ["s1"], result: "Lotus Commerce has OPS-479 open", text: "Check members for open issues", tool: "issues" },
        { id: "s3", needs: ["s1"], perMember: true, result: "Drafts ready", text: "Draft a reminder for {n}", tool: "drafts" },
        { id: "s4", needs: ["s3"], perMember: true, result: "Sent", sends: true, text: "Send the reminders", tool: "email" },
        { amount: 40, id: "s5", needs: ["s1"], result: "Fees added", text: "Add a €40 late fee past 30 days", tool: "billing" },
        { id: "s6", needs: ["s4"], result: "Posted", text: "Post a summary in #finance", tool: "chat" },
      ],
    },
    {
      id: "renew",
      label: "Prepare January renewals",
      steps: [
        { id: "r1", result: "4 contracts", text: "List contracts renewing in January", tool: "invoices" },
        { id: "r2", needs: ["r1"], result: "Lotus Commerce at risk", text: "Check open issues for each", tool: "issues" },
        { id: "r3", needs: ["r1"], result: "Drafts ready", text: "Draft renewal notes", tool: "drafts" },
        { id: "r4", needs: ["r3"], result: "Posted", text: "Share the drafts in #finance", tool: "chat" },
      ],
    },
  ],
  tools: [
    { does: "Read invoices and payments", id: "invoices", name: "Invoices", permission: "auto" },
    { does: "Read the issue tracker", id: "issues", name: "Issues", permission: "auto" },
    { does: "Write drafts, nothing is sent", id: "drafts", name: "Drafts", permission: "auto" },
    { does: "Send email as Noah", id: "email", name: "Email", permission: "ask" },
    { does: "Change invoices and add fees", id: "billing", name: "Billing", permission: "off" },
    { does: "Post in team channels", id: "chat", name: "Team chat", permission: "ask" },
  ],
  tone: "neutral",
  variables: ["member", "invoice", "amount", "due date"],
  version: 3,
};
