import type { AgentRefToken } from "@/components/blocks/agent-message";
import type { AgentScriptStep } from "@/lib/agent";
import { worstCompany, worstEmail } from "@/demo/worst";

/**
 * The finance agent has read Northwind's account and wants to send a
 * reminder. The run pauses on the approval; what follows depends on the
 * answer, so each answer has its own short tail.
 */
export const agentApprovalScript: AgentScriptStep[] = [
  { event: { model: "cadence-2", type: "run.start" }, wait: 0 },
  { event: { id: "a0", text: "Northwind has never been reminded about [[invoice:MW-2026-0447]], so a friendly first nudge to Veronica should do it.", type: "text.delta" }, wait: 300 },
  { event: { id: "a0", type: "text.end" }, wait: 120 },
  {
    event: {
      action: "Email a reminder to Veronica Han",
      id: "ap1",
      preview:
        "Hi Veronica,\n\nA quick note that invoice MW-2026-0447 (€2,560, due Dec 1) is still open. Could you let me know when it's scheduled? Happy to resend it if it went astray.\n\nThanks,\nInès",
      type: "approval.request",
    },
    wait: 400,
  },
  { event: { stop: "waiting", type: "run.end" }, wait: 0 },
];

export const agentApprovalTargets: AgentRefToken[] = [
  { id: "veronica@northwind.io", kind: "contact", label: "Veronica Han" },
  { id: "MW-2026-0447", kind: "invoice" },
];

/** What the agent does once it hears back. */
export const agentApprovalAfter = {
  approved: [
    { event: { id: "t1", input: '{"to":"veronica@northwind.io","invoice":"MW-2026-0447"}', label: "Sent the reminder", tool: "mail.send", type: "tool.start" }, wait: 150 },
    { event: { id: "t1", result: "Sent at 10:42", type: "tool.end" }, wait: 700 },
    { event: { id: "a1", text: "Sent. I'll look for a reply on Monday and flag it to Salma if nothing comes back.", type: "text.delta" }, wait: 200 },
    { event: { id: "a1", type: "text.end" }, wait: 100 },
    { event: { stop: "done", type: "run.end" }, wait: 0 },
  ],
  declined: [
    { event: { id: "a1", text: "Understood, nothing went out. Tell me what to change and I'll draft it again.", type: "text.delta" }, wait: 250 },
    { event: { id: "a1", type: "text.end" }, wait: 100 },
    { event: { stop: "done", type: "run.end" }, wait: 0 },
  ],
} satisfies Record<"approved" | "declined", AgentScriptStep[]>;

/** The break-ui approval: a long action, a long unbroken draft, a crowd of recipients. */
export const worstAgentApprovalScript: AgentScriptStep[] = [
  { event: { type: "run.start" }, wait: 0 },
  {
    event: {
      action: `Email the overdue summary for every member at Atlas House, Riverside and Canal Studio to ${worstEmail} and copy all fourteen billing contacts`,
      id: "ap1",
      preview: `Hi all,\n\nAttached is the summary of 1,284 unpaid invoices, €12,345,678.90 in all. The largest is ${worstCompany} at €2,104,880.00.\n\nFull export: https://meridianworks.example.com/finance/exports/aged-debt-2026-12-31T23-59-59Z-all-locations-including-credit-notes.csv\n\n1. Riverside: 812\n2. Canal Studio: 301\n3. Atlas House: 171\n\nPlease reply by tomorrow's 9:00 review with anything that's already been paid, disputed or put on a payment plan, so we don't chase it twice.\n\nInès Laurent\nFinance, Meridian Works`,
      type: "approval.request",
    },
    wait: 300,
  },
  { event: { stop: "waiting", type: "run.end" }, wait: 0 },
];

export const worstAgentApprovalTargets: AgentRefToken[] = [
  { id: worstEmail, kind: "contact" },
  ...[
    "Lucas Moreau",
    "Veronica Han",
    "Oliver Okafor",
    "Aleksandra Wiśniewska-Kowalczyk",
    "Jo",
    "Karin Solberg",
    "Salma Haddad",
    "Mateus Oliveira-Santos",
    "Priya Raghunathan",
    "Tomás Ó Briain",
    "Yuki Tanaka",
    "Femi Adeyemi",
    "Lena Fischer",
  ].map((label, i): AgentRefToken => ({ id: `c${i}`, kind: "contact", label })),
  { id: "MW-2026-INTERNATIONAL-000441", kind: "invoice" },
  { id: "m1", kind: "member", label: worstCompany },
];
