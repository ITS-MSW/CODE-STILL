"use client";

import { animate, useReducedMotion } from "motion/react";
import * as React from "react";
import { chartBeat } from "@/components/charts/caesura-layer";
import { ClearanceMask, clearance, settleCss } from "@/components/charts/caesura-shapes";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useBeat } from "@/lib/caesura";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface CapacityGaugeProps {
  /** How many are in use now. */
  value: number;
  /** How many there are in total. */
  capacity: number;
  /** Where the warning starts, as a count. */
  limit?: number;
  defaultLimit?: number;
  onLimitChange?: (limit: number) => void;
  /** What is counted, singular and plural. */
  noun: [string, string];
  className?: string;
}

const R = 70;
const TRACK = 12;
const count = (n: number) => n.toLocaleString("en-GB");
const START = -210;
const SWEEP = 240;
const rad = (deg: number) => (deg * Math.PI) / 180;
const point = (deg: number, r = R) => [Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r] as const;
const arcPath = (from: number, to: number) => {
  const [x1, y1] = point(from);
  const [x2, y2] = point(to);
  return `M${x1} ${y1} A${R} ${R} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
};

/** The arc's angle for a count, clamped to the dial. */
const angleOf = (n: number, capacity: number) => START + (capacity > 0 ? Math.min(capacity, Math.max(0, n)) / capacity : 0) * SWEEP;
/** The value arc up to an angle, never shorter than a dot. */
const valuePath = (deg: number) => arcPath(START, Math.max(START + 0.5, deg));

/**
 * How full a place is, with a warning line you set yourself. Drag the
 * notch on the dial, or focus it and use the arrows, to choose where
 * "getting busy" starts. Past that line the arc turns amber, and the
 * readout says how much room is left before it. A reading draws in,
 * holds one beat, then the track is cut away around it, so the value
 * reads as a pause in the dial.
 */
export function CapacityGauge({ value, capacity, limit, defaultLimit, onLimitChange, noun, className }: CapacityGaugeProps) {
  const [mark, setMark] = useControllableState({ defaultValue: defaultLimit ?? Math.round(capacity * 0.85), onChange: onLimitChange, value: limit });
  const svgRef = React.useRef<SVGSVGElement>(null);
  const valueRef = React.useRef<SVGPathElement>(null);
  const cutId = `capacity-cut-${React.useId().replace(/:/g, "")}`;
  const dragging = React.useRef(false);
  const reduce = useReducedMotion();
  const angle = (n: number) => angleOf(n, capacity);

  // The reading: it draws from where it stood (from empty on load), holds
  // a beat, then the cut opens around it. The arc's path is written here,
  // not rendered, so a drag of the notch never interrupts the draw.
  const drawnFrom = React.useRef(0);
  const [drawn, setDrawn] = React.useState<number | null>(null);
  const drawing = !reduce && drawn !== value;
  const phase = useBeat(drawing);
  const cutOpen = phase === "settled" || phase === "idle";
  React.useLayoutEffect(() => {
    const el = valueRef.current;
    if (!el) return;
    const write = (v: number) => {
      drawnFrom.current = v;
      el.setAttribute("d", valuePath(angleOf(v, capacity)));
    };
    if (reduce) {
      write(value);
      return;
    }
    const control = animate(drawnFrom.current, value, { duration: chartBeat.drawS, ease: ease.inOut, onComplete: () => setDrawn(value), onUpdate: write });
    return () => control.stop();
  }, [capacity, reduce, value]);
  // The cut stays on the last reading that held, so it never jumps while it closes.
  const cutAt = reduce ? value : (drawn ?? value);

  const fromPointer = (event: React.PointerEvent) => {
    const box = svgRef.current?.getBoundingClientRect();
    if (!box) return;
    // The dial's centre sits 90 units into the 150-unit-tall view box.
    let deg = (Math.atan2(event.clientY - (box.top + box.height * 0.6), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI;
    if (deg > 150) deg -= 360;
    // In the gap under the dial, snap to whichever end is nearer.
    else if (deg > 90) deg = START;
    const share = Math.min(1, Math.max(0, (deg - START) / SWEEP));
    setMark(Math.round(share * capacity));
  };

  const over = value > mark;
  const [nx, ny] = point(angle(mark), R + 9);
  const [ix, iy] = point(angle(mark), R - 9);

  return (
    <div className={cn("flex flex-col items-center gap-1", className)}>
      <svg
        className="w-full max-w-56 touch-none overflow-visible"
        onLostPointerCapture={() => {
          dragging.current = false;
        }}
        onPointerMove={(event) => dragging.current && fromPointer(event)}
        onPointerUp={() => {
          dragging.current = false;
        }}
        ref={svgRef}
        viewBox="-90 -90 180 150"
      >
        <defs>
          <ClearanceMask box={{ height: 150, width: 180, x: -90, y: -90 }} id={cutId}>
            <path
              d={valuePath(angle(cutAt))}
              fill="none"
              strokeWidth={clearance(TRACK)}
              // Closes quickly when a new reading starts; opens with the settle.
              style={{ opacity: cutOpen ? 1 : 0, transition: cutOpen ? settleCss("opacity") : "opacity var(--duration-fast) var(--ease-out)" }}
            />
          </ClearanceMask>
        </defs>
        {/* Ink track, cut away around the value; violet value, amber once it is past the busy line. */}
        <path className="fill-none" d={arcPath(START, START + SWEEP)} mask={`url(#${cutId})`} stroke="var(--chart-ink-3)" strokeLinecap="round" strokeWidth={TRACK} />
        <path
          className={cn("fill-none transition-[stroke] duration-(--duration-slow)", over && "stroke-warning")}
          ref={valueRef}
          stroke={over ? undefined : "var(--chart-focus)"}
          strokeLinecap="round"
          strokeWidth={TRACK}
        />
        {/* The limit notch: the dial itself is the drag target. */}
        <g
          aria-label="Busy from"
          aria-valuemax={capacity}
          aria-valuemin={0}
          aria-valuenow={mark}
          aria-valuetext={`${mark} ${noun[1]}`}
          className="cursor-grab outline-none active:cursor-grabbing [&:focus-visible>circle]:stroke-ring"
          onKeyDown={(event) => {
            const step = event.shiftKey ? 10 : 1;
            const delta = event.key === "ArrowRight" || event.key === "ArrowUp" ? step : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -step : 0;
            if (!delta) return;
            event.preventDefault();
            setMark(Math.min(capacity, Math.max(0, mark + delta)));
          }}
          onPointerDown={(event) => {
            dragging.current = true;
            svgRef.current?.setPointerCapture(event.pointerId);
          }}
          role="slider"
          tabIndex={0}
        >
          <line className="stroke-foreground" strokeLinecap="round" strokeWidth={2} x1={ix} x2={nx} y1={iy} y2={ny} />
          <circle className="fill-background stroke-foreground" cx={nx} cy={ny} r={5} strokeWidth={1.5} />
        </g>
        <text className="fill-foreground font-semibold text-[26px] tabular-nums" textAnchor="middle" y={4}>
          {capacity > 0 ? Math.round((value / capacity) * 100) : 0}%
        </text>
        <text className="fill-muted-foreground text-[9px] tabular-nums" textAnchor="middle" y={20}>
          {count(value)} of {count(capacity)} {noun[1]}
        </text>
      </svg>
      <p aria-live="polite" className={cn("text-center text-xs transition-colors", over ? "text-warning" : "text-muted-foreground")}>
        {over
          ? `${count(value - mark)} past your busy line of ${count(mark)}`
          : `${count(mark - value)} ${mark - value === 1 ? noun[0] : noun[1]} before it counts as busy`}
      </p>
    </div>
  );
}
