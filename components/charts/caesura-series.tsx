"use client";

import { area as d3Area, curveMonotoneX, line as d3Line } from "d3-shape";
import { useReducedMotion } from "motion/react";
import * as React from "react";
import { AreaChart } from "@/components/charts/bklit/area-chart";
import { useChartConfig } from "@/components/charts/bklit/chart-config-context";
import { selectTooltipData, useChartHoverSelector, useChartStable, useYScale } from "@/components/charts/bklit/chart-context";
import { Grid } from "@/components/charts/bklit/grid";
import { LineChart } from "@/components/charts/bklit/line-chart";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { chartBeat, CutSheet, isSettled, useDrawBeat, useSettle } from "@/components/charts/caesura-layer";
import { calmTooltip, EventMarks, EventNote, type FocusEvent, FocusPicker, focusTones } from "@/components/charts/focus-layer";
import { type BeatPhase, caesura } from "@/lib/caesura";
import { duration } from "@/lib/motion";

/**
 * The plot's mask for series charts (area, line): a `CutSheet` over the
 * plot that draws left to right as the lines draw, with the cut where the
 * pointer is, moved by the tooltip's own spring. The cut shows only once
 * the values have settled. Put it in the chart before the series.
 */
export function CutMask({ id, stage, onDrawn }: { id: string; stage: BeatPhase; onDrawn: () => void }) {
  const { innerHeight, innerWidth } = useChartStable();
  const tooltip = useChartHoverSelector(selectTooltipData);
  const { tooltipSpring } = useChartConfig();
  return (
    <g aria-hidden>
      <CutSheet at={tooltip?.x ?? null} height={innerHeight} id={id} onDrawn={onDrawn} open={isSettled(stage)} spring={tooltipSpring} width={innerWidth} />
    </g>
  );
}

export interface CutSeriesProps {
  dataKey: string;
  stroke: string;
  strokeWidth?: number;
  /** A fill that fades down to the floor, as on the series in focus. */
  filled?: boolean;
  /** The `CutMask` id. */
  mask: string;
  stage: BeatPhase;
}

/**
 * One series in the Caesura: a line and, when `filled`, a fill that fades
 * down. Carries `dataKey` like `Area` and `Line`, so the chart reads its
 * values for the y range and the tooltip. While drawing and through the
 * beat it sits flattened toward its own mean; on settle it opens to its
 * true values and the fill comes in. Cut by the plot's mask.
 */
export function CutSeries({ dataKey, stroke, strokeWidth = 1.5, filled = false, mask, stage }: CutSeriesProps) {
  const { data, innerHeight, xAccessor, xScale } = useChartStable();
  const yScale = useYScale();
  const reduce = useReducedMotion();
  const gradient = `${mask}-${dataKey}`;
  const body = React.useRef<SVGGElement>(null);

  const { areaD, lineD, mid } = React.useMemo(() => {
    // A month with no reading leaves a gap in the line rather than bridging it.
    const value = (d: Record<string, unknown>) => (typeof d[dataKey] === "number" && Number.isFinite(d[dataKey]) ? (d[dataKey] as number) : null);
    const pts = data.map((d) => [xScale(xAccessor(d)), value(d)] as const);
    const known = pts.filter((p): p is readonly [number, number] => p[1] !== null);
    const mean = known.reduce((sum, p) => sum + p[1], 0) / Math.max(1, known.length);
    const defined = (p: readonly [number, number | null]) => p[1] !== null;
    const y = (p: readonly [number, number | null]) => yScale(p[1] ?? 0);
    return {
      areaD: filled ? (d3Area<readonly [number, number | null]>().curve(curveMonotoneX).defined(defined).x((p) => p[0]).y0(innerHeight).y1(y)(pts) ?? "") : "",
      lineD: d3Line<readonly [number, number | null]>().curve(curveMonotoneX).defined(defined).x((p) => p[0]).y(y)(pts) ?? "",
      mid: yScale(mean),
    };
  }, [data, dataKey, filled, innerHeight, xAccessor, xScale, yScale]);
  useSettle(body, stage, mid);

  const lit = filled && isSettled(stage);
  return (
    <g mask={`url(#${mask})`}>
      {filled && (
        <defs>
          <linearGradient id={gradient} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={chartBeat.fill} />
            <stop offset="100%" stopColor={stroke} stopOpacity={0} />
          </linearGradient>
        </defs>
      )}
      <g ref={body}>
        {/* The fill comes in with the settle, and crossfades when the focus moves. */}
        {filled && (
          <path
            d={areaD}
            fill={`url(#${gradient})`}
            style={{ opacity: lit ? 1 : 0, transition: `opacity ${reduce ? duration.base : caesura.settle.duration}s var(--ease-out)` }}
          />
        )}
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

export interface CaesuraSeriesChartProps {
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

/** Focus that a host may hold, or the chart keeps itself. */
function useFocus(keys: string[], focus: string | undefined, defaultFocus: string | undefined, onFocusChange?: (key: string) => void) {
  const [own, setOwn] = React.useState(defaultFocus ?? keys[0] ?? "");
  const pick = (key: string) => {
    if (focus === undefined) setOwn(key);
    onFocusChange?.(key);
  };
  return [focus ?? own, pick] as const;
}

/**
 * The area chart in the Caesura language. On load the lines draw flat
 * and calm, hold one beat, then their values settle into shape and the
 * focus fill comes in. The point under the pointer is a cut through the
 * series, not a dot or a glow. Three gridlines, three month labels.
 */
export function CaesuraAreaChart({ data, keys, focus: focusProp, defaultFocus, onFocusChange, events = NO_EVENTS, className }: CaesuraSeriesChartProps) {
  const [focus, pick] = useFocus(keys, focusProp, defaultFocus, onFocusChange);
  const { drawn, settled, stage } = useDrawBeat();
  const mask = `caesura-cut-${React.useId().replace(/:/g, "")}`;
  const tone = focusTones(keys, focus);
  return (
    <div className={className} data-focus={focus} data-stage={stage}>
      <AreaChart animationDuration={0} data={data}>
        <Grid horizontal numTicksRows={3} />
        <CutMask id={mask} onDrawn={drawn} stage={stage} />
        {keys.map((k) => (
          <CutSeries dataKey={k} filled={k === focus} key={k} mask={mask} stage={stage} stroke={tone[k] ?? "var(--chart-ink-1)"} strokeWidth={k === focus ? 2 : 1.5} />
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

/**
 * The line chart in the Caesura language: the area chart's draw, beat and
 * cut, with lines only. The series in focus is violet and a touch heavier;
 * click near another line to move it.
 */
export function CaesuraLineChart({ data, keys, focus: focusProp, defaultFocus, onFocusChange, events = NO_EVENTS, className }: CaesuraSeriesChartProps) {
  const [focus, pick] = useFocus(keys, focusProp, defaultFocus, onFocusChange);
  const { drawn, settled, stage } = useDrawBeat();
  const mask = `caesura-cut-${React.useId().replace(/:/g, "")}`;
  const tone = focusTones(keys, focus);
  return (
    <div className={className} data-focus={focus} data-stage={stage}>
      <LineChart animationDuration={0} data={data}>
        <Grid horizontal numTicksRows={3} />
        <CutMask id={mask} onDrawn={drawn} stage={stage} />
        {keys.map((k) => (
          <CutSeries dataKey={k} key={k} mask={mask} stage={stage} stroke={tone[k] ?? "var(--chart-ink-1)"} strokeWidth={k === focus ? 2 : 1.5} />
        ))}
        <XAxis numTicks={3} />
        <EventMarks events={events} />
        {settled && <FocusPicker onFocus={pick} />}
        {settled && (
          <ChartTooltip {...calmTooltip} showCrosshair={false} showDots={false}>
            <EventNote events={events} />
          </ChartTooltip>
        )}
      </LineChart>
    </div>
  );
}
