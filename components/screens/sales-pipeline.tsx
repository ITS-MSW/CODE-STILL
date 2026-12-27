"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { AlarmClockIcon, BanIcon, CalendarIcon, CheckIcon, MapPinIcon, SearchIcon, TrophyIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { NumberTicker } from "@/components/base/number-ticker";
import { StatusDot, type StatusTone } from "@/components/base/status-pill";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type DealStage = "lead" | "tour" | "proposal" | "negotiating" | "won" | "lost";

export interface DealActivity {
  id: string;
  kind: "call" | "tour" | "email" | "note" | "stage";
  /** Local time, YYYY-MM-DDTHH:mm. */
  at: string;
  by: string;
  text: string;
}

export interface Deal {
  id: string;
  company: string;
  /** The person you deal with, and their role. */
  contact: string;
  seats: number;
  /** Monthly value. */
  monthly: number;
  location: string;
  owner: string;
  stage: DealStage;
  /** Day it entered its stage, YYYY-MM-DD. */
  since: string;
  /** Expected move-in, or the agreed one once won. YYYY-MM-DD. */
  start: string;
  next?: { text: string; due: string };
  lostReason?: string;
  /** The stage it was in when it was lost, so it can reopen there. */
  lostFrom?: DealStage;
  activity: DealActivity[];
}

/** A tour already on the calendar, in minutes from midnight. */
export interface PipelineTour {
  date: string;
  location: string;
  start: number;
  end: number;
}

export interface SalesPipelineProps {
  /** ISO 4217 code, like EUR. */
  currency: string;
  deals: Deal[];
  staff: string[];
  locations: string[];
  /** New monthly revenue to sign per month, keyed YYYY-MM. */
  targets: Record<string, number>;
  /** Tours already booked, so a proposed slot avoids them. */
  tours: PipelineTour[];
  /** Who is signed in. */
  you: string;
  /** Today, YYYY-MM-DD. */
  today: string;
  className?: string;
}

const STAGES: { id: DealStage; label: string; p: number; tone: StatusTone }[] = [
  { id: "lead", label: "New lead", p: 0.1, tone: "gray" },
  { id: "tour", label: "Tour booked", p: 0.25, tone: "blue" },
  { id: "proposal", label: "Proposal sent", p: 0.5, tone: "violet" },
  { id: "negotiating", label: "Negotiating", p: 0.75, tone: "amber" },
  { id: "won", label: "Won", p: 1, tone: "green" },
  { id: "lost", label: "Lost", p: 0, tone: "red" },
];
const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<DealStage, (typeof STAGES)[number]>;
const STALE_AFTER = 14;
const NONE: string[] = [];

const DAY = 86_400_000;
const epoch = (d: string) => Date.parse(`${d}T00:00:00Z`);
const daysBetween = (from: string, to: string) => Math.round((epoch(to) - epoch(from)) / DAY);
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weekDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", weekday: "short" });
const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
const monthName = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
const isOpen = (d: Deal) => d.stage !== "won" && d.stage !== "lost";
const byValue = (a: Deal, b: Deal) => b.monthly - a.monthly || (a.id < b.id ? -1 : 1);

/** How a next step reads against today. */
function dueOf(due: string, today: string) {
  const n = daysBetween(today, due);
  if (n < 0) return { label: n === -1 ? "Yesterday" : `${-n} days late`, tone: "late" as const };
  if (n === 0) return { label: "Today", tone: "today" as const };
  if (n === 1) return { label: "Tomorrow", tone: "soon" as const };
  return { label: n < 7 ? weekDay(due).split(",")[0] : shortDay(due), tone: "later" as const };
}

const needsAction = (d: Deal, today: string) => isOpen(d) && (!d.next || daysBetween(today, d.next.due) < 0 || daysBetween(d.since, today) > STALE_AFTER);

/**
 * The sales pipeline for desks and offices: deals move from a first lead
 * through a tour, a proposal and the haggling to won or lost. Columns
 * total what each stage is worth, raw and weighted by its odds, and a
 * strip above forecasts the next three months against target.
 */
export function SalesPipeline({ currency, deals: start, staff, locations, targets, today, className }: SalesPipelineProps) {
  const [deals] = React.useState(start);
  const [owners, setOwners] = React.useState<string[]>(NONE);
  const [places, setPlaces] = React.useState<string[]>(NONE);
  const [action, setAction] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const search = React.useRef<HTMLInputElement>(null);

  const money = React.useCallback((n: number) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: 0, style: "currency" }).format(n), [currency]);
  const short = (n: number) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: n >= 10_000 ? 0 : 1, notation: "compact", style: "currency" }).format(n);

  const q = query.trim().toLowerCase();
  const scoped = deals.filter((d) => (!owners.length || owners.includes(d.owner)) && (!places.length || places.includes(d.location)));
  const shown = scoped.filter((d) => (!action || needsAction(d, today)) && (!q || `${d.company} ${d.contact}`.toLowerCase().includes(q)));
  const open = scoped.filter(isOpen);
  const anyFilter = owners.length > 0 || places.length > 0 || action || q.length > 0;
  const clear = () => {
    setOwners(NONE);
    setPlaces(NONE);
    setAction(false);
    setQuery("");
  };

  const onKey = (e: React.KeyboardEvent) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea");
    if (e.key === "Escape" && typing) return (e.target as HTMLElement).blur();
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "/") {
      e.preventDefault();
      search.current?.focus();
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
        <h2 className="font-semibold text-sm">Pipeline</h2>
        <span className="text-muted-foreground text-xs tabular-nums">
          {open.length} open · {money(open.reduce((n, d) => n + d.monthly, 0))}/mo · {money(open.reduce((n, d) => n + d.monthly * STAGE[d.stage].p, 0))} weighted
        </span>
        <div className="relative ml-auto">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search deals" className="w-52 pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search deals" ref={search} size="sm" value={query} />
          {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
        </div>
      </header>

      <Forecast currency={currency} deals={scoped} money={money} targets={targets} today={today} />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2">
        <div aria-label="Owner" className="flex items-center" role="group">
          {staff.map((s) => {
            const on = owners.includes(s);
            return (
              <Tooltip key={s}>
                <TooltipTrigger
                  render={
                    <button
                      aria-label={s}
                      aria-pressed={on}
                      className={cn(
                        "focus-ring -ml-1 rounded-full ring-2 ring-background transition-[opacity,translate,box-shadow] duration-(--duration-fast) first:ml-0 hover:z-10 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0",
                        on ? "z-10 ring-primary" : owners.length > 0 && "opacity-40 hover:opacity-100",
                      )}
                      onClick={() => setOwners((all) => (on ? all.filter((x) => x !== s) : [...all, s]))}
                      type="button"
                    />
                  }
                >
                  <GradientAvatar name={s} size="md" />
                </TooltipTrigger>
                <TooltipContent>{s}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        <span aria-hidden className="h-4 w-px bg-border" />
        <FilterChips
          all="All locations"
          aria-label="Location"
          multiple
          onValueChange={setPlaces}
          options={locations.map((l) => ({ count: deals.filter((d) => d.location === l && (!owners.length || owners.includes(d.owner)) && isOpen(d)).length, label: l, value: l }))}
          value={places}
        />
        <span aria-hidden className="h-4 w-px bg-border" />
        <button
          aria-pressed={action}
          className={cn(
            "focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors duration-(--duration-fast)",
            action ? "border-warning/50 bg-warning/12 text-warning-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setAction((a) => !a)}
          type="button"
        >
          <AlarmClockIcon className="size-3.5" /> Needs action
          <span className="font-mono text-2xs tabular-nums">{scoped.filter((d) => needsAction(d, today)).length}</span>
        </button>
        <AnimatePresence initial={false}>
          {anyFilter && (
            <motion.span animate={{ opacity: 1 }} exit={{ opacity: 0 }} initial={{ opacity: 0 }} transition={{ duration: duration.fast }}>
              <Button onClick={clear} size="xs" variant="ghost">
                <XIcon className="size-3" variant="stroke" /> Clear
              </Button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="scrollbar-none flex min-h-0 flex-1 gap-3 overflow-x-auto overflow-y-hidden p-3">
        {STAGES.map((s) => {
          const cards = shown.filter((d) => d.stage === s.id).toSorted(byValue);
          const all = scoped.filter((d) => d.stage === s.id);
          const total = all.reduce((n, d) => n + d.monthly, 0);
          const closed = s.id === "won" || s.id === "lost";
          return (
            <section aria-label={s.label} className={cn("flex min-h-0 shrink-0 flex-col rounded-xl bg-sunken", closed ? "w-64" : "w-72")} data-stage={s.id} key={s.id}>
              <header className="flex flex-col gap-1 px-3 pt-2.5 pb-2">
                <div className="flex items-center gap-2">
                  <StatusDot tone={s.tone} />
                  <h3 className="font-medium text-sm">{s.label}</h3>
                  <span className="text-muted-foreground text-xs tabular-nums">{all.length}</span>
                  {!closed && <span className="ml-auto font-mono text-2xs text-muted-foreground tabular-nums">{Math.round(s.p * 100)}%</span>}
                </div>
                <p className="flex items-baseline gap-1.5 text-xs tabular-nums">
                  <span className="font-medium">{short(total)}/mo</span>
                  <span className="text-muted-foreground">
                    {s.id === "won" ? "signed" : s.id === "lost" ? "lost" : `· ${short(total * s.p)} weighted`}
                  </span>
                </p>
              </header>
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                {cards.map((d) => (
                  <DealCard deal={d} key={d.id} money={money} q={q} today={today} />
                ))}
                {cards.length === 0 && (
                  <div className="grid min-h-20 place-items-center rounded-lg border border-dashed text-muted-foreground text-xs">{all.length ? "None match" : "No deals"}</div>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {shown.length === 0 && anyFilter && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md">
            No deals match.
            <Button onClick={clear} size="xs" variant="outline">
              Clear filters
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/** One deal on the board. */
function DealCard({ deal: d, money, q, today }: { deal: Deal; money: (n: number) => string; q: string; today: string }) {
  return (
    <button
      className="focus-ring group/card relative flex w-full shrink-0 flex-col gap-2.5 rounded-lg border bg-card p-3 text-left shadow-xs transition-[box-shadow,border-color] duration-(--duration-fast) hover:border-border-strong hover:shadow-sm"
      data-deal={d.id}
      type="button"
    >
      <CardBody deal={d} money={money} q={q} today={today} />
    </button>
  );
}

function CardBody({ deal: d, money, q, today }: { deal: Deal; money: (n: number) => string; q: string; today: string }) {
  const days = daysBetween(d.since, today);
  const stale = isOpen(d) && days > STALE_AFTER;
  const due = d.next && dueOf(d.next.due, today);
  return (
    <>
      <div className="flex items-start gap-2.5">
        <GradientAvatar name={d.company} shape="square" size="lg" variant="initials" />
        <div className="min-w-0 flex-1">
          <p className={cn("truncate font-medium text-sm leading-tight", d.stage === "lost" && "text-muted-foreground")}>
            <Highlight q={q} text={d.company} />
          </p>
          <p className="mt-0.5 truncate text-muted-foreground text-xs">
            <Highlight q={q} text={d.contact || "No contact yet"} />
          </p>
        </div>
        <GradientAvatar name={d.owner} size="sm" />
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        <span className={cn("font-semibold tabular-nums", d.stage === "lost" && "text-muted-foreground line-through decoration-muted-foreground/50")}>{money(d.monthly)}</span>
        <span className="text-muted-foreground">
          /mo · {d.seats} {d.seats === 1 ? "seat" : "seats"}
        </span>
        <span className="ml-auto flex min-w-0 items-center gap-1 text-muted-foreground">
          <MapPinIcon className="size-3 shrink-0" />
          <span className="truncate">{d.location}</span>
        </span>
      </div>
      <div className="flex items-center gap-1.5 border-t border-dashed pt-2 text-xs">
        {d.stage === "won" ? (
          <span className="flex min-w-0 items-center gap-1.5 text-success-foreground">
            <TrophyIcon className="size-3.5 shrink-0" />
            <span className="truncate">Moves in {weekDay(d.start)}</span>
          </span>
        ) : d.stage === "lost" ? (
          <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <BanIcon className="size-3.5 shrink-0" />
            <span className="truncate">{d.lostReason ?? "No reason given"}</span>
          </span>
        ) : d.next && due ? (
          <span className={cn("flex min-w-0 items-center gap-1.5", due.tone === "late" ? "text-destructive" : due.tone === "today" ? "text-warning-foreground" : "text-muted-foreground")}>
            {due.tone === "late" ? <AlarmClockIcon className="size-3.5 shrink-0" /> : <CalendarIcon className="size-3.5 shrink-0" />}
            <span className="shrink-0 font-medium">{due.label}</span>
            <span className="truncate text-foreground/80">{d.next.text}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-warning-foreground">
            <AlarmClockIcon className="size-3.5" /> No next step
          </span>
        )}
        {isOpen(d) && (
          <span className={cn("ml-auto flex shrink-0 items-center gap-1 font-mono text-2xs tabular-nums", stale ? "text-warning-foreground" : "text-muted-foreground")} title={`${days} days in this stage`}>
            {stale && <span aria-hidden className="size-1.5 rounded-full bg-warning" />}
            {days}d
          </span>
        )}
      </div>
    </>
  );
}

/** Committed, weighted and best case for the next three months, against target. */
function Forecast({ currency, deals, money, targets, today }: { currency: string; deals: Deal[]; money: (n: number) => string; targets: Record<string, number>; today: string }) {
  const reduce = useReducedMotion();
  const format = React.useMemo<Intl.NumberFormatOptions>(() => ({ currency, maximumFractionDigits: 0, style: "currency" }), [currency]);
  const first = addMonths(today.slice(0, 7), 1);
  const months = [0, 1, 2].map((i) => {
    const key = addMonths(first, i);
    const inMonth = deals.filter((d) => d.start.startsWith(key));
    const committed = inMonth.filter((d) => d.stage === "won").reduce((n, d) => n + d.monthly, 0);
    const open = inMonth.filter(isOpen);
    return {
      best: committed + open.reduce((n, d) => n + d.monthly, 0),
      committed,
      key,
      target: targets[key] ?? 0,
      weighted: committed + open.reduce((n, d) => n + d.monthly * STAGE[d.stage].p, 0),
    };
  });
  const scale = Math.max(1, ...months.map((m) => Math.max(m.best, m.target))) * 1.08;
  const bar = (v: number) => ({ scaleX: Math.min(1, v / scale) });
  const move = reduce ? { duration: 0 } : { duration: duration.panel, ease: ease.out };

  return (
    <div aria-label="Forecast" className="grid grid-cols-1 divide-y border-b sm:grid-cols-3 sm:divide-x sm:divide-y-0" role="group">
      {months.map((m) => {
        const pct = m.target ? Math.round((m.weighted / m.target) * 100) : 0;
        const hit = m.target > 0 && m.weighted >= m.target;
        return (
          <div className="flex flex-col gap-2 px-4 py-3" key={m.key}>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium">{monthName(m.key)}</span>
              <span className={cn("flex items-center gap-1 tabular-nums", hit ? "text-success-foreground" : "text-muted-foreground")}>
                {hit && <CheckIcon className="size-3" variant="stroke" />}
                {pct}% of {money(m.target)}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <NumberTicker className="font-semibold text-lg leading-none" duration={0.5} options={format} value={m.weighted} />
              <span className="text-muted-foreground text-xs">weighted</span>
            </div>
            <div className="relative h-2 overflow-hidden rounded-full bg-muted">
              <motion.span animate={bar(m.best)} className="absolute inset-0 origin-left rounded-full bg-primary/15" initial={false} transition={move} />
              <motion.span animate={bar(m.weighted)} className="absolute inset-0 origin-left rounded-full bg-primary/45" initial={false} transition={move} />
              <motion.span animate={bar(m.committed)} className="absolute inset-0 origin-left rounded-full bg-primary" initial={false} transition={move} />
              {m.target > 0 && (
                <motion.span animate={{ x: `${(m.target / scale) * 100}%` }} aria-hidden className="absolute inset-0" initial={false} transition={move}>
                  <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-foreground/70" />
                </motion.span>
              )}
            </div>
            <div className="flex gap-3 text-2xs text-muted-foreground tabular-nums">
              <span className="flex items-center gap-1">
                <span aria-hidden className="size-1.5 rounded-full bg-primary" /> Committed {money(m.committed)}
              </span>
              <span className="flex items-center gap-1">
                <span aria-hidden className="size-1.5 rounded-full bg-primary/25" /> Best case {money(m.best)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-primary/20 text-foreground">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}
