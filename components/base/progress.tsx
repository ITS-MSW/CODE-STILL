"use client";

import {
  ProgressLabel as ProgressLabelPrimitive,
  Progress as ProgressPrimitive,
  ProgressTrack,
  ProgressValue as ProgressValuePrimitive,
} from "@ui-sdk/react/progress";
import { motion, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

const [x1, y1, x2, y2] = caesura.settle.ease;
const SETTLE = `${caesura.settle.duration}s cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
/** Bars under way move at the house pace; closing the cut uses the settle. */
const MOVE = `${duration.slow}s cubic-bezier(${ease.out.join(", ")})`;
/** One pass of the unknown-length cut, end to end. Slow on purpose. */
const WANDER_S = 2.4;

/**
 * How far a task has come. Leave out the value while it's unknown.
 *
 * A cut separates what's done (violet) from what's left, and the run
 * slides there by transform. At 100% the cut holds at the end for one
 * beat, then closes and the bar settles into quiet ink.
 * While the length is unknown, a lone cut wanders slowly along the bar.
 */
export function Progress({ className, children, ...props }: WithChildren<typeof ProgressPrimitive>) {
  return (
    <ProgressPrimitive className={cn("flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5", className)} {...props}>
      {children}
      <ProgressTrack className="relative h-1.5 w-full basis-full overflow-hidden rounded-full">
        {(state) => (state.percent === null ? <Wander /> : <Run percent={state.percent} />)}
      </ProgressTrack>
    </ProgressPrimitive>
  );
}

/**
 * The known case. A strip twice the track's length, [done] cut [left],
 * slides under the track, so the cut lands at the value with one transform
 * and nothing is ever resized.
 */
function Run({ percent }: { percent: number }) {
  const phase = useBeat(percent < 100);
  const reduce = useReducedMotion();
  const done = percent >= 100 && (phase === "settled" || phase === "idle");
  const v = Math.min(100, Math.max(0, percent)) / 100;
  // Open: the cut sits at the value, and at 100% just inside the end. Closed: the run fills the track.
  const translate = done ? "0 0" : `calc(${v} * (50% - 3 * var(--cut)) - 50% + var(--cut)) 0`;
  return (
    <span
      aria-hidden
      className="absolute inset-y-0 left-0 flex w-[calc(200%+2*var(--cut))] gap-[calc(2*var(--cut))]"
      style={{ transition: reduce ? "none" : `translate ${done ? SETTLE : MOVE}`, translate }}
    >
      <span className="relative h-full flex-1 bg-primary">
        <span
          className="absolute inset-0 bg-muted-foreground"
          style={{ opacity: done ? 1 : 0, transition: reduce ? "opacity 0.15s linear" : `opacity ${SETTLE}` }}
        />
      </span>
      <span className="h-full flex-1 bg-muted" />
    </span>
  );
}

/** The unknown case: the same strip, all muted, with one cut that drifts end to end and back. */
function Wander() {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(ref);
  if (reduce)
    return (
      <motion.span
        animate={seen ? { opacity: [1, 0.55, 1] } : { opacity: 1, transition: { duration: 0 } }}
        aria-hidden
        className="absolute inset-0 bg-muted"
        ref={ref}
        transition={{ duration: WANDER_S, ease: ease.inOut, repeat: Number.POSITIVE_INFINITY }}
      />
    );
  return (
    <motion.span
      animate={seen ? { x: ["-50%", "0%"] } : { transition: { duration: 0 }, x: "-50%" }}
      aria-hidden
      className="absolute inset-y-0 left-0 flex w-[calc(200%+2*var(--cut))] gap-[calc(2*var(--cut))]"
      initial={{ x: "-50%" }}
      ref={ref}
      transition={{ duration: WANDER_S, ease: ease.inOut, repeat: Number.POSITIVE_INFINITY, repeatType: "mirror" }}
    >
      <span className="h-full flex-1 bg-muted" />
      <span className="h-full flex-1 bg-muted" />
    </motion.span>
  );
}

export function ProgressLabel({ className, ...props }: React.ComponentProps<typeof ProgressLabelPrimitive>) {
  return <ProgressLabelPrimitive className={cn("font-medium text-sm", className)} {...props} />;
}

export function ProgressValue({ className, ...props }: React.ComponentProps<typeof ProgressValuePrimitive>) {
  return <ProgressValuePrimitive className={cn("text-muted-foreground text-sm tabular-nums", className)} {...props} />;
}
