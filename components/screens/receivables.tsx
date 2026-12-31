"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { ArrowDownIcon, ArrowUpIcon, DownloadIcon, MailIcon, SearchIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ReceivableStatus = "open" | "disputed" | "plan" | "paid" | "written-off";

export interface Receivable {
  id: string;
  number: string;
  customer: string;
  location: string;
  /** Who reminders go to. */
  contact: string;
  amount: number;
  /** Days past the due date. Zero or less is not due yet. */
  late: number;
  /** When the last reminder went, in words, if one did. */
  reminded?: string;
  status?: ReceivableStatus;
  note?: string;
  /** What has been recorded as paid so far. */
  paid?: number;
  /** What happened on it since it was sent, oldest first. */
  history?: ReceivableEvent[];
}

export interface ReceivableEvent {
  when: string;
  text: string;
}

export type ReminderTone = "friendly" | "firm" | "final";

export interface PlanInstallment {
  /** When it is due, as shown. */
  due: string;
  amount: number;
}

export interface ReceivablesProps {
  /** A currency sign written before amounts, like "€". */
  currency: string;
  invoices: Receivable[];
  /** Today, as YYYY-MM-DD, to work out due dates. */
  today: string;
  /** The invoice open in the panel, to restore after a remount. */
  initialInvoiceId?: string;
  /** The panel opened another invoice, or closed (null). */
  onSelect?: (invoiceId: string | null) => void;
  /** Reminders went out. tone is the one picked in the panel; absent for a bulk send. */
  onRemind?: (invoiceIds: string[], tone?: ReminderTone) => void;
  /** A payment was recorded; paidInFull means the invoice is now paid. */
  onRecordPayment?: (invoiceId: string, amount: number, paidInFull: boolean) => void;
  /** What is owed was split into a payment plan. */
  onPlan?: (invoiceId: string, installments: PlanInstallment[]) => void;
  /** The invoice was marked disputed, with the reason picked. */
  onDispute?: (invoiceId: string, reason: string) => void;
  /** A dispute was resolved and the invoice is open again. */
  onResolveDispute?: (invoiceId: string) => void;
  /** What is owed was written off as a loss. */
  onWriteOff?: (invoiceId: string, amount: number) => void;
  /** Undo put these invoices back as they were before the last change; save them as given. */
  onUndo?: (invoices: Receivable[]) => void;
  className?: string;
}

type Row = Receivable & { status: ReceivableStatus; paid: number; history: ReceivableEvent[] };
type Tone = ReminderTone;
type SortKey = "late" | "amount" | "customer";

const countDays = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
const BUCKETS = [
  { id: "due", label: "Not due yet", max: 0, odds: 0.95, text: "text-muted-foreground", tone: "bg-muted-foreground/30" },
  { id: "1", label: "1–30 days", max: 30, odds: 0.8, text: "text-status-amber", tone: "bg-status-amber" },
  { id: "31", label: "31–60 days", max: 60, odds: 0.55, text: "text-status-orange", tone: "bg-status-orange" },
  { id: "61", label: "61–90 days", max: 90, odds: 0.3, text: "text-status-red", tone: "bg-status-red/70" },
  { id: "90", label: "Over 90 days", max: Number.POSITIVE_INFINITY, odds: 0.1, text: "text-status-red", tone: "bg-status-red" },
] as const;
const DISPUTES = ["Wrong amount", "Service problem", "Already paid", "Not their invoice"];
const PLAN_DATES = ["Jan 24", "Feb 24", "Mar 24"];
const planOf = (owed: number): PlanInstallment[] => PLAN_DATES.map((d, i) => ({ amount: i < PLAN_DATES.length - 1 ? Math.floor(owed / 3) : owed - 2 * Math.floor(owed / 3), due: d }));

type BucketId = (typeof BUCKETS)[number]["id"];
const bucketOf = (late: number) => BUCKETS.find((b) => late <= b.max) ?? BUCKETS[4];
const selectOnMount = (el: HTMLInputElement | null) => el?.select();
const isTyping = (el: EventTarget) => el instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(el.tagName);

/**
 * What members owe, read by how late it is. The strip is every open
 * invoice laid end to end by amount and coloured by age; press a stretch
 * to see only those, and the header says how much is likely to arrive
 * within a month. Search, filter by place, sort, or group by member.
 * Open an invoice to send a reminder in the right tone, record a payment
 * (whole or part), split it into a plan, mark it disputed or write it
 * off. Tick several to remind together, with a breath you can stop.
 */
export function Receivables({
  currency,
  invoices,
  today,
  initialInvoiceId,
  onSelect,
  onRemind,
  onRecordPayment,
  onPlan,
  onDispute,
  onResolveDispute,
  onWriteOff,
  onUndo,
  className,
}: ReceivablesProps) {
  const reduce = useReducedMotion();
  const [list, setList] = React.useState<Row[]>(() => invoices.map((i) => ({ ...i, history: i.history ?? [], paid: i.paid ?? 0, status: i.status ?? "open" })));
  const [bucket, setBucket] = React.useState<BucketId | null>(null);
  const [place, setPlace] = React.useState<string | null>(null);
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<{ key: SortKey; dir: 1 | -1 }>({ dir: -1, key: "late" });
  const [byMember, setByMember] = React.useState(false);
  const [chosen, setChosen] = React.useState<Set<string>>(() => new Set());
  const [openId, setOpenIdState] = React.useState<string | null>(initialInvoiceId ?? null);
  const [action, setAction] = React.useState<"remind" | "pay" | "plan" | "dispute" | "off" | null>(null);
  const [tone, setTone] = React.useState<Tone>("friendly");
  const [payAmount, setPayAmount] = React.useState("");
  const [reason, setReason] = React.useState(DISPUTES[0] ?? "");
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: Row[] } | null>(null);
  const [last, setLast] = React.useState<Row[]>([]);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const panelRef = React.useRef<HTMLElement>(null);

  const money = (n: number) => `${currency}${Math.round(n).toLocaleString("en-US")}`;
  const due = (late: number) => {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - late);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  };
  const owed = (r: Row) => r.amount - r.paid;
  const say = (text: string, before?: Row[]) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo: before }));
  const change = (fn: (r: Row) => Row, ids: string[], text: string) => {
    const before = list.filter((r) => ids.includes(r.id));
    setList((all) => all.map((r) => (ids.includes(r.id) ? fn(r) : r)));
    say(text, before);
  };
  // Undo puts back only the invoices the change touched, then tells the host.
  const restore = (rows: Row[]) => {
    if (!rows.length) return;
    setList((all) => all.map((r) => rows.find((x) => x.id === r.id) ?? r));
    onUndo?.(rows);
  };
  const setOpenId = (id: string | null) => {
    setOpenIdState(id);
    if (id !== openId) onSelect?.(id);
    // On narrow widths the panel stacks under the list: bring it into view.
    if (id)
      requestAnimationFrame(() => {
        const panel = panelRef.current;
        if (panel && listRef.current && panel.offsetTop > listRef.current.offsetTop) panel.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
      });
  };

  const open = list.filter((r) => r.status !== "paid" && r.status !== "written-off");
  const total = open.reduce((n, r) => n + owed(r), 0);
  const lateSum = open.filter((r) => r.late > 0 && r.status !== "disputed").reduce((n, r) => n + owed(r), 0);
  const likely = open.filter((r) => r.status !== "disputed").reduce((n, r) => n + owed(r) * (r.status === "plan" ? 0.33 : bucketOf(r.late).odds), 0);
  const sums = BUCKETS.map((b) => {
    const rows = open.filter((r) => bucketOf(r.late).id === b.id);
    return { ...b, count: rows.length, sum: rows.reduce((n, r) => n + owed(r), 0) };
  });
  const places = [...new Set(list.map((r) => r.location))];
  const shown = open
    .filter((r) => (!bucket || bucketOf(r.late).id === bucket) && (!place || r.location === place) && (!query || `${r.customer} ${r.number}`.toLowerCase().includes(query.toLowerCase())))
    .toSorted((a, b) => sort.dir * (sort.key === "customer" ? b.customer.localeCompare(a.customer) : sort.key === "amount" ? owed(a) - owed(b) : a.late - b.late) || b.late - a.late);
  const groups = byMember
    ? [...new Set(shown.map((r) => r.customer))].map((c) => ({ key: c, rows: shown.filter((r) => r.customer === c) }))
    : [{ key: "all", rows: shown }];
  const picked = open.filter((r) => chosen.has(r.id));
  const allOn = shown.length > 0 && shown.every((r) => chosen.has(r.id));
  const row = list.find((r) => r.id === openId);
  const paidToday = list.filter((r) => r.status === "paid" || r.status === "written-off");

  const toggle = (id: string, on: boolean) =>
    setChosen((c) => {
      const next = new Set(c);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const sortBy = (key: SortKey) => setSort((s) => ({ dir: s.key === key ? ((s.dir * -1) as 1 | -1) : -1, key }));
  const remindText = (r: Row) =>
    tone === "friendly"
      ? `Hi,\n\nA quick note that ${r.number} for ${money(owed(r))} was due on ${due(r.late)}. You can pay it from the member portal.\n\nThanks,\nMeridian Works`
      : tone === "firm"
        ? `Hi,\n\n${r.number} for ${money(owed(r))} is now ${countDays(r.late)} overdue. Please pay it this week, or reply if something is holding it up.\n\nMeridian Works`
        : `Hi,\n\n${r.number} for ${money(owed(r))} is ${countDays(r.late)} overdue. If it isn't paid by Jan 7, badge access for your team will pause until it is.\n\nMeridian Works`;
  const close = () => {
    setOpenId(null);
    setAction(null);
  };
  const exportCsv = () => {
    const rows = (picked.length ? picked : shown).map((r) => [r.number, r.customer, r.location, owed(r), r.late, r.reminded ?? ""].join(","));
    const blob = new Blob([["Invoice,Member,Location,Owed,Days late,Reminded", ...rows].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "receivables.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- list shortcuts; each has a button too
    <div
      className={cn("relative flex flex-col gap-5 rounded-2xl border bg-background p-5 outline-none", className)}
      onKeyDown={(e) => {
        if (isTyping(e.target)) return;
        const at = shown.findIndex((r) => r.id === openId);
        if (e.key === "/") {
          e.preventDefault();
          searchRef.current?.focus();
        } else if (e.key === "j" || e.key === "k") {
          const next = shown[Math.max(0, Math.min(shown.length - 1, at + (e.key === "j" ? 1 : -1)))];
          if (next) {
            setOpenId(next.id);
            setAction(null);
          }
        } else if (e.key === "x" && row) toggle(row.id, !chosen.has(row.id));
        else if (e.key === "r" && row) setAction("remind");
        else if (e.key === "p" && row) {
          setPayAmount(String(owed(row)));
          setAction("pay");
        } else if (e.key === "Escape") close();
      }}
      tabIndex={-1}
    >
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-semibold text-lg tracking-tight">Owed to Meridian</h1>
          <p className="text-muted-foreground text-sm">
            {open.length} open invoices across {places.length} locations
          </p>
        </div>
        <dl className="flex gap-8 text-right max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:gap-x-4 max-sm:gap-y-3 max-sm:text-left">
          <div className="max-sm:col-span-2">
            <dt className="text-muted-foreground text-xs">Outstanding</dt>
            <dd className="font-semibold text-2xl tabular-nums tracking-tight">{money(total)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Late</dt>
            <dd className="font-semibold text-2xl text-status-orange tabular-nums tracking-tight max-sm:text-xl">{money(lateSum)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground text-xs">Likely within 30 days</dt>
            <dd className="font-semibold text-2xl text-success tabular-nums tracking-tight max-sm:text-xl">{money(likely)}</dd>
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
                {b.count} {b.count === 1 ? "invoice" : "invoices"} · {Math.round(b.odds * 100)}% likely
              </span>
            </button>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-56 max-sm:w-full">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search invoices" className="pl-8" onChange={(e) => setQuery(e.target.value)} placeholder="Member or invoice" ref={searchRef} value={query} />
          <Kbd className="absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>
        </div>
        <div className="flex flex-wrap gap-1">
          {[null, ...places].map((p) => (
            <button
              aria-pressed={place === p}
              className={cn("focus-ring whitespace-nowrap rounded-full border px-2.5 py-1 text-xs transition-colors", place === p ? "border-primary/40 bg-primary/10" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
              key={p ?? "all"}
              onClick={() => setPlace(p)}
              type="button"
            >
              {p ?? "All places"}
            </button>
          ))}
        </div>
        <SegmentedControl aria-label="Group" className="ml-auto" onValueChange={(v) => v && setByMember(v === "member")} value={byMember ? "member" : "invoice"}>
          <SegmentedControlItem size="sm" value="invoice">
            By invoice
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="member">
            By member
          </SegmentedControlItem>
        </SegmentedControl>
        <Button onClick={exportCsv} size="sm" variant="ghost">
          <DownloadIcon className="size-3.5" /> CSV
        </Button>
      </div>

      <div className={cn("grid items-start gap-4", row && "xl:grid-cols-[1fr_22rem]")}>
        <div className="overflow-hidden rounded-xl border bg-card" ref={listRef}>
          <div className="grid grid-cols-[2rem_6rem_1fr_7rem_8rem_7rem] items-center gap-3 border-b px-3 py-2 text-muted-foreground text-xs max-md:grid-cols-[2rem_1fr_6rem]">
            <Checkbox
              aria-label="Choose every invoice shown"
              checked={allOn}
              onCheckedChange={(on) => setChosen((c) => new Set(on ? [...c, ...shown.map((r) => r.id)] : [...c].filter((id) => !shown.some((r) => r.id === id))))}
            />
            <span className="max-md:hidden">Invoice</span>
            {(
              [
                ["customer", "Member", ""],
                ["amount", "Owed", "justify-end"],
                ["late", "Age", "max-md:hidden"],
              ] as const
            ).map(([key, label, extra]) => (
              <button className={cn("focus-ring flex items-center gap-1 rounded hover:text-foreground", extra, sort.key === key && "text-foreground")} key={key} onClick={() => sortBy(key)} type="button">
                {label}
                {sort.key === key && (sort.dir === -1 ? <ArrowDownIcon className="size-3" variant="stroke" /> : <ArrowUpIcon className="size-3" variant="stroke" />)}
              </button>
            ))}
            <span className="max-md:hidden">Reminded</span>
          </div>
          <ContentSwap id={`${byMember}-${bucket}-${place}`}>
            {groups.map((g) => (
              <div key={g.key}>
                {byMember && (
                  <div className="flex items-center justify-between border-b bg-muted/30 px-3 py-1.5 text-xs">
                    <span className="font-medium">{g.key}</span>
                    <span className="text-muted-foreground tabular-nums">
                      {g.rows.length} {g.rows.length === 1 ? "invoice" : "invoices"} · {money(g.rows.reduce((n, r) => n + owed(r), 0))}
                    </span>
                  </div>
                )}
                <ul>
                  <AnimatePresence initial={false}>
                    {g.rows.map((r) => {
                      const b = bucketOf(r.late);
                      return (
                        <motion.li
                          animate={{ opacity: 1 }}
                          className={cn(
                            "grid grid-cols-[2rem_6rem_1fr_7rem_8rem_7rem] items-center gap-3 border-b px-3 py-2.5 text-sm last:border-b-0 max-md:grid-cols-[2rem_1fr_6rem]",
                            chosen.has(r.id) && "bg-selected/40",
                            openId === r.id && "bg-accent/60",
                          )}
                          exit={{ opacity: 0 }}
                          initial={reduce ? false : { opacity: 0 }}
                          key={r.id}
                          layout={reduce ? false : "position"}
                          transition={spring.snappy}
                        >
                          <Checkbox aria-label={`Choose ${r.number}`} checked={chosen.has(r.id)} onCheckedChange={(on) => toggle(r.id, on === true)} />
                          <span className="font-mono text-muted-foreground text-xs max-md:hidden">{r.number}</span>
                          <button
                            className="focus-ring flex min-w-0 flex-col rounded text-left"
                            onClick={() => {
                              setOpenId(r.id);
                              setAction(null);
                            }}
                            type="button"
                          >
                            <span className="flex items-center gap-2">
                              <span className="truncate font-medium">{r.customer}</span>
                              {r.status === "disputed" && <span className="shrink-0 rounded-full bg-warning/15 px-1.5 text-2xs text-warning-foreground">Disputed</span>}
                              {r.status === "plan" && <span className="shrink-0 rounded-full bg-primary/10 px-1.5 text-2xs text-primary">Plan</span>}
                            </span>
                            <span className="truncate text-muted-foreground text-xs">{r.location}</span>
                          </button>
                          <span className="text-right tabular-nums">
                            {money(owed(r))}
                            {r.paid > 0 && <span className="block text-muted-foreground text-xs">of {money(r.amount)}</span>}
                          </span>
                          <span className={cn("text-xs max-md:hidden", b.text)}>{r.late > 0 ? `${countDays(r.late)} late` : r.late === 0 ? "Due today" : `Due in ${countDays(-r.late)}`}</span>
                          <span className={cn("text-xs max-md:hidden", r.reminded === "Just now" ? "text-success" : "text-muted-foreground")}>{r.reminded ?? "Never"}</span>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </div>
            ))}
            {shown.length === 0 && <p className="py-10 text-center text-muted-foreground text-sm">Nothing matches. {query ? `No member or invoice like “${query}”.` : ""}</p>}
          </ContentSwap>
          {paidToday.length > 0 && (
            <p className="border-t bg-success/5 px-3 py-2 text-success text-xs">
              Closed today: {paidToday.map((r) => `${r.number} ${r.status === "paid" ? "paid" : "written off"}`).join(", ")}
            </p>
          )}
        </div>

        {/* One invoice */}
        <AnimatePresence initial={false}>
          {row && (
            <motion.aside
              animate={{ opacity: 1, x: 0 }}
              aria-label={row.number}
              className="flex flex-col gap-3 rounded-xl border bg-card p-4 xl:sticky xl:top-4"
              ref={panelRef}
              exit={{ opacity: 0, x: 8 }}
              initial={reduce ? false : { opacity: 0, x: 8 }}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <ContentSwap className="flex flex-col gap-3" id={`${row.id}-${action}`}>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-muted-foreground text-xs">{row.number}</p>
                    <h2 className="truncate font-semibold">{row.customer}</h2>
                  </div>
                  <Button aria-label="Close" onClick={close} size="icon-xs" variant="ghost">
                    <XIcon className="size-3" variant="stroke" />
                  </Button>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums">
                  <div>
                    <dt className="text-muted-foreground text-xs">Owed</dt>
                    <dd className="font-medium">{money(owed(row))}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-xs">Due</dt>
                    <dd className={bucketOf(row.late).text}>
                      {due(row.late)}
                      {row.late > 0 ? `, ${row.late}d late` : ""}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-muted-foreground text-xs">Reminders go to</dt>
                    <dd className="truncate">{row.contact}</dd>
                  </div>
                </dl>
                {row.status === "disputed" && <p className="rounded-lg bg-warning/10 p-2.5 text-xs">Disputed: {row.note}</p>}

                {action === null && (
                  <>
                    <ol className="flex flex-col gap-1.5 border-l pl-3 text-xs">
                      <li className="text-muted-foreground">Sent {due(row.late + 30)}</li>
                      {row.reminded && row.reminded !== "Just now" && <li className="text-muted-foreground">Reminded {row.reminded}</li>}
                      {row.history.map((h) => (
                        <li key={`${h.when}-${h.text}`}>
                          {h.text} <span className="text-muted-foreground">· {h.when}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Button onClick={() => setAction("remind")} size="sm">
                        <MailIcon className="size-3.5" /> Remind <Kbd>R</Kbd>
                      </Button>
                      <Button
                        onClick={() => {
                          setPayAmount(String(owed(row)));
                          setAction("pay");
                        }}
                        size="sm"
                        variant="outline"
                      >
                        Record payment
                      </Button>
                      <Button disabled={row.status === "plan" || owed(row) < 1000} onClick={() => setAction("plan")} size="sm" variant="outline">
                        Payment plan
                      </Button>
                      {row.status === "disputed" ? (
                        <Button
                          onClick={() => {
                            change((r) => ({ ...r, history: [...r.history, { text: "Dispute resolved", when: "Just now" }], note: undefined, status: "open" }), [row.id], `${row.number} back to open`);
                            onResolveDispute?.(row.id);
                          }}
                          size="sm"
                          variant="outline"
                        >
                          Resolve dispute
                        </Button>
                      ) : (
                        <Button onClick={() => setAction("dispute")} size="sm" variant="outline">
                          Mark disputed
                        </Button>
                      )}
                      {row.late > 90 && (
                        <Button className="col-span-2 text-destructive" onClick={() => setAction("off")} size="sm" variant="ghost">
                          Write off
                        </Button>
                      )}
                    </div>
                  </>
                )}

                {action === "remind" && (
                  <>
                    <SegmentedControl aria-label="Tone" onValueChange={(v) => v && setTone(v as Tone)} value={tone}>
                      <SegmentedControlItem size="sm" value="friendly">
                        Friendly
                      </SegmentedControlItem>
                      <SegmentedControlItem size="sm" value="firm">
                        Firm
                      </SegmentedControlItem>
                      <SegmentedControlItem disabled={row.late < 30} size="sm" value="final">
                        Final notice
                      </SegmentedControlItem>
                    </SegmentedControl>
                    <ContentSwap className="whitespace-pre-line rounded-lg border bg-background p-3 text-xs leading-relaxed" id={tone}>
                      {remindText(row)}
                    </ContentSwap>
                    <div className="flex justify-end gap-1.5">
                      <Button onClick={() => setAction(null)} size="sm" variant="ghost">
                        Back
                      </Button>
                      <Button
                        onClick={() => {
                          change((r) => ({ ...r, history: [...r.history, { text: `${tone === "final" ? "Final notice" : `${tone[0]?.toUpperCase()}${tone.slice(1)} reminder`} sent`, when: "Just now" }], reminded: "Just now" }), [row.id], `Reminder sent to ${row.contact}`);
                          onRemind?.([row.id], tone);
                          setAction(null);
                        }}
                        size="sm"
                      >
                        Send to {row.contact.split("@")[0]}
                      </Button>
                    </div>
                  </>
                )}

                {action === "pay" && (
                  <form
                    className="flex flex-col gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const n = Math.min(owed(row), Math.max(0, Number(payAmount.replace(/[^\d.]/g, "")) || 0));
                      if (!n) return;
                      const full = n >= owed(row);
                      change((r) => ({ ...r, history: [...r.history, { text: `Paid ${money(n)}`, when: "Just now" }], paid: r.paid + n, status: full ? "paid" : r.status }), [row.id], full ? `${row.number} paid in full` : `${money(n)} recorded on ${row.number}`);
                      onRecordPayment?.(row.id, n, full);
                      if (full) close();
                      else setAction(null);
                    }}
                  >
                    <label className="flex flex-col gap-1 text-xs" htmlFor="pay-amount">
                      <span className="text-muted-foreground">Amount received</span>
                      <Input id="pay-amount" inputMode="decimal" onChange={(e) => setPayAmount(e.target.value)} ref={selectOnMount} value={payAmount} />
                    </label>
                    <p className="text-muted-foreground text-xs">{Number(payAmount) < owed(row) && Number(payAmount) > 0 ? `${money(owed(row) - Number(payAmount))} would stay open.` : "Closes the invoice."}</p>
                    <div className="flex justify-end gap-1.5">
                      <Button onClick={() => setAction(null)} size="sm" type="button" variant="ghost">
                        Back
                      </Button>
                      <Button size="sm" type="submit">
                        Record
                      </Button>
                    </div>
                  </form>
                )}

                {action === "plan" && (
                  <>
                    <p className="text-sm">Split {money(owed(row))} into three monthly payments.</p>
                    <ol className="flex flex-col gap-1 rounded-lg border bg-background p-2.5 text-sm tabular-nums">
                      {planOf(owed(row)).map((d) => (
                        <li className="flex justify-between" key={d.due}>
                          <span className="text-muted-foreground">{d.due}</span>
                          <span>{money(d.amount)}</span>
                        </li>
                      ))}
                    </ol>
                    <div className="flex justify-end gap-1.5">
                      <Button onClick={() => setAction(null)} size="sm" variant="ghost">
                        Back
                      </Button>
                      <Button
                        onClick={() => {
                          change((r) => ({ ...r, history: [...r.history, { text: "Plan: 3 monthly payments from Jan 24", when: "Just now" }], status: "plan" }), [row.id], `${row.number} split into 3 payments`);
                          onPlan?.(row.id, planOf(owed(row)));
                          setAction(null);
                        }}
                        size="sm"
                      >
                        Set up plan
                      </Button>
                    </div>
                  </>
                )}

                {action === "dispute" && (
                  <>
                    <p className="text-sm">What does {row.customer} dispute?</p>
                    <div className="flex flex-wrap gap-1.5">
                      {DISPUTES.map((d) => (
                        <button
                          aria-pressed={reason === d}
                          className={cn("focus-ring rounded-full border px-2.5 py-1 text-xs", reason === d ? "border-primary/50 bg-primary/10" : "hover:bg-accent")}
                          key={d}
                          onClick={() => setReason(d)}
                          type="button"
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <p className="text-muted-foreground text-xs">Disputed invoices leave the late total and get no reminders until resolved.</p>
                    <div className="flex justify-end gap-1.5">
                      <Button onClick={() => setAction(null)} size="sm" variant="ghost">
                        Back
                      </Button>
                      <Button
                        onClick={() => {
                          change((r) => ({ ...r, history: [...r.history, { text: `Disputed: ${reason.toLowerCase()}`, when: "Just now" }], note: reason, status: "disputed" }), [row.id], `${row.number} marked disputed`);
                          onDispute?.(row.id, reason);
                          setAction(null);
                        }}
                        size="sm"
                      >
                        Mark disputed
                      </Button>
                    </div>
                  </>
                )}

                {action === "off" && (
                  <>
                    <p className="text-sm">
                      Write off {money(owed(row))}? It leaves the receivables and is booked as a loss. You can undo it for a moment.
                    </p>
                    <div className="flex justify-end gap-1.5">
                      <Button onClick={() => setAction(null)} size="sm" variant="ghost">
                        Back
                      </Button>
                      <Button
                        onClick={() => {
                          change((r) => ({ ...r, status: "written-off" }), [row.id], `${row.number} written off`);
                          onWriteOff?.(row.id, owed(row));
                          close();
                        }}
                        size="sm"
                        variant="destructive"
                      >
                        Write off {money(owed(row))}
                      </Button>
                    </div>
                  </>
                )}
              </ContentSwap>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs max-sm:hidden">
        <Kbd>J</Kbd>
        <Kbd>K</Kbd> move <Kbd>X</Kbd> pick <Kbd>R</Kbd> remind <Kbd>P</Kbd> payment <Kbd>/</Kbd> search
      </p>

      <SelectionBar count={picked.length} noun="invoice" onClear={() => setChosen(new Set())} summary={money(picked.reduce((n, r) => n + owed(r), 0))}>
        <CaesuraButton
          done={`${picked.filter((r) => r.status !== "disputed").length} reminders sent`}
          key={picked.length}
          onAct={() => {
            const sent = list.filter((r) => chosen.has(r.id) && r.status !== "disputed");
            setLast(sent);
            setList((all) => all.map((r) => (chosen.has(r.id) && r.status !== "disputed" ? { ...r, history: [...r.history, { text: "Reminder sent", when: "Just now" }], reminded: "Just now" } : r)));
            if (sent.length) onRemind?.(sent.map((r) => r.id));
          }}
          onUndo={() => restore(last)}
          pending={`Sending ${picked.length} ${picked.length === 1 ? "reminder" : "reminders"}`}
          size="sm"
        >
          Send {picked.length} {picked.length === 1 ? "reminder" : "reminders"}
        </CaesuraButton>
      </SelectionBar>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: -6 }}
            initial={reduce ? false : { opacity: 0, y: -6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            {toast.undo && (
              <button
                className="focus-ring rounded font-medium text-primary hover:underline"
                onClick={() => {
                  if (toast.undo) restore(toast.undo);
                  setToast(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring -m-1 rounded-full p-1 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
