"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/base/icons";
import { NumberTicker } from "@/components/base/number-ticker";
import { BridgeChart } from "@/components/charts/bridge-chart";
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

const MOVES: { id: Movement; name: string; sign: 1 | -1 }[] = [
  { id: "new", name: "New", sign: 1 },
  { id: "expansion", name: "Expansion", sign: 1 },
  { id: "contraction", name: "Contraction", sign: -1 },
  { id: "churn", name: "Churn", sign: -1 },
];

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
          <BridgeChart
            endLabel="End"
            format={(v) => fmt.format(v)}
            onSelect={setOpen}
            selected={open}
            start={{ label: "Start", value: month.start }}
            steps={MOVES.map((m) => ({ id: m.id, label: m.name, value: m.sign * total(m.id) }))}
          />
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
