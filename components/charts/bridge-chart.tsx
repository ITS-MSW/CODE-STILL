"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { rise, riseTotal } from "@/components/charts/caesura-layer";
import { caesura } from "@/lib/caesura";
import { duration } from "@/lib/motion";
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
  /** The step that is picked, if any. It takes the violet; with none, the end total has it. */
  selected?: T | null;
  /** Makes steps with a change pickable. */
  onSelect?: (id: T | null) => void;
  className?: string;
}

/** How far the neighbours of the hovered column step aside, in px. */
const GAP = 6;

/** A bar or a figure moving to its new place: the settle, on translate alone. */
const MOVE = `translate ${caesura.settle.duration}s cubic-bezier(${caesura.settle.ease.join(", ")})`;

/** A little room under the lowest figure and over the highest, either side of zero. */
const pad = (v: number, by: number) => (v >= 0 ? v * (1 - by) : v * (1 + by));

/**
 * How one figure became another, step by step: each change floats between
 * the totals before and after it. Everything is ink but the one figure in
 * focus, which is violet: the picked step, or the end total. Rises are a
 * step darker than falls. Hovering or tabbing to a column opens a small
 * gap around it (the Caesura cut) instead of lighting it. On load the bars
 * rise flat, hold a beat and settle, then the figures come in; when the
 * data changes the bars slide to their new places rather than redraw.
 */
export function BridgeChart<T extends string>({ start, steps, endLabel, format, selected, onSelect, className }: BridgeChartProps<T>) {
  const reduce = useReducedMotion();
  const [hover, setHover] = React.useState<number | null>(null);
  // Tabbing between steps snaps; only the pointer gets the eased gap.
  const [keyed, setKeyed] = React.useState(false);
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
  const lo = pad(Math.min(...bars.slice(1, -1).map((b) => b.base), start.value, end), 0.08);
  const hi = pad(Math.max(...bars.map((b) => b.top)), -0.01);
  const span = hi - lo || 1;
  const y = (v: number) => ((Math.max(v, lo) - lo) / span) * 100;
  const move = reduce ? "none" : MOVE;
  const rises = React.useMemo(() => Array.from({ length: bars.length }, (_, i) => rise(i, bars.length, reduce)), [bars.length, reduce]);
  // The figures wait for the bars to settle, then come in.
  const figures = React.useMemo(
    () => ({ animate: { opacity: 1 }, initial: { opacity: 0 }, transition: { delay: reduce ? 0 : riseTotal() - caesura.settle.duration, duration: reduce ? duration.base : caesura.settle.duration } }),
    [reduce],
  );
  const focus = selected && bars.some((b) => b.id === selected) ? selected : "__end";
  const columns = { gridTemplateColumns: `repeat(${bars.length}, minmax(0, 1fr))` };
  // Neighbours step away from the hovered column; it stays where it is.
  const aside = (i: number): React.CSSProperties => ({
    transform: hover !== null && !reduce ? `translateX(${Math.sign(i - hover) * GAP}px)` : undefined,
    transition: keyed ? "none" : "transform var(--duration-fast) var(--ease-out)",
  });

  return (
    <div className={cn("flex flex-col gap-2", className)} data-slot="bridge-chart" onPointerLeave={() => setHover(null)}>
      <div className="grid h-56 items-end gap-3 border-b pb-px" style={columns}>
        {bars.map((b, i) => {
          const step = !b.id.startsWith("__");
          const pickable = step && b.value !== 0 && onSelect;
          const on = b.id === focus;
          const Tag = pickable ? "button" : "div";
          return (
            <Tag
              aria-label={pickable ? `${b.label} ${format(b.value)}` : undefined}
              aria-pressed={pickable ? selected === b.id : undefined}
              className={cn("group relative h-full outline-none", pickable && "cursor-pointer")}
              key={b.id}
              onBlur={pickable ? () => setHover(null) : undefined}
              onClick={pickable ? () => onSelect?.(selected === b.id ? null : (b.id as T)) : undefined}
              onFocus={
                pickable
                  ? (e) => {
                      if (!e.currentTarget.matches(":focus-visible")) return;
                      setHover(i);
                      setKeyed(true);
                    }
                  : undefined
              }
              onPointerEnter={(e) => {
                if (e.pointerType === "touch") return;
                setHover(i);
                setKeyed(false);
              }}
              style={aside(i)}
              type={pickable ? "button" : undefined}
            >
              {/* The bar is two layers that only translate: one clips at the base and rounds its foot, the other slides up to the top and rounds its head. */}
              <motion.span aria-hidden className="absolute inset-0 origin-bottom" {...rises[i]}>
                <span className="absolute inset-0 overflow-hidden rounded-md" style={{ transition: move, translate: `0 ${-y(b.base)}%` }}>
                  <span
                    className={cn(
                      "absolute inset-0 rounded-md transition-colors duration-(--duration-base) ease-out",
                      on ? "bg-(--chart-focus)" : !step ? "bg-(--chart-ink-1)" : b.value > 0 ? "bg-(--chart-ink-2)" : "bg-(--chart-ink-3)",
                    )}
                    style={{ transition: reduce ? undefined : `${MOVE}, background-color var(--duration-base) var(--ease-out)`, translate: `0 ${100 - Math.max(1.5, y(b.top) - y(b.base))}%` }}
                  />
                </span>
              </motion.span>
              <motion.span aria-hidden className="pointer-events-none absolute inset-0" {...figures}>
                <span className="absolute inset-0" style={{ transition: move, translate: `0 calc(${-y(b.top)}% - 4px)` }}>
                  <span
                    className={cn(
                      "absolute bottom-0 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-2xs tabular-nums transition-colors duration-(--duration-base)",
                      on || hover === i ? "text-foreground" : "text-muted-foreground",
                    )}
                  >
                    {step ? (b.value === 0 ? "–" : `${b.value > 0 ? "+" : "−"}${format(Math.abs(b.value))}`) : format(b.value)}
                  </span>
                </span>
              </motion.span>
            </Tag>
          );
        })}
      </div>
      <div className="grid gap-3 text-center text-muted-foreground text-xs" style={columns}>
        {bars.map((b, i) => (
          <span className="truncate" key={b.id} style={aside(i)} title={b.label}>
            {b.label}
          </span>
        ))}
      </div>
    </div>
  );
}
