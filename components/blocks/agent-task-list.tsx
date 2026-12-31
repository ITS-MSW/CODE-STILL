"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { ContentSwap } from "@/components/base/content-swap";
import { CheckIcon, ChevronRightIcon, CircleAlertIcon, CircleDashedIcon, ListChecksIcon, MinusIcon, SquareIcon } from "@/components/base/icons";
import { Progress } from "@/components/base/progress";
import { useControllableState } from "@/hooks/use-controllable-state";
import type { AgentTask, AgentTasksPart } from "@/lib/agent";
import { useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** A task as drawn: a running one shows as halted once the run has stopped. */
type RowState = AgentTask["state"] | "halted";

const STATE_LABEL: Record<RowState, string> = { done: "Done", failed: "Failed", halted: "Stopped", pending: "To do", running: "Running", skipped: "Skipped" };

function StateIcon({ state }: { state: RowState }) {
  const reduce = useReducedMotion();
  // A check draws in from the left; the others swap with a small scale.
  const enter = state === "done" ? (reduce ? { opacity: 0 } : { clipPath: "inset(0 100% 0 0)", opacity: 1 }) : { opacity: 0, scale: reduce ? 1 : 0.8 };
  return (
    <span className="relative flex size-4 shrink-0 items-center justify-center">
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ clipPath: "inset(0 0% 0 0)", opacity: 1, scale: 1 }}
          className="flex"
          exit={{ opacity: 0, scale: reduce ? 1 : 0.8, transition: { duration: duration.fast * 0.7 } }}
          initial={enter}
          key={state}
          transition={{ duration: state === "done" ? duration.slow : duration.fast, ease: ease.out }}
        >
          {state === "running" ? (
            <BreathingMark className="text-muted-foreground" />
          ) : state === "done" ? (
            <CheckIcon aria-hidden className="size-3.5 text-success" variant="stroke" />
          ) : state === "failed" ? (
            <CircleAlertIcon aria-hidden className="size-3.5 text-destructive" />
          ) : state === "skipped" ? (
            <MinusIcon aria-hidden className="size-3.5 text-subtle-foreground" variant="stroke" />
          ) : state === "halted" ? (
            <SquareIcon aria-hidden className="size-2.5 text-muted-foreground" variant="fill" />
          ) : (
            <CircleDashedIcon aria-hidden className="size-3.5 text-subtle-foreground" variant="stroke" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function TaskRow({ task, state, current, onSelect }: { task: AgentTask; state: RowState; current: boolean; onSelect?: (task: AgentTask) => void }) {
  const reduce = useReducedMotion();
  const failed = state === "failed" && !!task.detail;
  const fold = reduce ? { opacity: 0 } : { height: 0, opacity: 0 };
  const body = (
    <>
      <StateIcon state={state} />
      <span className="sr-only">{STATE_LABEL[state]}: </span>
      <span
        className={cn(
          "min-w-0 truncate line-through decoration-transparent transition-[color,text-decoration-color] duration-(--duration-base) motion-reduce:transition-none",
          state === "pending" || state === "halted" ? "text-muted-foreground" : "text-foreground",
          state === "skipped" && "text-muted-foreground decoration-muted-foreground",
        )}
        title={task.label}
      >
        {task.label}
      </span>
      {task.detail && !failed && (
        <span className="ml-auto min-w-0 max-w-[45%] shrink-[2] truncate pl-2 text-subtle-foreground text-xs" title={task.detail}>
          {task.detail}
        </span>
      )}
    </>
  );
  const row = "flex h-8 w-full min-w-0 items-center gap-2.5 px-3 text-left text-sm";
  return (
    <motion.li
      animate={{ height: "auto", opacity: 1 }}
      aria-current={current ? "step" : undefined}
      className="min-w-0 overflow-hidden"
      exit={fold}
      initial={fold}
      transition={{ duration: duration.base, ease: ease.out }}
    >
      {onSelect ? (
        <button className={cn(row, "focus-ring transition-colors duration-(--duration-fast) hover:bg-accent/50")} data-task-row="" onClick={() => onSelect(task)} type="button">
          {body}
        </button>
      ) : (
        <div className={row}>{body}</div>
      )}
      <AnimatePresence initial={false}>
        {failed && (
          <motion.p animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={fold} initial={fold} transition={{ duration: duration.base, ease: ease.out }}>
            <span className="block text-pretty pr-3 pb-2 pl-9.5 text-destructive text-xs leading-relaxed wrap-anywhere">{task.detail}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

const NO_TASKS: AgentTask[] = [];
const finishedState = (s: AgentTask["state"]) => s === "done" || s === "skipped" || s === "failed";

export interface AgentTaskListProps {
  /** The plan, in order. Or pass the run's `part`. */
  tasks?: AgentTask[];
  part?: AgentTasksPart;
  /** The run has stopped: a task still running shows where it halted. */
  stopped?: boolean;
  /** The header's name for the plan. */
  title?: string;
  /** Shows only the current task (and any that failed). Left to the block when not given. */
  collapsed?: boolean;
  defaultCollapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Folds to the header once every task has finished. */
  autoCollapse?: boolean;
  /** Makes each row a button, as for jumping to the step that did it. */
  onTaskSelect?: (task: AgentTask) => void;
  className?: string;
}

/**
 * The agent's plan as it works through it: a header with "3 of 5" and a
 * thin bar, then a row per task. Rows change in place: a breathing ‖ on
 * the current one, a check that draws in, a strike on skipped ones, and a
 * failure's reason opening beneath it. When the last task finishes the
 * plan holds for one beat, then the header settles to its check. Collapse
 * it to just the current task; with `autoCollapse` it folds away after
 * that beat.
 */
export function AgentTaskList({
  tasks: tasksProp,
  part,
  stopped = false,
  title = "Plan",
  collapsed: collapsedProp,
  defaultCollapsed = false,
  onCollapsedChange,
  autoCollapse = false,
  onTaskSelect,
  className,
}: AgentTaskListProps) {
  const [collapsed, setCollapsed] = useControllableState({ defaultValue: defaultCollapsed, onChange: onCollapsedChange, value: collapsedProp });
  const tasks = tasksProp ?? part?.tasks ?? NO_TASKS;
  const listId = React.useId();
  const list = React.useRef<HTMLOListElement>(null);
  const header = React.useRef<HTMLButtonElement>(null);

  const total = tasks.length;
  const finished = tasks.filter((t) => finishedState(t.state)).length;
  const done = tasks.filter((t) => t.state === "done" || t.state === "skipped").length;
  const failed = tasks.filter((t) => t.state === "failed").length;
  const complete = total > 0 && finished === total;
  // The plan holds for a beat as its last task finishes, then counts as through.
  const phase = useBeat(total > 0 && !complete);
  const through = complete && (phase === "settled" || phase === "idle");
  // What's in hand now, or next up; nothing once the plan is through.
  const current = tasks.find((t) => t.state === "running") ?? (stopped ? undefined : tasks.find((t) => t.state === "pending"));
  const stateOf = (t: AgentTask): RowState => (stopped && t.state === "running" ? "halted" : t.state);
  const shown = collapsed ? tasks.filter((t) => t.id === current?.id || t.state === "failed") : tasks;

  // Fold once, a beat after the last task finishes; reopening it afterwards sticks.
  // If the plan then starts over (a retry, a new plan), open it back up.
  const wasThrough = React.useRef(through);
  const folded = React.useRef(false);
  React.useEffect(() => {
    if (through && !wasThrough.current && autoCollapse) {
      folded.current = true;
      setCollapsed(true);
    } else if (!through && wasThrough.current && folded.current) {
      folded.current = false;
      setCollapsed(false);
    }
    wasThrough.current = through;
  }, [through, autoCollapse, setCollapsed]);

  // Up and Down walk the rows; Home and End jump to either end; Up from the first goes back to the header.
  const walk = (event: React.KeyboardEvent) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-task-row]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: i + 1, ArrowUp: i - 1, End: items.length - 1, Home: 0 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    if (to < 0) header.current?.focus();
    else items[Math.min(to, items.length - 1)]?.focus();
  };

  if (total === 0) return null;

  const mark = through && !failed ? "complete" : failed ? "failed" : "open";

  return (
    <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-lg border bg-card", className)}>
      <button
        aria-controls={listId}
        aria-expanded={!collapsed}
        className="focus-ring flex h-9 w-full min-w-0 items-center gap-2 px-3 text-left text-sm transition-colors duration-(--duration-fast) hover:bg-accent/50"
        onClick={() => setCollapsed(!collapsed)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && onTaskSelect) {
            const first = list.current?.querySelector<HTMLButtonElement>("[data-task-row]");
            if (!first) return;
            event.preventDefault();
            first.focus();
          }
        }}
        ref={header}
        type="button"
      >
        <span className="flex size-4 shrink-0 items-center justify-center">
          <ContentSwap className="flex" id={mark}>
            {mark === "complete" ? (
              <CheckIcon aria-hidden className="size-3.5 text-success" variant="stroke" />
            ) : mark === "failed" ? (
              <CircleAlertIcon aria-hidden className="size-3.5 text-destructive" />
            ) : (
              <ListChecksIcon aria-hidden className="size-3.5 text-muted-foreground" />
            )}
          </ContentSwap>
        </span>
        <span className="min-w-0 truncate font-medium">{title}</span>
        <span className="ml-auto shrink-0 text-muted-foreground text-xs tabular-nums">
          {done} of {total}
        </span>
        <ChevronRightIcon
          aria-hidden
          className={cn("size-3 shrink-0 text-muted-foreground transition-transform duration-(--duration-base) motion-reduce:transition-none", !collapsed && "rotate-90")}
          variant="stroke"
        />
      </button>
      <Progress aria-label={`${title}: ${done} of ${total}`} className="px-3 pb-2" max={total} value={done} />
      <span aria-live="polite" className="sr-only">
        {current?.state === "running" && !stopped ? current.label : through ? `${title} finished` : ""}
      </span>

      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move between the row buttons inside */}
      <ol aria-label={title} className="flex flex-col pb-1" id={listId} onKeyDown={onTaskSelect ? walk : undefined} ref={list}>
        <AnimatePresence initial={false}>
          {shown.map((t) => (
            <TaskRow current={!stopped && t.id === current?.id && t.state === "running"} key={t.id} onSelect={onTaskSelect} state={stateOf(t)} task={t} />
          ))}
        </AnimatePresence>
      </ol>
    </div>
  );
}
