"use client";

import { animate, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { rise } from "@/components/charts/caesura-layer";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cutMask } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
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
/** Half an edge mark's width, so the cut at an edge fits the mark sitting in it. */
const EDGE = "1.5px";
/** The bars cut at the range's edges and, while it has one, at its median: one mask per cut, kept where all agree. */
const cuts = (withMedian: boolean): React.CSSProperties => {
  const image = [cutMask("var(--start)", { extra: EDGE }), cutMask("var(--end)", { extra: EDGE }), ...(withMedian ? [cutMask("var(--median)")] : [])].join(", ");
  return { maskComposite: "intersect", maskImage: image, WebkitMaskComposite: "source-in", WebkitMaskImage: image };
};
const EDGE_CUTS = cuts(false);
const ALL_CUTS = cuts(true);

type Target = [React.RefObject<HTMLElement | null>, "translate" | `--${string}`];

/**
 * Glides a percentage to `to` on the fast ease-out and writes each frame
 * to the targets' styles, outside React: a custom property as a length, or
 * `translate` along x. With `to` null nothing moves; from null, or under
 * reduced motion, it jumps, so nothing slides in from an edge.
 */
function useGlide(to: number | null, targets: Target[]) {
  const reduce = useReducedMotion();
  const at = React.useRef<number | null>(null);
  const list = React.useRef(targets);
  React.useLayoutEffect(() => {
    list.current = targets;
  });
  React.useLayoutEffect(() => {
    const write = (v: number) => {
      at.current = v;
      for (const [ref, prop] of list.current) ref.current?.style.setProperty(prop, prop === "translate" ? `${v}% 0` : `${v}%`);
    };
    if (to === null) {
      at.current = null;
      return;
    }
    if (at.current === null || reduce) {
      write(to);
      return;
    }
    const control = animate(at.current, to, { duration: duration.fast, ease: ease.out, onUpdate: write });
    return () => control.stop();
  }, [reduce, to]);
}

const edgeOf = (target: EventTarget) => (target as HTMLElement).closest<HTMLElement>("[data-edge]")?.dataset.edge as "start" | "end" | undefined;

/**
 * Bars counting values in steps, with a range you brush across them.
 * Drag over the bars to pick a range, pull its edges to adjust, or press
 * Escape to clear. The readout keeps the count, the share and the median
 * of what you picked, and the median, a cut through the bars, slides
 * along with you. Pair it with another chart through `onValueChange` to
 * filter that one. The picked range is the one violet thing; the rest is
 * ink, and each edge is a mark sitting in a cut. Hovering a bar opens a
 * small gap around it rather than lighting it. On load the bars rise flat,
 * hold a beat and settle.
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

  // The edges and the median glide together; each frame writes the cuts and moves the marks.
  const plot = React.useRef<HTMLDivElement>(null);
  const startMark = React.useRef<HTMLDivElement>(null);
  const endMark = React.useRef<HTMLDivElement>(null);
  const lift = React.useMemo(() => rise(0, 1, reduce), [reduce]);
  useGlide(range ? (first / count) * 100 : null, [
    [plot, "--start"],
    [startMark, "translate"],
  ]);
  useGlide(range ? ((last + 1) / count) * 100 : null, [
    [plot, "--end"],
    [endMark, "translate"],
  ]);
  useGlide(median === null ? null : ((median - min) / width) * 100, [[plot, "--median"]]);

  const indexAt = (clientX: number) => {
    const box = barsRef.current?.getBoundingClientRect();
    if (!box) return 0;
    return Math.min(count - 1, Math.max(0, Math.floor(((clientX - box.left) / box.width) * count)));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const edge = edgeOf(event.target);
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
      const onEdge = edgeOf(event.target) !== undefined;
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
        className="relative h-32 cursor-crosshair touch-none select-none overflow-x-clip rounded-md outline-none [overflow-clip-margin:0.5rem] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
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
        <div aria-hidden className="size-full" ref={plot} style={range ? (median === null ? EDGE_CUTS : ALL_CUTS) : undefined}>
          <motion.div className="flex size-full origin-bottom items-end gap-px" {...lift}>
            {bins.map((n, i) => (
              <div
                className="relative h-full flex-1 overflow-hidden"
                // Bars are positional: the index is the bin.
                // oxlint-disable-next-line react/no-array-index-key
                key={i}
                style={{
                  transform: hover !== null && !reduce ? `translateX(${Math.sign(i - hover) * gap}px)` : undefined,
                  transition: "transform var(--duration-fast) var(--ease-out)",
                }}
              >
                {/* A full-height bar slid down to its count, so a new count moves by transform. */}
                <div
                  className={cn(
                    "absolute inset-0 rounded-t-[3px] transition-[translate,background-color] duration-(--duration-base) ease-out motion-reduce:transition-none",
                    !range ? "bg-(--chart-ink-1)" : i >= first && i <= last ? "bg-(--chart-focus)" : "bg-(--chart-ink-3)",
                  )}
                  style={{ translate: `0 ${(1 - Math.max(0.02, n / tallest)) * 100}%` }}
                />
              </div>
            ))}
          </motion.div>
        </div>
        {range &&
          (["start", "end"] as const).map((edge) => (
            // Each mark rides a full-width layer, so its glide is a translate of the plot's width.
            <div className="pointer-events-none absolute inset-0" key={edge} ref={edge === "start" ? startMark : endMark}>
              <div
                aria-label={edge === "start" ? `${label}, range start` : `${label}, range end`}
                aria-valuemax={max}
                aria-valuemin={min}
                aria-valuenow={edge === "start" ? range[0] : range[1]}
                aria-valuetext={format(edge === "start" ? range[0] : range[1])}
                className="group/edge pointer-events-auto absolute inset-y-2 left-0 flex w-3 -translate-x-1/2 cursor-ew-resize justify-center outline-none"
                data-edge={edge}
                onKeyDown={onEdgeKey(edge)}
                role="slider"
                tabIndex={0}
              >
                <span className="pointer-events-none h-full w-[3px] rounded-full bg-foreground transition-colors duration-(--duration-fast) group-focus-visible/edge:bg-primary" />
              </div>
            </div>
          ))}
      </div>

      <div aria-hidden className="flex justify-between font-mono text-2xs text-muted-foreground">
        <span>{format(min)}</span>
        <span>{format(min + Math.round((max - min) / 2 / step) * step)}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}
