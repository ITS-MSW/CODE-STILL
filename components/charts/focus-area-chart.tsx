"use client";

import { scaleLinear } from "d3-scale";
import { area, curveMonotoneX, line } from "d3-shape";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type ChartEvent, EventMarks, FocusLegend, type FocusSeries, Readout, stepKey, tones, useWidth } from "@/components/charts/focus-kit";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FocusAreaChartProps {
  /** One row per point; `label` names it on the axis. */
  data: ({ label: string } & Record<string, number | string>)[];
  series: FocusSeries[];
  events?: ChartEvent[];
  /** The series in violet at first. */
  defaultFocus?: string;
  format?: (n: number) => string;
  height?: number;
  "aria-label"?: string;
  className?: string;
}

const NO_EVENTS: ChartEvent[] = [];
const PAD = { bottom: 28, left: 34, right: 4, top: 12 };
const plain = (n: number) => n.toLocaleString("en-GB");

/**
 * Lines over time in ink, with one series in violet. Click a legend chip
 * and the violet moves; nothing hides. The figures for the point you're on
 * sit above the plot, and marks on the axis say what happened when the
 * line jumps. Arrow keys step through the points.
 */
export function FocusAreaChart({ data, series, events = NO_EVENTS, defaultFocus, format = plain, height = 260, "aria-label": label, className }: FocusAreaChartProps) {
  const reduce = useReducedMotion();
  const id = React.useId().replace(/:/g, "");
  const [ref, width] = useWidth<HTMLDivElement>();
  const [focus, setFocus] = React.useState(defaultFocus ?? series[0]?.key ?? "");
  const [hover, setHover] = React.useState<number | null>(null);
  const [event, setEvent] = React.useState<number | null>(null);
  const last = data.length - 1;
  const at = event !== null ? (events[event]?.at ?? last) : (hover ?? last);
  const colors = tones(series, focus);

  const w = Math.max(0, width);
  const plotH = height - PAD.top - PAD.bottom;
  const all = data.flatMap((d) => series.map((s) => Number(d[s.key]) || 0));
  const max = Math.max(...all, 0);
  const min = Math.min(...all, max);
  // Lines don't need zero: keep some room under the lowest point so changes read.
  const floor = Math.max(0, min - (max - min) * 0.35);
  const x = scaleLinear().domain([0, Math.max(1, last)]).range([PAD.left, w - PAD.right]);
  const y = scaleLinear().domain([floor, max || 1]).nice(4).range([PAD.top + plotH, PAD.top]);
  const base = y.domain()[0] ?? 0;
  const ticks = y.ticks(4);
  const value = (d: (typeof data)[number], k: string) => Number(d[k]) || 0;
  const path = (k: string) => line<(typeof data)[number]>().x((_, i) => x(i)).y((d) => y(value(d, k))).curve(curveMonotoneX)(data) ?? "";
  const fill = area<(typeof data)[number]>().x((_, i) => x(i)).y0(y(base)).y1((d) => y(value(d, focus))).curve(curveMonotoneX)(data) ?? "";
  const band = event !== null ? events[event] : undefined;
  const bandFrom = band ? x(Math.max(0, band.at - 1)) : 0;
  const bandTo = band ? x(Math.min(last, band.at + 1)) : 0;
  // Draw order: ink behind, violet on top.
  const ordered = [...series.filter((s) => s.key !== focus), ...series.filter((s) => s.key === focus)];

  const pick = (clientX: number, rect: DOMRect) => {
    const i = Math.round(x.invert(clientX - rect.left));
    setHover(Math.max(0, Math.min(last, i)));
  };

  return (
    <div className={cn("flex w-full flex-col gap-4", className)}>
      <Readout colors={colors} focus={focus} format={format} label={data[at]?.label ?? ""} previous={at > 0 ? Object.fromEntries(series.map((s) => [s.key, value(data[at - 1] ?? data[0], s.key)])) : undefined} series={series} values={Object.fromEntries(series.map((s) => [s.key, value(data[at] ?? data[0], s.key)]))} />
      <div
        aria-label={label ?? "Chart"}
        className="focus-ring relative rounded-md"
        onKeyDown={(e) => {
          const next = stepKey(e, hover ?? last, data.length);
          if (next !== null) {
            e.preventDefault();
            setHover(next);
          }
        }}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        ref={ref}
        role="slider"
        aria-valuemax={last}
        aria-valuemin={0}
        aria-valuenow={at}
        aria-valuetext={`${data[at]?.label ?? ""}: ${series.map((s) => `${s.label} ${format(Number(data[at]?.[s.key]) || 0)}`).join(", ")}`}
        style={{ height }}
        tabIndex={0}
      >
        {w > 0 && (
          <svg aria-hidden className="absolute inset-0 overflow-visible" height={height} width={w}>
            <defs>
              <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-focus)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--chart-focus)" stopOpacity="0" />
              </linearGradient>
              <clipPath id={`${id}-band`}>
                <rect height={height} width={Math.max(0, bandTo - bandFrom)} x={bandFrom} y={0} />
              </clipPath>
            </defs>
            {ticks.map((t) => (
              <g key={t}>
                <line stroke="var(--border)" strokeDasharray={t === base ? undefined : "2 4"} x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} />
                {t > base && (
                  <text className="fill-muted-foreground text-[10px] tabular-nums" dominantBaseline="middle" textAnchor="end" x={PAD.left - 8} y={y(t)}>
                    {format(t)}
                  </text>
                )}
              </g>
            ))}
            <AnimatePresence>
              {band && <motion.rect animate={{ opacity: 1 }} exit={{ opacity: 0 }} fill="var(--chart-event)" height={plotH} initial={reduce ? false : { opacity: 0 }} key={band.at} rx={6} width={bandTo - bandFrom} x={bandFrom} y={PAD.top} />}
            </AnimatePresence>
            <AnimatePresence initial={false}>
              <motion.path animate={{ opacity: band ? 0.45 : 1 }} d={fill} exit={{ opacity: 0 }} fill={`url(#${id}-fill)`} initial={reduce ? false : { opacity: 0 }} key={focus} transition={{ duration: duration.slow, ease: ease.out }} />
            </AnimatePresence>
            {ordered.map((s) => {
              const on = s.key === focus;
              return (
                <motion.path
                  animate={{ opacity: band && !on ? 0.5 : 1, pathLength: 1 }}
                  d={path(s.key)}
                  fill="none"
                  initial={reduce ? false : { pathLength: 0 }}
                  key={s.key}
                  strokeLinecap="round"
                  style={{ stroke: colors[s.key], strokeWidth: on ? 2 : 1.5, transition: "stroke var(--duration-slow) var(--ease-out), stroke-width var(--duration-slow) var(--ease-out)" }}
                  transition={{ duration: reduce ? 0 : 0.9, ease: ease.out }}
                />
              );
            })}
            {band && <path clipPath={`url(#${id}-band)`} d={path(focus)} fill="none" stroke="var(--chart-focus)" strokeLinecap="round" strokeWidth={3.5} />}
            {(hover !== null || band) && (
              <g>
                <line stroke="var(--foreground)" strokeOpacity={0.25} x1={x(at)} x2={x(at)} y1={PAD.top} y2={PAD.top + plotH} />
                {ordered.map((s) => (
                  <circle
                    cx={x(at)}
                    cy={y(value(data[at] ?? data[0], s.key))}
                    key={s.key}
                    r={s.key === focus ? 4 : 2.5}
                    style={{ fill: s.key === focus ? "var(--chart-focus)" : "var(--background)", stroke: colors[s.key], strokeWidth: s.key === focus ? 2.5 : 1.5, transition: "cx var(--duration-fast) var(--ease-out), cy var(--duration-fast) var(--ease-out)" }}
                  />
                ))}
              </g>
            )}
            {data.map((d, i) =>
              data.length <= 12 || i % Math.ceil(data.length / 12) === 0 ? (
                <text className={cn("text-[10px] transition-colors", i === at ? "fill-foreground" : "fill-muted-foreground")} key={d.label} textAnchor={i === 0 ? "start" : i === last ? "end" : "middle"} x={x(i)} y={height - 6}>
                  {d.label}
                </text>
              ) : null,
            )}
          </svg>
        )}
        {w > 0 && <EventMarks active={event} axis={PAD.top + plotH} events={events} onActive={setEvent} top={PAD.top} width={w} x={(i) => x(i)} />}
      </div>
      <FocusLegend colors={colors} focus={focus} onFocus={setFocus} series={series} />
    </div>
  );
}
