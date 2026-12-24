import type { AgentRun, AgentRunsProps, AgentStep } from "@/components/screens/agent-runs";

const booking = (who: string, ask: string, room: string): AgentStep[] => [
  { detail: `${who}: “${ask}”`, input: `{ "from": "${who}", "channel": "member app" }`, kind: "read", ms: 380, title: "Read the request" },
  { detail: `${room} is free and fits.`, input: `{ "location": "Riverside", "date": "2026-12-24" }`, kind: "read", ms: 640, title: "Checked the room calendar" },
  { detail: `Held ${room} and wrote back.`, kind: "send", ms: 520, title: "Booked and replied" },
];

const invoiceSteps: AgentStep[] = [
  { detail: "INV-2026-1188 is 23 days late; the second retry was declined.", input: `{ "invoice": "INV-2026-1188", "amount": 5760, "currency": "EUR" }`, kind: "read", ms: 420, title: "Read the invoice" },
  { detail: "Card expired 11/26. No reply to the Dec 3 reminder.", kind: "read", ms: 610, title: "Checked the payment history" },
  { detail: "Fjord Robotics renews Feb 28; account owner is Lena Fischer.", kind: "read", ms: 380, title: "Looked up the account" },
  { detail: "Friendly tone: renewal is near and they rated their last visit 9/10.", kind: "think", ms: 1900, title: "Chose how to word it" },
  { detail: "Email to the procurement lead, signed by the account owner.", kind: "draft", ms: 2400, title: "Wrote the email" },
  { detail: "Emails to members wait for a person.", kind: "gate", ms: 0, title: "Waiting for approval" },
  { detail: "Sent from lena@meridian.works.", kind: "send", ms: 700, title: "Send the email" },
  { detail: "Check again on Dec 29.", kind: "schedule", ms: 300, title: "Set a follow-up" },
];

const runs: AgentRun[] = [
  {
    agent: "invoice",
    cost: 0.041,
    draft: {
      body: "Hi Tomás,\n\nYour December invoice (INV-2026-1188, €5,760) didn't go through because the card on file expired in November.\n\nCould you update the card this week? Badges keep working until Jan 3.\n\nThanks,\nLena",
      subject: "Your December invoice for Riverside",
      to: "tomas@fjord.no",
    },
    id: "r-1188",
    reached: 5,
    started: "11:02",
    status: "waiting",
    steps: invoiceSteps,
    title: "Fjord Robotics, INV-2026-1188",
    trigger: "schedule",
  },
  {
    agent: "invoice",
    cost: 0.032,
    id: "r-1171",
    started: "10:40",
    status: "done",
    steps: [
      { detail: "INV-2026-1171 is 9 days late.", kind: "read", ms: 400, title: "Read the invoice" },
      { detail: "Vistula has paid every invoice this year.", kind: "think", ms: 1200, title: "Chose how to word it" },
      { detail: "Approved by Noah Berger at 10:44.", kind: "gate", ms: 0, title: "Approved" },
      { detail: "Sent from noah@meridian.works.", kind: "send", ms: 600, title: "Sent the email" },
    ],
    title: "Vistula Software, INV-2026-1171",
    trigger: "schedule",
  },
  {
    agent: "invoice",
    cost: 0.018,
    error: "The payment provider didn't answer within 20 seconds.",
    id: "r-1160",
    started: "09:15",
    status: "failed",
    steps: [
      { detail: "INV-2026-1160, €2,050.", kind: "read", ms: 420, title: "Read the invoice" },
      { detail: "Request timed out after 20 s.", input: `{ "provider": "payments", "invoice": "INV-2026-1160", "timeout": 20000 }`, kind: "fail", ms: 20000, title: "Checked the payment history" },
    ],
    title: "Heritage Manufacturing, INV-2026-1160",
    trigger: "schedule",
  },
  { agent: "booking", cost: 0.006, id: "r-b31", started: "11:20", status: "done", steps: booking("Yuki Tanaka", "A quiet room for a call at 14:00", "Booth 3"), title: "Booth for Yuki Tanaka", trigger: "message" },
  { agent: "booking", cost: 0.007, id: "r-b30", started: "11:08", status: "done", steps: booking("Saffron Foods", "Room for 8 tomorrow morning", "Room 2B"), title: "Room 2B for Saffron Foods", trigger: "message" },
  {
    agent: "booking",
    cost: 0.004,
    id: "r-b29",
    started: "10:51",
    status: "cancelled",
    steps: [{ detail: "Karim Haddad: “Cancel that, I'll walk over”", kind: "read", ms: 300, title: "Read the request" }],
    title: "Desk for Karim Haddad",
    trigger: "message",
  },
  {
    agent: "facilities",
    cost: 0.012,
    id: "r-f12",
    started: "08:41",
    status: "done",
    steps: [
      { detail: "Lotus Commerce: “Office 3.2 is freezing.”", kind: "read", ms: 350, title: "Read the ticket" },
      { detail: "16°C since 06:10; the valve reports closed.", kind: "read", ms: 900, title: "Read the sensors" },
      { detail: "Heating, urgent. Paged Karim.", kind: "send", ms: 500, title: "Paged the right person" },
    ],
    title: "OPS-479, office 3.2 is cold",
    trigger: "event",
  },
  {
    agent: "tours",
    cost: 0.009,
    id: "r-t4",
    started: "09:00",
    status: "done",
    steps: [
      { detail: "Toured Canal Studio yesterday with Inès.", kind: "read", ms: 300, title: "Read the tour notes" },
      { detail: "Thank-you note with the day-pass link.", kind: "draft", ms: 1400, title: "Wrote the note" },
      { detail: "Follow-ups after tours are allowed without asking.", kind: "send", ms: 500, title: "Sent the note" },
    ],
    title: "Follow-up for Pierre Martin",
    trigger: "schedule",
  },
];

/** Meridian's own agents on Dec 24, 2026: one run waits on a person, one failed. */
export const agentRuns: Omit<AgentRunsProps, "className" | "onApprove"> = {
  agents: [
    { hourly: [1, 2, 0, 3, 2, 1, 2, 3], id: "invoice", name: "Invoice chaser", purpose: "Follows up on late invoices, politely", runsToday: 14, success: 0.93 },
    { hourly: [6, 9, 12, 14, 11, 10, 13, 11], id: "booking", name: "Booking concierge", purpose: "Answers room and desk requests from members", runsToday: 86, success: 0.97 },
    { hourly: [2, 3, 5, 4, 2, 3, 2, 2], id: "facilities", name: "Facilities triage", purpose: "Sorts tickets and pages the right person", runsToday: 23, success: 0.88 },
    { hourly: [0, 1, 0, 2, 1, 0, 1, 0], id: "tours", name: "Tour follow-up", purpose: "Writes to people the day after a tour", runsToday: 5, success: 1 },
  ],
  incoming: [
    { agent: "booking", cost: 0.006, id: "live-1", started: "Now", status: "running", steps: booking("Lena Fischer", "Phone booth for 20 minutes", "Booth 1"), title: "Booth for Lena Fischer", trigger: "message" },
    { agent: "booking", cost: 0.008, id: "live-2", started: "Now", status: "running", steps: booking("Oakline Studio", "Big room on Monday for a workshop", "The Library"), title: "Library for Oakline Studio", trigger: "message" },
  ],
  runs,
};
