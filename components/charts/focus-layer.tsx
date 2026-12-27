"use client";

import { m, useReducedMotion, useSpring } from "motion/react";
import * as React from "react";
import { useChartConfig } from "@/components/charts/bklit/chart-config-context";
import { selectTooltipData, useChartHoverSelector, useChartHoverStore, useChartStable } from "@/components/charts/bklit/chart-context";

/** Something that happened at one point of a chart's data. */
export interface FocusEvent {
  /** Index of the data point it belongs to. */
  at: number;
  title: string;
}

const NO_EVENTS: FocusEvent[] = [];

/**
 * ChartTooltip props for the MSW look: crisp dots with a clear ring and no
 * glow halo, and a date pill that sits in the surface instead of a white
 * lamp. Spread onto `<ChartTooltip {...calmTooltip}>`.
 */
export const calmTooltip = { datePillClassName: "bg-secondary text-foreground shadow-xs", dotHaloScale: 0, dotStrokeWidth: 2 } as const;
const INK = ["var(--chart-ink-1)", "var(--chart-ink-2)", "var(--chart-ink-3)"];

/** Violet for the series in focus, ink for the rest. */
export function focusTones(keys: string[], focus: string): Record<string, string> {
  let ink = 0;
  return Object.fromEntries(keys.map((k) => [k, k === focus ? "var(--chart-focus)" : (INK[ink++ % INK.length] ?? "var(--chart-ink-1)")]));
}

/** Where a data point sits on the x axis, for time charts and bar charts. */
function useX() {
  const { barScale, data, xScale } = useChartStable();
  return (i: number) => {
    if (barScale) {
      const label = barScale.domain()[i];
      return label === undefined ? null : (barScale(label) ?? 0) + barScale.bandwidth() / 2;
    }
    const d = data[i]?.date;
    return d instanceof Date || typeof d === "string" || typeof d === "number" ? xScale(new Date(d)) : null;
  };
}

/**
 * Small diamonds on the x axis where something happened. The one under
 * the crosshair fills violet; what happened shows in the tooltip through
 * `EventNote`. Adds no text.
 */
export function EventMarks({ events }: { events: FocusEvent[] }) {
  const { innerHeight } = useChartStable();
  const tooltipData = useChartHoverSelector(selectTooltipData);
  const x = useX();
  return (
    <g aria-hidden pointerEvents="none">
      {events.filter((e, i) => events.findIndex((o) => o.at === e.at) === i).map((e) => {
        const cx = x(e.at);
        if (cx === null) return null;
        const on = tooltipData?.index === e.at;
        return (
          <g key={`${e.at}-${e.title}`}>
            <rect
              height={7}
              rx={1.5}
              style={{
                fill: on ? "var(--chart-focus)" : "var(--background)",
                stroke: on ? "var(--chart-focus)" : "var(--muted-foreground)",
                transform: `rotate(45deg) scale(${on ? 1.35 : 1})`,
                transformBox: "fill-box",
                transformOrigin: "center",
                transition: "fill var(--duration-base) var(--ease-out), stroke var(--duration-base) var(--ease-out), transform var(--duration-base) var(--ease-out)",
              }}
              width={7}
              x={cx - 3.5}
              y={innerHeight - 3.5}
            />
          </g>
        );
      })}
    </g>
  );
}

/** The lines inside the tooltip that say what happened at this point. */
export function EventNote({ events }: { events: FocusEvent[] }) {
  const tooltipData = useChartHoverSelector(selectTooltipData);
  const here = events.filter((x) => x.at === tooltipData?.index);
  if (here.length === 0) return null;
  return (
    <span className="mt-1.5 flex max-w-56 flex-col gap-1 border-t pt-1.5 text-xs">
      {here.map((e) => (
        <span className="flex items-baseline gap-1.5 text-pretty" key={e.title}>
          <span aria-hidden className="size-1.5 shrink-0 -translate-y-px rotate-45 rounded-[1px] bg-(--chart-focus)" />
          {e.title}
        </span>
      ))}
    </span>
  );
}

/**
 * The crosshair as a caesura: two hairlines with a gap between them, so the
 * point you're on sits in a pause instead of under a light. Turns violet
 * over an event. Follows the
 * pointer with the tooltip's own spring; snaps under reduced motion.
 */
export function CaesuraMark({ events = NO_EVENTS, gap = 4 }: { events?: FocusEvent[]; gap?: number }) {
  const { innerHeight } = useChartStable();
  const tooltipData = useChartHoverSelector(selectTooltipData);
  const { tooltipSpring } = useChartConfig();
  const reduced = useReducedMotion();
  const target = tooltipData?.x ?? null;
  const onEvent = events.some((e) => e.at === tooltipData?.index);
  const x = useSpring(target ?? 0, tooltipSpring);
  const shown = React.useRef(false);
  React.useEffect(() => {
    if (target === null) {
      shown.current = false;
      return;
    }
    // Jump on the first frame of a hover so the mark never slides in from 0.
    if (!shown.current || reduced) x.jump(target);
    else x.set(target);
    shown.current = true;
  }, [reduced, target, x]);
  return (
    <m.g aria-hidden pointerEvents="none" style={{ opacity: target === null ? 0 : 1, transition: "opacity var(--duration-fast) var(--ease-out)", x }}>
      {[-gap / 2, gap / 2].map((dx) => (
        <line key={dx} stroke={onEvent ? "var(--chart-focus)" : "var(--chart-crosshair)"} style={{ transition: "stroke var(--duration-fast) var(--ease-out)" }} x1={dx} x2={dx} y1={0} y2={innerHeight} />
      ))}
    </m.g>
  );
}

/**
 * Click near a series and it takes the violet. Reads the crosshair's own
 * positions, so it adds nothing to the plot and leaves hover untouched.
 */
export function FocusPicker({ onFocus }: { onFocus: (key: string) => void }) {
  const { margin } = useChartStable();
  const store = useChartHoverStore();
  const pick = React.useRef(onFocus);
  const [g, setG] = React.useState<SVGGElement | null>(null);
  // Some charts clear the crosshair as the press starts, so keep the last one.
  const last = React.useRef<ReturnType<typeof selectTooltipData>>(null);
  React.useEffect(() => {
    pick.current = onFocus;
  });
  React.useEffect(() => {
    if (!store) return;
    return store.subscribe(() => {
      const t = store.getSnapshot().tooltipData;
      if (t) last.current = t;
    });
  }, [store]);
  React.useEffect(() => {
    const svg = g?.ownerSVGElement;
    if (!svg) return;
    const onClick = (e: MouseEvent) => {
      const t = store?.getSnapshot().tooltipData ?? last.current;
      if (!t) return;
      const rect = svg.getBoundingClientRect();
      const px = e.clientX - rect.left - margin.left;
      const py = e.clientY - rect.top - margin.top;
      const xs = Object.entries(t.xPositions ?? {});
      const ys = Object.entries(t.yPositions);
      // Grouped bars sit side by side, so go by x; lines and areas by y.
      const spread = new Set(xs.map(([, v]) => Math.round(v))).size > 1;
      const near = (spread ? xs.map(([k, v]) => [k, Math.abs(v - px)] as const) : ys.map(([k, v]) => [k, Math.abs(v - py)] as const)).toSorted((a, b) => a[1] - b[1])[0];
      if (near) pick.current(near[0]);
    };
    svg.addEventListener("click", onClick);
    return () => svg.removeEventListener("click", onClick);
  }, [g, margin.left, margin.top, store]);
  return <g aria-hidden ref={setG} />;
}

/**
 * Click a column and it takes the violet, for charts where one category is
 * in focus rather than one series (waterfalls, single-series bars). Reads
 * the crosshair's own index, so hover stays untouched.
 */
export function IndexPicker({ onPick }: { onPick: (index: number) => void }) {
  const store = useChartHoverStore();
  const pick = React.useRef(onPick);
  const [g, setG] = React.useState<SVGGElement | null>(null);
  const last = React.useRef<number | null>(null);
  React.useEffect(() => {
    pick.current = onPick;
  });
  React.useEffect(() => {
    if (!store) return;
    return store.subscribe(() => {
      const t = store.getSnapshot().tooltipData;
      if (t) last.current = t.index;
    });
  }, [store]);
  React.useEffect(() => {
    const svg = g?.ownerSVGElement;
    if (!svg) return;
    const onClick = () => {
      const i = store?.getSnapshot().tooltipData?.index ?? last.current;
      if (i !== null && i !== undefined) pick.current(i);
    };
    svg.addEventListener("click", onClick);
    return () => svg.removeEventListener("click", onClick);
  }, [g, store]);
  return <g aria-hidden ref={setG} />;
}
