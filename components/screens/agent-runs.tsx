"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import {
  BanIcon,
  BotIcon,
  CalendarIcon,
  CheckIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClockIcon,
  EyeIcon,
  HandIcon,
  MessageSquareIcon,
  PencilIcon,
  PlayIcon,
  RotateCwIcon,
  SearchIcon,
  SendIcon,
  ShieldCheckIcon,
  SparklesIcon,
  WebhookIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Spinner } from "@/components/base/spinner";
import { Switch } from "@/components/base/switch";
import { Textarea } from "@/components/base/textarea";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type StepKind = "read" | "think" | "draft" | "gate" | "send" | "schedule" | "fail";
export type RunStatus = "running" | "waiting" | "done" | "failed" | "cancelled";
export type RunTrigger = "schedule" | "message" | "event" | "manual";

export interface AgentStep {
  kind: StepKind;
  title: string;
  detail: string;
  ms: number;
  /** What the step was given, shown on request. */
  input?: string;
}

export interface Agent {
  id: string;
  name: string;
  purpose: string;
  runsToday: number;
  success: number;
  /** Runs per hour since the morning. */
  hourly: number[];
}

export type Draft = { to: string; subject: string; body: string };

export interface AgentRun {
  id: string;
  agent: string;
  title: string;
  started: string;
  status: RunStatus;
  trigger: RunTrigger;
  steps: AgentStep[];
  cost: number;
  /** Steps finished so far, for a run that is waiting or running. */
  reached?: number;
  draft?: Draft;
  error?: string;
}

export interface AgentRunsProps {
  agents: Agent[];
  runs: AgentRun[];
  /** Runs that start while the screen is open. */
  incoming?: AgentRun[];
  /** Called with the email as approved, edits included. Resolve when sent. */
  onApprove: (draft: Draft) => Promise<void>;
  /** Agent showing on first render. */
  initialAgentId?: string;
  /** Run open on first render. */
  initialRunId?: string;
  /** Agents that start paused, by id. */
  initialPaused?: Record<string, boolean>;
  /** Fires when another agent is picked. */
  onSelectAgent?: (agentId: string) => void;
  /** Fires when a run is opened. */
  onSelectRun?: (runId: string) => void;
  /** Fires when a run starts: Run now, Run again, Retry, or a live run arriving. */
  onRunStart?: (run: AgentRun) => void;
  /** Fires as a run moves on or stops: each step reached, a gate, done, failed, cancelled or skipped. */
  onRunUpdate?: (runId: string, patch: Pick<AgentRun, "status"> & Partial<Pick<AgentRun, "reached">>) => void;
  /** Fires when an agent is paused or resumed. */
  onPause?: (agentId: string, paused: boolean) => void;
  className?: string;
}

const STEP_ICON: Record<StepKind, typeof EyeIcon> = {
  draft: PencilIcon,
  fail: CircleAlertIcon,
  gate: ShieldCheckIcon,
  read: EyeIcon,
  schedule: CalendarIcon,
  send: SendIcon,
  think: SparklesIcon,
};
const TRIGGER: Record<RunTrigger, { icon: typeof EyeIcon; label: string }> = {
  event: { icon: WebhookIcon, label: "Event" },
  manual: { icon: HandIcon, label: "By you" },
  message: { icon: MessageSquareIcon, label: "Message" },
  schedule: { icon: ClockIcon, label: "Schedule" },
};
const STATUS: Record<RunStatus, { label: string; tone: string }> = {
  cancelled: { label: "Cancelled", tone: "text-muted-foreground" },
  done: { label: "Done", tone: "text-success" },
  failed: { label: "Failed", tone: "text-destructive" },
  running: { label: "Running", tone: "text-primary" },
  waiting: { label: "Needs you", tone: "text-warning-foreground" },
};
const FILTERS: (RunStatus | "all")[] = ["all", "waiting", "running", "failed", "done"];
const NONE: AgentRun[] = [];
const total = (r: AgentRun) => r.steps.reduce((sum, s) => sum + s.ms, 0);
const secs = (ms: number) => (ms >= 10000 ? `${Math.round(ms / 1000)}s` : `${(ms / 1000).toFixed(1)}s`);
const clock = () => new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });

/**
 * Your AI agents and every run they make. Pick an agent to see its health
 * and runs; new runs stream in live. Open a run to step through what it
 * looked at, how long each step took and what it was given. A run stops
 * at a gate before anything leaves the building: edit the email there and
 * approve. Retry a failed run, cancel a running one, run an agent now or
 * pause it.
 */
export function AgentRuns({
  agents,
  runs: initial,
  incoming = NONE,
  onApprove,
  initialAgentId,
  initialRunId,
  initialPaused,
  onSelectAgent,
  onSelectRun,
  onRunStart,
  onRunUpdate,
  onPause,
  className,
}: AgentRunsProps) {
  const reduce = useReducedMotion();
  const [runs, setRuns] = React.useState(initial);
  const [agentId, setAgentId] = React.useState(
    () => initialAgentId ?? initial.find((r) => r.id === initialRunId)?.agent ?? initial.find((r) => r.status === "waiting")?.agent ?? agents[0]?.id ?? "",
  );
  const [runId, setRunId] = React.useState<string | undefined>(initialRunId ?? (initialAgentId ? undefined : initial.find((r) => r.status === "waiting")?.id));
  const [filter, setFilter] = React.useState<RunStatus | "all">("all");
  const [query, setQuery] = React.useState("");
  const [paused, setPaused] = React.useState<Record<string, boolean>>(initialPaused ?? {});
  const [drafts, setDrafts] = React.useState<Record<string, Draft>>({});
  const [editing, setEditing] = React.useState(false);
  const [open, setOpen] = React.useState<string | null>(null);
  const [sending, setSending] = React.useState(false);
  const timers = React.useRef<Map<string, ReturnType<typeof setTimeout>[]>>(new Map());
  const pausedRef = React.useRef(paused);
  const counter = React.useRef(0);

  // Timers fire long after render, so they reach the host through the latest callbacks.
  const hooks = React.useRef({ onRunStart, onRunUpdate });
  React.useEffect(() => {
    hooks.current = { onRunStart, onRunUpdate };
  });

  React.useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  const patch = React.useCallback((id: string, p: Pick<AgentRun, "status"> & Partial<Pick<AgentRun, "reached">>) => {
    setRuns((all) => all.map((r) => (r.id === id ? { ...r, ...p } : r)));
    hooks.current.onRunUpdate?.(id, p);
  }, []);
  const advance = React.useCallback((id: string, reached: number) => setRuns((all) => all.map((r) => (r.id === id ? { ...r, reached } : r))), []);

  /** Plays a run's steps from `from` on, stopping at a gate. */
  const play = React.useCallback(
    (run: AgentRun, from: number) => {
      const list: ReturnType<typeof setTimeout>[] = [];
      let at = 0;
      for (let i = from; i < run.steps.length; i++) {
        const step = run.steps[i];
        if (!step) break;
        if (step.kind === "gate" && i > from) {
          list.push(setTimeout(() => patch(run.id, { reached: i, status: "waiting" }), at));
          break;
        }
        at += reduce ? 60 : Math.min(step.ms, 2400);
        const done = i === run.steps.length - 1;
        list.push(
          setTimeout(() => {
            if (done) patch(run.id, { reached: i + 1, status: step.kind === "fail" ? "failed" : "done" });
            else {
              advance(run.id, i + 1);
              hooks.current.onRunUpdate?.(run.id, { reached: i + 1, status: "running" });
            }
          }, at),
        );
      }
      timers.current.set(run.id, list);
    },
    [advance, patch, reduce],
  );

  // Live runs arrive while you watch, unless their agent is paused.
  React.useEffect(() => {
    const all = timers.current;
    const arrivals = incoming.map((run, i) =>
      setTimeout(
        () => {
          if (pausedRef.current[run.agent]) return;
          const live = { ...run, reached: 0, started: clock() };
          setRuns((r) => [live, ...r]);
          hooks.current.onRunStart?.(live);
          play(live, 0);
        },
        6000 * (i + 1),
      ),
    );
    return () => {
      arrivals.forEach(clearTimeout);
      for (const list of all.values()) list.forEach(clearTimeout);
    };
  }, [incoming, play]);

  const agent = agents.find((a) => a.id === agentId) ?? agents[0];
  const mine = runs.filter((r) => r.agent === agent?.id);
  const shown = mine.filter((r) => (filter === "all" || r.status === filter) && (!query || r.title.toLowerCase().includes(query.toLowerCase())));
  const run = shown.find((r) => r.id === runId) ?? shown[0];
  const draft = run ? (drafts[run.id] ?? run.draft) : undefined;
  const gate = run ? run.steps.findIndex((s) => s.kind === "gate") : -1;
  const longest = run ? Math.max(1, ...run.steps.map((s) => s.ms)) : 1;
  const waitingFor = (id: string) => runs.filter((r) => r.agent === id && r.status === "waiting").length;
  const finished = mine.filter((r) => r.status === "done" || r.status === "failed");
  const okShare = finished.length ? finished.filter((r) => r.status === "done").length / finished.length : 1;
  const median = (() => {
    const t = mine.filter((r) => r.status === "done").map(total).toSorted((a, b) => a - b);
    return t.length ? (t[Math.floor(t.length / 2)] ?? 0) : 0;
  })();
  const changed = run?.draft && draft ? draft.body.split("\n").filter((line, i) => line !== run.draft?.body.split("\n")[i]).length + (draft.subject !== run.draft.subject ? 1 : 0) : 0;

  const start = (template: AgentRun, title: string, steps = template.steps, trigger: RunTrigger = "manual") => {
    const id = `run-${Date.now()}-${counter.current++}`;
    const fresh: AgentRun = { ...template, error: undefined, id, reached: 0, started: clock(), status: "running", steps, title, trigger };
    setRuns((all) => [fresh, ...all]);
    onRunStart?.(fresh);
    setRunId(id);
    onSelectRun?.(id);
    setFilter("all");
    play(fresh, 0);
  };
  const cancel = (r: AgentRun) => {
    timers.current.get(r.id)?.forEach(clearTimeout);
    patch(r.id, { status: "cancelled" });
  };
  const approve = async (r: AgentRun) => {
    if (!draft) return;
    setEditing(false);
    setSending(true);
    await onApprove(draft);
    setSending(false);
    patch(r.id, { reached: gate + 1, status: "running" });
    play(r, gate + 1);
  };
  const retry = (r: AgentRun) =>
    start(
      r,
      r.title,
      r.steps.map((s) => (s.kind === "fail" ? { ...s, detail: "Answered in 1.2 s: still unpaid.", kind: "read" as const, ms: 1200 } : s)),
      "manual",
    );

  return (
    <div className={cn("grid min-h-[40rem] overflow-hidden rounded-2xl border bg-background lg:grid-cols-[17rem_1fr]", className)}>
      {/* Agents */}
      <aside aria-label="Agents" className="flex flex-col gap-1 border-r bg-sunken p-2 max-lg:border-r-0 max-lg:border-b">
        <p className="px-2 pt-1 pb-1 font-medium text-muted-foreground text-xs">Agents</p>
        {agents.map((a) => {
          const waits = waitingFor(a.id);
          const peak = Math.max(1, ...a.hourly);
          const off = paused[a.id];
          return (
            <div className={cn("group relative flex items-start gap-3 rounded-xl px-2 py-2 transition-colors duration-(--duration-fast)", agentId === a.id ? "bg-background shadow-xs" : "hover:bg-background/60")} key={a.id}>
              <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", off ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")}>
                <BotIcon className="size-4" />
              </span>
              <button
                aria-current={agentId === a.id}
                className="focus-ring flex min-w-0 flex-1 flex-col rounded text-left after:absolute after:inset-0"
                onClick={() => {
                  if (a.id !== agentId) onSelectAgent?.(a.id);
                  setAgentId(a.id);
                  setRunId(undefined);
                  setFilter("all");
                  setQuery("");
                  setEditing(false);
                }}
                type="button"
              >
                <span className="flex items-center gap-2 text-sm">
                  <span className="truncate">{a.name}</span>
                  {waits > 0 && <span className="rounded-full bg-warning/15 px-1.5 text-2xs text-warning-foreground">Needs you</span>}
                  {off && <span className="rounded-full bg-muted px-1.5 text-2xs text-muted-foreground">Paused</span>}
                </span>
                <span className="truncate text-muted-foreground text-xs">{a.purpose}</span>
                <span className="mt-1 flex items-end gap-2">
                  <span aria-hidden className="flex h-4 items-end gap-px">
                    {a.hourly.map((v, i) => {
                      // oxlint-disable-next-line react/no-array-index-key -- a fixed series, one bar per hour
                      return <span className={cn("w-1 rounded-sm", off ? "bg-muted-foreground/30" : "bg-primary/50")} key={i} style={{ height: `${Math.max(12, (v / peak) * 100)}%` }} />;
                    })}
                  </span>
                  <span className="text-2xs text-muted-foreground tabular-nums">
                    {a.runsToday} today · {Math.round(a.success * 100)}%
                  </span>
                </span>
              </button>
            </div>
          );
        })}
      </aside>

      <ContentSwap className="grid min-h-0 min-w-0 xl:grid-cols-[1fr_26rem]" id={agent?.id ?? ""}>
        {/* Runs */}
        <section aria-label="Runs" className="flex min-h-0 min-w-0 flex-col border-r max-xl:border-r-0">
          <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
            <div className="mr-auto min-w-0">
              <h1 className="truncate font-semibold tracking-tight">{agent?.name}</h1>
              <p className="text-muted-foreground text-xs tabular-nums">
                {Math.round(okShare * 100)}% finished · median {secs(median)} · €{mine.reduce((s, r) => s + r.cost, 0).toFixed(2)} today
              </p>
            </div>
            <label className="flex items-center gap-2 text-muted-foreground text-xs">
              {paused[agent?.id ?? ""] ? "Paused" : "Active"}
              <Switch aria-label={`Pause ${agent?.name}`} checked={!paused[agent?.id ?? ""]} onCheckedChange={(on) => {
                  if (!agent) return;
                  setPaused((p) => ({ ...p, [agent.id]: !on }));
                  onPause?.(agent.id, !on);
                }} />
            </label>
            <Button
              disabled={!!paused[agent?.id ?? ""] || !mine[0]}
              onClick={() => {
                const template = mine.find((r) => r.status === "done") ?? mine[0];
                if (template) start(template, `Manual run, ${template.title}`);
              }}
              size="sm"
            >
              <PlayIcon className="size-3.5" variant="stroke" /> Run now
            </Button>
          </header>
          <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2">
            <div className="flex gap-0.5">
              {FILTERS.map((f) => {
                const n = f === "all" ? mine.length : mine.filter((r) => r.status === f).length;
                return (
                  <button
                    aria-pressed={filter === f}
                    className={cn("focus-ring rounded-md px-2 py-1 text-xs transition-colors duration-(--duration-fast)", filter === f ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}
                    key={f}
                    onClick={() => setFilter(f)}
                    type="button"
                  >
                    {f === "all" ? "All" : STATUS[f].label} <span className="tabular-nums opacity-60">{n}</span>
                  </button>
                );
              })}
            </div>
            <div className="relative ml-auto w-44">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search runs" className="pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search runs" size="sm" value={query} />
            </div>
          </div>
          <ul className="min-h-0 flex-1 overflow-y-auto p-2">
            <AnimatePresence initial={false}>
              {shown.map((r) => {
                const T = TRIGGER[r.trigger].icon;
                const progress = r.status === "running" ? (r.reached ?? 0) / r.steps.length : 0;
                return (
                  <motion.li animate={{ opacity: 1, y: 0 }} initial={reduce ? false : { opacity: 0, y: -6 }} key={r.id} layout={!reduce} transition={spring.snappy}>
                    <button
                      className={cn("focus-ring relative grid w-full grid-cols-[5.5rem_1fr_auto] items-center gap-3 overflow-hidden rounded-lg px-3 py-2 text-left", run?.id === r.id ? "bg-accent" : "hover:bg-accent/50")}
                      onClick={() => {
                        if (r.id !== run?.id) onSelectRun?.(r.id);
                        setRunId(r.id);
                        setEditing(false);
                        setOpen(null);
                      }}
                      type="button"
                    >
                      <span className={cn("flex items-center gap-1.5 text-xs", STATUS[r.status].tone)}>
                        {r.status === "running" ? (
                          <BreathingMark className="size-3" />
                        ) : r.status === "done" ? (
                          <CheckIcon className="size-3" variant="stroke" />
                        ) : r.status === "failed" ? (
                          <CircleAlertIcon className="size-3" />
                        ) : r.status === "cancelled" ? (
                          <BanIcon className="size-3" />
                        ) : (
                          <span className="size-1.5 animate-pulse rounded-full bg-warning" />
                        )}
                        {STATUS[r.status].label}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm">{r.title}</span>
                        <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                          <T className="size-3" /> {TRIGGER[r.trigger].label} · {r.started}
                        </span>
                      </span>
                      <span className="text-right font-mono text-muted-foreground text-xs tabular-nums">
                        {r.status === "running" ? `${r.reached ?? 0}/${r.steps.length}` : secs(total(r))}
                        <span className="block">€{r.cost.toFixed(3)}</span>
                      </span>
                      {r.status === "running" && (
                        <span aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
                          <motion.span animate={{ scaleX: Math.min(1, Math.max(0, progress)) }} className="block h-full origin-left bg-primary" initial={false} transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }} />
                        </span>
                      )}
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {shown.length === 0 && <li className="py-12 text-center text-muted-foreground text-sm">{query ? `No runs match “${query}”.` : "No runs here."}</li>}
          </ul>
        </section>

        {/* One run */}
        <section aria-label="Run" className="flex min-h-0 min-w-0 flex-col max-xl:border-t">
          <ContentSwap className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4" id={run?.id ?? "none"}>
            {!run ? (
              <p className="m-auto text-muted-foreground text-sm">Pick a run</p>
            ) : (
              <>
                <header className="flex flex-col gap-1">
                  <p className={cn("text-xs", STATUS[run.status].tone)}>{STATUS[run.status].label}</p>
                  <h2 className="font-semibold tracking-tight">{run.title}</h2>
                  <p aria-live="polite" className="text-muted-foreground text-sm">
                    {run.status === "waiting"
                      ? "Paused before sending an email. It goes nowhere until you approve."
                      : run.status === "running"
                        ? `Step ${Math.min((run.reached ?? 0) + 1, run.steps.length)} of ${run.steps.length}`
                        : run.status === "failed"
                          ? run.error
                          : run.status === "cancelled"
                            ? "Stopped. Nothing was sent."
                            : `Finished in ${secs(total(run))} for €${run.cost.toFixed(3)}.`}
                  </p>
                </header>
                <div className="flex flex-wrap gap-1.5">
                  {run.status === "running" && (
                    <Button onClick={() => cancel(run)} size="sm" variant="outline">
                      <BanIcon className="size-3.5" /> Cancel
                    </Button>
                  )}
                  {run.status === "failed" && (
                    <Button onClick={() => retry(run)} size="sm" variant="secondary">
                      <RotateCwIcon className="size-3.5" variant="stroke" /> Retry
                    </Button>
                  )}
                  {(run.status === "done" || run.status === "cancelled") && (
                    <Button disabled={!!paused[run.agent]} onClick={() => start(run, `Rerun, ${run.title}`)} size="sm" variant="outline">
                      <RotateCwIcon className="size-3.5" variant="stroke" /> Run again
                    </Button>
                  )}
                </div>
                <ol className="flex flex-col">
                  {run.steps.map((s, i) => {
                    const Icon = STEP_ICON[s.kind];
                    const reached = run.reached ?? (run.status === "done" || run.status === "failed" ? run.steps.length : 0);
                    const done = i < reached || run.status === "done";
                    const current = run.status === "running" && i === reached;
                    const isGate = i === gate;
                    const waitingHere = isGate && run.status === "waiting";
                    const key = `${run.id}-${i}`;
                    return (
                      <li className="flex flex-col" key={key}>
                        <button
                          aria-expanded={open === key}
                          className={cn("focus-ring grid grid-cols-[1.5rem_1fr_5rem] items-start gap-3 rounded-lg px-1 py-1.5 text-left hover:bg-accent/40", !done && !current && !waitingHere && "opacity-45")}
                          onClick={() => setOpen((o) => (o === key ? null : key))}
                          type="button"
                        >
                          <span
                            className={cn(
                              "flex size-6 items-center justify-center rounded-full",
                              waitingHere ? "bg-warning/15 text-warning" : s.kind === "fail" && done ? "bg-destructive/12 text-destructive" : done ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground",
                            )}
                          >
                            {current ? <BreathingMark label="Running" /> : <Icon className="size-3.5" />}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <span className="flex items-center gap-1 text-sm">
                              {isGate && done && run.status !== "waiting" && s.title === "Waiting for approval" ? "Approved by you" : s.title}
                              {(s.input || s.detail) && <ChevronRightIcon className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-fast)", open === key && "rotate-90")} variant="stroke" />}
                            </span>
                            <span className="text-muted-foreground text-xs">{s.detail}</span>
                          </span>
                          <span className="flex items-center gap-2 pt-1.5">
                            <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                              <motion.span
                                animate={{ x: `${((done && s.ms ? Math.min(1, s.ms / longest) : 0) - 1) * 100}%` }}
                                className={cn("block h-full rounded-full", s.kind === "fail" ? "bg-destructive/60" : "bg-primary/60")}
                                initial={false}
                                transition={{ duration: reduce ? 0 : duration.slow, ease: ease.out }}
                              />
                            </span>
                            <span className="w-8 text-right font-mono text-2xs text-muted-foreground tabular-nums">{s.ms ? secs(s.ms) : ""}</span>
                          </span>
                        </button>
                        <AnimatePresence initial={false}>
                          {open === key && (
                            <motion.pre
                              animate={{ height: "auto", opacity: 1 }}
                              className="ml-10 overflow-hidden whitespace-pre-wrap rounded-lg bg-muted/50 font-mono text-2xs text-muted-foreground"
                              exit={{ height: 0, opacity: 0 }}
                              initial={reduce ? false : { height: 0, opacity: 0 }}
                              transition={{ duration: duration.base, ease: ease.out }}
                            >
                              <span className="block p-2.5">{s.input ?? `// ${s.kind}, ${s.ms ? secs(s.ms) : "instant"}`}</span>
                            </motion.pre>
                          )}
                        </AnimatePresence>
                        <AnimatePresence initial={false}>
                          {waitingHere && draft && (
                            <motion.div
                              animate={{ height: "auto", opacity: 1 }}
                              className="overflow-hidden"
                              exit={{ height: 0, opacity: 0 }}
                              initial={reduce ? false : { height: 0, opacity: 0 }}
                              transition={{ duration: duration.slow, ease: ease.out }}
                            >
                              <div className="mt-2 flex flex-col gap-2 rounded-xl border border-warning/40 bg-card p-3">
                                <div className="grid grid-cols-[4rem_1fr] items-center gap-2 text-xs">
                                  <span className="text-muted-foreground">To</span>
                                  <span className="font-mono">{draft.to}</span>
                                  <span className="text-muted-foreground">Subject</span>
                                  {editing ? (
                                    <Input onChange={(event) => setDrafts((d) => ({ ...d, [run.id]: { ...draft, subject: event.target.value } }))} size="sm" value={draft.subject} />
                                  ) : (
                                    <span>{draft.subject}</span>
                                  )}
                                </div>
                                {editing ? (
                                  <Textarea aria-label="Email body" onChange={(event) => setDrafts((d) => ({ ...d, [run.id]: { ...draft, body: event.target.value } }))} rows={8} value={draft.body} />
                                ) : (
                                  <p className="whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm leading-relaxed">{draft.body}</p>
                                )}
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-muted-foreground text-xs">{changed ? `You changed ${changed} ${changed === 1 ? "line" : "lines"}` : "Written by the agent"}</span>
                                  <div className="flex gap-1.5">
                                    <Button onClick={() => patch(run.id, { status: "cancelled" })} size="sm" variant="ghost">
                                      Skip
                                    </Button>
                                    <Button onClick={() => setEditing((e) => !e)} size="sm" variant="outline">
                                      {editing ? "Done editing" : "Edit"}
                                    </Button>
                                    <Button disabled={sending} onClick={() => approve(run)} size="sm" variant="secondary">
                                      {sending ? <Spinner className="size-3.5" /> : null} Approve and send
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
          </ContentSwap>
        </section>
      </ContentSwap>
    </div>
  );
}
