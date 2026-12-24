"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { CaesuraButton } from "@/components/base/caesura-button";
import { Checkbox } from "@/components/base/checkbox";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface Receivable {
  id: string;
  number: string;
  customer: string;
  location: string;
  amount: number;
  /** Days past the due date. Zero or less is not due yet. */
  late: number;
  /** When the last reminder went, in words, if one did. */
  reminded?: string;
}

export interface ReceivablesProps {
  /** A currency sign written before amounts, like "€". */
  currency: string;
  invoices: Receivable[];
  className?: string;
}

const BUCKETS = [
  { id: "due", label: "Not due yet", max: 0, tone: "bg-muted-foreground/30", text: "text-muted-foreground" },
  { id: "1", label: "1–30 days", max: 30, tone: "bg-status-amber", text: "text-status-amber" },
  { id: "31", label: "31–60 days", max: 60, tone: "bg-status-orange", text: "text-status-orange" },
  { id: "61", label: "61–90 days", max: 90, tone: "bg-status-red/70", text: "text-status-red" },
  { id: "90", label: "Over 90 days", max: Number.POSITIVE_INFINITY, tone: "bg-status-red", text: "text-status-red" },
] as const;

type BucketId = (typeof BUCKETS)[number]["id"];
const bucketOf = (late: number) => BUCKETS.find((b) => late <= b.max) ?? BUCKETS[4];

/**
 * What members owe, read by how late it is. The strip at the top is every
 * open invoice laid end to end by amount and coloured by age; press a
 * stretch to see only those. Tick invoices and send reminders together:
 * the send takes a breath you can stop, and can be undone for a moment.
 */
export function Receivables({ currency, invoices, className }: ReceivablesProps) {
  const [list, setList] = React.useState(invoices);
  const [bucket, setBucket] = React.useState<BucketId | null>(null);
  const [chosen, setChosen] = React.useState<Set<string>>(() => new Set());
  const [last, setLast] = React.useState<Record<string, string | undefined>>({});
  const reduce = useReducedMotion();
  const money = (n: number) => `${currency}${Math.round(n).toLocaleString("en-US")}`;

  const total = list.reduce((n, i) => n + i.amount, 0);
  const late = list.filter((i) => i.late > 0).reduce((n, i) => n + i.amount, 0);
  const sums = BUCKETS.map((b) => ({ ...b, count: list.filter((i) => bucketOf(i.late).id === b.id).length, sum: list.filter((i) => bucketOf(i.late).id === b.id).reduce((n, i) => n + i.amount, 0) }));
  const shown = list.filter((i) => !bucket || bucketOf(i.late).id === bucket).toSorted((a, b) => b.late - a.late);
  const picked = list.filter((i) => chosen.has(i.id));
  const all = shown.length > 0 && shown.every((i) => chosen.has(i.id));

  const toggle = (id: string, on: boolean) =>
    setChosen((c) => {
      const next = new Set(c);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const send = () => {
    setLast(Object.fromEntries(picked.map((i) => [i.id, i.reminded])));
    setList((l) => l.map((i) => (chosen.has(i.id) ? { ...i, reminded: "Just now" } : i)));
  };
  const undo = () => setList((l) => l.map((i) => (i.id in last ? { ...i, reminded: last[i.id] } : i)));

  return (
    <div className={cn("flex flex-col gap-5 rounded-2xl border bg-background p-5", className)}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-semibold text-lg tracking-tight">Owed to Meridian</h1>
          <p className="text-muted-foreground text-sm">{list.length} open invoices across three locations</p>
        </div>
        <dl className="flex gap-8 text-right">
          <div>
            <dt className="text-muted-foreground text-xs">Outstanding</dt>
            <dd className="font-semibold text-2xl tabular-nums tracking-tight">{money(total)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Late</dt>
            <dd className="font-semibold text-2xl text-status-orange tabular-nums tracking-tight">{money(late)}</dd>
          </div>
        </dl>
      </header>

      <section aria-label="Invoices by how late they are" className="flex flex-col gap-2">
        <div className="flex h-3 gap-0.5 overflow-hidden rounded-full">
          {sums
            .filter((b) => b.sum > 0)
            .map((b) => (
              <button
                aria-label={`${b.label}: ${money(b.sum)}`}
                aria-pressed={bucket === b.id}
                className={cn("h-full transition-[opacity,flex-grow] duration-(--duration-slow) ease-out first:rounded-l-full last:rounded-r-full", b.tone, bucket && bucket !== b.id && "opacity-25")}
                key={b.id}
                onClick={() => setBucket((cur) => (cur === b.id ? null : b.id))}
                style={{ flexGrow: b.sum }}
                type="button"
              />
            ))}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {sums.map((b) => (
            <button
              aria-pressed={bucket === b.id}
              className={cn(
                "focus-ring flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors duration-(--duration-fast)",
                bucket === b.id ? "border-foreground/30 bg-card shadow-xs" : "border-transparent hover:bg-card",
                b.count === 0 && "opacity-50",
              )}
              disabled={b.count === 0}
              key={b.id}
              onClick={() => setBucket((cur) => (cur === b.id ? null : b.id))}
              type="button"
            >
              <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                <span className={cn("size-2 rounded-full", b.tone)} /> {b.label}
              </span>
              <span className="font-medium text-sm tabular-nums">{money(b.sum)}</span>
              <span className="text-muted-foreground text-xs">
                {b.count} {b.count === 1 ? "invoice" : "invoices"}
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border bg-card">
        <div className="grid grid-cols-[2rem_6rem_1fr_7rem_8rem_7rem] items-center gap-3 border-b px-3 py-2 text-muted-foreground text-xs max-md:grid-cols-[2rem_1fr_6rem]">
          <Checkbox
            aria-label="Choose every invoice shown"
            checked={all}
            onCheckedChange={(on) => setChosen((c) => new Set(on ? [...c, ...shown.map((i) => i.id)] : [...c].filter((id) => !shown.some((i) => i.id === id))))}
          />
          <span className="max-md:hidden">Invoice</span>
          <span>Member</span>
          <span className="text-right">Amount</span>
          <span className="max-md:hidden">Age</span>
          <span className="max-md:hidden">Reminded</span>
        </div>
        <ul>
          <AnimatePresence initial={false}>
            {shown.map((i) => {
              const b = bucketOf(i.late);
              return (
                <motion.li
                  animate={{ opacity: 1 }}
                  className={cn(
                    "grid grid-cols-[2rem_6rem_1fr_7rem_8rem_7rem] items-center gap-3 border-b px-3 py-2.5 text-sm last:border-b-0 max-md:grid-cols-[2rem_1fr_6rem]",
                    chosen.has(i.id) && "bg-selected/40",
                  )}
                  exit={{ opacity: 0 }}
                  initial={reduce ? false : { opacity: 0 }}
                  key={i.id}
                  layout={reduce ? false : "position"}
                  transition={spring.snappy}
                >
                  <Checkbox aria-label={`Choose ${i.number}`} checked={chosen.has(i.id)} onCheckedChange={(on) => toggle(i.id, on === true)} />
                  <span className="font-mono text-muted-foreground text-xs max-md:hidden">{i.number}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{i.customer}</span>
                    <span className="truncate text-muted-foreground text-xs">{i.location}</span>
                  </span>
                  <span className="text-right tabular-nums">{money(i.amount)}</span>
                  <span className={cn("text-xs max-md:hidden", b.text)}>{i.late > 0 ? `${i.late} days late` : `Due in ${-i.late || "0"} days`}</span>
                  <span className={cn("text-xs max-md:hidden", i.reminded === "Just now" ? "text-success" : "text-muted-foreground")}>{i.reminded ?? "Never"}</span>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </div>

      <AnimatePresence>
        {picked.length > 0 && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="sticky bottom-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-popover px-4 py-2.5 shadow-lg"
            exit={{ opacity: 0, y: 8 }}
            initial={reduce ? false : { opacity: 0, y: 8 }}
            transition={spring.snappy}
          >
            <p aria-live="polite" className="text-sm">
              <span className="font-medium">{picked.length} chosen</span>{" "}
              <span className="text-muted-foreground tabular-nums">· {money(picked.reduce((n, i) => n + i.amount, 0))}</span>
            </p>
            <div className="flex items-center gap-2">
              <button className="focus-ring rounded-md px-2 py-1 text-muted-foreground text-sm hover:text-foreground" onClick={() => setChosen(new Set())} type="button">
                Clear
              </button>
              <CaesuraButton
                done={`${picked.length} reminders sent`}
                key={picked.length}
                onAct={send}
                onUndo={undo}
                pending={`Sending ${picked.length} ${picked.length === 1 ? "reminder" : "reminders"}`}
                size="sm"
              >
                Send {picked.length} {picked.length === 1 ? "reminder" : "reminders"}
              </CaesuraButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
