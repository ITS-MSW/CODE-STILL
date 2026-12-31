"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import type { FocusEvent } from "@/components/charts/focus-layer";
import { caesura, useBeat } from "@/lib/caesura";
import { cn } from "@/lib/utils";

export interface CheckInGraphProps {
  /** One row per week, Monday first, seven counts each. */
  weeks: number[][];
  /** The Monday of the first week, as a UTC date. */
  start: Date;
  noun?: [string, string];
  /** Moments worth a mark under their week; `at` is the week index. Shown in the readout on hover. */
  events?: FocusEvent[];
  "aria-label": string;
  className?: string;
}

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
/** Busier days run from ink to violet; outside a picked span they stay ink. */
const VIOLET = ["var(--muted)", ...[25, 50, 75].map((n) => `color-mix(in oklab, var(--chart-focus) ${n}%, var(--chart-ink-3))`), "var(--chart-focus)"];
const INK = ["var(--muted)", "var(--chart-ink-3)", "var(--chart-ink-2)", "var(--chart-ink-1)", "color-mix(in oklab, var(--chart-ink-1), var(--foreground))"];
const CHECK_INS: [string, string] = ["check-in", "check-ins"];
const NO_EVENTS: FocusEvent[] = [];
const order = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const fmt = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/**
 * A year of visits, a square a day. Drag across the weeks to total them:
 * the readout gives the count, the weekly pace and how that compares with
 * the year, so a busy stretch or a quiet one explains itself. From the
 * keyboard, the arrows move a week at a time and Shift widens the span.
 * The picked span keeps the violet scale and the rest goes to ink. The
 * day under the pointer never lights up: the days around it shrink back
 * a little instead, a cut around it. On load the weeks draw in ink from
 * left to right, hold a beat, then the violet settles in.
 */
export function CheckInGraph({ weeks, start, noun = CHECK_INS, events = NO_EVENTS, "aria-label": label, className }: CheckInGraphProps) {
  const gridRef = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [span, setSpan] = React.useState<[number, number] | null>(null);
  const [hover, setHover] = React.useState<[number, number] | null>(null);
  const anchor = React.useRef<number | null>(null);
  const { begun, settled } = useLoadBeat();
  // The violet settles in slowly once; after that a span recolours at hover speed.
  const settling = useBeat(!settled, caesura.settle.duration * 1000) === "beat";
  const colour = `background-color ${settling ? `${caesura.settle.duration}s` : "var(--duration-fast)"} var(--ease-out)`;
  // The draw: each week fades in a little after the one before it.
  const lag = weeks.length > 1 ? ((chartBeat.drawS / 2) * 1000) / (weeks.length - 1) : 0;

  const totals = weeks.map((w) => w.reduce((a, b) => a + b, 0));
  const year = totals.reduce((a, b) => a + b, 0);
  const perWeek = weeks.length ? year / weeks.length : 0;
  const busiest = Math.max(...weeks.flat(), 1);
  const level = (n: number) => (n === 0 ? 0 : Math.min(4, Math.ceil((n / busiest) * 4)));
  const weekStart = (i: number) => new Date(start.getTime() + i * 7 * 86_400_000);

  const weekAt = (clientX: number) => {
    const box = gridRef.current?.getBoundingClientRect();
    if (!box) return 0;
    return Math.min(weeks.length - 1, Math.max(0, Math.floor(((clientX - box.left) / box.width) * weeks.length)));
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (event.key === "Escape") setSpan(null);
    if (!step) return;
    event.preventDefault();
    const last = weeks.length - 1;
    if (!span) return setSpan([0, 0]);
    if (event.shiftKey) setSpan(order(span[0], Math.max(0, Math.min(last, span[1] + step))));
    else setSpan([Math.max(0, Math.min(last, span[0] + step)), Math.max(0, Math.min(last, span[0] + step))]);
  };

  const sum = span ? totals.slice(span[0], span[1] + 1).reduce((a, b) => a + b, 0) : 0;
  const count = span ? span[1] - span[0] + 1 : 0;
  const pace = count ? sum / count : 0;
  const delta = perWeek ? Math.round(((pace - perWeek) / perWeek) * 100) : 0;

  // A month label over the first week that starts in that month. A week
  // that began in the month before only gets one if it has room.
  const months = weeks
    .flatMap((_, i) => {
      const d = weekStart(i);
      const prev = i ? weekStart(i - 1).getUTCMonth() : -1;
      return d.getUTCMonth() === prev ? [] : [{ i, label: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }) }];
    })
    .filter((m, k, all) => !all[k + 1] || all[k + 1].i - m.i > 2);

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      <div aria-live="polite" className="flex min-h-5 items-baseline justify-between gap-3 text-sm">
        {span ? (
          <span>
            <span className="font-medium tabular-nums">{sum.toLocaleString("en-GB")}</span>{" "}
            <span className="text-muted-foreground">
              {sum === 1 ? noun[0] : noun[1]} · {Math.round(pace)} a week
            </span>{" "}
            <span className={cn("text-xs tabular-nums", delta >= 0 ? "text-success" : "text-destructive")}>
              {delta >= 0 ? "+" : ""}
              {delta}% on the year
            </span>
          </span>
        ) : hover ? (
          <span className="flex min-w-0 items-baseline gap-2 text-muted-foreground">
            <span className="shrink-0">
              <span className="font-medium text-foreground tabular-nums">{weeks[hover[0]]?.[hover[1]] ?? 0}</span> on {DAYS[hover[1]]}{" "}
              {fmt(new Date(weekStart(hover[0]).getTime() + hover[1] * 86_400_000))}
            </span>
            {events
              .filter((e) => e.at === hover[0])
              .map((e) => (
                <span className="flex min-w-0 items-baseline gap-1.5 text-foreground text-xs" key={e.title}>
                  <span aria-hidden className="size-1.5 shrink-0 -translate-y-px rotate-45 rounded-[1px] bg-(--chart-focus)" />
                  <span className="truncate" title={e.title}>
                    {e.title}
                  </span>
                </span>
              ))}
          </span>
        ) : (
          <span className="text-muted-foreground">
            {year.toLocaleString("en-GB")} {noun[1]} this year · drag across weeks to total them
          </span>
        )}
        {span && (
          <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
            {fmt(weekStart(span[0]))} to {fmt(new Date(weekStart(span[1]).getTime() + 6 * 86_400_000))}
          </span>
        )}
      </div>

      <div className="flex gap-1.5">
        <div aria-hidden className="mt-4 grid grid-rows-7 gap-[3px] font-mono text-[9px] text-muted-foreground leading-none">
          {DAYS.map((d, i) => (
            <span className="flex h-full items-center" key={d}>
              {i % 2 === 0 ? d.slice(0, 1) : ""}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div aria-hidden className="relative mb-1 h-3 font-mono text-[9px] text-muted-foreground">
            {months.map((m) => (
              <span className="absolute" key={m.i} style={{ left: `${(m.i / weeks.length) * 100}%` }}>
                {m.label}
              </span>
            ))}
          </div>
          {/* One tab stop: the arrows pick weeks and Shift widens the span. */}
          {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
          <div
            aria-label={`${label}. Arrow keys pick a week, Shift and the arrows widen the span.`}
            className="relative grid touch-none select-none grid-flow-col grid-rows-7 gap-[3px] rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            onDoubleClick={() => setSpan(null)}
            onKeyDown={onKeyDown}
            onLostPointerCapture={() => {
              anchor.current = null;
            }}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              const at = weekAt(event.clientX);
              anchor.current = at;
              setSpan([at, at]);
            }}
            onPointerLeave={() => setHover(null)}
            onPointerMove={(event) => {
              if (anchor.current !== null) setSpan(order(anchor.current, weekAt(event.clientX)));
            }}
            onPointerUp={() => {
              anchor.current = null;
            }}
            ref={gridRef}
            aria-roledescription="activity graph"
            role="application"
            style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
            // role="application" is interactive; the linter does not know it.
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
          >
            {weeks.map((week, w) =>
              week.map((n, d) => {
                const inSpan = settled && (!span || (w >= span[0] && w <= span[1]));
                // The eight days around the hovered one step back; it stays put.
                const near = hover && !(hover[0] === w && hover[1] === d) && Math.abs(hover[0] - w) <= 1 && Math.abs(hover[1] - d) <= 1;
                return (
                  <div
                    className="aspect-square rounded-[2px]"
                    // Cells are positional: week and weekday.
                    // oxlint-disable-next-line react/no-array-index-key
                    key={`${w}-${d}`}
                    onPointerEnter={() => setHover([w, d])}
                    style={{
                      backgroundColor: (inSpan ? VIOLET : INK)[level(n)],
                      opacity: begun || reduce ? 1 : 0,
                      transform: near && !reduce ? "scale(0.72)" : undefined,
                      transition: reduce ? colour : `opacity var(--duration-slow) var(--ease-out) ${Math.round(w * lag)}ms, transform var(--duration-fast) var(--ease-out), ${colour}`,
                    }}
                  />
                );
              }),
            )}
          </div>
          {events.length > 0 && (
            <div aria-hidden className="relative mt-1.5 h-2">
              {events.map((e) => {
                const on = hover?.[0] === e.at || (span !== null && e.at >= span[0] && e.at <= span[1]);
                return (
                  <span
                    className="absolute top-0 size-[7px] rounded-[1.5px] border"
                    key={`${e.at}-${e.title}`}
                    style={{
                      backgroundColor: on ? "var(--chart-focus)" : "var(--background)",
                      borderColor: on ? "var(--chart-focus)" : "var(--muted-foreground)",
                      left: `calc(${((e.at + 0.5) / weeks.length) * 100}% - 3.5px)`,
                      transform: `rotate(45deg) scale(${on ? 1.2 : 1})`,
                      transition: "background-color var(--duration-base) var(--ease-out), border-color var(--duration-base) var(--ease-out), transform var(--duration-base) var(--ease-out)",
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div aria-hidden className="flex items-center justify-end gap-1 text-[10px] text-muted-foreground">
        Less
        {VIOLET.map((c) => (
          <span className="size-2.5 rounded-[2px]" key={c} style={{ backgroundColor: c }} />
        ))}
        More
      </div>
    </div>
  );
}
