"use client";

import { curveMonotoneX } from "d3-shape";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { NumberTicker } from "@/components/base/number-ticker";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { Grid } from "@/components/charts/bklit/grid";
import { Line } from "@/components/charts/bklit/line";
import { LineChart } from "@/components/charts/bklit/line-chart";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface OpsLocation {
  id: string;
  name: string;
  /** 0 to 1. */
  occupancy: number;
  checkIns: number;
  roomsBooked: number;
  rooms: number;
  openIssues: number;
  busiestRooms: { name: string; use: number }[];
}

export interface OpsDay {
  date: Date;
  /** Check-ins per location id. */
  [location: string]: number | Date;
}

export interface OpsDashboardProps {
  locations: OpsLocation[];
  days: OpsDay[];
  className?: string;
}

const STROKES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const FILLS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4"];

/**
 * The operations view across locations. Pick one location or all of them;
 * the numbers count to their new values. Turn on Compare and every figure
 * splits into one bar per location, with one line each on the chart.
 */
export function OpsDashboard({ locations, days, className }: OpsDashboardProps) {
  const [place, setPlace] = React.useState("all");
  const [compare, setCompare] = React.useState(false);
  const reduce = useReducedMotion();
  const picked = place === "all" ? locations : locations.filter((l) => l.id === place);
  const sum = (fn: (l: OpsLocation) => number) => picked.reduce((n, l) => n + fn(l), 0);
  const split = compare && place === "all";

  const kpis: { name: string; value: number; of?: (l: OpsLocation) => number; per: (l: OpsLocation) => number; format?: Intl.NumberFormatOptions; max?: (l: OpsLocation) => number }[] = [
    { format: { maximumFractionDigits: 0, style: "percent" }, max: () => 1, name: "Occupancy", per: (l) => l.occupancy, value: sum((l) => l.occupancy) / picked.length },
    { name: "Check-ins today", per: (l) => l.checkIns, value: sum((l) => l.checkIns) },
    { max: (l) => l.rooms, name: "Rooms booked", per: (l) => l.roomsBooked, value: sum((l) => l.roomsBooked) },
    { name: "Open issues", per: (l) => l.openIssues, value: sum((l) => l.openIssues) },
  ];

  const series = days.map((d) => {
    const row: Record<string, number | Date> = { date: d.date, total: picked.reduce((n, l) => n + (d[l.id] as number), 0) };
    for (const l of locations) row[l.id] = d[l.id] as number;
    return row;
  });

  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl border bg-background p-5", className)}>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="font-semibold text-lg tracking-tight">Operations</h1>
        <SegmentedControl aria-label="Location" className="ml-auto" onValueChange={(v) => v && setPlace(v as string)} value={place}>
          <SegmentedControlItem size="sm" value="all">
            All
          </SegmentedControlItem>
          {locations.map((l) => (
            <SegmentedControlItem key={l.id} size="sm" value={l.id}>
              {l.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the switch is inside the label */}
        <label className={cn("flex items-center gap-2 text-sm transition-opacity", place !== "all" && "opacity-40")}>
          <Switch checked={compare} disabled={place !== "all"} onCheckedChange={setCompare} />
          Compare
        </label>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <section className="flex min-h-28 flex-col gap-2 rounded-xl border bg-card p-4" key={k.name}>
            <h2 className="text-muted-foreground text-xs">{k.name}</h2>
            <AnimatePresence initial={false} mode="popLayout">
              {split ? (
                <motion.ul animate={{ opacity: 1 }} className="flex flex-1 flex-col justify-end gap-1.5" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key="split">
                  {locations.map((l, i) => {
                    const top = Math.max(...locations.map((x) => (k.max ? k.max(x) : k.per(x))));
                    const v = k.per(l);
                    return (
                      <li className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-xs" key={l.id}>
                        <span className="truncate text-muted-foreground">{l.name}</span>
                        <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <motion.span animate={{ width: `${(v / (k.max ? k.max(l) : top)) * 100}%` }} className={cn("block h-full rounded-full", FILLS[i])} initial={reduce ? false : { width: 0 }} transition={spring.smooth} />
                        </span>
                        <span className="text-right font-mono tabular-nums">{k.format?.style === "percent" ? `${Math.round(v * 100)}%` : v}</span>
                      </li>
                    );
                  })}
                </motion.ul>
              ) : (
                <motion.div animate={{ opacity: 1 }} className="mt-auto font-semibold text-3xl tabular-nums tracking-tight" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key="one">
                  <NumberTicker options={k.format} value={k.value} />
                  {k.max && !k.format && <span className="ml-1 font-normal text-base text-muted-foreground">/ {sum(k.max)}</span>}
                </motion.div>
              )}
            </AnimatePresence>
          </section>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_18rem]">
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <header className="flex items-center justify-between">
            <h2 className="font-medium text-sm">Check-ins, last 30 days</h2>
            {split && (
              <ul className="flex gap-3 text-muted-foreground text-xs">
                {locations.map((l, i) => (
                  <li className="flex items-center gap-1.5" key={l.id}>
                    <span className={cn("size-2 rounded-full", FILLS[i])} />
                    {l.name}
                  </li>
                ))}
              </ul>
            )}
          </header>
          <LineChart data={series} key={split ? "split" : place}>
            <Grid horizontal />
            {split ? (
              locations.map((l, i) => <Line curve={curveMonotoneX} dataKey={l.id} key={l.id} stroke={STROKES[i]} />)
            ) : (
              <Line curve={curveMonotoneX} dataKey="total" stroke={STROKES[place === "all" ? 0 : locations.findIndex((l) => l.id === place)]} />
            )}
            <XAxis />
            <ChartTooltip />
          </LineChart>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <h2 className="font-medium text-sm">Busiest rooms this week</h2>
          <ul className="flex flex-col gap-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {picked
                .flatMap((l) => l.busiestRooms.map((r) => ({ ...r, at: l.name, i: locations.indexOf(l) })))
                .toSorted((a, b) => b.use - a.use)
                .slice(0, 6)
                .map((r) => (
                  <motion.li animate={{ opacity: 1 }} className="flex flex-col gap-1" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key={`${r.at}-${r.name}`} layout={!reduce} transition={spring.snappy}>
                    <span className="flex items-baseline justify-between text-xs">
                      <span>
                        {r.name} <span className="text-muted-foreground">· {r.at}</span>
                      </span>
                      <span className="font-mono tabular-nums">{Math.round(r.use * 100)}%</span>
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.span animate={{ width: `${r.use * 100}%` }} className={cn("block h-full rounded-full", FILLS[r.i])} initial={reduce ? false : { width: 0 }} transition={spring.smooth} />
                    </span>
                  </motion.li>
                ))}
            </AnimatePresence>
          </ul>
        </section>
      </div>
    </div>
  );
}
