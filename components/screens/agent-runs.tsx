"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Input } from "@/components/base/input";
import { Textarea } from "@/components/base/textarea";
import { BotIcon, CalendarIcon, CheckIcon, EyeIcon, PencilIcon, SendIcon, ShieldCheckIcon, SparklesIcon } from "@/components/base/icons";
import { Spinner } from "@/components/base/spinner";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type StepKind = "read" | "think" | "draft" | "gate" | "send" | "schedule";

export interface AgentStep {
  kind: StepKind;
  title: string;
  detail: string;
  ms: number;
}

export interface Agent {
  id: string;
  name: string;
  purpose: string;
  runsToday: number;
  success: number;
  waiting: number;
}

export interface AgentRunsProps {
  agents: Agent[];
  run: {
    agent: string;
    started: string;
    steps: AgentStep[];
    draft: { to: string; subject: string; body: string };
  };
  /** Called with the email as approved, edits included. Resolve when sent. */
  onApprove: (draft: { to: string; subject: string; body: string }) => Promise<void>;
  className?: string;
}

const icon: Record<StepKind, typeof EyeIcon> = {
  draft: PencilIcon,
  gate: ShieldCheckIcon,
  read: EyeIcon,
  schedule: CalendarIcon,
  send: SendIcon,
  think: SparklesIcon,
};

/**
 * Your AI agents and the one run that needs you. Each step shows what the
 * agent looked at and why, with a bar for how long it took. The run stops
 * at a gate before anything leaves the building: edit the email right
 * there, see how much you changed, then approve and watch it finish.
 */
export function AgentRuns({ agents, run, onApprove, className }: AgentRunsProps) {
  const gate = run.steps.findIndex((s) => s.kind === "gate");
  const [reached, setReached] = React.useState(gate);
  const [state, setState] = React.useState<"waiting" | "running" | "done" | "skipped">("waiting");
  const [draft, setDraft] = React.useState(run.draft);
  const [editing, setEditing] = React.useState(false);
  const [picked, setPicked] = React.useState(run.agent);
  const reduce = useReducedMotion();
  const longest = Math.max(...run.steps.map((s) => s.ms));
  const original = run.draft.body.split("\n");
  const changed = draft.body.split("\n").filter((line, i) => line !== original[i]).length + Math.max(0, original.length - draft.body.split("\n").length);
  const agent = agents.find((a) => a.id === run.agent);

  const approve = async () => {
    setEditing(false);
    setState("running");
    await onApprove(draft);
    for (let i = gate + 1; i < run.steps.length; i++) {
      // oxlint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, reduce ? 50 : run.steps[i].ms));
      setReached(i);
    }
    setReached(run.steps.length);
    setState("done");
  };

  return (
    <div className={cn("grid gap-4 rounded-2xl border bg-background p-5 lg:grid-cols-[17rem_1fr]", className)}>
      <aside aria-label="Agents" className="flex flex-col gap-1">
        <p className="px-2 pb-1 font-medium text-muted-foreground text-xs">Agents</p>
        {agents.map((a) => {
          const waits = a.id === run.agent ? (state === "waiting" ? a.waiting : 0) : a.waiting;
          return (
            <button
              aria-current={picked === a.id}
              className={cn("flex items-start gap-3 rounded-xl px-2 py-2 text-left transition-colors", picked === a.id ? "bg-muted" : "hover:bg-muted/50")}
              key={a.id}
              onClick={() => setPicked(a.id)}
              type="button"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-chart-1/10 text-chart-1">
                <BotIcon className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="flex items-center gap-2 text-sm">
                  <span className="truncate">{a.name}</span>
                  {waits > 0 && <span className="rounded-full bg-warning/15 px-1.5 text-2xs text-warning">Needs you</span>}
                </span>
                <span className="truncate text-muted-foreground text-xs">{a.purpose}</span>
                <span className="text-2xs text-muted-foreground tabular-nums">
                  {a.runsToday} runs today · {Math.round(a.success * 100)}% finished
                </span>
              </span>
            </button>
          );
        })}
      </aside>

      <section className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4">
        {picked !== run.agent ? (
          <p className="py-16 text-center text-muted-foreground text-sm">Nothing waiting on you from this agent.</p>
        ) : (
          <>
            <header className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col">
                <h1 className="font-semibold tracking-tight">{agent?.name} · started {run.started}</h1>
                <p aria-live="polite" className={cn("text-sm", state === "waiting" ? "text-warning" : state === "done" ? "text-success" : "text-muted-foreground")}>
                  {state === "waiting" ? "Paused before sending an email. It goes nowhere until you approve." : state === "running" ? "Approved, finishing up" : state === "done" ? "Finished. The email went out with your edits." : "Skipped. Nothing was sent."}
                </p>
              </div>
            </header>

            <ol className="flex flex-col">
              {run.steps.map((s, i) => {
                const Icon = icon[s.kind];
                const done = i < reached || (state === "done" && i < run.steps.length);
                const current = i === reached && state === "running";
                const isGate = i === gate;
                return (
                  <li className="grid grid-cols-[1.5rem_1fr_6rem] items-start gap-3 py-1.5" key={s.title}>
                    <span
                      className={cn(
                        "flex size-6 items-center justify-center rounded-full",
                        isGate && state === "waiting" ? "bg-warning/15 text-warning" : done || (isGate && state !== "waiting") ? "bg-chart-1/10 text-chart-1" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {current ? <Spinner className="size-3.5" /> : isGate && state !== "waiting" && state !== "skipped" ? <CheckIcon className="size-3.5" variant="stroke" /> : <Icon className="size-3.5" />}
                    </span>
                    <div className={cn("flex min-w-0 flex-col", !done && !isGate && !current && "opacity-50")}>
                      <span className="text-sm">{isGate && state !== "waiting" ? (state === "skipped" ? "Skipped by you" : "Approved by you") : s.title}</span>
                      <span className="text-muted-foreground text-xs">{s.detail}</span>
                    </div>
                    <div className="flex items-center gap-2 pt-1.5">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className={cn("block h-full rounded-full bg-chart-1/60 transition-[width] duration-(--duration-slow)", !done && "w-0")}
                          style={done ? { width: `${(s.ms / longest) * 100}%` } : undefined}
                        />
                      </span>
                      <span className="w-9 text-right font-mono text-2xs text-muted-foreground tabular-nums">{s.ms ? `${(s.ms / 1000).toFixed(1)}s` : ""}</span>
                    </div>
                    {isGate && (
                      <AnimatePresence initial={false}>
                        {state === "waiting" && (
                          <motion.div
                            animate={{ height: "auto", opacity: 1 }}
                            className="col-span-3 col-start-1 overflow-hidden"
                            exit={{ height: 0, opacity: 0 }}
                            initial={{ height: 0, opacity: 0 }}
                            transition={{ duration: reduce ? 0 : duration.slow, ease: ease.out }}
                          >
                            <div className="mt-2 flex flex-col gap-2 rounded-xl border border-warning/40 bg-background p-3">
                              <div className="grid grid-cols-[4rem_1fr] items-center gap-2 text-xs">
                                <span className="text-muted-foreground">To</span>
                                <span className="font-mono">{draft.to}</span>
                                <span className="text-muted-foreground">Subject</span>
                                {editing ? (
                                  <Input onChange={(event) => setDraft({ ...draft, subject: event.target.value })} size="sm" value={draft.subject} />
                                ) : (
                                  <span>{draft.subject}</span>
                                )}
                              </div>
                              {editing ? (
                                <Textarea aria-label="Email body" onChange={(event) => setDraft({ ...draft, body: event.target.value })} rows={8} value={draft.body} />
                              ) : (
                                <p className="whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm leading-relaxed">{draft.body}</p>
                              )}
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-muted-foreground text-xs">
                                  {changed ? `You changed ${changed} ${changed === 1 ? "line" : "lines"}` : "Written by the agent, not yet edited"}
                                </span>
                                <div className="flex gap-1.5">
                                  <Button onClick={() => setState("skipped")} size="sm" variant="ghost">
                                    Skip
                                  </Button>
                                  <Button onClick={() => setEditing((e) => !e)} size="sm" variant="outline">
                                    {editing ? "Done editing" : "Edit"}
                                  </Button>
                                  <Button onClick={approve} size="sm">
                                    Approve and send
                                  </Button>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </li>
                );
              })}
            </ol>
          </>
        )}
      </section>
    </div>
  );
}
