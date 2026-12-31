/**
 * One shape for an agent's run, whoever produces it. A model adapter, or a
 * scripted mock, emits `AgentEvent`s; `reduceAgentRun` folds them into an
 * `AgentRun` whose `parts` the agent components draw in order. Components
 * take parts as props and never fetch, so the same screen works on a
 * scripted demo today and a real model later.
 */

/** A single step in a plan the agent keeps up to date. */
export interface AgentTask {
  id: string;
  label: string;
  state: "pending" | "running" | "done" | "failed" | "skipped";
  /** A short result or reason, shown beside the label. */
  detail?: string;
}

export interface AgentTextPart {
  kind: "text";
  id: string;
  text: string;
  /** Still arriving: the components show a caret and fade new words in. */
  streaming: boolean;
}

export interface AgentThinkingPart {
  kind: "thinking";
  id: string;
  text: string;
  streaming: boolean;
  /** Epoch ms, for "Thought for 4s". */
  startedAt: number;
  endedAt?: number;
}

export type AgentToolState = "running" | "done" | "error" | "stopped";

export interface AgentToolPart {
  kind: "tool";
  id: string;
  /** The tool's id, like `invoices.search`. */
  tool: string;
  /** What it did, in words, like "Searched invoices". Falls back to `tool`. */
  label?: string;
  /** The call's input, shown as given (often JSON). */
  input?: string;
  result?: string;
  error?: string;
  state: AgentToolState;
  startedAt: number;
  endedAt?: number;
}

export interface AgentApprovalPart {
  kind: "approval";
  id: string;
  /** What will happen, like "Send 3 reminders". */
  action: string;
  /** What will go out, editable before approving. */
  preview: string;
  state: "waiting" | "approved" | "declined";
}

export interface AgentTasksPart {
  kind: "tasks";
  id: string;
  tasks: AgentTask[];
}

export type AgentPart = AgentTextPart | AgentThinkingPart | AgentToolPart | AgentApprovalPart | AgentTasksPart;

export interface AgentUsage {
  inputTokens: number;
  outputTokens: number;
}

export type AgentStopReason = "done" | "stopped" | "error" | "waiting";

export interface AgentRun {
  parts: AgentPart[];
  usage: AgentUsage;
  /** The model's id, as the model picker names it. */
  model?: string;
  startedAt?: number;
  endedAt?: number;
  /** Set once the run ends or pauses for an approval. */
  stop?: AgentStopReason;
  error?: string;
}

export type AgentEvent =
  | { type: "run.start"; at: number; model?: string }
  | { type: "text.delta"; id: string; text: string }
  | { type: "text.end"; id: string }
  | { type: "thinking.delta"; id: string; text: string; at: number }
  | { type: "thinking.end"; id: string; at: number }
  | { type: "tool.start"; id: string; tool: string; label?: string; input?: string; at: number }
  | { type: "tool.end"; id: string; result?: string; error?: string; at: number }
  | { type: "approval.request"; id: string; action: string; preview: string }
  | { type: "approval.resolve"; id: string; approved: boolean }
  | { type: "tasks"; id: string; tasks: AgentTask[] }
  | { type: "usage"; inputTokens?: number; outputTokens?: number }
  | { type: "run.end"; at: number; stop: AgentStopReason; error?: string };

export const emptyRun: AgentRun = { parts: [], usage: { inputTokens: 0, outputTokens: 0 } };

function upsert<P extends AgentPart>(parts: AgentPart[], id: string, make: () => P, change: (part: P) => P): AgentPart[] {
  const i = parts.findIndex((p) => p.id === id);
  if (i === -1) return [...parts, change(make())];
  const next = parts.slice();
  next[i] = change(parts[i] as P);
  return next;
}

/** Folds one event into a run. Pure, so it works as a `useReducer` reducer. */
export function reduceAgentRun(run: AgentRun, event: AgentEvent): AgentRun {
  switch (event.type) {
    case "run.start":
      return { ...emptyRun, model: event.model ?? run.model, startedAt: event.at };
    case "text.delta":
      return {
        ...run,
        parts: upsert<AgentTextPart>(run.parts, event.id, () => ({ id: event.id, kind: "text", streaming: true, text: "" }), (p) => ({ ...p, text: p.text + event.text })),
      };
    case "text.end":
      return { ...run, parts: upsert<AgentTextPart>(run.parts, event.id, () => ({ id: event.id, kind: "text", streaming: false, text: "" }), (p) => ({ ...p, streaming: false })) };
    case "thinking.delta":
      return {
        ...run,
        parts: upsert<AgentThinkingPart>(
          run.parts,
          event.id,
          () => ({ id: event.id, kind: "thinking", startedAt: event.at, streaming: true, text: "" }),
          (p) => ({ ...p, text: p.text + event.text }),
        ),
      };
    case "thinking.end":
      return {
        ...run,
        parts: upsert<AgentThinkingPart>(
          run.parts,
          event.id,
          () => ({ id: event.id, kind: "thinking", startedAt: event.at, streaming: false, text: "" }),
          (p) => ({ ...p, endedAt: event.at, streaming: false }),
        ),
      };
    case "tool.start":
      return {
        ...run,
        parts: [...run.parts, { id: event.id, input: event.input, kind: "tool", label: event.label, startedAt: event.at, state: "running", tool: event.tool }],
      };
    case "tool.end":
      return {
        ...run,
        parts: run.parts.map((p) =>
          p.kind === "tool" && p.id === event.id ? { ...p, endedAt: event.at, error: event.error, result: event.result, state: event.error ? "error" : "done" } : p,
        ),
      };
    case "approval.request":
      return { ...run, parts: [...run.parts, { action: event.action, id: event.id, kind: "approval", preview: event.preview, state: "waiting" }], stop: "waiting" };
    case "approval.resolve":
      return {
        ...run,
        parts: run.parts.map((p) => (p.kind === "approval" && p.id === event.id ? { ...p, state: event.approved ? "approved" : "declined" } : p)),
        stop: undefined,
      };
    case "tasks":
      return { ...run, parts: upsert<AgentTasksPart>(run.parts, event.id, () => ({ id: event.id, kind: "tasks", tasks: [] }), (p) => ({ ...p, tasks: event.tasks })) };
    case "usage":
      return {
        ...run,
        usage: {
          inputTokens: run.usage.inputTokens + (event.inputTokens ?? 0),
          outputTokens: run.usage.outputTokens + (event.outputTokens ?? 0),
        },
      };
    case "run.end":
      // Anything still open when the run stops is marked as stopped where it stands.
      return {
        ...run,
        endedAt: event.at,
        error: event.error,
        parts: run.parts.map((p) => {
          if (p.kind === "tool" && p.state === "running") return { ...p, endedAt: event.at, state: "stopped" };
          if ((p.kind === "text" || p.kind === "thinking") && p.streaming) return p.kind === "thinking" ? { ...p, endedAt: event.at, streaming: false } : { ...p, streaming: false };
          return p;
        }),
        stop: event.stop,
      };
    default:
      return run;
  }
}

/** One step of a scripted run: an event, after `wait` ms. Times are filled in as it plays. */
export type AgentScriptStep = { wait: number; event: DistributiveOmit<AgentEvent, "at"> };
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

// Every event gets the time it actually played; events without `at` ignore it.
const at = (event: DistributiveOmit<AgentEvent, "at">) => ({ ...event, at: Date.now() }) as AgentEvent;

/**
 * Plays a script of events in real time, for demos and mocks. Text and
 * thinking deltas longer than a word are split into words so they stream.
 * Returns a stop function; `onEnd` runs after the last step.
 */
export function playAgentScript(script: AgentScriptStep[], emit: (event: AgentEvent) => void, options: { wordMs?: number; onEnd?: () => void } = {}) {
  const wordMs = options.wordMs ?? 28;
  const timers: ReturnType<typeof setTimeout>[] = [];
  let t = 0;
  for (const step of script) {
    t += step.wait;
    const e = step.event;
    if ((e.type === "text.delta" || e.type === "thinking.delta") && e.text.includes(" ")) {
      for (const word of e.text.match(/\S+\s*/g) ?? []) {
        const when = t;
        timers.push(setTimeout(() => emit(at({ ...e, text: word })), when));
        t += wordMs;
      }
    } else {
      const when = t;
      timers.push(setTimeout(() => emit(at(e)), when));
    }
  }
  timers.push(setTimeout(() => options.onEnd?.(), t + 1));
  return () => timers.forEach(clearTimeout);
}
