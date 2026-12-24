"use client";

import { arc, pie, type PieArcDatum } from "d3-shape";
import * as React from "react";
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

const FILLS = ["fill-chart-1", "fill-chart-2", "fill-chart-3", "fill-chart-4", "fill-chart-5", "fill-muted-foreground/50"];
const DOTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5", "bg-muted-foreground/50"];
const R = 80;
const plain = (n: number) => n.toLocaleString("en-GB");

/**
 * A donut that turns to face you. Pick a slice, or press and slide along
 * the legend to scrub through them, and the ring rotates so that slice
 * sits at the top, lifted out, with its share in the middle. The legend
 * is a list you can walk with the arrow keys.
 */
export function TurningDonut({ slices, format = plain, totalLabel, "aria-label": label, className }: TurningDonutProps) {
  const [{ active, turn }, setView] = React.useState<{ active: number | null; turn: number }>({ active: null, turn: 0 });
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
  const lifted = arc<PieArcDatum<DonutSlice>>().innerRadius(R * 0.62).outerRadius(R + 6).cornerRadius(3);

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
        <g className="transition-transform duration-(--duration-panel) ease-out motion-reduce:transition-none" style={{ transform: `rotate(${turn}deg)` }}>
          {arcs.map((a, i) => (
            // Slices are pointer shortcuts; the legend list is the keyboard path.
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
            <path
              className={cn(
                "cursor-pointer transition-opacity duration-(--duration-base) ease-out",
                FILLS[i % FILLS.length],
                active !== null && active !== i && "opacity-35",
              )}
              d={(active === i ? lifted(a) : shape(a)) ?? ""}
              key={a.data.label}
              onClick={() => setActive(active === i ? null : i)}
              onPointerEnter={() => setActive(i)}
            />
          ))}
        </g>
        <text className="fill-foreground font-semibold text-[17px] tabular-nums" dominantBaseline="middle" textAnchor="middle" y={-6}>
          {shown ? `${Math.round((shown.value / total) * 100)}%` : format(total)}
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
                "flex w-full items-center gap-2.5 rounded-md px-2 py-1 text-left outline-none transition-colors duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring",
                active === i ? "bg-muted" : active !== null && "text-muted-foreground",
              )}
              onBlur={() => setActive(null)}
              onFocus={() => setActive(i)}
              onKeyDown={(event) => {
                const to = event.key === "ArrowDown" ? i + 1 : event.key === "ArrowUp" ? i - 1 : null;
                if (to === null) return;
                event.preventDefault();
                (listRef.current?.children[(to + slices.length) % slices.length]?.firstElementChild as HTMLElement | null)?.focus();
              }}
              type="button"
            >
              <span className={cn("size-2 shrink-0 rounded-full", DOTS[i % DOTS.length])} />
              <span className="flex-1 truncate">{s.label}</span>
              <span className="tabular-nums">{format(s.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
