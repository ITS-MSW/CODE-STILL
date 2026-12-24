"use client";

import { motion, useReducedMotion } from "motion/react";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface BridgeStep<T extends string = string> {
  id: T;
  label: string;
  /** Signed change: positive steps rise, negative ones fall. */
  value: number;
}

export interface BridgeChartProps<T extends string = string> {
  start: { label: string; value: number };
  steps: BridgeStep<T>[];
  endLabel: string;
  /** Formats every figure on the chart. */
  format: (value: number) => string;
  /** The step that is picked, if any. Others dim while one is. */
  selected?: T | null;
  /** Makes steps with a change pickable. */
  onSelect?: (id: T | null) => void;
  className?: string;
}

/**
 * How one figure became another, step by step: each change floats between
 * the totals before and after it. Rises are green and falls red. When the
 * data changes the bars move to their new places rather than redraw.
 */
export function BridgeChart<T extends string>({ start, steps, endLabel, format, selected, onSelect, className }: BridgeChartProps<T>) {
  const reduce = useReducedMotion();
  const after = steps.map((_, i) => start.value + steps.slice(0, i + 1).reduce((n, s) => n + s.value, 0));
  const end = after.at(-1) ?? start.value;
  const bars = [
    { base: 0, id: "__start", label: start.label, top: start.value, value: start.value },
    ...steps.map((s, i) => {
      const from = i === 0 ? start.value : (after[i - 1] ?? start.value);
      const to = after[i] ?? start.value;
      return { base: Math.min(from, to), id: s.id as string, label: s.label, top: Math.max(from, to), value: s.value };
    }),
    { base: 0, id: "__end", label: endLabel, top: end, value: end },
  ];
  // The axis starts a little under the lowest floating step, so small changes stay visible.
  const lo = Math.min(...bars.slice(1, -1).map((b) => b.base), start.value, end) * 0.92;
  const hi = Math.max(...bars.map((b) => b.top)) * 1.01;
  const y = (v: number) => ((Math.max(v, lo) - lo) / (hi - lo)) * 100;
  const t = reduce ? { duration: 0 } : spring.smooth;

  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="bridge-chart">
      <div className="grid h-56 items-end gap-3 border-b pb-px" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
        {bars.map((b) => {
          const step = !b.id.startsWith("__");
          const pickable = step && b.value !== 0 && onSelect;
          const Tag = pickable ? "button" : "div";
          return (
            <Tag
              aria-label={pickable ? `${b.label} ${format(b.value)}` : undefined}
              aria-pressed={pickable ? selected === b.id : undefined}
              className={cn("group relative h-full outline-none", pickable && "cursor-pointer")}
              key={b.id}
              onClick={pickable ? () => onSelect?.(selected === b.id ? null : (b.id as T)) : undefined}
              type={pickable ? "button" : undefined}
            >
              <motion.span
                animate={{ bottom: `${y(b.base)}%`, height: `${Math.max(1.5, y(b.top) - y(b.base))}%` }}
                className={cn(
                  "absolute inset-x-0 rounded-md transition-[box-shadow,opacity] group-focus-visible:ring-2 group-focus-visible:ring-ring",
                  !step ? "bg-primary/80" : b.value === 0 ? "bg-muted-foreground/30" : b.value > 0 ? "bg-success/70" : "bg-destructive/70",
                  selected && step && selected !== b.id && "opacity-35",
                  selected === b.id && "ring-2 ring-foreground/30",
                )}
                initial={false}
                transition={t}
              />
              <motion.span animate={{ bottom: `calc(${y(b.top)}% + 4px)` }} className="absolute inset-x-0 text-center font-mono text-2xs tabular-nums" initial={false} transition={t}>
                {step ? (b.value === 0 ? "–" : `${b.value > 0 ? "+" : "−"}${format(Math.abs(b.value))}`) : format(b.value)}
              </motion.span>
            </Tag>
          );
        })}
      </div>
      <div className="grid gap-3 text-center text-muted-foreground text-xs" style={{ gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` }}>
        {bars.map((b) => (
          <span className="truncate" key={b.id}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
