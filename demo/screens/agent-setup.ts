import type { AgentSetupProps } from "@/components/screens/agent-setup";

/** Ledger, Meridian's finance agent, being set up to chase invoices. */
export const agentSetup: Omit<AgentSetupProps, "className"> = {
  instructions: "Chase overdue invoices politely. Never offer discounts. Write as Noah, in short emails. If a member has an open issue with us, mention that we're on it.",
  name: "Ledger",
  steps: [
    { id: "s1", text: "Find invoices more than 7 days overdue", tool: "invoices" },
    { id: "s2", needs: ["s1"], text: "Check each member for open issues", tool: "issues" },
    { id: "s3", needs: ["s1"], text: "Draft a reminder for each member", tool: "drafts" },
    { id: "s4", needs: ["s3"], text: "Send the reminders", tool: "email" },
    { id: "s5", needs: ["s1"], text: "Add a late fee to invoices over 30 days", tool: "billing" },
    { id: "s6", needs: ["s4"], text: "Post a summary in #finance", tool: "chat" },
  ],
  task: "Chase this week's overdue invoices",
  tools: [
    { does: "Read invoices and payments", id: "invoices", name: "Invoices", permission: "auto" },
    { does: "Read the issue tracker", id: "issues", name: "Issues", permission: "auto" },
    { does: "Write drafts, nothing is sent", id: "drafts", name: "Drafts", permission: "auto" },
    { does: "Send email as a staff member", id: "email", name: "Email", permission: "ask" },
    { does: "Change invoices and add fees", id: "billing", name: "Billing", permission: "off" },
    { does: "Post in team channels", id: "chat", name: "Team chat", permission: "ask" },
  ],
};
