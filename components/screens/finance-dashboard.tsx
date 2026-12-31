"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowDownRightIcon, ArrowUpRightIcon, ChevronLeftIcon, ChevronRightIcon, DownloadIcon, RotateCcwIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Slider, SliderValue } from "@/components/base/slider";
import { BridgeChart } from "@/components/charts/bridge-chart";
import { Grid } from "@/components/charts/bklit/grid";
import { Line } from "@/components/charts/bklit/line";
import { LineChart } from "@/components/charts/bklit/line-chart";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Movement = "new" | "expansion" | "contraction" | "churn";

export interface FinanceMonth {
  name: string;
  /** Monthly recurring revenue at the start of the month. */
  start: number;
  moves: Record<Movement, { member: string; amount: number; note: string }[]>;
  cash: number;
  /** Money out a month, before revenue. */
  burn: number;
  /** Paying members at the end of the month. */
  members: number;
}

export interface FinancePayer {
  member: string;
  mrr: number;
  plan: string;
  location: string;
}

export interface FinanceDashboardProps {
  months: FinanceMonth[];
  /** The biggest payers now, largest first. */
  payers: FinancePayer[];
  currency: string;
  className?: string;
}

type Sort = "amount" | "name";

const MOVES: { id: Movement; name: string; sign: 1 | -1 }[] = [
  { id: "new", name: "New", sign: 1 },
  { id: "expansion", name: "Expansion", sign: 1 },
  { id: "contraction", name: "Contraction", sign: -1 },
  { id: "churn", name: "Churn", sign: -1 },
];

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DEFAULTS = { churn: 0.012, growth: 7000 };

/**
 * Where recurring revenue moved, month by month: a bridge from start to end
 * with the members behind each step, retention and average revenue with
 * their change, the biggest payers and how much rests on them, and a
 * forecast you shape with two sliders that redraws revenue and runway.
 */
export function FinanceDashboard({ months, payers, currency, className }: FinanceDashboardProps) {
  const reduce = useReducedMotion();
  const [at, setAt] = React.useState(months.length - 1);
  const [open, setOpen] = React.useState<Movement | null>("new");
  const [sort, setSort] = React.useState<Sort>("amount");
  const [growth, setGrowth] = React.useState(DEFAULTS.growth);
  const [churn, setChurn] = React.useState(DEFAULTS.churn);
  const [hovered, setHovered] = React.useState<string | null>(null);
  const month = months[at];
  if (!month) return null;

  const money: Intl.NumberFormatOptions = { currency, maximumFractionDigits: 0, style: "currency" };
  const fmt = new Intl.NumberFormat("en-IE", money);
  const short = new Intl.NumberFormat("en-IE", { ...money, compactDisplay: "short", notation: "compact" });

  const totalOf = (m: FinanceMonth, id: Movement) => m.moves[id].reduce((n, x) => n + x.amount, 0);
  const endOf = (m: FinanceMonth) => m.start + MOVES.reduce((n, x) => n + x.sign * totalOf(m, x.id), 0);
  const nrrOf = (m: FinanceMonth) => (m.start + totalOf(m, "expansion") - totalOf(m, "contraction") - totalOf(m, "churn")) / m.start;
  const prev = months[at - 1];
  const end = endOf(month);
  const net = end - month.start;
  const arpa = end / month.members;

  const kpis: { name: string; value: string; delta?: number; deltaLabel?: string; hint: string }[] = [
    { delta: net / month.start, hint: `${net >= 0 ? "+" : "−"}${fmt.format(Math.abs(net))} this month`, name: "Recurring revenue", value: fmt.format(end) },
    { hint: "Recurring revenue × 12", name: "A year at this pace", value: short.format(end * 12) },
    {
      delta: prev ? nrrOf(month) - nrrOf(prev) : undefined,
      deltaLabel: prev ? `${Math.abs(Math.round((nrrOf(month) - nrrOf(prev)) * 1000) / 10)} pts` : undefined,
      hint: "Kept from members who were here",
      name: "Net retention",
      value: `${(nrrOf(month) * 100).toFixed(1)}%`,
    },
    { delta: prev ? arpa / (endOf(prev) / prev.members) - 1 : undefined, hint: `${month.members} paying members`, name: "Average per member", value: fmt.format(arpa) },
  ];

  /* ----- forecast: twelve months from the last real one ----- */
  const last = months.at(-1) ?? month;
  const lastEnd = endOf(last);
  const history = months.map((m, i) => ({ date: new Date(2026, 9 + i, 1), value: endOf(m) }));
  const ahead: { date: Date; value: number; cash: number }[] = [];
  let mrr = lastEnd;
  let cash = last.cash;
  let runway: number | null = null;
  for (let k = 1; k <= 24; k++) {
    mrr = mrr * (1 - churn) + growth;
    // Money out is fixed; revenue above today's level shortens the burn.
    cash -= last.burn - (mrr - lastEnd);
    if (cash < 0 && runway === null) runway = k;
    if (k <= 12) ahead.push({ cash, date: new Date(2026, 12 + k - 1, 1), value: Math.round(mrr) });
  }
  const forecast = [...history, ...ahead].map((p) => ({ date: p.date, revenue: p.value }));
  const profitable = last.burn - (ahead.at(-1)?.value ?? lastEnd) + lastEnd <= 0;

  const people = [...month.moves[open ?? "new"]].toSorted((a, b) => (sort === "amount" ? b.amount - a.amount : a.member.localeCompare(b.member)));
  const payerTotal = payers.reduce((n, p) => n + p.mrr, 0);
  const topShare = payerTotal / end;

  const exportCsv = () => {
    const lines = ["month,start,new,expansion,contraction,churn,end", ...months.map((m) => [m.name, m.start, ...MOVES.map((x) => totalOf(m, x.id)), endOf(m)].join(","))];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "meridian-revenue.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- ← → step through months
    <div
      className={cn("flex h-[44rem] flex-col gap-4 overflow-y-auto rounded-2xl border bg-background p-5", className)}
      onKeyDown={(event) => {
        if (event.target instanceof HTMLInputElement || event.target instanceof HTMLElement && event.target.getAttribute("role") === "slider") return;
        if (event.key === "ArrowLeft") setAt((i) => Math.max(0, i - 1));
        else if (event.key === "ArrowRight") setAt((i) => Math.min(months.length - 1, i + 1));
      }}
    >
      <header className="flex flex-wrap items-center gap-2">
        <h1 className="mr-auto font-semibold text-lg tracking-tight">Revenue</h1>
        <div className="flex items-center gap-1">
          <Button aria-label="Previous month" disabled={at === 0} onClick={() => setAt(at - 1)} size="icon-sm" variant="ghost">
            <ChevronLeftIcon variant="stroke" />
          </Button>
          <SegmentedControl aria-label="Month" onValueChange={(v) => v && setAt(Number(v))} value={String(at)}>
            {months.map((m, i) => (
              <SegmentedControlItem key={m.name} size="sm" value={String(i)}>
                {m.name.slice(0, 3)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <Button aria-label="Next month" disabled={at === months.length - 1} onClick={() => setAt(at + 1)} size="icon-sm" variant="ghost">
            <ChevronRightIcon variant="stroke" />
          </Button>
          <span className="ml-1 hidden items-center gap-1 text-muted-foreground text-xs md:flex">
            <Kbd>←</Kbd>
            <Kbd>→</Kbd>
          </span>
        </div>
        <Button className="gap-1.5" onClick={exportCsv} size="sm" variant="outline">
          <DownloadIcon className="size-3.5" /> CSV
        </Button>
      </header>

      {/* Figures */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const up = (k.delta ?? 0) > 0.0005;
          const down = (k.delta ?? 0) < -0.0005;
          return (
            <section className="flex flex-col gap-1 rounded-xl border bg-card p-4" key={k.name}>
              <h2 className="flex items-center gap-2 text-muted-foreground text-xs">
                {k.name}
                {k.delta !== undefined && (
                  <span className={cn("ml-auto flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-medium text-2xs tabular-nums", up ? "bg-success/12 text-success" : down ? "bg-destructive/12 text-destructive-foreground" : "bg-muted")}>
                    {up ? <ArrowUpRightIcon className="size-2.5" variant="stroke" /> : down ? <ArrowDownRightIcon className="size-2.5" variant="stroke" /> : null}
                    {k.deltaLabel ?? `${Math.abs(Math.round((k.delta ?? 0) * 1000) / 10)}%`}
                  </span>
                )}
              </h2>
              <ContentSwap className="font-semibold text-2xl tabular-nums tracking-tight" id={`${k.name}-${at}`}>
                {k.value}
              </ContentSwap>
              <p className="text-muted-foreground text-xs tabular-nums">{k.hint}</p>
            </section>
          );
        })}
      </div>

      {/* Bridge and the members behind a step */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_19rem]">
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <h2 className="font-medium text-sm">Where it moved in {month.name}</h2>
          <BridgeChart
            endLabel="End"
            format={(v) => fmt.format(v)}
            onSelect={setOpen}
            selected={open}
            start={{ label: "Start", value: month.start }}
            steps={MOVES.map((m) => ({ id: m.id, label: m.name, value: m.sign * totalOf(month, m.id) }))}
          />
        </section>

        <section aria-live="polite" className="flex min-h-0 flex-col gap-2 rounded-xl border bg-card p-4">
          {open ? (
            <>
              <header className="flex items-center gap-2">
                <h2 className="font-medium text-sm">{MOVES.find((m) => m.id === open)?.name}</h2>
                <span className={cn("font-mono text-xs tabular-nums", MOVES.find((m) => m.id === open)?.sign === 1 ? "text-success" : "text-destructive-foreground")}>
                  {MOVES.find((m) => m.id === open)?.sign === 1 ? "+" : "−"}
                  {fmt.format(totalOf(month, open))}
                </span>
                <SegmentedControl aria-label="Sort" className="ml-auto" onValueChange={(v) => v && setSort(v as Sort)} value={sort}>
                  <SegmentedControlItem size="sm" value="amount">
                    €
                  </SegmentedControlItem>
                  <SegmentedControlItem size="sm" value="name">
                    A–Z
                  </SegmentedControlItem>
                </SegmentedControl>
              </header>
              <ContentSwap className="flex flex-col gap-2" id={`${open}-${at}-${sort}`}>
                <ul className="flex flex-col gap-2">
                  {people.map((x) => {
                    const share = x.amount / Math.max(1, totalOf(month, open));
                    return (
                      <li className="flex flex-col gap-1" key={x.member}>
                        <span className="flex items-center gap-2.5">
                          <GradientAvatar name={x.member} size="md" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm">{x.member}</span>
                            <span className="block truncate text-muted-foreground text-xs">{x.note}</span>
                          </span>
                          <span className="font-mono text-xs tabular-nums">{fmt.format(x.amount)}</span>
                        </span>
                        <span className="ml-9 h-1 overflow-hidden rounded-full bg-muted">
                          <motion.span animate={{ scaleX: share }} className={cn("block h-full w-full origin-left rounded-full", MOVES.find((m) => m.id === open)?.sign === 1 ? "bg-success" : "bg-destructive")} initial={reduce ? false : { scaleX: 0 }} transition={reduce ? { duration: 0 } : spring.smooth} />
                        </span>
                      </li>
                    );
                  })}
                  {people.length === 0 && <li className="py-6 text-center text-muted-foreground text-sm">None in {month.name}</li>}
                </ul>
              </ContentSwap>
            </>
          ) : (
            <p className="m-auto text-muted-foreground text-sm">Pick a step to see who moved it</p>
          )}
        </section>
      </div>

      {/* Forecast and payers */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[1fr_19rem]">
        <section className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
          <header className="flex items-center gap-2">
            <h2 className="font-medium text-sm">Next 12 months</h2>
            <span className="text-muted-foreground text-xs">dashed is the forecast</span>
            {(growth !== DEFAULTS.growth || churn !== DEFAULTS.churn) && (
              <Button
                className="ml-auto gap-1 text-muted-foreground"
                onClick={() => {
                  setGrowth(DEFAULTS.growth);
                  setChurn(DEFAULTS.churn);
                }}
                size="xs"
                variant="ghost"
              >
                <RotateCcwIcon className="size-3" variant="stroke" /> Reset
              </Button>
            )}
          </header>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,1fr)_14rem]">
            <LineChart aspectRatio="5 / 2" data={forecast}>
              <Grid horizontal />
              <Line dashFromIndex={history.length - 1} dataKey="revenue" stroke="var(--chart-1)" />
              <XAxis tickMode="domain" />
              <ChartTooltip />
            </LineChart>
            <div className="flex flex-col gap-4">
              <Field>
                <Slider format={money} max={20000} min={0} onValueChange={(v) => setGrowth(typeof v === "number" ? v : (v[0] ?? 0))} step={500} value={growth}>
                  <div className="flex items-center justify-between text-xs">
                    <FieldLabel>New revenue a month</FieldLabel>
                    <SliderValue />
                  </div>
                </Slider>
              </Field>
              <Field>
                <Slider
                  format={{ maximumFractionDigits: 1, minimumFractionDigits: 1, style: "percent" }}
                  max={0.05}
                  min={0}
                  onValueChange={(v) => setChurn(typeof v === "number" ? v : (v[0] ?? 0))}
                  step={0.001}
                  value={churn}
                >
                  <div className="flex items-center justify-between text-xs">
                    <FieldLabel>Lost each month</FieldLabel>
                    <SliderValue />
                  </div>
                </Slider>
              </Field>
              <div className="flex flex-col gap-1.5 border-t pt-3">
                <p className="flex items-baseline justify-between text-xs">
                  <span className="text-muted-foreground">In 12 months</span>
                  <span className="font-medium tabular-nums">{fmt.format(ahead.at(-1)?.value ?? lastEnd)}</span>
                </p>
                <p className="flex items-baseline justify-between text-xs">
                  <span className="text-muted-foreground">Runway</span>
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ opacity: 1, y: 0 }}
                      className={cn("font-medium tabular-nums", runway !== null && runway < 9 && "text-status-amber")}
                      exit={{ opacity: 0, y: -6 }}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      key={runway ?? "ok"}
                      transition={{ duration: duration.fast, ease: ease.out }}
                    >
                      {runway === null ? (profitable ? "Profitable" : "Over 2 years") : `${runway} ${runway === 1 ? "month" : "months"}`}
                    </motion.span>
                  </AnimatePresence>
                </p>
                <div aria-hidden className="flex gap-0.5">
                  {Array.from({ length: 24 }, (_, i) => (
                    // oxlint-disable-next-line react/no-array-index-key -- a fixed scale of 24 months
                    <span className={cn("h-1.5 flex-1 rounded-full transition-colors duration-(--duration-base)", runway === null || i < runway ? (runway !== null && runway < 9 ? "bg-status-amber" : "bg-primary") : "bg-muted")} key={i} />
                  ))}
                </div>
                <p className="text-2xs text-muted-foreground">
                  {MONTH_NAMES[0]} 2027 to {MONTH_NAMES[11]} 2028
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <header className="flex items-baseline justify-between">
            <h2 className="font-medium text-sm">Biggest payers</h2>
            <span className={cn("text-xs tabular-nums", topShare > 0.5 ? "text-status-amber" : "text-muted-foreground")}>{Math.round(topShare * 100)}% of revenue</span>
          </header>
          {/* One bar, a segment per payer, so the weight of the top few shows at a glance. */}
          <div className="flex h-2 overflow-hidden rounded-full bg-muted">
            {payers.map((p, i) => (
              <span
                className={cn("h-full border-background border-r transition-opacity duration-(--duration-fast) last:border-r-0", hovered && hovered !== p.member && "opacity-30")}
                key={p.member}
                style={{ background: `var(--chart-${(i % 5) + 1})`, width: `${(p.mrr / end) * 100}%` }}
              />
            ))}
          </div>
          <ul className="flex flex-col gap-1.5">
            {payers.map((p, i) => (
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- hover only highlights the matching segment
              <li
                className={cn("flex items-center gap-2 rounded-md px-1 py-0.5 transition-opacity duration-(--duration-fast)", hovered && hovered !== p.member && "opacity-50")}
                key={p.member}
                onMouseEnter={() => setHovered(p.member)}
                onMouseLeave={() => setHovered(null)}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: `var(--chart-${(i % 5) + 1})` }} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs">{p.member}</span>
                  <span className="block truncate text-2xs text-muted-foreground">
                    {p.plan} · {p.location}
                  </span>
                </span>
                <span className="text-right font-mono text-xs tabular-nums">
                  {short.format(p.mrr)}
                  <span className="block text-2xs text-muted-foreground">{Math.round((p.mrr / end) * 100)}%</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
