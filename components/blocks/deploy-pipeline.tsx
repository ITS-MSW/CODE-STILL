"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { CheckIcon, ChevronRightIcon, RotateCcwIcon, XIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type StageStatus = "waiting" | "running" | "passed" | "failed";

export interface PipelineStage {
  id: string;
  label: string;
  status: StageStatus;
  /** How long it has run, or took. */
  elapsedMs: number;
  /** How long it usually takes, from recent runs. */
  usualMs: number;
  log: string[];
}

export interface DeployPipelineProps {
  title: string;
  stages: PipelineStage[];
  /** Run again from this stage, keeping what passed before it. */
  onRetryFrom?: (id: string) => void;
  className?: string;
}

// Rounded once, up front, so 119.6s reads "2m 0s" rather than "1m 60s".
const secs = (ms: number) => {
  if (ms < 9_950) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`;
};

/**
 * A deploy, stage by stage, measured against its own habits. Each stage
 * draws a faint bar for how long it usually takes and fills it as it
 * runs, so a slow step shows before it fails. Open a stage to read its
 * last lines. When one fails, retry from there: what passed stays passed.
 */
export function DeployPipeline({ title, stages, onRetryFrom, className }: DeployPipelineProps) {
  // Undefined until someone opens or closes a stage: until then a failed stage opens itself.
  const [chosen, setOpen] = React.useState<string | null | undefined>(undefined);
  const reduce = useReducedMotion();
  const longest = Math.max(...stages.map((s) => Math.max(s.usualMs, s.elapsedMs)), 1);
  const failed = stages.find((s) => s.status === "failed");
  const done = stages.every((s) => s.status === "passed");
  const total = stages.reduce((n, s) => n + s.elapsedMs, 0);
  const usual = stages.reduce((n, s) => n + s.usualMs, 0);

  const open = chosen === undefined ? (failed?.id ?? null) : chosen;

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-sm" title={title}>
            {title}
          </span>
          <span aria-live="polite" className={cn("text-xs tabular-nums", failed ? "text-destructive" : done ? "text-success" : "text-muted-foreground")}>
            {failed ? `Stopped at ${failed.label.toLowerCase()}` : done ? `Live in ${secs(total)}, usually ${secs(usual)}` : `Running · ${secs(total)} so far`}
          </span>
        </div>
        {failed && onRetryFrom && (
          <Button onClick={() => onRetryFrom(failed.id)} size="sm" variant="outline">
            <RotateCcwIcon variant="stroke" /> Retry from {failed.label.toLowerCase()}
          </Button>
        )}
      </div>
      <ol className="flex flex-col p-1.5">
        {stages.map((s) => {
          const slow = s.elapsedMs > s.usualMs * 1.25 && s.status !== "waiting";
          const expanded = open === s.id;
          return (
            <li key={s.id}>
              <button
                aria-expanded={expanded}
                className="focus-ring grid w-full grid-cols-[1.25rem_7rem_1fr_4rem_0.75rem] items-center gap-3 rounded-md px-2.5 py-2 text-left text-sm transition-colors hover:bg-muted disabled:hover:bg-transparent"
                disabled={s.status === "waiting"}
                onClick={() => setOpen(expanded ? null : s.id)}
                type="button"
              >
                <span className="flex size-5 items-center justify-center">
                  {s.status === "passed" && <CheckIcon className="size-4 text-success" variant="stroke" />}
                  {s.status === "failed" && <XIcon className="size-4 text-destructive" variant="stroke" />}
                  {s.status === "running" && <BreathingMark className="size-4 text-muted-foreground" label="Running" />}
                  {s.status === "waiting" && <span className="size-2 rounded-full border border-muted-foreground/50" />}
                </span>
                <span className={cn(s.status === "waiting" && "text-muted-foreground")}>{s.label}</span>
                <span className="relative h-1.5 overflow-hidden rounded-full">
                  {/* The usual time, as a faint track; the run fills over it. */}
                  <span className="absolute inset-y-0 left-0 rounded-full bg-muted" style={{ width: `${(s.usualMs / longest) * 100}%` }} />
                  <span
                    className={cn(
                      // Slides in from the left on the GPU instead of animating width; the track's rounding clips its start.
                      "absolute inset-0 rounded-full transition-[transform,background-color] duration-(--duration-slow) ease-out",
                      s.status === "failed" ? "bg-destructive" : slow ? "bg-warning" : s.status === "passed" ? "bg-success/70" : "bg-chart-1",
                    )}
                    style={{ transform: `translateX(${(Math.min(s.elapsedMs, longest) / longest - 1) * 100}%)` }}
                  />
                </span>
                <span className={cn("text-right font-mono text-xs tabular-nums", slow ? "text-warning" : "text-muted-foreground")}>
                  {s.status === "waiting" ? `~${secs(s.usualMs)}` : secs(s.elapsedMs)}
                </span>
                <ChevronRightIcon
                  className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-fast)", expanded && "rotate-90", s.status === "waiting" && "invisible")}
                  variant="stroke"
                />
              </button>
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    animate={{ height: "auto", opacity: 1 }}
                    className="overflow-hidden"
                    exit={{ height: 0, opacity: 0 }}
                    initial={{ height: 0, opacity: 0 }}
                    transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }}
                  >
                    <div className="mx-2.5 mb-2 rounded-md bg-muted/50 px-3 py-2 font-mono text-2xs leading-5">
                      {s.log.slice(-4).map((line, i) => (
                        // Log lines are positional.
                        // oxlint-disable-next-line react/no-array-index-key
                        <div className={cn(line.startsWith("✗") ? "text-destructive" : "text-muted-foreground")} key={i}>
                          {line}
                        </div>
                      ))}
                      {slow && s.status !== "failed" && <div className="text-warning">Slower than usual by {secs(s.elapsedMs - s.usualMs)}</div>}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
