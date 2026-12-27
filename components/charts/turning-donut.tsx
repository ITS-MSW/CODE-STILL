"use client";

import { arc, pie, type PieArcDatum } from "d3-shape";
import { useReducedMotion } from "motion/react";
import * as React from "react";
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
/** How far the other slices pull in while one is turned to the top. */
const GAP = 6;
const plain = (n: number) => n.toLocaleString("en-GB");

/**
 * A donut that turns to face you. Pick a slice, or press and slide along
 * the legend to scrub through them, and the ring rotates so that slice
 * sits at the top, with its share in the middle, while the other slices
 * pull in a little so it stands apart. Click a slice or a legend row to
 * give it the violet. The legend is a list you can walk with the arrow keys.
 */
export function TurningDonut({ slices, format = plain, totalLabel, "aria-label": label, className }: TurningDonutProps) {
  const [{ active, turn }, setView] = React.useState<{ active: number | null; turn: number }>({ active: null, turn: 0 });
  const [focus, setFocus] = React.useState(0);
  const reduced = useReducedMotion();
  const tones = focusTones(
    slices.map((_, i) => String(i)),
    String(Math.min(focus, slices.length - 1)),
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
        <g className="transition-transform duration-(--duration-panel) ease-out motion-reduce:transition-none" style={{ transform: `rotate(${turn}deg)` }}>
          {arcs.map((a, i) => {
            const aside = active !== null && active !== i;
            return (
              // Slices are pointer shortcuts; the legend list is the keyboard path.
              // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
              <path
                className={cn("cursor-pointer transition-[opacity,transform] duration-(--duration-fast) ease-out", aside && "opacity-75")}
                d={shape(a) ?? ""}
                key={a.data.label}
                onClick={() => {
                  setFocus(i);
                  setActive(i);
                }}
                onPointerEnter={() => setActive(i)}
                style={{
                  fill: tones[String(i)],
                  // The others pull in toward the center; the turned slice holds still.
                  transform: aside && !reduced ? `scale(${(R - GAP) / R})` : "none",
                  transformBox: "view-box",
                  transformOrigin: "0px 0px",
                }}
              />
            );
          })}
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
                "flex w-full items-center gap-2.5 rounded-md px-2 py-1 text-left outline-none transition-colors duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring",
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
              <span className="size-2 shrink-0 rounded-full transition-colors duration-(--duration-fast)" style={{ background: tones[String(i)] }} />
              <span className="flex-1 truncate">{s.label}</span>
              <span className="tabular-nums">{format(s.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
