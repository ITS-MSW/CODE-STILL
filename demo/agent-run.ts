"use client";

import * as React from "react";
import { type AgentRun, type AgentScriptStep, emptyRun, playAgentScript, reduceAgentRun } from "@/lib/agent";
import { worstCompany, worstEmail, worstFile } from "@/demo/worst";

/**
 * One agent run, scripted: Inès asks the finance agent to chase what Atlas
 * House members owe. It thinks, calls four tools, then answers with record
 * links. The agent message, thinking and tool call previews all play it.
 */
export const agentRunPrompt = {
  files: ["Atlas House aged debt.xlsx"],
  text: "Chase overdue invoices at Atlas House",
};

const THOUGHTS = [
  "Atlas House has three members with invoices past due. ",
  "I'll pull the overdue list first, then find who handles billing at each company so reminders reach the right person. ",
  "Northwind paid late once in October, so a softer tone there. ",
  "Quantum Innovations has never been late, which makes their open invoice odd. ",
  "Worth checking whether it was disputed before anyone chases it.",
];

const ANSWER = [
  "Three invoices at Atlas House are overdue, **€22,760** in all.\n\n",
  "- [[invoice:MW-2026-0414]] from [[member:Synergy Tech]], €4,200, 34 days late after two reminders. A call to Lucas Moreau will land better than a third email.\n",
  "- [[invoice:MW-2026-0447]] from [[member:Northwind Analytics]], €2,560, 30 days late and never reminded. A friendly nudge to Veronica Han should do it.\n",
  "- [[invoice:MW-2026-0433]] from [[member:Quantum Innovations]], €16,000, on hold: Oliver Okafor disputes the seat count, 40 billed and 36 in use since December 1.\n\n",
  "I'd send the Northwind reminder today and raise a `credit note` for 4 seats (€1,600) before chasing Quantum. Want me to draft both?",
];

export const agentRunScript: AgentScriptStep[] = [
  { event: { model: "meridian-standard", type: "run.start" }, wait: 0 },
  ...THOUGHTS.map((text, i): AgentScriptStep => ({ event: { id: "th1", text, type: "thinking.delta" }, wait: i === 0 ? 350 : 380 })),
  { event: { id: "th1", type: "thinking.end" }, wait: 300 },
  {
    event: { id: "t1", input: '{"location":"Atlas House","status":"overdue"}', label: "Searched invoices", tool: "invoices.search", type: "tool.start" },
    wait: 200,
  },
  {
    event: {
      id: "t1",
      result:
        '[{"number":"MW-2026-0414","member":"Synergy Tech","amount":4200,"daysLate":34},{"number":"MW-2026-0447","member":"Northwind Analytics","amount":2560,"daysLate":30},{"number":"MW-2026-0433","member":"Quantum Innovations","amount":16000,"daysLate":16}]',
      type: "tool.end",
    },
    wait: 900,
  },
  {
    event: { id: "t2", input: '{"members":["Synergy Tech","Northwind Analytics","Quantum Innovations"],"role":"billing"}', label: "Looked up billing contacts", tool: "members.lookup", type: "tool.start" },
    wait: 160,
  },
  {
    event: { id: "t2", result: "Synergy Tech: Lucas Moreau, lucas@synergy.tech\nNorthwind Analytics: Veronica Han, veronica@northwind.io\nQuantum Innovations: Oliver Okafor, oliver@quantum.ai", type: "tool.end" },
    wait: 700,
  },
  { event: { id: "t3", input: '{"invoices":["MW-2026-0414","MW-2026-0447","MW-2026-0433"],"days":60}', label: "Checked past reminders", tool: "reminders.history", type: "tool.start" }, wait: 160 },
  { event: { id: "t3", result: "MW-2026-0414: reminded Dec 8 and Dec 18\nMW-2026-0447: no reminders\nMW-2026-0433: on hold since Dec 16", type: "tool.end" }, wait: 600 },
  { event: { id: "t4", input: '{"invoice":"MW-2026-0433"}', label: "Read the dispute", tool: "disputes.read", type: "tool.start" }, wait: 160 },
  { event: { id: "t4", result: "Opened by Oliver Okafor on Dec 16: billed for 40 seats, 36 in use since Dec 1. No reply from us yet.", type: "tool.end" }, wait: 800 },
  { event: { inputTokens: 3412, outputTokens: 286, type: "usage" }, wait: 0 },
  ...ANSWER.map((text, i): AgentScriptStep => ({ event: { id: "a1", text, type: "text.delta" }, wait: i === 0 ? 260 : 120 })),
  { event: { id: "a1", type: "text.end" }, wait: 120 },
  { event: { stop: "done", type: "run.end" }, wait: 0 },
];

/**
 * The same run cut down to some kinds of event, for a preview that shows
 * only its own part. Steps of other kinds drop out with their waits.
 */
export function agentRunSteps(kinds: ("thinking" | "tool" | "text")[], script: AgentScriptStep[] = agentRunScript): AgentScriptStep[] {
  return script.filter(({ event }) => {
    const kind = event.type.split(".")[0];
    return kind === "run" || kind === "usage" || (kinds as string[]).includes(kind);
  });
}

/** The break-ui run: a long prompt, a sprawling thought, a failed and a stopped call, long refs and an unbroken address. */
export const worstAgentRunPrompt = {
  files: [worstFile, "aged-debt-export-2026-12-31T23-59-59Z.csv", "Atlas House aged debt.xlsx", "Notes.txt"],
  text: `Go through every member at Atlas House, Riverside and Canal Studio, find anything unpaid for more than 14 days including credit notes we forgot to apply, and email ${worstEmail} a summary before tomorrow's 9:00 review`,
};

export const worstAgentRunScript: AgentScriptStep[] = [
  { event: { type: "run.start" }, wait: 0 },
  {
    event: {
      id: "th1",
      text: "Three locations and every member means a lot of invoices so I should search per location rather than all at once because the bank feed tends to time out on large ranges and I also need to cross check credit notes that were issued but never applied against the invoice they were meant for which is usually the case for seat changes mid month",
      type: "thinking.delta",
    },
    wait: 300,
  },
  { event: { id: "th1", type: "thinking.end" }, wait: 200 },
  {
    event: {
      id: "t1",
      input: '{"locations":["Atlas House","Riverside","Canal Studio"],"olderThanDays":14,"includeCreditNotes":true,"cursor":"eyJvZmZzZXQiOjEyODQsImxpbWl0Ijo1MDAsInNvcnQiOiJkdWVfYXNjIn0"}',
      label: "Searched every unpaid invoice and unapplied credit note across all three locations",
      tool: "invoices.search_with_credit_notes_and_adjustments",
      type: "tool.start",
    },
    wait: 150,
  },
  { event: { id: "t1", result: `1,284 invoices · €12,345,678.90 outstanding · oldest 412 days\nLargest: ${worstCompany}, €2,104,880.00`, type: "tool.end" }, wait: 700 },
  { event: { id: "t2", input: '{"account":"MW-OPS-EUR-01","from":"2025-11-15"}', label: "Read the bank feed", tool: "bank.feed", type: "tool.start" }, wait: 150 },
  { event: { error: "Timed out after 30s waiting for the bank feed (HTTP 504 from https://bank-gateway.meridianworks.example.com/v2/accounts/MW-OPS-EUR-01/transactions)", id: "t2", type: "tool.end" }, wait: 800 },
  { event: { id: "t3", input: "{}", tool: "members.lookup", type: "tool.start" }, wait: 150 },
  { event: { id: "t3", result: "", type: "tool.end" }, wait: 300 },
  { event: { id: "t4", input: `{"to":"${worstEmail}"}`, label: "Drafted the summary", tool: "mail.draft", type: "tool.start" }, wait: 150 },
  { event: { stop: "stopped", type: "run.end" }, wait: 900 },
];

/** A worst-case answer, played on its own: long refs, an unbroken address, a numbered list that runs past nine. */
export const worstAgentAnswer: AgentScriptStep[] = [
  { event: { type: "run.start" }, wait: 0 },
  {
    event: {
      id: "a1",
      text: `I found **1,284 unpaid invoices**, €12,345,678.90 in all. The biggest is [[member:${worstCompany}]] with [[invoice:MW-2026-INTERNATIONAL-000441]].\n\n1. Riverside: 812\n2. Canal Studio: 301\n3. Atlas House: 171\n4. Unassigned\n5. Credit notes\n6. Disputed\n7. Written off\n8. On payment plans\n9. Paid since the search\n10. Duplicates, see \`invoices.dedupe --location=all --dry-run\`\n\nThe summary goes to ${worstEmail} once you approve. [[file:${worstFile}]] [[unknown:x]] [[broken`,
      type: "text.delta",
    },
    wait: 200,
  },
  { event: { id: "a1", type: "text.end" }, wait: 200 },
  { event: { stop: "done", type: "run.end" }, wait: 0 },
];

/**
 * Plays a script into a run for previews: starts on mount, `play` replays
 * from the top, `stop` ends it where it stands, as a host's Stop would.
 */
export function useScriptedRun(script: AgentScriptStep[]) {
  const [run, dispatch] = React.useReducer(reduceAgentRun, emptyRun);
  const [playing, setPlaying] = React.useState(false);
  const cancel = React.useRef<(() => void) | null>(null);
  const play = React.useCallback(() => {
    cancel.current?.();
    setPlaying(true);
    cancel.current = playAgentScript(script, dispatch, { onEnd: () => setPlaying(false) });
  }, [script]);
  const stop = React.useCallback(() => {
    cancel.current?.();
    cancel.current = null;
    dispatch({ at: Date.now(), stop: "stopped", type: "run.end" });
    setPlaying(false);
  }, []);
  React.useEffect(() => {
    const first = setTimeout(play, 400);
    return () => {
      clearTimeout(first);
      cancel.current?.();
    };
  }, [play]);
  return { play, playing, run: run as AgentRun, stop };
}
