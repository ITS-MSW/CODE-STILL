"use client";

import { area as d3Area, curveMonotoneX, line as d3Line } from "d3-shape";
import { animate, useReducedMotion, useSpring } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { AreaChart } from "@/components/charts/bklit/area-chart";
import { useChartConfig } from "@/components/charts/bklit/chart-config-context";
import { selectTooltipData, useChartHoverSelector, useChartStable, useYScale } from "@/components/charts/bklit/chart-context";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { calmTooltip, EventMarks, EventNote, type FocusEvent, FocusPicker, focusTones } from "@/components/charts/focus-layer";
import { sample } from "@/catalog/previews/sample";
import type { PreviewProps } from "@/catalog/types";
import { revenueByMonth } from "@/demo/workspace";
import { type BeatPhase, caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";

/** How flat the lines are drawn before their values settle: a calm pass, then the real shape. */
const DRAWN = 0.3;
/** The draw, from the motion scale: two panel lengths, long enough to read as a pen, not a wipe. */
const DRAW_S = duration.panel * 2;
/** The focus fill's strength at the line, fading to nothing at the floor. */
const FILL = 0.24;

/** The motion every layer of one chart shares: drawing, holding the beat, settling, then at rest. */
type Stage = BeatPhase;

/**
 * The plot's mask: a sheet that grows left to right as the lines draw,
 * with a gap punched out where the pointer is. The gap's place is the
 * `--at` custom property on the gap itself (so only it restyles), moved by
 * the tooltip's own spring, so it follows the pointer without a React
 * render. Hidden until the values have settled.
 */
function CutMask({ id, stage, onDrawn }: { id: string; stage: Stage; onDrawn: () => void }) {
  const { innerHeight, innerWidth } = useChartStable();
  const tooltip = useChartHoverSelector(selectTooltipData);
  const { tooltipSpring } = useChartConfig();
  const reduce = useReducedMotion();
  const gap = React.useRef<SVGRectElement>(null);
  const sheet = React.useRef<SVGRectElement>(null);
  const done = React.useRef(onDrawn);
  React.useEffect(() => {
    done.current = onDrawn;
  });

  // The draw: the sheet's width is a scale, so only a transform moves.
  React.useLayoutEffect(() => {
    const el = sheet.current;
    if (!el) return;
    if (reduce) {
      el.removeAttribute("transform");
      const t = setTimeout(() => done.current(), duration.base * 1000);
      return () => clearTimeout(t);
    }
    el.setAttribute("transform", "scale(0 1)");
    const control = animate(0, 1, {
      duration: DRAW_S,
      ease: ease.inOut,
      onComplete: () => done.current(),
      onUpdate: (v) => el.setAttribute("transform", `scale(${v} 1)`),
    });
    return () => control.stop();
  }, [reduce]);

  const target = tooltip?.x ?? null;
  const x = useSpring(target ?? 0, tooltipSpring);
  const shown = React.useRef(false);
  React.useEffect(() => x.on("change", (v) => gap.current?.style.setProperty("--at", `${v}px`)), [x]);
  React.useEffect(() => {
    if (target === null) {
      shown.current = false;
      return;
    }
    // The first frame of a hover jumps there, so the gap never slides in from the edge.
    if (!shown.current || reduce) {
      x.jump(target);
      gap.current?.style.setProperty("--at", `${target}px`);
    } else x.set(target);
    shown.current = true;
  }, [reduce, target, x]);

  const open = target !== null && stage === "settled";
  return (
    <g aria-hidden>
      <mask height={innerHeight + 24} id={id} maskUnits="userSpaceOnUse" width={innerWidth + 24} x={-12} y={-12}>
        <rect fill="white" height={innerHeight + 24} ref={sheet} width={innerWidth + 18} x={-6} y={-12} />
        <rect
          fill="black"
          height={innerHeight + 24}
          ref={gap}
          style={{
            opacity: open ? 1 : 0,
            transform: "translateX(calc(var(--at, 0px) - var(--cut)))",
            transition: "opacity var(--duration-fast) var(--ease-out)",
          }}
          width={caesura.cut * 2}
          x={0}
          y={-12}
        />
      </mask>
    </g>
  );
}

/**
 * One series drawn by the trial: a line and, in focus, a fill that fades
 * down. Carries `dataKey` like `Area`, so the chart reads its values for
 * the y range and the tooltip. While drawing and through the beat it sits
 * flattened toward its own mean; on settle it opens to its true values
 * and the fill comes in. Cut by the plot's mask.
 */
function CutArea({ dataKey, stroke, strokeWidth = 1.5, filled = false, mask, stage }: { dataKey: string; stroke: string; strokeWidth?: number; filled?: boolean; mask: string; stage: Stage }) {
  const { data, innerHeight, xAccessor, xScale } = useChartStable();
  const yScale = useYScale();
  const reduce = useReducedMotion();
  const gradient = `${mask}-${dataKey}`;
  const body = React.useRef<SVGGElement>(null);
  // How far the values have opened, 0 to 1. Once at 1 they stay: a resize or a new focus never replays it.
  const open = React.useRef<number | null>(null);

  const { areaD, lineD, mid } = React.useMemo(() => {
    const rows = data.filter((d) => typeof d[dataKey] === "number");
    const pts = rows.map((d) => [xScale(xAccessor(d)), yScale(d[dataKey] as number)] as [number, number]);
    const mean = rows.reduce((sum, d) => sum + (d[dataKey] as number), 0) / Math.max(1, rows.length);
    return {
      areaD: d3Area().curve(curveMonotoneX).y0(innerHeight)(pts) ?? "",
      lineD: d3Line().curve(curveMonotoneX)(pts) ?? "",
      mid: yScale(mean),
    };
  }, [data, dataKey, innerHeight, xAccessor, xScale, yScale]);

  // Scaling about the mean: translate so the mean stays put, then squash.
  const squash = React.useCallback((s: number) => `translate(0 ${mid * (1 - s)}) scale(1 ${s})`, [mid]);
  const from = reduce ? 1 : DRAWN;

  React.useLayoutEffect(() => {
    const g = body.current;
    if (!g) return;
    open.current ??= from;
    if (open.current >= 1) {
      g.removeAttribute("transform");
      return;
    }
    if (stage !== "settled" && stage !== "idle") {
      g.setAttribute("transform", squash(open.current));
      return;
    }
    // Picks up from wherever it stands, so an interrupted settle never jumps back to flat.
    const control = animate(open.current, 1, {
      ...caesura.settle,
      onComplete: () => {
        open.current = 1;
        g.removeAttribute("transform");
      },
      onUpdate: (v) => {
        open.current = v;
        g.setAttribute("transform", squash(v));
      },
    });
    return () => control.stop();
  }, [from, squash, stage]);

  const lit = filled && (stage === "settled" || stage === "idle");
  return (
    <g mask={`url(#${mask})`}>
      <defs>
        <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity={FILL} />
          <stop offset="100%" stopColor={stroke} stopOpacity={0} />
        </linearGradient>
      </defs>
      <g ref={body}>
        {/* The fill comes in with the settle, and crossfades when the focus moves. */}
        <path
          d={areaD}
          fill={`url(#${gradient})`}
          style={{ opacity: lit ? 1 : 0, transition: `opacity ${reduce ? duration.base : caesura.settle.duration}s var(--ease-out)` }}
        />
        <path
          d={lineD}
          fill="none"
          stroke={stroke}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
          style={{ transition: "stroke var(--duration-base) var(--ease-out), stroke-width var(--duration-base) var(--ease-out)" }}
          vectorEffect="non-scaling-stroke"
        />
      </g>
    </g>
  );
}

export interface CaesuraAreaChartProps {
  data: Record<string, unknown>[];
  /** The series to draw, in order. */
  keys: string[];
  /** The series in violet. Click near another to move it. */
  focus?: string;
  defaultFocus?: string;
  onFocusChange?: (key: string) => void;
  events?: FocusEvent[];
  className?: string;
}

const NO_EVENTS: FocusEvent[] = [];

/**
 * The area chart in the Caesura language. On load the lines draw flat
 * and calm, hold one beat, then their values settle into shape and the
 * focus fill comes in. The point under the pointer is a cut through the
 * series, not a dot or a glow. Three gridlines, three month labels.
 */
export function CaesuraAreaChart({ data, keys, focus: focusProp, defaultFocus, onFocusChange, events = NO_EVENTS, className }: CaesuraAreaChartProps) {
  const [own, setOwn] = React.useState(defaultFocus ?? keys[0] ?? "");
  const focus = focusProp ?? own;
  const pick = (key: string) => {
    if (focusProp === undefined) setOwn(key);
    onFocusChange?.(key);
  };
  const [drawing, setDrawing] = React.useState(true);
  const stage = useBeat(drawing);
  const settled = stage === "settled" || stage === "idle";
  const mask = `caesura-cut-${React.useId().replace(/:/g, "")}`;
  const tone = focusTones(keys, focus);
  return (
    <div className={className} data-focus={focus} data-stage={stage}>
      <AreaChart animationDuration={0} data={data}>
        <Grid horizontal numTicksRows={3} />
        <CutMask id={mask} onDrawn={() => setDrawing(false)} stage={stage} />
        {keys.map((k) => (
          <CutArea dataKey={k} filled={k === focus} key={k} mask={mask} stage={stage} stroke={tone[k] ?? "var(--chart-ink-1)"} strokeWidth={k === focus ? 2 : 1.5} />
        ))}
        <XAxis numTicks={3} />
        <EventMarks events={events} />
        {/* Values are read only once they have settled. */}
        {settled && <FocusPicker onFocus={pick} />}
        {settled && (
          <ChartTooltip {...calmTooltip} showCrosshair={false} showDots={false}>
            <EventNote events={events} />
          </ChartTooltip>
        )}
      </AreaChart>
    </div>
  );
}

const KEYS = ["mrr", "collected"];
const EVENTS: FocusEvent[] = [
  { at: 3, title: "Hot desks up €20 a month" },
  { at: 6, title: "Riverside opened floor 2" },
];

/** The break-ui revenue: a month the bank feed failed (nothing collected) and a one-off spike from an annual prepay. */
const WORST = revenueByMonth.map((row, i) => ({ ...row, collected: i === 4 ? 0 : row.collected, mrr: i === 7 ? row.mrr * 3.4 : row.mrr }));

/** The trial beside the current area chart preview: same revenue, same events, with Replay. */
export function CaesuraChartTrialDemo({ data = "demo" }: Partial<PreviewProps>) {
  const [take, setTake] = React.useState(0);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <div className="flex justify-end">
        <Button onClick={() => setTake((t) => t + 1)} size="xs" variant="ghost">
          <RotateCcwIcon className="size-3" variant="stroke" />
          Replay
        </Button>
      </div>
      <CaesuraAreaChart data={sample(data, revenueByMonth, WORST)} events={EVENTS} key={`${data}-${take}`} keys={KEYS} />
    </div>
  );
}
