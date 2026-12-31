"use client";

import { scaleLinear } from "d3-scale";
import * as React from "react";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { ClearanceMask, settleCss } from "@/components/charts/caesura-shapes";
import { caesura } from "@/lib/caesura";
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
const SETTLE = "opacity var(--duration-fast) var(--ease-out), fill var(--duration-base) var(--ease-out), transform var(--duration-fast) var(--ease-out)";
const DOT = 4.5;
const PICKED = 6;
/** The cut around the dot you're on, and the least the crowd parts by: one gap. */
const PART = caesura.cut * 2;
/** How flat the dots sit, toward their mean, while they draw and hold the beat. */
const DRAWN = 0.3;
/** No dot steps further aside than this. */
const MAX_PART = 8;
/** Spreads dots that sit on the exact same spot in different directions. */
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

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
 * point to toggle it, click empty space or press Escape to clear. The
 * dot you're on sits in a cut, a gap cleared around it, and the dots
 * crowding it step aside so it reads alone. From the keyboard, the arrows
 * walk the points left to right and Space picks. On load the dots draw in
 * flat, left to right, hold a beat, then settle to their values.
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
  // Only a mouse or pen parts the crowd; a tap would just make dots jump.
  const [fine, setFine] = React.useState(false);
  const [cursor, setCursor] = React.useState(-1);
  const additive = React.useRef(false);
  const cutId = `lasso-cut-${React.useId().replace(/:/g, "")}`;
  const { begun, landed, reduce: reduced, settled } = useLoadBeat();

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
      if (byX.length === 0) return;
      setCursor((c) => (c + step + byX.length) % byX.length);
    } else if ((event.key === " " || event.key === "Enter") && byX[cursor]) {
      event.preventDefault();
      toggle(byX[cursor].id);
    } else if (event.key === "Escape") commit(new Set());
  };

  const path = (pts: Pt[]) => `M${pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join("L")}Z`;
  const picked = points.filter((p) => selected.has(p.id));
  // Values are read once they have settled.
  const focus = !settled ? undefined : hover ? points.find((p) => p.id === hover) : cursor >= 0 ? byX[cursor] : undefined;
  const meanY = points.length ? points.reduce((n, p) => n + y(p.y), 0) / points.length : 0;
  const [x0, x1] = x.range();
  const ring = (focus && selected.has(focus.id) ? PICKED : DOT) + PART;
  // Pointer hover only: the arrow keys move the ring without moving dots,
  // and nothing parts while a loop is being drawn.
  const under = hover && fine && !loop ? focus : undefined;
  /** How far a dot steps away from the one under the pointer, falling off with distance. */
  const crowd = (p: P, i: number): [number, number] | null => {
    if (!under || p.id === under.id) return null;
    const dx = x(p.x) - x(under.x);
    const dy = y(p.y) - y(under.y);
    const d = Math.hypot(dx, dy);
    const push = Math.min(MAX_PART, ring + (selected.has(p.id) ? PICKED : DOT) + PART - d);
    if (push <= 0) return null;
    const a = d === 0 ? i * GOLDEN : Math.atan2(dy, dx);
    return [Math.cos(a) * push, Math.sin(a) * push];
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div aria-live="polite" className="flex min-h-5 items-start justify-between gap-3 text-sm tabular-nums">
        {picked.length ? (
          <>
            <span className="min-w-0 text-pretty">{describe ? describe(picked) : `${picked.length} selected`}</span>
            <button
              className="shrink-0 text-muted-foreground text-xs leading-5 transition-colors hover:text-foreground"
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
        {y.ticks(3).map((t) => (
          <g key={t}>
            <line className="stroke-border" strokeDasharray="2 4" x1={M.left} x2={W - M.right} y1={y(t)} y2={y(t)} />
            <text className="fill-muted-foreground font-mono text-[10px]" dominantBaseline="middle" textAnchor="end" x={M.left - 6} y={y(t)}>
              {formatY(t)}
            </text>
          </g>
        ))}
        {x.ticks(3).map((t) => (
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
            className="pointer-events-none animate-let-go"
            d={path(fading)}
            onAnimationEnd={() => setFading(null)}
            style={{ fill: "var(--chart-focus-wash)", stroke: "var(--chart-focus)" }}
            strokeWidth={1}
          />
        )}
        {loop && <path className="pointer-events-none" d={path(loop)} strokeDasharray="4 3" strokeWidth={1.25} style={{ fill: "var(--chart-focus-wash)", stroke: "var(--chart-focus)" }} />}

        {focus && (
          <defs>
            {/* The cut: a gap cleared around the dot you're on, through any dot that crowds it. */}
            <ClearanceMask box={{ height: H, width: W, x: 0, y: 0 }} id={cutId}>
              <g transform={`translate(${x(focus.x)},${y(focus.y)})`}>
                <circle r={selected.has(focus.id) ? PICKED : DOT} />
                <circle fill="white" r={selected.has(focus.id) ? PICKED : DOT} stroke="none" />
              </g>
            </ClearanceMask>
          </defs>
        )}
        <g mask={focus ? `url(#${cutId})` : undefined}>
          {points.map((p, i) => {
            const on = selected.has(p.id);
            const away = crowd(p, i);
            // Outside the selection dots fade a little; under reduced motion the crowd fades instead of moving.
            const dim = (selected.size > 0 && !on && p.id !== focus?.id) || (reduced && away !== null);
            // While drawing and through the beat, each dot sits flattened toward the mean.
            const flat = settled || reduced ? 0 : (meanY - y(p.y)) * (1 - DRAWN);
            const along = x1 > x0 ? (x(p.x) - x0) / (x1 - x0) : 0;
            const dx = away && !reduced ? away[0] : 0;
            const dy = (away && !reduced ? away[1] : 0) + flat;
            return (
              // Each dot is a pointer target; the keyboard path is the group's arrows.
              // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
              <circle
                className={cn("origin-center cursor-pointer [transform-box:fill-box]", dim && "opacity-75", !begun && "opacity-0")}
                cx={x(p.x)}
                cy={y(p.y)}
                data-point
                key={p.id}
                onClick={() => toggle(p.id)}
                onPointerEnter={(event) => {
                  setHover(p.id);
                  setFine(event.pointerType !== "touch");
                }}
                onPointerLeave={() => setHover(null)}
                r={DOT}
                style={{
                  fill: on ? "var(--chart-focus)" : "var(--chart-ink-1)",
                  transform: `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) scale(${on ? PICKED / DOT : 1})`,
                  // The draw fades dots in left to right; the settle opens them to their values.
                  transition: landed ? SETTLE : `opacity var(--duration-slow) var(--ease-out) ${reduced ? 0 : (along * chartBeat.drawS * 0.6).toFixed(3)}s, ${settleCss("transform")}`,
                }}
              />
            );
          })}
        </g>

        {focus && (
          <text
            className="pointer-events-none fill-foreground font-medium text-[11px] tabular-nums [paint-order:stroke] [stroke-width:3px] stroke-card"
            dominantBaseline={y(focus.y) < M.top + 24 ? "hanging" : "auto"}
            textAnchor={x(focus.x) > W / 2 ? "end" : "start"}
            x={x(focus.x) + (x(focus.x) > W / 2 ? -(ring + 4) : ring + 4)}
            y={y(focus.y) + (y(focus.y) < M.top + 24 ? ring + 2 : -(ring + 2))}
          >
            {focus.label} · {formatX(focus.x)}, {formatY(focus.y)}
          </text>
        )}
      </svg>
    </div>
  );
}
