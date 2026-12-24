"use client";

import { scaleLinear } from "d3-scale";
import * as React from "react";
import { cn } from "@/lib/utils";

export interface ScatterPoint {
  id: string;
  x: number;
  y: number;
  label: string;
}

export interface LassoScatterProps<P extends ScatterPoint> {
  points: P[];
  xDomain: [number, number];
  yDomain: [number, number];
  xLabel: string;
  yLabel: string;
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
  /** What to say about the points you circled. */
  describe?: (selected: P[]) => React.ReactNode;
  onSelectionChange?: (ids: string[]) => void;
  "aria-label": string;
  className?: string;
}

const W = 480;
const H = 280;
const M = { bottom: 28, left: 40, right: 12, top: 12 };
const plain = (n: number) => String(n);

type Pt = [number, number];

/** Ray casting: is the point inside the loop? */
function inside([x, y]: Pt, loop: Pt[]) {
  let hit = false;
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const [xi, yi] = loop[i];
    const [xj, yj] = loop[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/**
 * A scatter you select from by drawing around the points you mean, the
 * way you'd circle them on paper. Hold Shift to add another loop, click a
 * point to toggle it, click empty space or press Escape to clear. From
 * the keyboard, the arrows walk the points left to right and Space picks.
 */
export function LassoScatter<P extends ScatterPoint>({
  points,
  xDomain,
  yDomain,
  xLabel,
  yLabel,
  formatX = plain,
  formatY = plain,
  describe,
  onSelectionChange,
  "aria-label": label,
  className,
}: LassoScatterProps<P>) {
  const svgRef = React.useRef<SVGSVGElement>(null);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [loop, setLoop] = React.useState<Pt[] | null>(null);
  const [fading, setFading] = React.useState<Pt[] | null>(null);
  const [hover, setHover] = React.useState<string | null>(null);
  const [cursor, setCursor] = React.useState(-1);
  const additive = React.useRef(false);

  const x = scaleLinear().domain(xDomain).range([M.left, W - M.right]).nice();
  const y = scaleLinear().domain(yDomain).range([H - M.bottom, M.top]).nice();
  const byX = React.useMemo(() => points.toSorted((a, b) => a.x - b.x), [points]);

  const commit = (next: Set<string>) => {
    setSelected(next);
    onSelectionChange?.([...next]);
  };

  const local = (event: React.PointerEvent): Pt => {
    const matrix = svgRef.current?.getScreenCTM()?.inverse();
    if (!matrix) return [0, 0];
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix);
    return [p.x, p.y];
  };

  const onPointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if ((event.target as Element).closest("[data-point]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    additive.current = event.shiftKey;
    setFading(null);
    setLoop([local(event)]);
  };
  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!loop) return;
    const p = local(event);
    const [lx, ly] = loop[loop.length - 1];
    if (Math.hypot(p[0] - lx, p[1] - ly) > 3) setLoop([...loop, p]);
  };
  const onPointerUp = () => {
    if (!loop) return;
    if (loop.length < 4) {
      if (!additive.current) commit(new Set());
    } else {
      const caught = points.filter((p) => inside([x(p.x), y(p.y)], loop)).map((p) => p.id);
      commit(new Set([...(additive.current ? selected : []), ...caught]));
      setFading(loop);
    }
    setLoop(null);
  };

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    commit(next);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" || event.key === "ArrowUp" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -1 : 0;
    if (step) {
      event.preventDefault();
      setCursor((c) => (c + step + byX.length) % byX.length);
    } else if ((event.key === " " || event.key === "Enter") && byX[cursor]) {
      event.preventDefault();
      toggle(byX[cursor].id);
    } else if (event.key === "Escape") commit(new Set());
  };

  const path = (pts: Pt[]) => `M${pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join("L")}Z`;
  const picked = points.filter((p) => selected.has(p.id));
  const focus = hover ? points.find((p) => p.id === hover) : cursor >= 0 ? byX[cursor] : undefined;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div aria-live="polite" className="flex min-h-5 items-center justify-between gap-3 text-sm">
        {picked.length ? (
          <>
            <span>{describe ? describe(picked) : `${picked.length} selected`}</span>
            <button
              className="text-muted-foreground text-xs transition-colors hover:text-foreground"
              onClick={() => commit(new Set())}
              type="button"
            >
              Clear
            </button>
          </>
        ) : (
          <span className="text-muted-foreground">Draw a loop around the points you want</span>
        )}
      </div>
      {/* A chart surface with its own pointer and keyboard handling, announced as an application. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <svg
        aria-label={`${label}. Arrow keys move between points, Space selects.`}
        className="w-full cursor-crosshair touch-none select-none rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
        onBlur={() => setCursor(-1)}
        onKeyDown={onKeyDown}
        onLostPointerCapture={onPointerUp}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        ref={svgRef}
        aria-roledescription="scatter plot"
        role="application"
        // role="application" is interactive; the linter does not know it.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        viewBox={`0 0 ${W} ${H}`}
      >
        {y.ticks(4).map((t) => (
          <g key={t}>
            <line className="stroke-border" strokeDasharray="2 4" x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} />
            <text className="fill-muted-foreground font-mono text-[10px]" dominantBaseline="middle" textAnchor="end" x={M.left - 6} y={y(t)}>
              {formatY(t)}
            </text>
          </g>
        ))}
        {x.ticks(5).map((t) => (
          <text className="fill-muted-foreground font-mono text-[10px]" key={t} textAnchor="middle" x={x(t)} y={H - 10}>
            {formatX(t)}
          </text>
        ))}
        <text className="fill-muted-foreground text-[10px]" textAnchor="end" x={W - M.right} y={H - M.bottom - 6}>
          {xLabel} →
        </text>
        <text className="fill-muted-foreground text-[10px]" x={M.left + 6} y={M.top + 8}>
          ↑ {yLabel}
        </text>

        {fading && (
          <path
            className="pointer-events-none animate-let-go fill-chart-1/10 stroke-chart-1"
            d={path(fading)}
            onAnimationEnd={() => setFading(null)}
            strokeWidth={1}
          />
        )}
        {loop && <path className="pointer-events-none fill-chart-1/8 stroke-chart-1" d={path(loop)} strokeDasharray="4 3" strokeWidth={1.25} />}

        {points.map((p) => {
          const on = selected.has(p.id);
          const dim = selected.size > 0 && !on;
          return (
            // Each dot is a pointer target; the keyboard path is the group's arrows.
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
            <circle
              className={cn(
                "origin-center cursor-pointer transition-[opacity,r,fill] duration-(--duration-base) ease-out [transform-box:fill-box]",
                on ? "fill-chart-1" : "fill-foreground/55",
                dim && "opacity-25",
              )}
              cx={x(p.x)}
              cy={y(p.y)}
              data-point
              key={p.id}
              onClick={() => toggle(p.id)}
              onPointerEnter={() => setHover(p.id)}
              onPointerLeave={() => setHover(null)}
              r={on ? 6 : 4.5}
            />
          );
        })}

        {focus && (
          <g className="pointer-events-none" transform={`translate(${x(focus.x)},${y(focus.y)})`}>
            <circle className="fill-none stroke-foreground" r={9} strokeWidth={1.25} />
            <text
              className="fill-foreground font-medium text-[11px] [paint-order:stroke] [stroke-width:3px] stroke-card"
              textAnchor={x(focus.x) > W - 140 ? "end" : "start"}
              x={x(focus.x) > W - 140 ? -14 : 14}
              y={-12}
            >
              {focus.label} · {formatX(focus.x)}, {formatY(focus.y)}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
