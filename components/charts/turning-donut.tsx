"use client";

import { arc, pie, type PieArcDatum } from "d3-shape";
import * as React from "react";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { ClearanceMask, cutFade, holdFocus, settleCss } from "@/components/charts/caesura-shapes";
import { focusTones } from "@/components/charts/focus-layer";
import { cn } from "@/lib/utils";

export interface DonutSlice {
  label: string;
  value: number;
}

export interface TurningDonutProps {
  slices: DonutSlice[];
  format?: (value: number) => string;
  /** What the total is, like "billed in December". */
  totalLabel: string;
  "aria-label": string;
  className?: string;
}

const R = 80;
/** How far the donut turns as it draws in on load. */
const ARRIVE_DEG = -90;
const plain = (n: number) => n.toLocaleString("en-GB");

/**
 * A donut that turns to face you. Pick a slice, or press and slide along
 * the legend to scrub through them, and the ring rotates so that slice
 * sits at the top, with its share in the middle, and the gaps either side
 * of it open: a cut, so it stands apart in a pause. Click a slice or a
 * legend row to give it the violet. The legend is a list you can walk with
 * the arrow keys. On load the donut turns in, holds a beat, and the violet
 * settles in.
 */
export function TurningDonut({ slices, format = plain, totalLabel, "aria-label": label, className }: TurningDonutProps) {
  const [{ active, turn }, setView] = React.useState<{ active: number | null; turn: number }>({ active: null, turn: 0 });
  const [focus, setFocus] = React.useState(0);
  const { begun, settled } = useLoadBeat();
  const cutId = React.useId().replace(/:/g, "");
  const focusKey = String(Math.min(focus, slices.length - 1));
  const tones = holdFocus(
    focusTones(
      slices.map((_, i) => String(i)),
      focusKey,
    ),
    focusKey,
    settled,
  );
  const scrubbing = React.useRef(false);
  const listRef = React.useRef<HTMLUListElement>(null);
  const total = slices.reduce((n, s) => n + s.value, 0);
  const arcs = React.useMemo(
    () =>
      pie<DonutSlice>()
        .value((d) => d.value)
        // d3's pie.sort(null) keeps the given order; it is not Array#sort.
        // oxlint-disable-next-line unicorn/no-array-sort
        .sort(null)
        .padAngle(0.012)(slices),
    [slices],
  );
  const shape = arc<PieArcDatum<DonutSlice>>().innerRadius(R * 0.62).outerRadius(R).cornerRadius(3);

  // Turn so the active slice's middle points up, always the short way round.
  const setActive = (index: number | null) =>
    setView((view) => {
      if (index === null) return { ...view, active: null };
      let target = -((arcs[index].startAngle + arcs[index].endAngle) / 2) * (180 / Math.PI);
      while (target - view.turn > 180) target -= 360;
      while (target - view.turn < -180) target += 360;
      return { active: index, turn: target };
    });

  const rowAt = (clientY: number) => {
    const rows = Array.from(listRef.current?.children ?? []);
    const hit = rows.findIndex((row) => {
      const box = row.getBoundingClientRect();
      return clientY >= box.top && clientY < box.bottom;
    });
    return hit;
  };

  const shown = active !== null ? slices[active] : null;

  return (
    <div className={cn("flex flex-wrap items-center justify-center gap-6", className)}>
      <svg aria-label={label} className="size-44 shrink-0 overflow-visible" role="img" viewBox={`${-R - 8} ${-R - 8} ${2 * R + 16} ${2 * R + 16}`}>
        {/* The arrival: the donut turns in as it draws, once, on load. */}
        <g
          className="motion-reduce:transition-none"
          style={{
            opacity: begun ? 1 : 0,
            transform: begun ? "none" : `rotate(${ARRIVE_DEG}deg)`,
            transition: `transform ${chartBeat.drawS}s var(--ease-in-out), opacity ${chartBeat.drawS / 2}s var(--ease-out)`,
          }}
        >
          <g className="transition-transform duration-(--duration-panel) ease-out motion-reduce:transition-none" style={{ transform: `rotate(${turn}deg)` }}>
            {arcs.map((a, i) => (
              <React.Fragment key={a.data.label}>
                {/* The cut: the turned slice's outline, cut out of this one with a gap's clearance. */}
                <ClearanceMask box={{ height: 2 * R + 16, width: 2 * R + 16, x: -R - 8, y: -R - 8 }} id={`${cutId}-${i}`}>
                  {arcs.map((other, j) => (j === i ? null : <path d={shape(other) ?? ""} key={other.data.label} style={cutFade(active === j)} />))}
                </ClearanceMask>
                {/* Slices are pointer shortcuts; the legend list is the keyboard path. */}
                {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
                <path
                  className="cursor-pointer"
                  d={shape(a) ?? ""}
                  mask={`url(#${cutId}-${i})`}
                  onClick={() => {
                    setFocus(i);
                    setActive(i);
                  }}
                  onPointerEnter={() => setActive(i)}
                  style={{ fill: tones[String(i)], transition: settleCss("fill") }}
                />
              </React.Fragment>
            ))}
          </g>
        </g>
        <text className="fill-foreground font-semibold text-[17px] tabular-nums" dominantBaseline="middle" textAnchor="middle" y={-6}>
          {shown ? `${total > 0 ? Math.round((shown.value / total) * 100) : 0}%` : format(total)}
        </text>
        <text className="fill-muted-foreground text-[9px]" dominantBaseline="middle" textAnchor="middle" y={12}>
          {shown ? shown.label : totalLabel}
        </text>
      </svg>

      {/* Press and slide down the legend to scrub through the slices. */}
      <ul
        aria-label={`${label}, slices`}
        className="flex min-w-48 touch-none select-none flex-col gap-0.5 text-sm"
        onPointerDown={(event) => {
          scrubbing.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          const hit = rowAt(event.clientY);
          if (hit >= 0) setActive(hit);
        }}
        onPointerLeave={() => !scrubbing.current && setActive(null)}
        onPointerMove={(event) => {
          const hit = rowAt(event.clientY);
          if (hit >= 0 && hit !== active) setActive(hit);
        }}
        onPointerUp={() => {
          scrubbing.current = false;
        }}
        ref={listRef}
      >
        {slices.map((s, i) => (
          <li key={s.label}>
            <button
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2 py-1 text-left outline-none transition-colors duration-(--duration-fast)",
                active === i ? "bg-muted" : active !== null && "text-muted-foreground",
              )}
              onBlur={() => setActive(null)}
              onClick={() => setFocus(i)}
              onFocus={() => setActive(i)}
              onKeyDown={(event) => {
                const to = event.key === "ArrowDown" ? i + 1 : event.key === "ArrowUp" ? i - 1 : null;
                if (to === null) return;
                event.preventDefault();
                (listRef.current?.children[(to + slices.length) % slices.length]?.firstElementChild as HTMLElement | null)?.focus();
              }}
              type="button"
            >
              <span className="size-2 shrink-0 rounded-full" style={{ background: tones[String(i)], transition: settleCss("background-color") }} />
              <span className="flex-1 truncate">{s.label}</span>
              <span className="tabular-nums">{format(s.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
