import type { AgentRunsProps } from "@/components/screens/agent-runs";

/** Meridian's own agents, and one invoice-chasing run waiting on a person. */
export const agentRuns: Omit<AgentRunsProps, "className" | "onApprove"> = {
  agents: [
    { id: "invoice", name: "Invoice chaser", purpose: "Follows up on late invoices, politely", runsToday: 14, success: 0.93, waiting: 1 },
    { id: "booking", name: "Booking concierge", purpose: "Answers room and desk requests from members", runsToday: 86, success: 0.97, waiting: 0 },
    { id: "facilities", name: "Facilities triage", purpose: "Sorts tickets and pages the right person", runsToday: 23, success: 0.88, waiting: 0 },
    { id: "tours", name: "Tour follow-up", purpose: "Writes to people the day after a tour", runsToday: 5, success: 1, waiting: 0 },
  ],
  run: {
    agent: "invoice",
    draft: {
      body: "Hi Tomás,\n\nYour December invoice (INV-2026-1188, €5,760) didn't go through because the card on file expired in November.\n\nCould you update the card this week? Badges keep working until Jan 3.\n\nThanks,\nLena",
      subject: "Your December invoice for Riverside",
      to: "tomas@fjord.no",
    },
    started: "11:02",
    steps: [
      { detail: "INV-2026-1188 is 23 days late; the second retry was declined.", kind: "read", ms: 420, title: "Read the invoice" },
      { detail: "Card expired 11/26. No reply to the Dec 3 reminder.", kind: "read", ms: 610, title: "Checked the payment history" },
      { detail: "Fjord Robotics renews Feb 28; account owner is Lena Fischer.", kind: "read", ms: 380, title: "Looked up the account" },
      { detail: "Friendly tone: renewal is near and they rated their last visit 9/10.", kind: "think", ms: 1900, title: "Chose how to word it" },
      { detail: "Email to the procurement lead, signed by the account owner.", kind: "draft", ms: 2400, title: "Wrote the email" },
      { detail: "Emails to members wait for a person.", kind: "gate", ms: 0, title: "Waiting for approval" },
      { detail: "Sent from lena@meridian.works.", kind: "send", ms: 700, title: "Send the email" },
      { detail: "Check again on Dec 29.", kind: "schedule", ms: 300, title: "Set a follow-up" },
    ],
  },
};
