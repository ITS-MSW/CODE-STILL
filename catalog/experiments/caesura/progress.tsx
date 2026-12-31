"use client";

import {
  ProgressLabel as ProgressLabelPrimitive,
  Progress as ProgressPrimitive,
  ProgressTrack,
  ProgressValue as ProgressValuePrimitive,
} from "@ui-sdk/react/progress";
import { motion, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { caesura, cutMask, useBeat } from "@/lib/caesura";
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
 * Caesura trial: a cut separates what's done (violet) from what's left,
 * and the run slides there by transform. At 100% the cut holds at the
 * end for one beat, then closes and the bar settles into quiet ink.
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

/** The boundaries between steps, each a cut. */
function stepCuts(steps: number): React.CSSProperties {
  const layers = Array.from({ length: Math.max(0, steps - 1) }, (_, i) => cutMask(`${((i + 1) / steps) * 100}%`));
  return layers.length ? { maskComposite: "intersect", maskImage: layers.join(", ") } : {};
}

/**
 * Step progress for wizards: one bar cut into steps. The filled run slides
 * across the cuts as the step advances, by transform. Pass `complete` when
 * the last step is through: the bar holds a beat, then its cuts close.
 */
export function SegmentedProgress({
  className,
  steps,
  current,
  showCount = true,
  complete = false,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  steps: number;
  /** 1-based index of the active step. */
  current: number;
  showCount?: boolean;
  /** The whole flow is through: the cuts close after a beat. */
  complete?: boolean;
}) {
  const reduce = useReducedMotion();
  const phase = useBeat(!complete);
  const closed = complete && (phase === "settled" || phase === "idle");
  const total = Math.max(1, steps);
  const at = Math.min(total, Math.max(0, current));
  const filled = complete ? total : at;
  const mask = React.useMemo(() => stepCuts(total), [total]);
  const fade = reduce ? "opacity 0.15s linear" : `opacity ${SETTLE}`;
  return (
    <div className={cn("flex items-center gap-3", className)} data-slot="segmented-progress" {...props}>
      <div
        aria-label={`Step ${at} of ${total}`}
        aria-valuemax={total}
        aria-valuemin={1}
        aria-valuenow={at}
        className="relative h-[3px] flex-1"
        role="progressbar"
      >
        <span
          aria-hidden
          className="absolute inset-0 overflow-hidden rounded-full bg-border"
          style={{ ...mask, opacity: closed ? 0 : 1, transition: fade }}
        >
          <span
            className="absolute inset-0 bg-foreground"
            style={{
              transition: reduce ? "none" : `translate ${MOVE}`,
              translate: `${(filled / total - 1) * 100}% 0`,
            }}
          />
        </span>
        <span
          aria-hidden
          className="absolute inset-0 rounded-full bg-foreground"
          style={{ opacity: closed ? 1 : 0, transition: fade }}
        />
      </div>
      {showCount && (
        <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
          {at}/{total}
        </span>
      )}
    </div>
  );
}

/** Readings an import gives off, in order, with the wait before each. */
const IMPORT: [number, number][] = [
  [0, 0],
  [14, 500],
  [31, 700],
  [38, 450],
  [62, 800],
  [79, 600],
  [93, 700],
  [100, 650],
];
const STEPS = 5;

/** The import's readings, played from the start on mount and on `play`. */
function useImport() {
  const [value, setValue] = React.useState(0);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const schedule = React.useCallback(() => {
    clearTimeout(timer.current);
    let at = 1;
    const next = () => {
      setValue(IMPORT[at][0]);
      at += 1;
      if (at < IMPORT.length) timer.current = setTimeout(next, IMPORT[at][1]);
    };
    timer.current = setTimeout(next, IMPORT[at][1]);
  }, []);
  React.useEffect(() => {
    schedule();
    return () => clearTimeout(timer.current);
  }, [schedule]);
  const play = () => {
    setValue(0);
    schedule();
  };
  return { play, value };
}

export function ProgressTrialDemo() {
  const imported = useImport();
  const [step, setStep] = React.useState(2);
  const [complete, setComplete] = React.useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <Progress value={imported.value}>
        <ProgressLabel>Importing members</ProgressLabel>
        <span className="flex items-center gap-1">
          <ProgressValue />
          <Button aria-label="Replay" className="-my-1 text-muted-foreground" onClick={imported.play} size="icon-xs" variant="ghost">
            <RotateCcwIcon />
          </Button>
        </span>
      </Progress>
      <Progress value={null}>
        <ProgressLabel>Syncing calendars</ProgressLabel>
      </Progress>
      <div className="flex flex-col gap-4">
        <SegmentedProgress complete={complete} current={step} steps={STEPS} />
        <div className="flex justify-between">
          <Button
            disabled={step === 1}
            onClick={() => {
              setComplete(false);
              setStep((s) => s - 1);
            }}
            size="sm"
            variant="ghost"
          >
            Back
          </Button>
          {step < STEPS ? (
            <Button onClick={() => setStep((s) => s + 1)} size="sm">
              Continue
            </Button>
          ) : (
            <Button disabled={complete} onClick={() => setComplete(true)} size="sm">
              Finish
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
