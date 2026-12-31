import type { AgentScriptStep, AgentTask } from "@/lib/agent";
import { worstCompany, worstEmail } from "@/demo/worst";

/**
 * A planned run: the sales agent follows up Kestrel Labs after Monday's
 * tour. It keeps a plan up to date as it goes, reports tokens step by
 * step, and stops once for an approval before it holds a room. The run
 * stats and task list previews play it.
 */

/** The tasks as one list, each step changing only what moved. */
function plan(tasks: [string, string][], states: AgentTask["state"][], details: Record<number, string> = {}): AgentTask[] {
  return tasks.map(([id, label], i) => ({ detail: details[i], id, label, state: states[i] ?? "pending" }));
}

const TASKS: [string, string][] = [
  ["k1", "Read the tour notes"],
  ["k2", "Find a room for a second visit"],
  ["k3", "Draft the follow-up"],
  ["k4", "Attach the price sheet"],
  ["k5", "Hold the room"],
  ["k6", "Log it on the lead"],
];

const DONE_1 = { 0: "3 pages" };
const DONE_2 = { ...DONE_1, 1: "Wharf, Thu 14:00" };
const DONE_4 = { ...DONE_2, 2: "To Maya Lindqvist", 3: "Not in the notes" };

export const agentPlanScript: AgentScriptStep[] = [
  { event: { model: "cadence-2", type: "run.start" }, wait: 0 },
  { event: { id: "plan", tasks: plan(TASKS, ["running"]), type: "tasks" }, wait: 200 },
  { event: { id: "th1", text: "Kestrel toured Riverside on Monday with four people and asked about a second visit for their CTO. ", type: "thinking.delta" }, wait: 250 },
  { event: { id: "th1", text: "I'll read the notes, find a free room, then draft the follow-up around it.", type: "thinking.delta" }, wait: 300 },
  { event: { id: "th1", type: "thinking.end" }, wait: 250 },
  { event: { inputTokens: 1840, outputTokens: 62, type: "usage" }, wait: 0 },
  { event: { id: "t1", input: '{"lead":"Kestrel Labs","kind":"tour"}', label: "Read the tour notes", tool: "leads.notes", type: "tool.start" }, wait: 150 },
  { event: { id: "t1", result: "Mon Dec 29, Riverside. Four visitors. Asked about 12 desks from March and a call room.", type: "tool.end" }, wait: 750 },
  { event: { inputTokens: 1260, outputTokens: 48, type: "usage" }, wait: 0 },
  { event: { id: "plan", tasks: plan(TASKS, ["done", "running"], DONE_1), type: "tasks" }, wait: 120 },
  { event: { id: "t2", input: '{"location":"Riverside","seats":6,"days":["Thu"]}', label: "Checked room availability", tool: "rooms.availability", type: "tool.start" }, wait: 160 },
  { event: { id: "t2", result: "Wharf: Thu 14:00 to 16:00\nLock Keeper: Thu 10:00 to 11:00", type: "tool.end" }, wait: 900 },
  { event: { inputTokens: 980, outputTokens: 40, type: "usage" }, wait: 0 },
  { event: { id: "plan", tasks: plan(TASKS, ["done", "done", "running"], DONE_2), type: "tasks" }, wait: 120 },
  { event: { id: "t3", input: '{"to":"maya@kestrel-labs.io","template":"tour-follow-up"}', label: "Drafted the follow-up", tool: "mail.draft", type: "tool.start" }, wait: 160 },
  { event: { id: "t3", result: "Draft saved: \"Your second visit to Riverside\"", type: "tool.end" }, wait: 1100 },
  { event: { inputTokens: 2120, outputTokens: 410, type: "usage" }, wait: 0 },
  { event: { id: "plan", tasks: plan(TASKS, ["done", "done", "done", "skipped", "running"], DONE_4), type: "tasks" }, wait: 160 },
  { event: { action: "Hold Wharf for Kestrel Labs", id: "ap1", preview: "Wharf, Riverside · Thu Jan 8, 14:00 to 16:00 · 6 seats", type: "approval.request" }, wait: 300 },
  { event: { approved: true, id: "ap1", type: "approval.resolve" }, wait: 2200 },
  { event: { id: "t4", input: '{"room":"Wharf","from":"2027-01-08T14:00","to":"2027-01-08T16:00"}', label: "Held Wharf", tool: "bookings.hold", type: "tool.start" }, wait: 120 },
  { event: { id: "t4", result: "Held until Jan 6, 18:00", type: "tool.end" }, wait: 650 },
  { event: { id: "plan", tasks: plan(TASKS, ["done", "done", "done", "skipped", "done", "running"], { ...DONE_4, 4: "Until Jan 6" }), type: "tasks" }, wait: 120 },
  { event: { id: "t5", input: '{"lead":"Kestrel Labs","note":"Follow-up drafted, Wharf held Thu 14:00"}', label: "Logged it on the lead", tool: "leads.log", type: "tool.start" }, wait: 140 },
  { event: { id: "t5", result: "Logged", type: "tool.end" }, wait: 500 },
  { event: { inputTokens: 1540, outputTokens: 120, type: "usage" }, wait: 0 },
  { event: { id: "plan", tasks: plan(TASKS, ["done", "done", "done", "skipped", "done", "done"], { ...DONE_4, 4: "Until Jan 6" }), type: "tasks" }, wait: 120 },
  { event: { id: "a1", text: "The follow-up to Maya is drafted and Wharf is held for Thursday at 14:00.", type: "text.delta" }, wait: 200 },
  { event: { id: "a1", type: "text.end" }, wait: 100 },
  { event: { stop: "done", type: "run.end" }, wait: 0 },
];

const WORST_TASKS: [string, string][] = [
  ["w1", "Search every unpaid invoice and unapplied credit note across Atlas House, Riverside and Canal Studio"],
  ["w2", "Read the bank feed"],
  ["w3", `Match payments to ${worstCompany}`],
  ["w4", "Dedupe"],
  ["w5", "Group by location"],
  ["w6", "Find billing contacts"],
  ["w7", "Check past reminders"],
  ["w8", "Read open disputes"],
  ["w9", "Draft the summary"],
  ["w10", "Send it"],
  ["w11", "Log the chase on each member"],
  ["w12", "Schedule a check for Monday"],
];

const BANK = "Timed out after 30s (HTTP 504 from https://bank-gateway.meridianworks.example.com/v2/accounts/MW-OPS-EUR-01/transactions)";

/** The break-ui plan: twelve tasks, long labels, a failure with an unbroken address, huge token counts, a stop mid-task. */
export const worstAgentPlanScript: AgentScriptStep[] = [
  { event: { model: "w1", type: "run.start" }, wait: 0 },
  { event: { id: "plan", tasks: plan(WORST_TASKS, ["running"]), type: "tasks" }, wait: 200 },
  { event: { id: "t1", label: "Searched every unpaid invoice and unapplied credit note across all three locations", tool: "invoices.search_with_credit_notes", type: "tool.start" }, wait: 150 },
  { event: { id: "t1", result: "1,284 invoices", type: "tool.end" }, wait: 700 },
  { event: { inputTokens: 412_880, outputTokens: 9_640, type: "usage" }, wait: 0 },
  { event: { id: "plan", tasks: plan(WORST_TASKS, ["done", "running"], { 0: "1,284 invoices · €12,345,678.90" }), type: "tasks" }, wait: 100 },
  { event: { id: "t2", label: "Read the bank feed", tool: "bank.feed", type: "tool.start" }, wait: 150 },
  { event: { error: BANK, id: "t2", type: "tool.end" }, wait: 900 },
  { event: { inputTokens: 880_300, outputTokens: 2_210, type: "usage" }, wait: 0 },
  {
    event: { id: "plan", tasks: plan(WORST_TASKS, ["done", "failed", "skipped", "running"], { 0: "1,284 invoices · €12,345,678.90", 1: BANK, 2: `Needs the bank feed for ${worstEmail}` }), type: "tasks" },
    wait: 100,
  },
  { event: { id: "t3", label: "Dedupe", tool: "invoices.dedupe", type: "tool.start" }, wait: 150 },
  { event: { stop: "stopped", type: "run.end" }, wait: 1400 },
];
