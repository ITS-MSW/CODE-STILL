"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/base/icons";
import { NumberTicker } from "@/components/base/number-ticker";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Movement = "new" | "expansion" | "contraction" | "churn";

export interface FinanceMonth {
  name: string;
  /** Monthly recurring revenue at the start of the month. */
  start: number;
  moves: Record<Movement, { member: string; amount: number; note: string }[]>;
  cash: number;
  burn: number;
}

export interface FinanceDashboardProps {
  months: FinanceMonth[];
  currency: string;
  className?: string;
}

const MOVES: { id: Movement; name: string; sign: 1 | -1; fill: string }[] = [
  { fill: "bg-success", id: "new", name: "New", sign: 1 },
  { fill: "bg-success/60", id: "expansion", name: "Expansion", sign: 1 },
  { fill: "bg-destructive/60", id: "contraction", name: "Contraction", sign: -1 },
  { fill: "bg-destructive", id: "churn", name: "Churn", sign: -1 },
];

/** The bridge: each step floats between the running totals before and after it. */
function bridge(start: number, end: number, total: (m: Movement) => number) {
  const totals = MOVES.map((m) => m.sign * total(m.id));
  const after = totals.map((_, i) => start + totals.slice(0, i + 1).reduce((n, t) => n + t, 0));
  return [
    { base: 0, id: "start" as const, name: "Start", top: start },
    ...MOVES.map((m, i) => {
      const from = i === 0 ? start : (after[i - 1] ?? start);
      const to = after[i] ?? start;
      return { base: Math.min(from, to), id: m.id, name: m.name, top: Math.max(from, to) };
    }),
    { base: 0, id: "end" as const, name: "End", top: end },
  ];
}

/**
 * Where the recurring revenue moved this month, as a bridge from start to
 * end. Click a step to see the members behind it. Step through months with
 * the arrows or ← →, and the bars move to the new figures.
 */
export function FinanceDashboard({ months, currency, className }: FinanceDashboardProps) {
  const [at, setAt] = React.useState(months.length - 1);
  const [open, setOpen] = React.useState<Movement | null>("new");
  const reduce = useReducedMotion();
  const month = months[at];
  if (!month) return null;
  const money: Intl.NumberFormatOptions = { currency, maximumFractionDigits: 0, style: "currency" };
  const fmt = new Intl.NumberFormat("en-IE", money);
  const total = (m: Movement) => month.moves[m].reduce((n, x) => n + x.amount, 0);
  const end = month.start + MOVES.reduce((n, m) => n + m.sign * total(m.id), 0);
  const net = end - month.start;

  const steps = bridge(month.start, end, (m) => total(m));
  const lo = Math.min(...steps.filter((s) => s.base > 0).map((s) => s.base)) * 0.92;
  const hi = Math.max(...steps.map((s) => s.top)) * 1.01;
  const y = (v: number) => ((Math.max(v, lo) - lo) / (hi - lo)) * 100;
  const runway = month.burn > 0 ? month.cash / month.burn : Number.POSITIVE_INFINITY;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- ← → step through months
    <div
      className={cn("flex flex-col gap-4 rounded-2xl border bg-background p-5", className)}
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") setAt((i) => Math.max(0, i - 1));
        else if (event.key === "ArrowRight") setAt((i) => Math.min(months.length - 1, i + 1));
      }}
    >
      <header className="flex items-center gap-2">
        <h1 className="font-semibold text-lg tracking-tight">Revenue</h1>
        <div className="ml-auto flex items-center gap-1">
          <Button aria-label="Previous month" disabled={at === 0} onClick={() => setAt(at - 1)} size="icon-sm" variant="ghost">
            <ChevronLeftIcon variant="stroke" />
          </Button>
          <span aria-live="polite" className="w-20 text-center font-medium text-sm">
            {month.name}
          </span>
          <Button aria-label="Next month" disabled={at === months.length - 1} onClick={() => setAt(at + 1)} size="icon-sm" variant="ghost">
            <ChevronRightIcon variant="stroke" />
          </Button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { hint: `${net >= 0 ? "+" : ""}${fmt.format(net)} this month`, name: "Recurring revenue", tone: net >= 0 ? "text-success" : "text-destructive", value: end },
          { hint: `${fmt.format(month.burn)} out a month`, name: "Cash", tone: "text-muted-foreground", value: month.cash },
        ].map((k) => (
          <section className="flex flex-col gap-1 rounded-xl border bg-card p-4" key={k.name}>
            <h2 className="text-muted-foreground text-xs">{k.name}</h2>
            <p className="font-semibold text-2xl tabular-nums tracking-tight">
              <NumberTicker options={money} value={k.value} />
            </p>
            <p className={cn("text-xs tabular-nums", k.tone)}>{k.hint}</p>
          </section>
        ))}
        <section className="flex flex-col gap-1 rounded-xl border bg-card p-4">
          <h2 className="text-muted-foreground text-xs">Runway</h2>
          <p className="font-semibold text-2xl tabular-nums tracking-tight">{Number.isFinite(runway) ? `${runway.toFixed(1)} months` : "Profitable"}</p>
          <div className="mt-1 flex gap-0.5">
            {Array.from({ length: 24 }, (_, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- fixed scale of 24 months
              <span className={cn("h-1.5 flex-1 rounded-full transition-colors", i < runway ? (runway < 9 ? "bg-status-amber" : "bg-primary") : "bg-muted")} key={i} />
            ))}
          </div>
        </section>
      </div>

      <div className="grid gap-3 lg:grid-cols-[1fr_17rem]">
        <section className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <h2 className="font-medium text-sm">Where it moved</h2>
          <div className="grid h-56 grid-cols-6 items-end gap-3 border-b pb-px">
            {steps.map((s) => {
              const move = MOVES.find((m) => m.id === s.id);
              const pickable = move && month.moves[move.id].length > 0;
              const Tag = pickable ? "button" : "div";
              return (
                <Tag
                  aria-pressed={pickable ? open === s.id : undefined}
                  className={cn("group relative h-full outline-none", pickable && "cursor-pointer")}
                  key={s.id}
                  onClick={pickable && move ? () => setOpen(open === move.id ? null : move.id) : undefined}
                  type={pickable ? "button" : undefined}
                >
                  <motion.span
                    animate={{ bottom: `${y(s.base)}%`, height: `${Math.max(1.5, y(s.top) - y(s.base))}%` }}
                    className={cn(
                      "absolute inset-x-0 rounded-md transition-[box-shadow,opacity] group-focus-visible:ring-2 group-focus-visible:ring-ring",
                      move ? move.fill : "bg-primary/80",
                      open && move && open !== s.id && "opacity-35",
                      open === s.id && "ring-2 ring-foreground/30",
                    )}
                    initial={false}
                    transition={reduce ? { duration: 0 } : spring.smooth}
                  />
                  <motion.span animate={{ bottom: `calc(${y(s.top)}% + 4px)` }} className="absolute inset-x-0 text-center font-mono text-2xs tabular-nums" initial={false} transition={reduce ? { duration: 0 } : spring.smooth}>
                    {move ? (total(move.id) ? `${move.sign > 0 ? "+" : "−"}${fmt.format(total(move.id))}` : "–") : fmt.format(s.top)}
                  </motion.span>
                </Tag>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-3 text-center text-muted-foreground text-xs">
            {steps.map((s) => (
              <span className="truncate" key={s.id}>
                {s.name}
              </span>
            ))}
          </div>
        </section>

        <section aria-live="polite" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <AnimatePresence initial={false} mode="wait">
            {open ? (
              <motion.div animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-2" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0, x: 6 }} key={`${open}-${at}`} transition={{ duration: 0.15 }}>
                <h2 className="font-medium text-sm">{MOVES.find((m) => m.id === open)?.name}</h2>
                <ul className="flex flex-col gap-2">
                  {month.moves[open].map((x) => (
                    <li className="flex items-center gap-2.5" key={x.member}>
                      <GradientAvatar name={x.member} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm">{x.member}</span>
                        <span className="block truncate text-muted-foreground text-xs">{x.note}</span>
                      </span>
                      <span className={cn("font-mono text-xs tabular-nums", MOVES.find((m) => m.id === open)?.sign === 1 ? "text-success" : "text-destructive")}>{fmt.format(x.amount)}</span>
                    </li>
                  ))}
                  {month.moves[open].length === 0 && <li className="text-muted-foreground text-sm">None this month</li>}
                </ul>
              </motion.div>
            ) : (
              <motion.p animate={{ opacity: 1 }} className="m-auto text-muted-foreground text-sm" initial={reduce ? false : { opacity: 0 }} key="none">
                Pick a step to see who moved it
              </motion.p>
            )}
          </AnimatePresence>
        </section>
      </div>
    </div>
  );
}
