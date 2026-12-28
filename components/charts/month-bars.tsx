"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface MonthAmount {
  /** The month's label, like "Mar". Also the bar's key, so keep it unique. */
  month: string;
  amount: number;
}

export interface MonthBarsProps {
  data: MonthAmount[];
  /** The bar in focus, or null for the latest paid one. Leave it out to let the chart keep its own. */
  active?: number | null;
  /** The bar under the pointer or the arrow keys, or null once both leave. */
  onActive?: (index: number | null) => void;
  /** How an amount reads to a screen reader, like a currency formatter's `format`. */
  format?: (amount: number) => string;
  "aria-label": string;
  className?: string;
}

/** How far the bars beside the one in focus step aside, in px: a small pause around it. */
const BAR_GAP = 2;

/** The latest month with a payment, so a quiet current month doesn't open the chart on nothing. */
export const lastPaid = (data: readonly { amount: number }[]) => {
  for (let i = data.length - 1; i >= 0; i -= 1) if (data[i].amount > 0) return i;
  return data.length - 1;
};

const plain = (n: number) => n.toLocaleString("en-US");

/**
 * Money per month as ink bars with one in violet: the latest paid month,
 * or the one under the pointer or the arrow keys, while the others step
 * aside from it. Home and End jump to the first and last month.
 */
export function MonthBars({ data, active: activeProp, onActive, format = plain, "aria-label": label, className }: MonthBarsProps) {
  const reduce = useReducedMotion();
  const [own, setOwn] = React.useState<number | null>(null);
  const active = activeProp === undefined ? own : activeProp;
  const setActive = (index: number | null) => {
    if (activeProp === undefined) setOwn(index);
    onActive?.(index);
  };
  const top = Math.max(1, ...data.map((d) => d.amount));
  const last = data.length - 1;
  const focus = active ?? lastPaid(data);
  const move = (event: React.KeyboardEvent) => {
    const to = { ArrowLeft: focus - 1, ArrowRight: focus + 1, End: last, Home: 0 }[event.key];
    if (to === undefined || last < 0) return;
    event.preventDefault();
    setActive(Math.max(0, Math.min(last, to)));
  };
  return (
    <div
      aria-label={label}
      aria-valuemax={last}
      aria-valuemin={0}
      aria-valuenow={focus}
      aria-valuetext={data[focus] ? `${data[focus].month}: ${format(data[focus].amount)}` : undefined}
      className={cn("focus-ring flex h-18 cursor-default items-end gap-1 rounded-md", className)}
      onBlur={() => setActive(null)}
      onKeyDown={move}
      onPointerLeave={() => setActive(null)}
      role="slider"
      tabIndex={0}
    >
      {data.map((p, i) => (
        <div
          className="flex h-full min-w-0 flex-1 flex-col justify-end"
          key={p.month}
          onPointerEnter={() => setActive(i)}
          style={{
            transform: active !== null && active !== i && !reduce ? `translateX(${Math.sign(i - active) * BAR_GAP}px)` : undefined,
            transition: "transform var(--duration-fast) var(--ease-out)",
          }}
        >
          <motion.div
            animate={{ scaleY: 1 }}
            className={cn("origin-bottom rounded-t-[3px] transition-colors duration-(--duration-fast)", i === focus ? "bg-(--chart-focus)" : "bg-(--chart-ink-1)")}
            initial={reduce ? false : { scaleY: 0 }}
            style={{ height: `${Math.max(3, (p.amount / top) * 100)}%` }}
            transition={{ delay: reduce ? 0 : i * 0.025, duration: duration.slow, ease: ease.out }}
          />
        </div>
      ))}
    </div>
  );
}
