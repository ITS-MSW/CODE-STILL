"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cn } from "@/lib/utils";

/** A selected range in the data's own units, end exclusive. */
export type Range = [number, number];

export interface RangeHistogramProps {
  values: number[];
  /** Lowest and highest value shown. */
  domain: [number, number];
  /** Width of one bar, in the data's units. */
  step: number;
  value?: Range | null;
  defaultValue?: Range | null;
  onValueChange?: (range: Range | null) => void;
  format?: (value: number) => string;
  /** What one value is, singular and plural, for the readout. */
  noun?: [string, string];
  "aria-label": string;
  className?: string;
}

const plain = (n: number) => String(n);
const VALUES: [string, string] = ["value", "values"];

/**
 * Bars counting values in steps, with a range you brush across them.
 * Drag over the bars to pick a range, pull its edges to adjust, or press
 * Escape to clear. The readout keeps the count, the share and the median
 * of what you picked, and a tick for the median slides along with you.
 * Pair it with another chart through `onValueChange` to filter that one.
 * The picked range is the one violet thing; the rest is ink. Hovering a
 * bar opens a small gap around it rather than lighting it.
 */
export function RangeHistogram({
  values,
  domain,
  step,
  value,
  defaultValue = null,
  onValueChange,
  format = plain,
  noun = VALUES,
  "aria-label": label,
  className,
}: RangeHistogramProps) {
  const [range, setRange] = useControllableState({ defaultValue, onChange: onValueChange, value });
  const barsRef = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ anchor: number; edge?: "start" | "end" } | null>(null);
  const reduce = useReducedMotion();
  const [hover, setHover] = React.useState<number | null>(null);
  const [min, max] = domain;
  const count = Math.max(1, Math.ceil((max - min) / step));
  const width = max - min || 1;
  // Dense histograms get a smaller gap, so the edge bars barely leave the box.
  const gap = count > 40 ? 1 : 3;

  const bins = React.useMemo(() => {
    const out = Array.from({ length: count }, () => 0);
    for (const v of values) out[Math.min(count - 1, Math.max(0, Math.floor((v - min) / step)))]++;
    return out;
  }, [values, count, min, step]);
  const tallest = Math.max(...bins, 1);

  // Selection as bar indexes, first and last inclusive.
  const first = range ? Math.round((range[0] - min) / step) : -1;
  const last = range ? Math.round((range[1] - min) / step) - 1 : -1;
  const toRange = (a: number, b: number): Range => [min + Math.min(a, b) * step, min + (Math.max(a, b) + 1) * step];

  const picked = React.useMemo(
    () => (range ? values.filter((v) => v >= range[0] && v < range[1]).toSorted((a, b) => a - b) : []),
    [values, range],
  );
  const median = picked.length ? picked[Math.floor(picked.length / 2)] : null;

  const indexAt = (clientX: number) => {
    const box = barsRef.current?.getBoundingClientRect();
    if (!box) return 0;
    return Math.min(count - 1, Math.max(0, Math.floor(((clientX - box.left) / box.width) * count)));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const edge = (event.target as HTMLElement).dataset.edge as "start" | "end" | undefined;
    event.currentTarget.setPointerCapture(event.pointerId);
    setHover(null);
    if (edge && range) {
      drag.current = { anchor: edge === "start" ? last : first, edge };
      return;
    }
    const at = indexAt(event.clientX);
    drag.current = { anchor: at };
    setRange(toRange(at, at));
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current) {
      // The gap follows a mouse, not a finger, and stays off the edge handles.
      const onEdge = (event.target as HTMLElement).dataset.edge !== undefined;
      setHover(event.pointerType === "touch" || onEdge ? null : indexAt(event.clientX));
      return;
    }
    setRange(toRange(drag.current.anchor, indexAt(event.clientX)));
  };
  const onPointerUp = () => {
    drag.current = null;
  };

  const onEdgeKey = (edge: "start" | "end") => (event: React.KeyboardEvent) => {
    if (!range) return;
    const delta = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (event.key === "Escape") setRange(null);
    if (!delta) return;
    event.preventDefault();
    if (edge === "start") setRange(toRange(Math.max(0, Math.min(last, first + delta)), last));
    else setRange(toRange(first, Math.min(count - 1, Math.max(first, last + delta))));
  };

  const pct = (i: number) => `${(i / count) * 100}%`;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div aria-live="polite" className="flex items-baseline justify-between gap-3 text-sm">
        {range ? (
          <span>
            <span className="font-medium tabular-nums">{picked.length.toLocaleString("en-GB")}</span>{" "}
            <span className="text-muted-foreground">
              of {values.length.toLocaleString("en-GB")} {noun[1]} · {values.length ? Math.round((picked.length / values.length) * 100) : 0}%
            </span>
          </span>
        ) : (
          <span className="text-muted-foreground">Drag across the bars to pick a range</span>
        )}
        {range && (
          <span className="text-muted-foreground text-xs tabular-nums">
            {format(range[0])} to {format(range[1])}
            {median !== null && ` · median ${format(median)}`}
          </span>
        )}
      </div>

      {/* Enter picks the whole range from the keyboard; the edges then adjust it. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        aria-label={`${label}. Press Enter to pick a range, then adjust its edges with the arrow keys.`}
        className="relative h-32 cursor-crosshair touch-none select-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          if (event.key === "Enter" && !range) setRange(toRange(0, count - 1));
          if (event.key === "Escape") setRange(null);
        }}
        aria-roledescription="range histogram"
        role="application"
        // role="application" is interactive; the linter does not know it.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onDoubleClick={() => setRange(null)}
        onLostPointerCapture={onPointerUp}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setHover(null)}
        onPointerUp={onPointerUp}
        ref={barsRef}
      >
        <div aria-hidden className="flex size-full items-end gap-px">
          {bins.map((n, i) => (
            <div
              className={cn(
                "flex-1 rounded-t-[3px] transition-[background-color,height,transform,opacity] duration-(--duration-base) ease-out",
                !range ? "bg-(--chart-ink-1)" : i >= first && i <= last ? "bg-(--chart-focus)" : "bg-(--chart-ink-3)",
              )}
              // Bars are positional: the index is the bin.
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              style={{
                height: `${Math.max(2, (n / tallest) * 100)}%`,
                opacity: hover !== null && hover !== i ? 0.75 : 1,
                transform: hover !== null && !reduce ? `translateX(${Math.sign(i - hover) * gap}px)` : undefined,
                transitionDuration: "var(--duration-fast)",
              }}
            />
          ))}
        </div>
        {range && (
          <>
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 rounded-md bg-(--chart-focus-wash) ring-1 ring-(--chart-focus)/40 ring-inset transition-[left,width] duration-(--duration-fast) ease-out"
              style={{ left: pct(first), width: pct(last - first + 1) }}
            />
            {median !== null && (
              <div
                aria-hidden
                className="pointer-events-none absolute -top-1 bottom-0 w-px bg-foreground/70 transition-[left] duration-(--duration-slow) ease-out"
                style={{ left: `${((median - min) / width) * 100}%` }}
              />
            )}
            {(["start", "end"] as const).map((edge) => (
              <div
                aria-label={edge === "start" ? `${label}, range start` : `${label}, range end`}
                aria-valuemax={max}
                aria-valuemin={min}
                aria-valuenow={edge === "start" ? range[0] : range[1]}
                aria-valuetext={format(edge === "start" ? range[0] : range[1])}
                className="absolute inset-y-3 w-2.5 -translate-x-1/2 cursor-ew-resize rounded-full border bg-background shadow-sm outline-none transition-[left] duration-(--duration-fast) ease-out focus-visible:ring-2 focus-visible:ring-ring"
                data-edge={edge}
                key={edge}
                onKeyDown={onEdgeKey(edge)}
                role="slider"
                style={{ left: pct(edge === "start" ? first : last + 1) }}
                tabIndex={0}
              />
            ))}
          </>
        )}
      </div>

      <div aria-hidden className="flex justify-between font-mono text-2xs text-muted-foreground">
        <span>{format(min)}</span>
        <span>{format(min + Math.round((max - min) / 2 / step) * step)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}
