"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** One line of data in a focus chart. */
export interface FocusSeries {
  key: string;
  label: string;
}

/** Something that happened, pinned to a point on the time axis. */
export interface ChartEvent {
  /** Index of the point it belongs to. */
  at: number;
  title: string;
  detail?: string;
}

/** Ink shades for the series that are not in focus, by their order among them. */
export const INK = ["var(--chart-ink-1)", "var(--chart-ink-2)", "var(--chart-ink-3)"];

/** Width of a box, kept in step as it resizes. */
export function useWidth<T extends HTMLElement>() {
  const [el, setEl] = React.useState<T | null>(null);
  const [width, setWidth] = React.useState(0);
  React.useEffect(() => {
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, width] as const;
}

/** The colour of each series: violet for the focus, ink for the rest. */
export function tones(series: FocusSeries[], focus: string) {
  let ink = 0;
  return Object.fromEntries(series.map((s) => [s.key, s.key === focus ? "var(--chart-focus)" : (INK[ink++ % INK.length] ?? INK[0])]));
}

interface ReadoutProps {
  series: FocusSeries[];
  focus: string;
  label: string;
  values: Record<string, number>;
  previous?: Record<string, number>;
  format: (n: number) => string;
  colors: Record<string, string>;
}

/**
 * The figures at the point you're on, above the plot instead of in a box
 * that follows the pointer: the series in focus large, the rest small.
 */
export function Readout({ series, focus, label, values, previous, format, colors }: ReadoutProps) {
  const main = values[focus] ?? 0;
  const before = previous?.[focus];
  const change = before ? (main - before) / before : null;
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div className="flex flex-col gap-0.5">
        <span className="text-muted-foreground text-xs">
          {series.find((s) => s.key === focus)?.label} · {label}
        </span>
        <span className="flex items-baseline gap-2">
          <span className="font-semibold text-2xl tabular-nums tracking-tight">{format(main)}</span>
          {change !== null && Number.isFinite(change) && (
            <span className={cn("text-xs tabular-nums", change >= 0 ? "text-success" : "text-destructive")}>
              {change >= 0 ? "+" : "−"}
              {Math.abs(change * 100).toFixed(1)}%
            </span>
          )}
        </span>
      </div>
      <div className="flex gap-4 text-xs">
        {series
          .filter((s) => s.key !== focus)
          .map((s) => (
            <span className="flex flex-col items-end gap-0.5" key={s.key}>
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <span className="size-1.5 rounded-full transition-colors duration-(--duration-slow)" style={{ background: colors[s.key] }} />
                {s.label}
              </span>
              <span className="tabular-nums">{format(values[s.key] ?? 0)}</span>
            </span>
          ))}
      </div>
    </div>
  );
}

/** Legend chips. A click moves the violet to that series; nothing hides. */
export function FocusLegend({ series, focus, onFocus, colors }: { series: FocusSeries[]; focus: string; onFocus: (key: string) => void; colors: Record<string, string> }) {
  return (
    <div aria-label="Series in focus" className="flex flex-wrap gap-1" role="radiogroup">
      {series.map((s) => {
        const on = s.key === focus;
        return (
          <button
            aria-checked={on}
            className={cn("focus-ring flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs transition-colors duration-(--duration-base)", on ? "border-(--chart-focus)/40 bg-(--chart-focus-wash) text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
            key={s.key}
            onClick={() => onFocus(s.key)}
            role="radio"
            type="button"
          >
            <span className="size-2 rounded-full transition-colors duration-(--duration-slow)" style={{ background: colors[s.key] }} />
            {s.label}
          </button>
        );
      })}
    </div>
  );
}

interface EventMarksProps {
  events: ChartEvent[];
  /** Horizontal position of a point, in pixels. */
  x: (i: number) => number;
  /** Where the axis line sits, in pixels from the top. */
  axis: number;
  top: number;
  active: number | null;
  onActive: (i: number | null) => void;
  width: number;
}

/**
 * Small marks on the time axis for things that explain the line: a price
 * change, a floor opening. Hover or focus one and its story rises from the
 * axis while the chart lights the stretch around it.
 */
export function EventMarks({ events, x, axis, top, active, onActive, width }: EventMarksProps) {
  const reduce = useReducedMotion();
  const ev = active === null ? null : events[active];
  return (
    <>
      {events.map((e, i) => (
        <button
          aria-label={`${e.title}${e.detail ? `. ${e.detail}` : ""}`}
          className="focus-ring group absolute grid size-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full"
          key={`${e.at}-${e.title}`}
          onBlur={() => onActive(null)}
          onFocus={() => onActive(i)}
          onPointerEnter={() => onActive(i)}
          onPointerLeave={() => onActive(null)}
          style={{ left: x(e.at), top: axis }}
          type="button"
        >
          <span className={cn("block h-2 w-2 rotate-45 rounded-[2px] border transition-[background-color,border-color,transform] duration-(--duration-base) ease-out", active === i ? "scale-125 border-(--chart-focus) bg-(--chart-focus)" : "border-muted-foreground/60 bg-background group-hover:border-(--chart-focus)")} />
        </button>
      ))}
      <AnimatePresence>
        {ev && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="pointer-events-none absolute z-10 w-max max-w-56 rounded-lg border bg-popover px-2.5 py-1.5 shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 4 }}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            key={ev.title}
            style={{ left: Math.min(Math.max(8, x(ev.at) - 80), Math.max(8, width - 232)), top }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <p className="font-medium text-xs">{ev.title}</p>
            {ev.detail && <p className="text-muted-foreground text-xs">{ev.detail}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/** Steps through points with the arrow keys, Home and End. */
export function stepKey(e: React.KeyboardEvent, index: number, count: number): number | null {
  if (e.key === "ArrowRight") return Math.min(count - 1, index + 1);
  if (e.key === "ArrowLeft") return Math.max(0, index - 1);
  if (e.key === "Home") return 0;
  if (e.key === "End") return count - 1;
  return null;
}
