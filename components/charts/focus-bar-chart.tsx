"use client";

import { scaleBand, scaleLinear } from "d3-scale";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type ChartEvent, EventMarks, FocusLegend, type FocusSeries, Readout, stepKey, tones, useWidth } from "@/components/charts/focus-kit";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FocusBarChartProps {
  /** One row per group; `label` names it on the axis. */
  data: ({ label: string } & Record<string, number | string>)[];
  series: FocusSeries[];
  events?: ChartEvent[];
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
 * Grouped bars in ink, with one series in violet. A legend chip moves the
 * violet, the group under the pointer comes forward, and marks on the
 * axis tell what changed that month. Arrow keys step through groups.
 */
export function FocusBarChart({ data, series, events = NO_EVENTS, defaultFocus, format = plain, height = 260, "aria-label": label, className }: FocusBarChartProps) {
  const reduce = useReducedMotion();
  const [ref, width] = useWidth<HTMLDivElement>();
  const [focus, setFocus] = React.useState(defaultFocus ?? series[0]?.key ?? "");
  const [hover, setHover] = React.useState<number | null>(null);
  const [event, setEvent] = React.useState<number | null>(null);
  const last = data.length - 1;
  const lit = event !== null ? (events[event]?.at ?? null) : hover;
  const at = lit ?? last;
  const colors = tones(series, focus);

  const w = Math.max(0, width);
  const plotH = height - PAD.top - PAD.bottom;
  const value = (d: (typeof data)[number], k: string) => Number(d[k]) || 0;
  const max = Math.max(1, ...data.flatMap((d) => series.map((s) => value(d, s.key))));
  const x0 = scaleBand<number>().domain(data.map((_, i) => i)).range([PAD.left, w - PAD.right]).paddingInner(0.28).paddingOuter(0.12);
  const x1 = scaleBand<string>().domain(series.map((s) => s.key)).range([0, x0.bandwidth()]).padding(0.12);
  const y = scaleLinear().domain([0, max]).nice(4).range([PAD.top + plotH, PAD.top]);
  const ticks = y.ticks(4);
  const mid = (i: number) => (x0(i) ?? 0) + x0.bandwidth() / 2;

  const pick = (clientX: number, rect: DOMRect) => {
    const px = clientX - rect.left;
    const step = x0.step();
    const i = Math.floor((px - PAD.left - x0.paddingOuter() * step + (step * x0.paddingInner()) / 2) / step);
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
            {ticks.map((t) => (
              <g key={t}>
                <line stroke="var(--border)" strokeDasharray={t === 0 ? undefined : "2 4"} x1={PAD.left} x2={w - PAD.right} y1={y(t)} y2={y(t)} />
                {t > 0 && (
                  <text className="fill-muted-foreground text-[10px] tabular-nums" dominantBaseline="middle" textAnchor="end" x={PAD.left - 8} y={y(t)}>
                    {format(t)}
                  </text>
                )}
              </g>
            ))}
            <AnimatePresence>
              {lit !== null && (
                <motion.rect
                  animate={{ opacity: 1, x: (x0(lit) ?? 0) - x0.step() * 0.1 }}
                  exit={{ opacity: 0 }}
                  fill={event !== null ? "var(--chart-event)" : "var(--accent)"}
                  height={plotH}
                  initial={reduce ? false : { opacity: 0, x: (x0(lit) ?? 0) - x0.step() * 0.1 }}
                  key={event !== null ? "event" : "hover"}
                  rx={6}
                  transition={{ duration: duration.fast, ease: ease.out }}
                  width={x0.bandwidth() + x0.step() * 0.2}
                  y={PAD.top}
                />
              )}
            </AnimatePresence>
            {data.map((d, i) => (
              <g key={d.label} style={{ opacity: lit === null || lit === i ? 1 : 0.45, transition: "opacity var(--duration-base) var(--ease-out)" }} transform={`translate(${x0(i) ?? 0},0)`}>
                {series.map((s, k) => {
                  const v = value(d, s.key);
                  const top = y(v);
                  const h = y(0) - top;
                  return (
                    <motion.rect
                      animate={{ scaleY: 1 }}
                      height={Math.max(0, h)}
                      initial={reduce ? false : { scaleY: 0 }}
                      key={s.key}
                      rx={Math.min(3, (x1.bandwidth() || 0) / 2)}
                      style={{ fill: colors[s.key], originY: 1, transformBox: "fill-box", transition: "fill var(--duration-slow) var(--ease-out)" }}
                      transition={{ delay: reduce ? 0 : i * 0.04 + k * 0.02, duration: reduce ? 0 : duration.panel, ease: ease.out }}
                      width={x1.bandwidth()}
                      x={x1(s.key) ?? 0}
                      y={top}
                    />
                  );
                })}
              </g>
            ))}
            {data.map((d, i) => (
              <text className={cn("text-[10px] transition-colors", i === at ? "fill-foreground" : "fill-muted-foreground")} key={d.label} textAnchor="middle" x={mid(i)} y={height - 6}>
                {d.label}
              </text>
            ))}
          </svg>
        )}
        {w > 0 && <EventMarks active={event} axis={PAD.top + plotH} events={events} onActive={setEvent} top={PAD.top} width={w} x={mid} />}
      </div>
      <FocusLegend colors={colors} focus={focus} onFocus={setFocus} series={series} />
    </div>
  );
}
