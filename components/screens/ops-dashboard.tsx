"use client";

import { curveMonotoneX } from "d3-shape";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowDownRightIcon, ArrowUpRightIcon, CheckIcon, DownloadIcon, MinusIcon, PauseIcon, PlayIcon, RotateCwIcon } from "@/components/base/icons";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { Grid } from "@/components/charts/bklit/grid";
import { Line } from "@/components/charts/bklit/line";
import { LineChart } from "@/components/charts/bklit/line-chart";
import { AreaSparkline } from "@/components/charts/bklit/sparkline";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { caesura } from "@/lib/caesura";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface OpsLocation {
  id: string;
  name: string;
  desks: number;
  /** People inside right now. */
  inside: number;
  roomsBooked: number;
  rooms: number;
  busiestRooms: { name: string; use: number }[];
}

export interface OpsDay {
  date: Date;
  /** Check-ins per location id. */
  checkIns: Record<string, number>;
  /** Room bookings per location id. */
  bookings: Record<string, number>;
}

export interface OpsIssue {
  id: string;
  title: string;
  /** Location id. */
  location: string;
  severity: "high" | "medium" | "low";
  age: string;
  /** Who took it; the screen sets it to `me`, or clears it, through `onIssueTake`. */
  assignee?: string;
  /** Resolved issues stay out of the list and the counts. */
  resolved?: boolean;
}

export type OpsMetric = "occupancy" | "checkIns" | "bookings" | "issues";
export type OpsRange = 7 | 30 | 90;

export interface OpsDashboardProps {
  locations: OpsLocation[];
  /** Oldest first. Twice the longest range, so each range has one before it to compare. */
  days: OpsDay[];
  issues: OpsIssue[];
  /** The signed-in person, for taking issues. */
  me: string;
  /** The location showing, "all" or a location id, to restore after a remount. */
  initialPlace?: string;
  /** The location picker changed: "all" or a location id. */
  onPlaceChange?: (place: string) => void;
  /** The range showing, in days. */
  initialRange?: OpsRange;
  /** The range picker changed. */
  onRangeChange?: (range: OpsRange) => void;
  /** The card that drives the chart. */
  initialMetric?: OpsMetric;
  /** Another card was picked for the chart. */
  onMetricChange?: (metric: OpsMetric) => void;
  /** Whether Compare splits the figures per location. */
  initialCompare?: boolean;
  /** Compare was switched on or off. */
  onCompareChange?: (compare: boolean) => void;
  /** An issue was taken by `me`, or let go (`who` undefined). Store it as the issue's `assignee`. */
  onIssueTake?: (issueId: string, who: string | undefined) => void;
  /** An issue was resolved. Store it as `resolved: true`. */
  onIssueResolve?: (issueId: string) => void;
  /** Undo brought a resolved issue back. Store it as `resolved: false`. */
  onIssueReopen?: (issueId: string) => void;
  className?: string;
}

type Metric = OpsMetric;
type Range = OpsRange;
const RANGES: Range[] = [7, 30, 90];

const STROKES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const FILLS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4"];
const SEVERITY = { high: "bg-destructive", low: "bg-status-gray", medium: "bg-status-amber" } as const;
const HOURS = Array.from({ length: 15 }, (_, i) => 7 + i);
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const pct = (n: number) => `${Math.round(n * 100)}%`;
/** A fill bar's place for a share 0..1: the full-width fill slides in by transform, clipped by its rounded track. */
const fillX = (share: number) => `${(Math.min(1, Math.max(0, share)) - 1) * 100}%`;
const workdays = (list: OpsDay[]) => list.filter((d) => d.date.getDay() !== 0 && d.date.getDay() !== 6);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** How full a weekday hour usually is, 0 to 1: a morning and an afternoon peak, quiet weekends. */
function busy(weekday: number, hour: number, level: number) {
  const weekend = weekday >= 5;
  const curve = Math.exp(-((hour - 11) ** 2) / 6) * 0.9 + Math.exp(-((hour - 15) ** 2) / 5) * 0.8 + (hour > 18 ? 0.05 : 0.1);
  return Math.min(1, curve * level * (weekend ? 0.25 : 1) * (weekday === 4 ? 0.8 : 1));
}

/**
 * The operations view across locations: pick a place and a range, and every
 * card compares with the range before. Cards pick the chart's metric and
 * Compare splits it per location. A live panel ticks with who is inside, a
 * heatmap shows the busy hours, and issues can be taken or resolved.
 */
export function OpsDashboard({
  locations,
  days,
  issues: initialIssues,
  me,
  initialPlace,
  onPlaceChange,
  initialRange,
  onRangeChange,
  initialMetric,
  onMetricChange,
  initialCompare,
  onCompareChange,
  onIssueTake,
  onIssueResolve,
  onIssueReopen,
  className,
}: OpsDashboardProps) {
  const reduce = useReducedMotion();
  const [place, setPlace] = React.useState(() => (initialPlace && locations.some((l) => l.id === initialPlace) ? initialPlace : "all"));
  const [range, setRange] = React.useState<Range>(() => (initialRange && RANGES.includes(initialRange) ? initialRange : 30));
  const [metric, setMetric] = React.useState<Metric>(initialMetric ?? "checkIns");
  const [compare, setCompare] = React.useState(initialCompare ?? false);
  const [live, setLive] = React.useState(true);
  const [inside, setInside] = React.useState(() => Object.fromEntries(locations.map((l) => [l.id, l.inside])) as Record<string, number>);
  const [issues, setIssues] = React.useState(initialIssues);
  const [updated, setUpdated] = React.useState(0);
  const [refreshing, setRefreshing] = React.useState(false);
  const [cell, setCell] = React.useState<{ d: number; h: number } | null>(null);
  const [notice, setNotice] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);

  const pickPlace = (next: string) => {
    if (next === place) return;
    setPlace(next);
    onPlaceChange?.(next);
  };
  const pickRange = (next: Range) => {
    if (next === range) return;
    setRange(next);
    onRangeChange?.(next);
  };
  const pickMetric = (next: Metric) => {
    if (next === metric) return;
    setMetric(next);
    onMetricChange?.(next);
  };
  const switchCompare = (next: boolean) => {
    setCompare(next);
    onCompareChange?.(next);
  };

  const picked = place === "all" ? locations : locations.filter((l) => l.id === place);
  const split = compare && place === "all";
  const desks = picked.reduce((n, l) => n + l.desks, 0);

  // People inside drift a little every few seconds while live.
  React.useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      setInside((now) => Object.fromEntries(Object.entries(now).map(([k, v], i) => [k, Math.max(0, v + Math.round(Math.sin(Date.now() / 3000 + i * 2) * 3))])));
      setUpdated(0);
    }, 3500);
    return () => clearInterval(id);
  }, [live]);

  // "Updated Ns ago" counts up between refreshes.
  React.useEffect(() => {
    const id = setInterval(() => setUpdated((u) => u + 1), 1000);
    return () => clearInterval(id);
  }, []);

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), notice.undo ? 6000 : 4000);
    return () => clearTimeout(id);
  }, [notice]);

  React.useEffect(() => {
    if (!refreshing) return;
    const id = setTimeout(() => {
      setRefreshing(false);
      setUpdated(0);
    }, 700);
    return () => clearTimeout(id);
  }, [refreshing]);

  const say = (text: string, undo?: () => void) => setNotice((n) => ({ id: (n?.id ?? 0) + 1, text, undo }));

  /* ----- numbers for the range and the one before it ----- */
  const now = days.slice(-range);
  const before = days.slice(-range * 2, -range);
  const total = (d: OpsDay, key: "checkIns" | "bookings", ids = picked.map((l) => l.id)) => ids.reduce((n, id) => n + (d[key][id] ?? 0), 0);
  const capOf = (ids: string[]) => locations.filter((l) => ids.includes(l.id)).reduce((n, l) => n + l.desks, 0);
  const occ = (list: OpsDay[], ids = picked.map((l) => l.id)) => avg(workdays(list).map((d) => total(d, "checkIns", ids) / capOf(ids)));
  const open = issues.filter((i) => !i.resolved);
  const openIssues = open.filter((i) => picked.some((l) => l.id === i.location));

  const cards: { id: Metric; name: string; value: string; delta?: number; goodWhenDown?: boolean; spark?: number[]; per: (l: OpsLocation) => number; perLabel: (v: number) => string; perMax?: (l: OpsLocation) => number }[] = [
    {
      delta: occ(now) - occ(before),
      id: "occupancy",
      name: "Occupancy on workdays",
      per: (l) => occ(now, [l.id]),
      perLabel: pct,
      perMax: () => 1,
      spark: now.map((d) => total(d, "checkIns") / desks),
      value: pct(occ(now)),
    },
    {
      delta: avg(now.map((d) => total(d, "checkIns"))) / Math.max(1, avg(before.map((d) => total(d, "checkIns")))) - 1,
      id: "checkIns",
      name: "Check-ins a day",
      per: (l) => Math.round(avg(now.map((d) => d.checkIns[l.id] ?? 0))),
      perLabel: (v) => String(v),
      spark: now.map((d) => total(d, "checkIns")),
      value: String(Math.round(avg(now.map((d) => total(d, "checkIns"))))),
    },
    {
      delta: avg(now.map((d) => total(d, "bookings"))) / Math.max(1, avg(before.map((d) => total(d, "bookings")))) - 1,
      id: "bookings",
      name: "Room bookings a day",
      per: (l) => Math.round(avg(now.map((d) => d.bookings[l.id] ?? 0))),
      perLabel: (v) => String(v),
      spark: now.map((d) => total(d, "bookings")),
      value: String(Math.round(avg(now.map((d) => total(d, "bookings"))))),
    },
    {
      goodWhenDown: true,
      id: "issues",
      name: "Open issues",
      per: (l) => open.filter((i) => i.location === l.id).length,
      perLabel: (v) => String(v),
      value: String(openIssues.length),
    },
  ];

  const chartMetric: Exclude<Metric, "issues"> = metric === "issues" ? "checkIns" : metric;
  // One point a day at every range. Weekly averages of the working days
  // flattened ninety days: the weekend dip that gives the line its shape
  // was averaged away, and against a zero-based axis what was left (a few
  // percent of drift) sat as a flat line near the top.
  const series = now.map((d) => {
    const row: Record<string, number | Date> = { date: d.date };
    const value = (ids: string[]) => Math.round(chartMetric === "occupancy" ? (total(d, "checkIns", ids) / capOf(ids)) * 100 : total(d, chartMetric, ids));
    row.total = value(picked.map((l) => l.id));
    for (const l of locations) row[l.id] = value([l.id]);
    return row;
  });

  const exportCsv = () => {
    const header = ["date", ...(split ? locations.map((l) => l.name) : ["total"])];
    const rows = series.map((r) => [(r.date as Date).toISOString().slice(0, 10), ...(split ? locations.map((l) => r[l.id]) : [r.total])].join(","));
    const url = URL.createObjectURL(new Blob([[header.join(","), ...rows].join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `meridian-${chartMetric}-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    say(`Exported ${series.length} days`);
  };

  const patchIssue = (id: string, change: Partial<OpsIssue>) => setIssues((list) => list.map((i) => (i.id === id ? { ...i, ...change } : i)));
  const take = (issue: OpsIssue) => {
    const who = issue.assignee === me ? undefined : me;
    patchIssue(issue.id, { assignee: who });
    onIssueTake?.(issue.id, who);
  };
  const resolve = (id: string) => {
    patchIssue(id, { resolved: true });
    onIssueResolve?.(id);
    say(`${id} resolved`, () => {
      patchIssue(id, { resolved: false });
      onIssueReopen?.(id);
    });
  };

  const level = avg(picked.map((l) => occ(now, [l.id]))) * 1.15;
  const totalInside = picked.reduce((n, l) => n + (inside[l.id] ?? 0), 0);

  return (
    <div className={cn("relative flex h-[44rem] flex-col gap-4 overflow-y-auto rounded-2xl border bg-background p-5", className)}>
      {/* Controls */}
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto font-semibold text-lg tracking-tight">Operations</h1>
        <SegmentedControl aria-label="Location" onValueChange={(v) => v && pickPlace(v as string)} value={place}>
          <SegmentedControlItem size="sm" value="all">
            All
          </SegmentedControlItem>
          {locations.map((l) => (
            <SegmentedControlItem key={l.id} size="sm" value={l.id}>
              {l.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <SegmentedControl aria-label="Range" onValueChange={(v) => v && pickRange(Number(v) as Range)} value={String(range)}>
          {RANGES.map((r) => (
            <SegmentedControlItem key={r} size="sm" value={String(r)}>
              {r}d
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <label className={cn("flex items-center gap-2 text-sm transition-opacity", place !== "all" && "opacity-40")} htmlFor="ops-compare">
          <Switch checked={compare} disabled={place !== "all"} id="ops-compare" onCheckedChange={switchCompare} />
          Compare
        </label>
        <span className="ml-1 hidden text-muted-foreground text-xs tabular-nums sm:inline">{updated < 5 ? "Updated just now" : `Updated ${updated}s ago`}</span>
        <Button aria-label="Refresh" onClick={() => setRefreshing(true)} size="icon-sm" variant="ghost">
          <RotateCwIcon className={cn("size-3.5", refreshing && "animate-spin")} variant="stroke" />
        </Button>
        <Button className="gap-1.5" onClick={exportCsv} size="sm" variant="outline">
          <DownloadIcon className="size-3.5" /> CSV
        </Button>
      </header>

      {/* Cards that pick the chart */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((k) => {
          const on = metric === k.id || (metric === "issues" && k.id === "issues");
          const up = (k.delta ?? 0) > 0.005;
          const down = (k.delta ?? 0) < -0.005;
          const good = k.goodWhenDown ? down : up;
          return (
            <button
              aria-pressed={on}
              className={cn(
                "group flex min-h-32 flex-col gap-2 rounded-xl border bg-card p-4 text-left outline-none transition-[border-color,box-shadow,transform] duration-(--duration-fast) focus-visible:border-primary/60 focus-visible:ring-2 focus-visible:ring-ring/25 active:scale-[0.99]",
                on ? "border-primary/50 shadow-sm ring-1 ring-primary/30" : "hover:border-border-strong",
              )}
              key={k.id}
              onClick={() => pickMetric(k.id)}
              type="button"
            >
              <span className="flex items-center gap-2">
                <span className="text-muted-foreground text-xs">{k.name}</span>
                {k.delta !== undefined && (
                  <span
                    className={cn(
                      "ml-auto flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium text-2xs tabular-nums",
                      !up && !down ? "bg-muted text-muted-foreground" : good ? "bg-success/12 text-success" : "bg-destructive/12 text-destructive-foreground",
                    )}
                    title={`Against the ${range} days before`}
                  >
                    {up ? <ArrowUpRightIcon className="size-2.5" variant="stroke" /> : down ? <ArrowDownRightIcon className="size-2.5" variant="stroke" /> : <MinusIcon className="size-2.5" variant="stroke" />}
                    {k.id === "occupancy" ? `${Math.abs(Math.round((k.delta ?? 0) * 100))} pts` : `${Math.abs(Math.round((k.delta ?? 0) * 100))}%`}
                  </span>
                )}
              </span>
              <ContentSwap className="mt-auto flex flex-col gap-1.5" id={split ? "split" : `${place}-${range}`}>
                {split ? (
                  <ul className="flex flex-col gap-1.5">
                    {locations.map((l, i) => {
                      const top = Math.max(...locations.map((x) => (k.perMax ? k.perMax(x) : k.per(x))), 1);
                      const v = k.per(l);
                      return (
                        <li className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2 text-xs" key={l.id}>
                          <span className="truncate text-muted-foreground">{l.name}</span>
                          <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                            <motion.span animate={{ x: fillX(v / top) }} className={cn("block h-full rounded-full", FILLS[i])} initial={reduce ? false : { x: "-100%" }} transition={reduce ? { duration: 0 } : caesura.settle} />
                          </span>
                          <span className="text-right font-mono tabular-nums">{k.perLabel(v)}</span>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <span className="flex items-end gap-3">
                    <span className="font-semibold text-3xl tabular-nums tracking-tight">{k.value}</span>
                    {k.spark && (
                      <span className="ml-auto h-9 w-24 opacity-80 transition-opacity group-hover:opacity-100">
                        <AreaSparkline color={STROKES[0]} crosshair="cut" data={k.spark.map((v) => ({ v }))} dataKey="v" enter="beat" height={36} key={`${place}-${range}`} width={96} />
                      </span>
                    )}
                    {k.id === "issues" && (
                      <span className="mb-1.5 ml-auto flex gap-1">
                        {(["high", "medium", "low"] as const).map((s) => {
                          const n = openIssues.filter((i) => i.severity === s).length;
                          return n ? (
                            <span className="flex items-center gap-1 text-muted-foreground text-xs" key={s}>
                              <span className={cn("size-1.5 rounded-full", SEVERITY[s])} />
                              {n}
                            </span>
                          ) : null;
                        })}
                      </span>
                    )}
                  </span>
                )}
              </ContentSwap>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_18rem]">
        {/* Main chart */}
        <section className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
          <header className="flex flex-wrap items-center gap-2">
            <h2 className="font-medium text-sm">
              {chartMetric === "occupancy" ? "Occupancy, %" : chartMetric === "bookings" ? "Room bookings" : "Check-ins"}, last {range} days
            </h2>
            {split && (
              <ul className="ml-auto flex gap-3 text-muted-foreground text-xs">
                {locations.map((l, i) => (
                  <li className="flex items-center gap-1.5" key={l.id}>
                    <span className={cn("size-2 rounded-full", FILLS[i])} />
                    {l.name}
                  </li>
                ))}
              </ul>
            )}
          </header>
          <ContentSwap id={`${chartMetric}-${split}-${place}-${range}`}>
            <LineChart aspectRatio="3 / 1" data={series}>
              <Grid horizontal />
              {split ? (
                locations.map((l, i) => <Line curve={curveMonotoneX} dataKey={l.id} key={l.id} stroke={STROKES[i]} />)
              ) : (
                <Line curve={curveMonotoneX} dataKey="total" stroke={STROKES[place === "all" ? 0 : locations.findIndex((l) => l.id === place)]} />
              )}
              <XAxis />
              <ChartTooltip />
            </LineChart>
          </ContentSwap>
        </section>

        {/* Live */}
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <header className="flex items-center gap-2">
            <span className="relative flex size-2">
              {live && !reduce && <span className="absolute inset-0 animate-ping rounded-full bg-success/60" />}
              <span className={cn("relative size-2 rounded-full", live ? "bg-success" : "bg-status-gray")} />
            </span>
            <h2 className="font-medium text-sm">Inside right now</h2>
            <Button aria-label={live ? "Pause live updates" : "Resume live updates"} className="ml-auto" onClick={() => setLive((l) => !l)} size="icon-xs" variant="ghost">
              {live ? <PauseIcon className="size-3" /> : <PlayIcon className="size-3" />}
            </Button>
          </header>
          <p className="font-semibold text-3xl tabular-nums tracking-tight">
            {totalInside}
            <span className="ml-1 font-normal text-base text-muted-foreground">/ {desks} desks</span>
          </p>
          <ul className="flex flex-col gap-3">
            {picked.map((l) => {
              const n = inside[l.id] ?? 0;
              const full = n / l.desks;
              return (
                <li className="flex flex-col gap-1" key={l.id}>
                  <span className="flex items-baseline justify-between text-xs">
                    <span>{l.name}</span>
                    <span className="font-mono tabular-nums">
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.span animate={{ opacity: 1, y: 0 }} className="inline-block" exit={{ opacity: 0, y: -6 }} initial={reduce ? false : { opacity: 0, y: 6 }} key={n} transition={{ duration: duration.fast, ease: ease.out }}>
                          {n}
                        </motion.span>
                      </AnimatePresence>
                      <span className="text-muted-foreground"> · {pct(full)}</span>
                    </span>
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <motion.span animate={{ x: fillX(full) }} className={cn("block h-full rounded-full", full > 0.9 ? "bg-status-amber" : "bg-primary")} initial={false} transition={reduce ? { duration: 0 } : caesura.settle} />
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {l.roomsBooked} of {l.rooms} rooms booked
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_1fr_18rem]">
        {/* Heatmap */}
        <section className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 lg:col-span-2 xl:col-span-1">
          <header className="flex items-center justify-between gap-2">
            <h2 className="font-medium text-sm">When it's busy</h2>
            <span className="truncate text-muted-foreground text-xs tabular-nums">{cell ? `${WEEKDAYS[cell.d]} ${cell.h}:00 · about ${pct(busy(cell.d, cell.h, level))} full` : "Hover an hour"}</span>
          </header>
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- hover only shows a readout; the numbers are in each cell's label */}
          <div className="grid grid-cols-[2rem_repeat(15,minmax(0,1fr))] gap-0.5" onMouseLeave={() => setCell(null)}>
            <span />
            {HOURS.map((h) => (
              <span className="text-center text-2xs text-muted-foreground tabular-nums" key={h}>
                {h % 3 === 1 ? h : ""}
              </span>
            ))}
            {WEEKDAYS.map((w, d) => (
              <React.Fragment key={w}>
                <span className="text-2xs text-muted-foreground leading-4">{w}</span>
                {HOURS.map((h) => {
                  const v = busy(d, h, level);
                  return (
                    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hover only fills the readout; each cell's label carries the number
                    <span
                      aria-label={`${w} ${h}:00, ${pct(v)} full`}
                      className={cn("h-4 rounded-[3px] bg-primary transition-[outline-color] duration-(--duration-fast)", cell?.d === d && cell.h === h ? "outline outline-2 outline-foreground/60" : "outline-transparent")}
                      key={h}
                      onMouseEnter={() => setCell({ d, h })}
                      role="img"
                      style={{ opacity: 0.08 + v * 0.92 }}
                    />
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </section>

        {/* Busiest rooms */}
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <h2 className="font-medium text-sm">Busiest rooms this week</h2>
          <ul className="flex flex-col gap-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {picked
                .flatMap((l) => l.busiestRooms.map((r) => ({ ...r, at: l.name, i: locations.indexOf(l) })))
                .toSorted((a, b) => b.use - a.use)
                .slice(0, 5)
                .map((r) => (
                  <motion.li animate={{ opacity: 1 }} className="flex flex-col gap-1" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key={`${r.at}-${r.name}`} layout={!reduce} transition={spring.snappy}>
                    <span className="flex items-baseline justify-between text-xs">
                      <span className="truncate">
                        {r.name} <span className="text-muted-foreground">· {r.at}</span>
                      </span>
                      <span className="font-mono tabular-nums">{pct(r.use)}</span>
                    </span>
                    <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <motion.span animate={{ x: fillX(r.use) }} className={cn("block h-full rounded-full", FILLS[r.i])} initial={reduce ? false : { x: "-100%" }} transition={reduce ? { duration: 0 } : caesura.settle} />
                    </span>
                  </motion.li>
                ))}
            </AnimatePresence>
          </ul>
        </section>

        {/* Issues */}
        <section className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <h2 className="flex items-center justify-between font-medium text-sm">
            Open issues <span className="font-normal text-muted-foreground text-xs tabular-nums">{openIssues.length}</span>
          </h2>
          <ul className="-mx-1 flex flex-col">
            <AnimatePresence initial={false}>
              {openIssues.map((i) => (
                <motion.li animate={{ height: "auto", opacity: 1 }} className="group overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }} key={i.id} transition={spring.snappy}>
                  <div className="flex items-center gap-2 rounded-md px-1 py-1.5 hover:bg-accent/40">
                    <span className={cn("size-1.5 shrink-0 rounded-full", SEVERITY[i.severity])} title={`${i.severity} priority`} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs">{i.title}</span>
                      <span className="block truncate text-2xs text-muted-foreground">
                        {i.id} · {locations.find((l) => l.id === i.location)?.name} · {i.age}
                      </span>
                    </span>
                    {i.assignee ? (
                      <button
                        aria-label={i.assignee === me ? `Let go of ${i.id}` : `Take ${i.id} from ${i.assignee}`}
                        className="focus-ring shrink-0 rounded-full"
                        onClick={() => take(i)}
                        title={i.assignee === me ? `${i.assignee}, click to let go` : `${i.assignee}, click to take`}
                        type="button"
                      >
                        <GradientAvatar name={i.assignee} size="xs" />
                      </button>
                    ) : (
                      <Button className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => take(i)} size="xs" variant="ghost">
                        Take
                      </Button>
                    )}
                    <Button aria-label={`Resolve ${i.id}`} className="shrink-0" onClick={() => resolve(i.id)} size="icon-xs" title="Resolve" variant="ghost">
                      <CheckIcon className="size-3" variant="stroke" />
                    </Button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
            {openIssues.length === 0 && (
              <li className="flex flex-col items-center gap-1 py-6 text-center text-muted-foreground text-xs">
                <CheckIcon className="size-4 text-success" variant="stroke" />
                Nothing open here
              </li>
            )}
          </ul>
        </section>
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="sticky bottom-0 z-30 flex items-center gap-3 self-center rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
            exit={{ opacity: 0, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={notice.id}
            role="status"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            {notice.text}
            {notice.undo && (
              <button
                className="focus-ring rounded-sm font-medium text-primary hover:underline"
                onClick={() => {
                  notice.undo?.();
                  setNotice(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
