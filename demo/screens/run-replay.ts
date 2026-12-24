import type { RunAccount, RunEmail, RunStep } from "@/components/screens/run-replay";

/** An agent run at Meridian Works: find team plans at risk before renewal and draft outreach. */
export const accounts: RunAccount[] = [
  { company: "Halcyon Freight", contact: "Ines Duarte", email: "ines@halcyon.example", score: 0.86, arr: "€84k" },
  { company: "Brightwater Labs", contact: "Theo Marsh", email: "theo@brightwater.example", score: 0.81, arr: "€62k" },
  { company: "Copperline", contact: "Ana Petrov", email: "ana@copperline.example", score: 0.77, arr: "€45k" },
  { company: "Northgate Health", contact: "Sam Okoro", email: "sam@northgate.example", score: 0.72, arr: "€120k" },
  { company: "Juniper & Vale", contact: "Lena Fischer", email: "lena@junipervale.example", score: 0.69, arr: "€38k" },
  { company: "Orbit Supply", contact: "Kai Tanaka", email: "kai@orbitsupply.example", score: 0.67, arr: "€29k" },
  { company: "Mosswood", contact: "Priya Nair", email: "priya@mosswood.example", score: 0.65, arr: "€51k" },
  { company: "Tidewell", contact: "Owen Price", email: "owen@tidewell.example", score: 0.64, arr: "€33k" },
  { company: "Larkspur Media", contact: "Rosa Lind", email: "rosa@larkspur.example", score: 0.63, arr: "€26k" },
  { company: "Fieldnote", contact: "Ben Adler", email: "ben@fieldnote.example", score: 0.62, arr: "€41k" },
  { company: "Cinder Robotics", contact: "Mei Chen", email: "mei@cinder.example", score: 0.61, arr: "€97k" },
  { company: "Paloma Travel", contact: "Luis Ortega", email: "luis@paloma.example", score: 0.6, arr: "€22k" },
];
export const steps: RunStep[] = [
  {
    title: "Pull team plans renewing in 90 days",
    tools: [
      {
        name: "members.search_plans",
        kind: "db",
        args: { renews_within: "90d", plan: "team" },
        result: "41 accounts",
        ms: 1100,
        tokens: 820,
      },
    ],
    thought: "41 is too many to personalise well. Narrowing with front desk and support signals first.",
  },
  {
    title: "Read recent member requests",
    tools: [
      { name: "helpdesk.list_threads", kind: "search", args: { accounts: 41, since: "30d" }, result: "128 threads", ms: 1300, tokens: 2400 },
      {
        name: "helpdesk.sentiment",
        kind: "search",
        args: { threads: 128 },
        result: "19 accounts trending negative",
        ms: 1100,
        tokens: 1900,
        failsOnce: "429 Too Many Requests · retrying in 2s",
      },
    ],
  },
  {
    title: "Score churn risk",
    tools: [
      { name: "python.run", kind: "code", args: { script: "score_churn.py", accounts: 19 }, result: "12 accounts ≥ 0.60", ms: 1500, tokens: 1300 },
    ],
    reveal: "accounts",
    thought: "Halcyon and Brightwater both raised the September double charge for meeting rooms. Leading with the billing fix.",
  },
  {
    title: "Draft personalised outreach",
    tools: [
      { name: "docs.create_draft", kind: "doc", args: { template: "renewal-check-in", accounts: 12 }, result: "12 drafts", ms: 900, tokens: 3100 },
    ],
    reveal: "email",
  },
  {
    title: "Send emails from the members inbox",
    approval: {
      title: "Send renewal emails?",
      description: "Renewal Scout wants to send from maya@meridianworks.co. Untick anyone you'd rather call.",
      tool: { name: "mail.send_batch", kind: "send", args: { from: "maya@meridianworks.co", template: "renewal-check-in" }, result: "{n} sent · 0 bounced", ms: 1400, tokens: 400 },
    },
  },
  {
    title: "Log follow-ups in the members tracker",
    tools: [
      { name: "members.create_tasks", kind: "task", args: { owner: "maya", due: "+3d" }, result: "Follow-ups due Friday", ms: 900, tokens: 600 },
    ],
  },
];
export const email: RunEmail = {
  to: "Ines Duarte <ines@halcyon.example>",
  subject: "Your September invoice, and your team plan renewal",
  highlights: ["Sep double charge", "Renews Nov 14", "Wants a bigger room"],
  body: "Hi Ines,\n\nThanks for flagging the double charge on your September invoice. You were right, and the fix ships with the October invoices. I've credited the difference to your account, so there's nothing more to do on your side.\n\nBefore your renewal on November 14, I'd love 20 minutes to show you the larger team room your dispatch team asked about at Atlas House. Would Tuesday or Thursday afternoon work?\n\nBest,\nMaya",
};
