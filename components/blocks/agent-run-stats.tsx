"use client";

import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { ContentSwap } from "@/components/base/content-swap";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronRightIcon, CircleAlertIcon, HandIcon, SquareIcon, WrenchIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { formatElapsed, useElapsed } from "@/hooks/use-elapsed";
import type { AgentPart, AgentRun, AgentStopReason, AgentThinkingPart, AgentToolPart, AgentUsage } from "@/lib/agent";
import { useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** What a run costs, per million tokens, in one currency. */
export interface AgentPricing {
  input: number;
  output: number;
  /** ISO code, "EUR" by default. */
  currency?: string;
}

export type AgentRunState = "working" | "waiting" | "stopped" | "failed" | "done";

/**
 * "286", "3.4k", "12.4k", "412k", "1.3M": at most five characters, rounded
 * down so a count never shows more than it has, and always one decimal
 * under 100k so the figure doesn't jump between "3k" and "3.1k" as it counts.
 */
export function formatTokens(n: number): string {
  const v = Math.max(0, Math.floor(n));
  if (v < 1000) return String(v);
  if (v < 100_000) return `${(Math.floor(v / 100) / 10).toFixed(1)}k`;
  if (v < 1_000_000) return `${Math.floor(v / 1000)}k`;
  return `${(Math.floor(v / 100_000) / 10).toFixed(1)}M`;
}

/** Where the run stands, from its stop reason and whether it has started. */
export function agentRunState(stop: AgentStopReason | undefined): AgentRunState {
  if (stop === "waiting") return "waiting";
  if (stop === "stopped") return "stopped";
  if (stop === "error") return "failed";
  if (stop === "done") return "done";
  return "working";
}

/** A count that eases to each new value, written straight to the node so the row never re-renders for it. */
function Count({ value, format = formatTokens, className }: { value: number; format?: (n: number) => string; className?: string }) {
  const reduce = useReducedMotion();
  const node = React.useRef<HTMLSpanElement>(null);
  const shown = React.useRef(value);
  // React writes the first figure only; the effect owns the text after that, so a render never flashes the end value.
  const [first] = React.useState(value);
  React.useEffect(() => {
    const el = node.current;
    if (!el) return;
    // A drop means a new run started: snap to it rather than count down.
    if (reduce || value <= shown.current) {
      shown.current = value;
      el.textContent = format(value);
      return;
    }
    const controls = animate(shown.current, value, {
      duration: duration.panel,
      ease: ease.out,
      onUpdate: (latest) => {
        shown.current = latest;
        el.textContent = format(latest);
      },
    });
    return () => controls.stop();
  }, [value, reduce, format]);
  return (
    <span className={cn("tabular-nums", className)} ref={node}>
      {format(first)}
    </span>
  );
}

const STATE_LABEL: Record<AgentRunState, string> = { done: "Done", failed: "Failed", stopped: "Stopped", waiting: "Waiting", working: "Working" };

/** The run's mark: a ‖ that breathes while it works, and rests for a beat as it finishes before the check settles in. */
function StateMark({ state }: { state: AgentRunState }) {
  const phase = useBeat(state === "working");
  const resting = phase === "beat" && state === "done";
  const shown = resting ? "working" : state;
  return (
    <span className="relative flex size-3.5 shrink-0 items-center justify-center">
      <ContentSwap className="flex" id={shown}>
        {shown === "working" ? (
          <BreathingMark breathing={state === "working"} />
        ) : state === "waiting" ? (
          <HandIcon aria-hidden className="size-3.5 text-warning" />
        ) : state === "failed" ? (
          <CircleAlertIcon aria-hidden className="size-3.5 text-destructive" />
        ) : state === "stopped" ? (
          <SquareIcon aria-hidden className="size-2.5" variant="fill" />
        ) : (
          <CheckIcon aria-hidden className="size-3.5 text-success" variant="stroke" />
        )}
      </ContentSwap>
    </span>
  );
}

/** A step on the run's timeline: a thought or a tool call, with where it sits in time. */
interface Step {
  id: string;
  kind: "thinking" | "tool";
  label: string;
  startedAt: number;
  endedAt?: number;
  state: "running" | "done" | "error" | "stopped";
}

function stepsOf(parts: AgentPart[]): Step[] {
  return parts
    .filter((p): p is AgentThinkingPart | AgentToolPart => p.kind === "thinking" || p.kind === "tool")
    .map((p) =>
      p.kind === "thinking"
        ? { endedAt: p.endedAt, id: p.id, kind: "thinking", label: "Thinking", startedAt: p.startedAt, state: p.streaming ? "running" : "done" }
        : { endedAt: p.endedAt, id: p.id, kind: "tool", label: p.label ?? p.tool, startedAt: p.startedAt, state: p.state },
    );
}

/** Only the step that's live takes the accent; thoughts sit lighter than tool calls. */
function toneOf(s: Step): string {
  if (s.state === "running") return "bg-primary";
  if (s.state === "error") return "bg-destructive";
  if (s.state === "stopped") return "bg-muted-foreground/45";
  return s.kind === "thinking" ? "bg-foreground/25" : "bg-foreground/55";
}

function money(amount: number, currency: string): string {
  if (amount > 0 && amount < 0.001) return `< ${new Intl.NumberFormat("en", { currency, maximumFractionDigits: 3, style: "currency" }).format(0.001)}`;
  return new Intl.NumberFormat("en", { currency, maximumFractionDigits: amount < 1 ? 3 : 2, minimumFractionDigits: 2, style: "currency" }).format(amount);
}

const ZERO: AgentUsage = { inputTokens: 0, outputTokens: 0 };
const NO_PARTS: AgentPart[] = [];

export interface AgentRunStatsProps {
  /** The run to report on. Any plain prop below wins over the run's own value. */
  run?: AgentRun;
  startedAt?: number;
  endedAt?: number;
  usage?: AgentUsage;
  /** The model's id. Shown by name when `models` lists it. */
  model?: string;
  /** Tool calls so far. Counted from the run's parts when left out. */
  steps?: number;
  stop?: AgentStopReason;
  /** Why the run failed, shown in the breakdown. */
  error?: string;
  /** Thoughts and tool calls for the timeline. The run's parts when left out. */
  parts?: AgentPart[];
  /** Model ids to names, as the model picker lists them. */
  models?: { id: string; name: string }[];
  /** Adds a cost to the totals. */
  pricing?: AgentPricing;
  /** Whether the breakdown shows. Left to the block when not given. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Makes each step in the breakdown a button, to jump to that part of the run. */
  onStepSelect?: (partId: string) => void;
  className?: string;
}

/**
 * A run's vital signs on one quiet line: a breathing ‖ while it works,
 * elapsed time, tokens in and out counting up, tool steps and the model.
 * It says when it waits for an approval, stops or fails. Open it for the
 * timeline: every thought and tool call as a bar in time, each with its
 * duration, and the totals with cost when `pricing` is given.
 */
export function AgentRunStats({
  run,
  startedAt: startedProp,
  endedAt: endedProp,
  usage: usageProp,
  model: modelProp,
  steps: stepsProp,
  stop: stopProp,
  error: errorProp,
  parts: partsProp,
  models,
  pricing,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onStepSelect,
  className,
}: AgentRunStatsProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useControllableState({ defaultValue: defaultOpen, onChange: onOpenChange, value: openProp });
  const [hot, setHot] = React.useState<string | null>(null);
  const panelId = React.useId();
  const list = React.useRef<HTMLOListElement>(null);
  const header = React.useRef<HTMLButtonElement>(null);

  const startedAt = startedProp ?? run?.startedAt;
  const stop = stopProp ?? run?.stop;
  const state = agentRunState(stop);
  const ended = state === "done" || state === "stopped" || state === "failed";
  const endedAt = endedProp ?? run?.endedAt;
  const elapsed = useElapsed(startedAt, ended ? (endedAt ?? startedAt) : undefined);
  const error = errorProp ?? run?.error;
  const usage = usageProp ?? run?.usage ?? ZERO;
  const parts = partsProp ?? run?.parts ?? NO_PARTS;
  const timeline = React.useMemo(() => stepsOf(parts), [parts]);
  const toolCount = stepsProp ?? timeline.filter((s) => s.kind === "tool").length;
  const modelId = modelProp ?? run?.model;
  const modelName = models?.find((m) => m.id === modelId)?.name ?? modelId;

  if (startedAt === undefined) return null;

  // The run's span: from its start to its end, or to now while it goes on.
  const now = startedAt + elapsed;
  const span = Math.max(1, now - startedAt);
  const at = (t: number) => Math.min(100, Math.max(0, ((t - startedAt) / span) * 100));
  const cost = pricing ? (usage.inputTokens * pricing.input + usage.outputTokens * pricing.output) / 1_000_000 : undefined;
  const currency = pricing?.currency ?? "EUR";

  const walk = (event: React.KeyboardEvent) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-step]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, End: items.length - 1, Home: 0 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    if (to < 0) header.current?.focus();
    else items[Math.min(to, items.length - 1)]?.focus();
  };

  // The step under the pointer or focus lights up its bar; the rest dim.
  const pick = (event: React.SyntheticEvent) => setHot((event.target as HTMLElement).closest<HTMLElement>("[data-step-id]")?.dataset.stepId ?? null);

  const fold = reduce ? { opacity: 0 } : { height: 0, opacity: 0 };
  const sep = <span aria-hidden className="text-subtle-foreground/60">·</span>;

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <button
        aria-controls={panelId}
        aria-expanded={open}
        className="focus-ring group/stats -mx-1.5 flex h-6 w-fit max-w-full items-center gap-1.5 rounded-md px-1.5 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:text-foreground"
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && open && onStepSelect) {
            event.preventDefault();
            list.current?.querySelector<HTMLButtonElement>("[data-step]")?.focus();
          }
        }}
        ref={header}
        type="button"
      >
        <StateMark state={state} />
        <span className="sr-only">{STATE_LABEL[state]}</span>
        {(state === "waiting" || state === "failed" || state === "stopped") && (
          <span aria-hidden className={cn("shrink-0", state === "failed" && "text-destructive")}>
            {STATE_LABEL[state]}
          </span>
        )}
        <span className="min-w-[4ch] shrink-0 tabular-nums">{formatElapsed(elapsed)}</span>
        {sep}
        <span className="flex shrink-0 items-center gap-0.5">
          <ArrowUpIcon aria-hidden className="size-3" variant="stroke" />
          <span className="sr-only">Tokens in</span>
          <Count className="min-w-[5ch]" value={usage.inputTokens} />
          <ArrowDownIcon aria-hidden className="size-3" variant="stroke" />
          <span className="sr-only">Tokens out</span>
          <Count className="min-w-[4ch]" value={usage.outputTokens} />
        </span>
        {sep}
        <span className="flex shrink-0 items-center gap-1">
          <WrenchIcon aria-hidden className="size-3" />
          <span className="sr-only">Tool steps</span>
          <span className="tabular-nums">{toolCount}</span>
        </span>
        {modelName && (
          <>
            {sep}
            <span className="min-w-0 truncate" title={modelName}>
              {modelName}
            </span>
          </>
        )}
        {/* Shows on hover, focus, touch or open, like the other lines of a run. */}
        <ChevronRightIcon
          aria-hidden
          className={cn(
            "size-3 shrink-0 opacity-0 transition-[opacity,rotate] duration-(--duration-base) group-hover/stats:opacity-100 group-focus-visible/stats:opacity-100 motion-reduce:transition-opacity [@media(hover:none)]:opacity-100",
            open && "rotate-90 opacity-100",
          )}
          variant="stroke"
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={fold} id={panelId} initial={fold} transition={{ duration: duration.base, ease: ease.out }}>
            <div className="mt-1 flex flex-col gap-3 rounded-lg border bg-card p-3">
              {error && <p className="text-pretty text-destructive text-xs leading-relaxed wrap-anywhere">{error}</p>}
              {timeline.length > 0 && (
                <div aria-hidden className="relative h-1.5 overflow-hidden rounded-full bg-muted">
                  {timeline.map((s) => {
                    // Each bar spans the track and is clipped to its stretch of time, so nothing is ever resized;
                    // a cut's width is left between neighbours, so back-to-back steps still read as two.
                    const to = Math.min(100, Math.max(at(s.endedAt ?? now), at(s.startedAt) + 0.6));
                    const from = Math.min(at(s.startedAt), to - 0.6);
                    return (
                      <span
                        className={cn(
                          "absolute inset-0 transition-[clip-path,opacity] duration-(--duration-fast) motion-reduce:transition-opacity",
                          toneOf(s),
                          hot && hot !== s.id && "opacity-30",
                        )}
                        key={s.id}
                        style={{ clipPath: `inset(0 calc(${100 - to}% + var(--cut) / 2) 0 calc(${from}% + var(--cut) / 2) round 9999px)` }}
                      />
                    );
                  })}
                </div>
              )}

              {timeline.length > 0 && (
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move between the step buttons inside; hover and focus only light up the step's bar
                <ol
                  className="-mx-1.5 flex flex-col"
                  onBlur={() => setHot(null)}
                  onFocus={pick}
                  onKeyDown={onStepSelect ? walk : undefined}
                  onPointerLeave={() => setHot(null)}
                  onPointerOver={pick}
                  ref={list}
                >
                  {timeline.map((s) => {
                    const ms = Math.max(0, (s.endedAt ?? now) - s.startedAt);
                    const body = (
                      <>
                        <span
                          aria-hidden
                          className={cn("size-1.5 shrink-0 rounded-full", toneOf(s))}
                        />
                        <span className={cn("min-w-0 truncate", s.kind === "thinking" && "text-muted-foreground", s.state === "stopped" && "text-muted-foreground")} title={s.label}>
                          {s.label}
                        </span>
                        {s.state === "error" && <span className="shrink-0 text-destructive">Failed</span>}
                        <span className="ml-auto shrink-0 text-subtle-foreground tabular-nums">{s.state === "stopped" && !s.endedAt ? "–" : formatElapsed(ms)}</span>
                      </>
                    );
                    const row = "flex h-7 w-full min-w-0 items-center gap-2 rounded-md px-1.5 text-left text-xs";
                    return (
                      <li className="min-w-0" data-step-id={s.id} key={s.id}>
                        {onStepSelect ? (
                          <button
                            className={cn(row, "focus-ring transition-colors duration-(--duration-fast) hover:bg-accent/50")}
                            data-step=""
                            onClick={() => onStepSelect(s.id)}
                            type="button"
                          >
                            {body}
                          </button>
                        ) : (
                          <div className={row}>{body}</div>
                        )}
                      </li>
                    );
                  })}
                </ol>
              )}

              <dl className={cn("grid grid-cols-[repeat(auto-fit,minmax(5.5rem,1fr))] gap-x-3 gap-y-2 text-xs", timeline.length > 0 && "pt-1")}>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-muted-foreground">In</dt>
                  <dd className="tabular-nums">{usage.inputTokens.toLocaleString("en")}</dd>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-muted-foreground">Out</dt>
                  <dd className="tabular-nums">{usage.outputTokens.toLocaleString("en")}</dd>
                </div>
                <div className="flex min-w-0 flex-col gap-0.5">
                  <dt className="text-muted-foreground">Time</dt>
                  <dd className="tabular-nums">{formatElapsed(elapsed)}</dd>
                </div>
                {cost !== undefined && (
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-muted-foreground">Cost</dt>
                    <dd className="tabular-nums">{money(cost, currency)}</dd>
                  </div>
                )}
              </dl>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
