"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";
import { caesura, cutMask, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

const [x1, y1, x2, y2] = caesura.settle.ease;
const SETTLE = `${caesura.settle.duration}s cubic-bezier(${x1}, ${y1}, ${x2}, ${y2})`;
const MOVE = `${duration.slow}s cubic-bezier(${ease.out.join(", ")})`;

/** The boundaries between steps, each a cut. */
function stepCuts(steps: number): React.CSSProperties {
  const layers = Array.from({ length: Math.max(0, steps - 1) }, (_, i) => cutMask(`${((i + 1) / steps) * 100}%`));
  return layers.length ? { maskComposite: "intersect", maskImage: layers.join(", ") } : {};
}

/**
 * Step progress for wizards: one bar cut into steps, then 3/5. The filled
 * run slides across the cuts as the step advances, by transform. Pass
 * `complete` when the last step is through: the bar holds a beat, then
 * its cuts close.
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
