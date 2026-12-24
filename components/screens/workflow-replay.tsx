"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CheckIcon, CircleAlertIcon, ClockIcon, FingerprintIcon, GitBranchIcon, PlayIcon, RotateCwIcon } from "@/components/base/icons";
import { StatusDot } from "@/components/base/status-pill";
import { cn } from "@/lib/utils";

export type FlowKind = "trigger" | "check" | "action" | "wait";

export interface FlowNode {
  id: string;
  kind: FlowKind;
  title: string;
  /** Where it sits: column and row on the canvas, from 0. */
  col: number;
  row: number;
  /** Next steps. A check has two, labelled. */
  to?: { node: string; label?: string }[];
}

export interface FlowRun {
  id: string;
  /** What set it off. */
  label: string;
  at: string;
  outcome: "done" | "failed" | "waiting";
  /** The steps it went through, in order, with what each one did. */
  path: { node: string; note: string }[];
}

export interface WorkflowReplayProps {
  name: string;
  nodes: FlowNode[];
  runs: FlowRun[];
  className?: string;
}

const W = 216;
const H = 60;
const COL = 248;
const ROW = 104;
const STEP_MS = 650;

const ICON = { action: PlayIcon, check: GitBranchIcon, trigger: FingerprintIcon, wait: ClockIcon };
const OUTCOME = { done: { label: "Done", tone: "green" }, failed: { label: "Failed", tone: "red" }, waiting: { label: "Waiting", tone: "amber" } } as const;

/**
 * A workflow you understand by watching it run. Pick one of its recent
 * runs and it replays on the canvas: each step lights up in turn with what
 * it did, the branch it took glows and the one it didn't fades back.
 */
export function WorkflowReplay({ name, nodes, runs, className }: WorkflowReplayProps) {
  const [run, setRun] = React.useState(runs[0]?.id);
  const [step, setStep] = React.useState(0);
  const [replay, setReplay] = React.useState(0);
  const reduce = useReducedMotion();
  const current = runs.find((r) => r.id === run) ?? runs[0];
  const path = current?.path ?? [];
  const shown = reduce ? path.length : step;

  React.useEffect(() => {
    if (reduce) return;
    let i = 0;
    const tick = () => {
      i += 1;
      setStep(i);
      if (i < path.length) timer = setTimeout(tick, STEP_MS);
    };
    let timer = setTimeout(tick, 120);
    return () => clearTimeout(timer);
    // `replay` restarts the same run.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [path.length, reduce, run, replay]);

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const visited = path.slice(0, shown).map((p) => p.node);
  const noteOf = new Map(path.slice(0, shown).map((p) => [p.node, p.note]));
  const walked = new Set(visited.slice(1).map((n, i) => `${visited[i]}>${n}`));
  const cols = Math.max(...nodes.map((n) => n.col)) + 1;
  const rows = Math.max(...nodes.map((n) => n.row)) + 1;
  const x = (n: FlowNode) => n.col * COL;
  const y = (n: FlowNode) => n.row * ROW;
  const last = visited.at(-1);
  const finished = shown >= path.length;

  return (
    <div className={cn("grid items-start gap-5 rounded-2xl border bg-background p-5 lg:grid-cols-[1fr_17rem]", className)}>
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-semibold text-lg tracking-tight">{name}</h1>
            <p className="text-muted-foreground text-sm">Pick a run to watch it go through the workflow</p>
          </div>
          <Button onClick={() => setReplay((r) => r + 1)} size="sm" variant="outline">
            <RotateCwIcon variant="stroke" /> Replay
          </Button>
        </header>
        <div className="overflow-x-auto rounded-xl border bg-card p-6">
          <div className="relative mx-auto" style={{ height: (rows - 1) * ROW + H, width: (cols - 1) * COL + W }}>
            <svg aria-hidden className="absolute inset-0 size-full overflow-visible">
              {nodes.flatMap((n) =>
                (n.to ?? []).map((t) => {
                  const m = byId.get(t.node);
                  if (!m) return null;
                  const x1 = x(n) + W / 2;
                  const y1 = y(n) + H;
                  const x2 = x(m) + W / 2;
                  const y2 = y(m);
                  const mid = (y1 + y2) / 2;
                  const d = `M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
                  const on = walked.has(`${n.id}>${m.id}`);
                  const skipped = visited.includes(n.id) && !on && finished;
                  return (
                    <g key={`${n.id}-${m.id}`}>
                      <path className={cn("fill-none stroke-border transition-opacity duration-(--duration-slow)", skipped && "opacity-30")} d={d} strokeWidth={1.5} />
                      {on && (
                        <motion.path
                          animate={{ pathLength: 1 }}
                          className="fill-none stroke-primary"
                          d={d}
                          initial={{ pathLength: reduce ? 1 : 0 }}
                          strokeWidth={2}
                          transition={{ duration: STEP_MS / 1000 - 0.15, ease: "easeOut" }}
                        />
                      )}
                      {t.label && (
                        <text className={cn("fill-muted-foreground text-[10px]", on && "fill-primary font-medium")} textAnchor="middle" x={(x1 + x2) / 2} y={mid - 4}>
                          {t.label}
                        </text>
                      )}
                    </g>
                  );
                }),
              )}
            </svg>
            {nodes.map((n) => {
              const Icon = ICON[n.kind];
              const lit = visited.includes(n.id);
              const failedHere = finished && current?.outcome === "failed" && last === n.id;
              const dim = finished && !lit;
              return (
                <div
                  className={cn(
                    "absolute flex flex-col justify-center gap-0.5 rounded-xl border bg-background px-3 shadow-xs transition-[border-color,opacity,box-shadow] duration-(--duration-slow)",
                    lit && "border-primary/60 shadow-sm",
                    failedHere && "border-destructive/70",
                    dim && "opacity-40",
                  )}
                  key={n.id}
                  style={{ height: H, left: x(n), top: y(n), width: W }}
                >
                  <span className="flex items-center gap-2 text-sm">
                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-md", lit ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                      {lit && !failedHere ? <CheckIcon className="size-3" variant="stroke" /> : failedHere ? <CircleAlertIcon className="size-3" variant="stroke" /> : <Icon className="size-3" variant="stroke" />}
                    </span>
                    <span className="truncate font-medium">{n.title}</span>
                  </span>
                  <motion.span
                    animate={{ opacity: noteOf.has(n.id) ? 1 : 0.6 }}
                    className={cn("truncate pl-7 text-xs", noteOf.has(n.id) ? "text-foreground/80" : "text-muted-foreground")}
                    initial={false}
                    title={noteOf.get(n.id)}
                  >
                    {noteOf.get(n.id) ?? n.kind}
                  </motion.span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <aside aria-label="Recent runs" className="flex flex-col gap-2">
        <p className="px-1 font-medium text-sm">Recent runs</p>
        <ul className="flex flex-col gap-1">
          {runs.map((r) => (
            <li key={r.id}>
              <button
                aria-pressed={r.id === run}
                className={cn(
                  "focus-ring flex w-full flex-col gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors duration-(--duration-fast)",
                  r.id === run ? "border-primary/40 bg-selected/50" : "border-transparent hover:bg-accent/60",
                )}
                onClick={() => {
                  setRun(r.id);
                  setStep(0);
                }}
                type="button"
              >
                <span className="truncate text-sm">{r.label}</span>
                <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                  <StatusDot tone={OUTCOME[r.outcome].tone} /> {OUTCOME[r.outcome].label} · {r.at} · {r.path.length} steps
                </span>
              </button>
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="px-1 pt-2 text-muted-foreground text-xs">
          {finished && current ? `${OUTCOME[current.outcome].label}: ${path.at(-1)?.note ?? ""}` : `Step ${shown} of ${path.length}`}
        </p>
      </aside>
    </div>
  );
}
