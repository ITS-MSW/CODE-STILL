"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { LockIcon } from "@/components/base/icons";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { DEPTHS, type DepthId, type DepthSource, depthAt, depthIndex, depthLabel, depthTone } from "@/lib/agent-depth";
import { caesura } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AgentDepthButtonProps {
  /** The depth shown: the guess, or the level you locked. */
  depth: DepthId;
  /** You set it, so the guess no longer moves it. */
  locked?: boolean;
  /** Locks a level, or hands it back to the guess with null. */
  onLock: (depth: DepthId | null) => void;
  /** The deepest level it may be set to. */
  max?: DepthId;
  className?: string;
}

/**
 * How deeply the agent will think, set by what you write. Its ‖ parts
 * wider and warms as the request grows, with the level's one word beside
 * it. Tap to step it and lock it there; stepping past the deepest level
 * hands it back to the guess. Arrows step it, Backspace hands it back.
 */
export function AgentDepthButton({ depth, locked = false, onLock, max = "max", className }: AgentDepthButtonProps) {
  const reduce = useReducedMotion();
  const at = depthIndex(depth);
  const tone = depthTone(depth);
  const label = depthLabel(depth);
  const top = depthIndex(max);
  const step = (by: number) => {
    const next = at + by;
    // Past the deepest level, the guess takes over again.
    if (next > top) return onLock(locked ? null : depthAt(0));
    onLock(depthAt(next));
  };
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            aria-label={`Thinking: ${label}${locked ? ", locked" : ", set by what you write"}`}
            className={cn(
              "focus-ring group/depth relative inline-flex h-7 shrink-0 cursor-pointer select-none items-center gap-1.5 rounded-full px-2 font-medium text-xs transition-colors duration-(--duration-fast) hover:bg-accent data-locked:bg-accent/60",
              className,
            )}
            data-depth={depth}
            data-locked={locked || undefined}
            onClick={() => step(1)}
            onKeyDown={(event) => {
              const to = { ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
              if (to !== undefined) {
                event.preventDefault();
                if (at + to >= 0 && at + to <= top) onLock(depthAt(at + to));
              } else if ((event.key === "Backspace" || event.key === "Delete") && locked) {
                event.preventDefault();
                onLock(null);
              }
            }}
            type="button"
          />
        }
      >
        <DepthStrokes depth={depth} />
        <span className="relative grid leading-none">
          {DEPTHS.map((d) => (
            <span aria-hidden className="invisible col-start-1 row-start-1" key={d.id}>
              {d.label}
            </span>
          ))}
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              aria-hidden
              className="col-start-1 row-start-1 transition-colors duration-(--duration-base)"
              exit={{ opacity: 0, transition: { duration: duration.instant } }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 3 }}
              key={depth}
              // Mixed toward the text colour, so the pale levels still read.
              style={{ color: `color-mix(in oklab, ${tone} 72%, var(--foreground))` }}
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {label}
            </motion.span>
          </AnimatePresence>
        </span>
        {/* The lock rides on the corner, so locking never moves the word. */}
        <AnimatePresence initial={false}>
          {locked && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -top-0.5 -right-0.5 flex size-3.5 items-center justify-center rounded-full bg-background text-muted-foreground shadow-xs ring-1 ring-border"
              exit={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
              transition={reduce ? { duration: 0 } : { duration: duration.fast, ease: ease.out }}
            >
              <LockIcon className="size-2" variant="fill" />
            </motion.span>
          )}
        </AnimatePresence>
      </TooltipTrigger>
      <TooltipContent>
        {locked ? "Locked" : "Set by what you write"}
        <TooltipShortcut>↑↓</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}

/** The level's own small ‖: the strokes part wider and warm with depth. */
export function DepthStrokes({ depth, className }: { depth: DepthId; className?: string }) {
  const reduce = useReducedMotion();
  const at = depthIndex(depth);
  // Always two strokes apart, even at Quick; Max parts them to the edges.
  const gap = 1.75 + at * 1.25;
  return (
    <span aria-hidden className={cn("relative inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center", className)}>
      {[-1, 1].map((side) => (
        <motion.span
          animate={{ height: `${60 + at * 12}%`, x: side * gap }}
          className="absolute w-[2.5px] rounded-full transition-[background-color] duration-(--duration-base)"
          initial={false}
          key={side}
          style={{ backgroundColor: depthTone(depth) }}
          transition={reduce ? { duration: 0 } : caesura.settle}
        />
      ))}
    </span>
  );
}

export interface AgentSourcesProps {
  sources: readonly DepthSource[];
  /** The ids it will read. Only these show. */
  lit: readonly string[];
  depth: DepthId;
  className?: string;
}

/**
 * What the agent will read for this request: each source rises in as the
 * words point to it, edged in the depth's colour. Nothing shows while
 * nothing is lit.
 */
export function AgentSources({ sources, lit, depth, className }: AgentSourcesProps) {
  const reduce = useReducedMotion();
  const shown = sources.filter((s) => lit.includes(s.id));
  const tone = depthTone(depth);
  return (
    <div aria-live="polite" className={cn("flex min-h-0 flex-wrap items-center gap-1.5", className)}>
      {shown.length > 0 && <span className="sr-only">Reads {shown.map((s) => s.label).join(", ")}</span>}
      <AnimatePresence initial={false} mode="popLayout">
        {shown.map((s) => (
          <motion.span
            animate={{ opacity: 1, scale: 1, y: 0 }}
            aria-hidden
            className="inline-flex h-6 items-center gap-1.5 rounded-full border bg-background px-2 text-muted-foreground text-xs transition-[border-color] duration-(--duration-base)"
            exit={{ opacity: 0, scale: reduce ? 1 : 0.92, transition: { duration: duration.instant } }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, y: 4 }}
            key={s.id}
            layout={!reduce}
            style={{ borderColor: `color-mix(in oklab, ${tone} 45%, var(--border))` }}
            transition={reduce ? { duration: duration.fast } : caesura.settle}
          >
            <span className="size-1.5 rounded-full transition-[background-color] duration-(--duration-base)" style={{ backgroundColor: tone }} />
            {s.label}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  );
}
