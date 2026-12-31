"use client";

import {
  MeterLabel as MeterLabelPrimitive,
  Meter as MeterPrimitive,
  MeterTrack,
  MeterValue as MeterValuePrimitive,
} from "@ui-sdk/react/meter";
import { useReducedMotion } from "motion/react";
import type * as React from "react";
import { duration, ease } from "@/lib/motion";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

const MOVE = `${duration.slow}s cubic-bezier(${ease.out.join(", ")})`;

/**
 * A measurement in a range, like seats used or storage. Not for progress.
 *
 * The reading is a cut along the track (the Caesura cut): what's used on
 * one side in quiet ink, what's free on the other. A new reading slides
 * the cut there by one transform. Ink, not violet: a reading is a fact,
 * not something under way.
 */
export function Meter({ className, children, ...props }: WithChildren<typeof MeterPrimitive>) {
  return (
    <MeterPrimitive className={cn("flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5", className)} {...props}>
      {children}
      <MeterTrack className="relative h-1.5 w-full basis-full overflow-hidden rounded-full">
        {(state) => <Reading percent={state.percent} />}
      </MeterTrack>
    </MeterPrimitive>
  );
}

/** A strip twice the track's length, [used] cut [free], slid under the track so the cut lands on the reading. */
function Reading({ percent }: { percent: number }) {
  const reduce = useReducedMotion();
  const v = Math.min(100, Math.max(0, percent)) / 100;
  return (
    <span
      aria-hidden
      className="absolute inset-y-0 left-0 flex w-[calc(200%+2*var(--cut))] gap-[calc(2*var(--cut))]"
      style={{ transition: reduce ? "none" : `translate ${MOVE}`, translate: `calc(${v} * (50% - 3 * var(--cut)) - 50% + var(--cut)) 0` }}
    >
      <span className="h-full flex-1 bg-muted-foreground" />
      <span className="h-full flex-1 bg-muted" />
    </span>
  );
}

export function MeterLabel({ className, ...props }: React.ComponentProps<typeof MeterLabelPrimitive>) {
  return <MeterLabelPrimitive className={cn("font-medium text-sm", className)} {...props} />;
}

export function MeterValue({ className, ...props }: React.ComponentProps<typeof MeterValuePrimitive>) {
  return <MeterValuePrimitive className={cn("text-muted-foreground text-sm tabular-nums", className)} {...props} />;
}
