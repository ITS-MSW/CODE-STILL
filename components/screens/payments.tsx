"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  BanIcon,
  Building2Icon,
  CheckIcon,
  CircleAlertIcon,
  CopyIcon,
  CreditCardIcon,
  DownloadIcon,
  FileTextIcon,
  ListFilterIcon,
  MailIcon,
  PaperclipIcon,
  RotateCcwIcon,
  RotateCwIcon,
  SearchIcon,
  ShieldAlertIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuTrigger } from "@/components/base/menu";
import { MoneyInput } from "@/components/base/money-input";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Spinner } from "@/components/base/spinner";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type PaymentMethod =
  | { kind: "card"; brand: string; last4: string }
  | { kind: "sepa"; bank: string; last4: string }
  | { kind: "transfer"; reference: string };

export interface Payment {
  id: string;
  member: string;
  description: string;
  amount: number;
  /** What the payment provider kept. */
  fee: number;
  method: PaymentMethod;
  status: "succeeded" | "pending" | "failed" | "disputed";
  /** When it was made, as shown. */
  at: string;
  /** When the money reaches the bank. */
  payout?: string;
  failure?: string;
  refunds?: PaymentRefund[];
  dispute?: PaymentDispute;
  /** A card update link went to the member. */
  cardLinkSent?: boolean;
  /** When receipts went to the member, as shown, oldest first. Each is an `at` that `onSendReceipts` reported. */
  receipts?: string[];
}

export interface PaymentRefund {
  amount: number;
  /** When it was made, as shown. */
  at: string;
  reason: string;
}

export interface PaymentDispute {
  reason: string;
  opened: string;
  /** The deadline to answer, as shown. */
  due: string;
  /** Evidence went to the bank. */
  sent?: boolean;
  /** Accepted: the money went back. */
  lost?: boolean;
  /** The evidence picked, sent with it. */
  evidence?: string[];
  /** The note to the bank, sent with it. */
  note?: string;
}

/** The result of retrying a failed charge. */
export type PaymentRetry = { ok: true; fee: number; payout: string } | { ok: false };

export interface PaymentsProps {
  /** ISO 4217 code, like EUR. */
  currency: string;
  payments: Payment[];
  /** A payment that arrives a few seconds after the screen opens. */
  incoming?: Omit<Payment, "fee" | "status" | "at"> & { at: string };
  /** The time now, as HH:MM. */
  now: string;
  /** The payment open in the panel, to restore after a remount. */
  initialPaymentId?: string;
  /** The panel moved to another payment. */
  onSelect?: (paymentId: string) => void;
  /** A refund was recorded on a payment. */
  onRefund?: (paymentId: string, refund: PaymentRefund) => void;
  /** Undo took that refund back. */
  onRefundUndo?: (paymentId: string, refund: PaymentRefund) => void;
  /** A retry of a failed charge finished; ok false means it failed again and nothing changed. */
  onRetry?: (paymentId: string, result: PaymentRetry) => void;
  /** A card update link was sent to the member of a failed payment. */
  onSendCardLink?: (paymentId: string) => void;
  /** A dispute changed: evidence sent or taken back, accepted, or the accept undone. Carries the whole new dispute. */
  onDisputeChange?: (paymentId: string, dispute: PaymentDispute) => void;
  /** Receipts were sent, for one payment from its panel or for the picked paid ones. Append `at` to each one's `receipts`. */
  onSendReceipts?: (paymentIds: string[], at: string) => void;
  className?: string;
}

type View = "all" | "attention" | "succeeded" | "refunded" | "failed" | "disputed";
type Method = PaymentMethod["kind"];

const REASONS = ["Asked by the member", "Charged twice", "Problem with the space", "Looks like fraud"];
const EVIDENCE = ["Signed contract", "Door access logs for December", "Invoice and cancellation terms", "Emails with the member"];
const METHODS: { value: Method; label: string }[] = [
  { label: "Card", value: "card" },
  { label: "SEPA debit", value: "sepa" },
  { label: "Bank transfer", value: "transfer" },
];

const refunded = (p: Payment) => (p.refunds ?? []).reduce((n, r) => n + r.amount, 0);
const state = (p: Payment) => {
  if (p.status === "disputed") return p.dispute?.lost ? "lost" : p.dispute?.sent ? "review" : "disputed";
  if (p.status !== "succeeded") return p.status;
  const back = refunded(p);
  return back >= p.amount ? "refunded" : back > 0 ? "partial" : "succeeded";
};
const LOOK: Record<ReturnType<typeof state>, { label: string; tone: StatusTone }> = {
  disputed: { label: "Disputed", tone: "red" },
  failed: { label: "Failed", tone: "orange" },
  lost: { label: "Dispute lost", tone: "gray" },
  partial: { label: "Part refunded", tone: "violet" },
  pending: { label: "Pending", tone: "blue" },
  refunded: { label: "Refunded", tone: "gray" },
  review: { label: "Evidence sent", tone: "amber" },
  succeeded: { label: "Paid", tone: "green" },
};
const methodLabel = (m: PaymentMethod) => (m.kind === "card" ? `${m.brand} ·· ${m.last4}` : m.kind === "sepa" ? `SEPA · ${m.bank} ·· ${m.last4}` : `Transfer · ${m.reference}`);
const MethodIcon = ({ m, className }: { m: PaymentMethod; className?: string }) => (m.kind === "card" ? <CreditCardIcon className={className} /> : <Building2Icon className={className} />);

/**
 * Payments taken from members. Filter by what needs you, search, pick
 * several to export, and run each payment from its panel: refund all or
 * part with a reason, retry a failed charge or send a card update link,
 * and answer a dispute with evidence before its deadline. New payments
 * arrive live. J and K move, X picks, R refunds, / searches.
 */
export function Payments({
  currency,
  payments: start,
  incoming,
  now,
  initialPaymentId,
  onSelect,
  onRefund,
  onRefundUndo,
  onRetry,
  onSendCardLink,
  onDisputeChange,
  onSendReceipts,
  className,
}: PaymentsProps) {
  const reduce = useReducedMotion();
  const [list, setList] = React.useState(start);
  const [view, setView] = React.useState<View | null>(null);
  const [methods, setMethods] = React.useState<Method[]>([]);
  const [query, setQuery] = React.useState("");
  const [selected, setSelected] = React.useState(initialPaymentId ?? start[0]?.id ?? "");
  const [chosen, setChosen] = React.useState<Set<string>>(new Set());
  const [fresh, setFresh] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const [refundOpen, setRefundOpen] = React.useState(0);

  const money = React.useCallback(
    (n: number) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: Number.isInteger(n) ? 0 : 2, minimumFractionDigits: Number.isInteger(n) ? 0 : 2, style: "currency" }).format(n),
    [currency],
  );

  // A new payment comes in, then clears.
  React.useEffect(() => {
    if (!incoming) return;
    const t1 = setTimeout(() => {
      setList((all) => [{ ...incoming, at: `Today, ${incoming.at}`, fee: 0, status: "pending" }, ...all]);
      setFresh(incoming.id);
    }, 4000);
    const t2 = setTimeout(() => setList((all) => all.map((p) => (p.id === incoming.id ? { ...p, fee: Math.round(incoming.amount * 0.015 * 100) / 100, payout: "Dec 30", status: "succeeded" } : p))), 7500);
    const t3 = setTimeout(() => setFresh(null), 9000);
    return () => [t1, t2, t3].forEach(clearTimeout);
  }, [incoming]);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const patch = (id: string, fn: (p: Payment) => Payment) => setList((all) => all.map((p) => (p.id === id ? fn(p) : p)));
  const select = (id: string | undefined) => {
    if (!id || id === selected) return;
    setSelected(id);
    onSelect?.(id);
  };

  // Each change lands here first, then reaches the host.
  const refund = (p: Payment, r: PaymentRefund) => {
    patch(p.id, (x) => ({ ...x, refunds: [...(x.refunds ?? []), r] }));
    say(`Refunded ${money(r.amount)} to ${p.member}`, () => {
      patch(p.id, (x) => ({ ...x, refunds: (x.refunds ?? []).filter((y) => y !== r) }));
      onRefundUndo?.(p.id, r);
    });
    onRefund?.(p.id, r);
  };
  const retried = (p: Payment, result: PaymentRetry) => {
    if (result.ok) {
      patch(p.id, (x) => ({ ...x, failure: undefined, fee: result.fee, payout: result.payout, status: "succeeded" }));
      say(`${money(p.amount)} from ${p.member} went through`);
    }
    onRetry?.(p.id, result);
  };
  const sendCardLink = (p: Payment) => {
    patch(p.id, (x) => ({ ...x, cardLinkSent: true }));
    onSendCardLink?.(p.id);
  };
  const changeDispute = (p: Payment, next: PaymentDispute, text?: string, undoable?: boolean) => {
    const before = p.dispute;
    patch(p.id, (x) => ({ ...x, dispute: next }));
    if (text)
      say(
        text,
        undoable && before
          ? () => {
              patch(p.id, (x) => ({ ...x, dispute: before }));
              onDisputeChange?.(p.id, before);
            }
          : undefined,
      );
    onDisputeChange?.(p.id, next);
  };
  const sendReceipts = (ids: string[], text: string) => {
    if (!ids.length) return;
    const at = `Today, ${now}`;
    const all = new Set(ids);
    setList((rows) => rows.map((p) => (all.has(p.id) ? { ...p, receipts: [...(p.receipts ?? []), at] } : p)));
    say(text);
    onSendReceipts?.(ids, at);
  };

  const inView = (p: Payment, v: View | null) => {
    const s = state(p);
    if (!v || v === "all") return true;
    if (v === "attention") return s === "failed" || s === "disputed";
    if (v === "refunded") return s === "refunded" || s === "partial";
    if (v === "disputed") return s === "disputed" || s === "review" || s === "lost";
    return s === v || (v === "succeeded" && s === "pending");
  };
  const q = query.trim().toLowerCase();
  const matches = (p: Payment) => (!methods.length || methods.includes(p.method.kind)) && (!q || `${p.member} ${p.description} ${p.id} ${methodLabel(p.method)} ${p.amount}`.toLowerCase().includes(q));
  const shown = list.filter((p) => inView(p, view) && matches(p));
  const count = (v: View) => list.filter((p) => inView(p, v) && matches(p)).length;
  const current = shown.find((p) => p.id === selected) ?? shown[0];

  const settled = list.filter((p) => p.status === "succeeded");
  const collected = settled.reduce((n, p) => n + p.amount - refunded(p), 0);
  const back = list.reduce((n, p) => n + refunded(p), 0);
  const failing = list.filter((p) => state(p) === "failed");
  const disputes = list.filter((p) => state(p) === "disputed");

  const exportCsv = (rows: Payment[]) => {
    const lines = rows.map((p) => [p.id, p.member, `"${p.description}"`, p.amount, refunded(p), LOOK[state(p)].label, methodLabel(p.method), `"${p.at}"`].join(","));
    const blob = new Blob([["Payment,Member,Description,Amount,Refunded,Status,Method,Date", ...lines].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "payments.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    say(`Exported ${rows.length} ${rows.length === 1 ? "payment" : "payments"}`);
  };

  const onKey = (e: React.KeyboardEvent) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]");
    if (e.key === "Escape" && typing) return (e.target as HTMLElement).blur();
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const i = shown.findIndex((p) => p.id === current?.id);
    if (e.key === "j" || e.key === "ArrowDown") {
      e.preventDefault();
      select(shown[Math.min(shown.length - 1, i + 1)]?.id);
    } else if (e.key === "k" || e.key === "ArrowUp") {
      e.preventDefault();
      select(shown[Math.max(0, i - 1)]?.id);
    } else if (e.key === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if (e.key === "x" && current) {
      toggle(current.id, !chosen.has(current.id));
    } else if (e.key === "r" && current && state(current) !== "failed" && current.status === "succeeded" && refunded(current) < current.amount) {
      setRefundOpen((n) => n + 1);
    }
  };
  function toggle(id: string, on: boolean) {
    setChosen((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  const picked = list.filter((p) => chosen.has(p.id));
  const receiptable = picked.filter((p) => p.status === "succeeded");
  const allChosen = shown.length > 0 && shown.every((p) => chosen.has(p.id));

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative grid min-h-0 grid-rows-[minmax(0,3fr)_minmax(0,2fr)] overflow-hidden rounded-2xl border bg-background outline-none lg:grid-cols-[1fr_24rem] lg:grid-rows-1", className)} onKeyDown={onKey} tabIndex={-1}>
      {/* Under 640px the figures and filters scroll away with the list, so more rows fit. */}
      <section className="flex min-h-0 min-w-0 flex-col max-sm:overflow-y-auto">
        <header className="flex flex-col gap-4 border-b p-5">
          <div className="flex items-center gap-3">
            <h1 className="mr-auto font-semibold text-lg tracking-tight">Payments</h1>
            <Button onClick={() => exportCsv(shown)} size="sm" variant="ghost">
              <DownloadIcon className="size-3.5" /> Export
            </Button>
          </div>
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Figure label="Collected this month" value={money(collected)} />
            <Figure label="Refunded" value={money(back)} />
            <Figure action={failing.length ? () => setView("failed") : undefined} label="Failed, to retry" tone={failing.length ? "warn" : undefined} value={String(failing.length)} />
            <Figure action={disputes.length ? () => setView("disputed") : undefined} label={disputes.length ? `Disputes, first due ${disputes[0]?.dispute?.due}` : "Disputes"} tone={disputes.length ? "bad" : undefined} value={String(disputes.length)} />
          </dl>
        </header>

        <div className="flex flex-wrap items-center gap-2 border-b px-5 py-2.5">
          <FilterChips
            all="All"
            aria-label="Show"
            onValueChange={setView}
            options={[
              { count: count("attention"), label: "Needs you", value: "attention" },
              { count: count("succeeded"), label: "Paid", value: "succeeded" },
              { count: count("refunded"), label: "Refunded", value: "refunded" },
              { count: count("failed"), label: "Failed", value: "failed" },
              { count: count("disputed"), label: "Disputed", value: "disputed" },
            ]}
            value={view}
          />
          <div className="ml-auto flex items-center gap-1.5">
            <Menu>
              <MenuTrigger render={<Button aria-label="Payment method" size="sm" variant={methods.length ? "secondary" : "ghost"} />}>
                <ListFilterIcon className="size-3.5" />
                {methods.length ? `${methods.length} method${methods.length > 1 ? "s" : ""}` : "Method"}
              </MenuTrigger>
              <MenuContent align="end">
                {METHODS.map((m) => (
                  <MenuCheckboxItem checked={methods.includes(m.value)} key={m.value} onCheckedChange={(on) => setMethods((all) => (on ? [...all, m.value] : all.filter((x) => x !== m.value)))} value={m.value}>
                    {m.label}
                  </MenuCheckboxItem>
                ))}
              </MenuContent>
            </Menu>
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label="Search payments" className="w-44 pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search" ref={search} size="sm" value={query} />
              {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto max-sm:flex-none max-sm:overflow-visible">
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-background/95 text-left text-muted-foreground text-xs backdrop-blur">
              <tr className="border-b">
                <th className="w-10 py-2 pl-5 font-normal">
                  <Checkbox aria-label="Choose all shown" checked={allChosen} onCheckedChange={(on) => setChosen(on === true ? new Set([...chosen, ...shown.map((p) => p.id)]) : new Set())} />
                </th>
                <th className="py-2 font-normal">Member</th>
                <th className="hidden w-px whitespace-nowrap py-2 pr-6 font-normal md:table-cell">Method</th>
                <th className="w-px whitespace-nowrap py-2 pr-6 font-normal">Status</th>
                <th className="hidden w-px whitespace-nowrap py-2 pr-6 font-normal sm:table-cell">Date</th>
                <th className="w-px whitespace-nowrap py-2 pr-5 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {shown.map((p) => {
                  const s = state(p);
                  const on = p.id === current?.id;
                  return (
                    <motion.tr
                      animate={{ opacity: 1 }}
                      aria-selected={on}
                      className={cn("cursor-default border-b transition-colors duration-(--duration-fast)", on ? "bg-accent" : "hover:bg-accent/50", fresh === p.id && "bg-primary/8")}
                      exit={{ opacity: 0 }}
                      initial={reduce ? false : { opacity: 0 }}
                      key={p.id}
                      layout={reduce ? false : "position"}
                      onClick={() => select(p.id)}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <td className="py-2.5 pl-5">
                        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
                        <span onClick={(e) => e.stopPropagation()}>
                          <Checkbox aria-label={`Choose ${p.id}`} checked={chosen.has(p.id)} onCheckedChange={(v) => toggle(p.id, v === true)} />
                        </span>
                      </td>
                      <td className="max-w-0 py-2.5 pr-6">
                        <span className="block truncate font-medium">{p.member}</span>
                        <span className="block truncate text-muted-foreground text-xs">{p.description}</span>
                      </td>
                      <td className="hidden py-2.5 pr-6 text-muted-foreground text-xs md:table-cell">
                        <span className="flex items-center gap-1.5 whitespace-nowrap">
                          <MethodIcon className="size-3.5" m={p.method} /> {methodLabel(p.method)}
                        </span>
                      </td>
                      <td className="py-2.5 pr-6">
                        <StatusPill live={s === "pending"} tone={LOOK[s].tone}>
                          {LOOK[s].label}
                        </StatusPill>
                      </td>
                      <td className="hidden whitespace-nowrap py-2.5 pr-6 text-muted-foreground text-xs sm:table-cell">{p.at}</td>
                      <td className="whitespace-nowrap py-2.5 pr-5 text-right tabular-nums">
                        <span className={cn(s === "refunded" || s === "lost" ? "text-muted-foreground line-through" : s === "failed" && "text-muted-foreground")}>{money(p.amount)}</span>
                        {s === "partial" && <span className="block text-muted-foreground text-xs">−{money(refunded(p))}</span>}
                      </td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
          {shown.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground text-sm">
              Nothing matches.
              <Button
                onClick={() => {
                  setQuery("");
                  setView(null);
                  setMethods([]);
                }}
                size="sm"
                variant="outline"
              >
                Clear filters
              </Button>
            </div>
          )}
        </div>
      </section>

      <aside aria-label="Payment details" className="flex min-h-0 flex-col overflow-y-auto border-t bg-card/40 lg:border-t-0 lg:border-l">
        <ContentSwap className="flex flex-col" id={current?.id ?? "none"}>
          {current ? (
            <Detail
              currency={currency}
              key={current.id}
              money={money}
              now={now}
              onCardLink={() => sendCardLink(current)}
              onDispute={(next, text, undoable) => changeDispute(current, next, text, undoable)}
              onReceipt={() => sendReceipts([current.id], `Receipt sent to ${current.member}`)}
              onRefund={(r) => refund(current, r)}
              onRetried={(result) => retried(current, result)}
              payment={current}
              refundSignal={refundOpen}
            />
          ) : (
            <p className="p-6 text-muted-foreground text-sm">Pick a payment.</p>
          )}
        </ContentSwap>
      </aside>

      <SelectionBar className="max-lg:absolute max-lg:inset-x-0 max-lg:bottom-3 max-lg:mx-auto max-lg:w-[min(40rem,calc(100%-2rem))]" count={picked.length} noun="payment" onClear={() => setChosen(new Set())} summary={money(picked.reduce((n, p) => n + p.amount - refunded(p), 0))}>
        <Button onClick={() => exportCsv(picked)} size="sm" variant="secondary">
          <DownloadIcon className="size-3.5" /> Export
        </Button>
        <Button
          disabled={!receiptable.length}
          onClick={() => sendReceipts(receiptable.map((p) => p.id), `Sent ${receiptable.length} ${receiptable.length === 1 ? "receipt" : "receipts"}`)}
          size="sm"
          title={receiptable.length < picked.length ? `${picked.length - receiptable.length} not paid yet` : undefined}
          variant="secondary"
        >
          <MailIcon className="size-3.5" /> {receiptable.length && receiptable.length < picked.length ? `Send ${receiptable.length} ${receiptable.length === 1 ? "receipt" : "receipts"}` : "Send receipts"}
        </Button>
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
                  toast.undo?.();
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

function Figure({ label, value, tone, action }: { label: string; value: string; tone?: "warn" | "bad"; action?: () => void }) {
  const body = (
    <>
      <dt className="truncate text-muted-foreground text-xs">{label}</dt>
      <dd className={cn("font-semibold text-xl tabular-nums tracking-tight", tone === "warn" && "text-warning-foreground", tone === "bad" && "text-destructive")}>{value}</dd>
    </>
  );
  return action ? (
    <button className="focus-ring -m-1.5 flex flex-col rounded-lg p-1.5 text-left transition-colors hover:bg-accent" onClick={action} type="button">
      {body}
    </button>
  ) : (
    <div className="flex flex-col">{body}</div>
  );
}

interface DetailProps {
  payment: Payment;
  currency: string;
  money: (n: number) => string;
  now: string;
  refundSignal: number;
  onRefund: (refund: PaymentRefund) => void;
  onRetried: (result: PaymentRetry) => void;
  onCardLink: () => void;
  onDispute: (next: PaymentDispute, toast?: string, undoable?: boolean) => void;
  onReceipt: () => void;
}

function Detail({ payment: p, currency, money, now, refundSignal, onRefund, onRetried, onCardLink, onDispute, onReceipt }: DetailProps) {
  const reduce = useReducedMotion();
  const s = state(p);
  const left = p.amount - refunded(p);
  const [tab, setTab] = React.useState("overview");
  const [refunding, setRefunding] = React.useState(false);
  const [amount, setAmount] = React.useState<number | null>(left);
  const [reason, setReason] = React.useState(REASONS[0]);
  const [retry, setRetry] = React.useState<"idle" | "trying" | "again">("idle");
  const linkSent = p.cardLinkSent ?? false;
  const lastReceipt = p.receipts?.at(-1);
  const [evidence, setEvidence] = React.useState<string[]>(p.dispute?.evidence ?? []);
  const [note, setNote] = React.useState(p.dispute?.note ?? "");
  const [copied, setCopied] = React.useState(false);
  const seen = React.useRef(refundSignal);

  React.useEffect(() => {
    if (refundSignal === seen.current) return;
    seen.current = refundSignal;
    setTab("overview");
    setAmount(left);
    setRefunding(true);
  }, [refundSignal, left]);

  const net = p.amount - p.fee - refunded(p);
  const events = [
    { at: p.at, text: p.status === "failed" ? "Charge attempted" : "Payment created" },
    ...(p.status === "failed" ? [{ at: p.at, text: p.failure ?? "Declined", tone: "bad" as const }] : []),
    ...(p.status === "succeeded" || p.status === "disputed" ? [{ at: p.at, text: `Paid with ${methodLabel(p.method)}` }] : []),
    ...(p.payout && p.status === "succeeded" ? [{ at: p.payout, text: `Paid out to Meridian's bank, ${money(p.amount - p.fee)}` }] : []),
    ...(p.refunds ?? []).map((r) => ({ at: r.at, text: `Refunded ${money(r.amount)}: ${r.reason}` })),
    ...(p.receipts ?? []).map((at) => ({ at, text: "Receipt sent" })),
    ...(p.dispute ? [{ at: p.dispute.opened, text: `Dispute opened: ${p.dispute.reason}`, tone: "bad" as const }] : []),
    ...(p.dispute?.sent ? [{ at: "Today", text: "Evidence sent to the bank" }] : []),
    ...(p.dispute?.lost ? [{ at: "Today", text: "Dispute accepted, money returned" }] : []),
  ];

  return (
    <div className="flex flex-col gap-5 p-5">
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <StatusPill live={s === "pending"} tone={LOOK[s].tone}>
            {LOOK[s].label}
          </StatusPill>
          <button
            className="focus-ring ml-auto flex items-center gap-1 rounded font-mono text-muted-foreground text-xs hover:text-foreground"
            onClick={() => {
              navigator.clipboard?.writeText(p.id).catch(() => undefined);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }}
            type="button"
          >
            {copied ? <CheckIcon className="size-3" variant="stroke" /> : <CopyIcon className="size-3" />}
            {p.id}
          </button>
        </div>
        <p className={cn("font-semibold text-3xl tabular-nums tracking-tight", (s === "refunded" || s === "lost") && "text-muted-foreground line-through")}>{money(p.amount)}</p>
        <p className="flex items-center gap-2 text-sm">
          <GradientAvatar name={p.member} size="xs" />
          <span className="font-medium">{p.member}</span>
          <span className="truncate text-muted-foreground">· {p.description}</span>
        </p>
      </div>

      <SegmentedControl aria-label="Section" onValueChange={(v) => v && setTab(v)} value={tab}>
        <SegmentedControlItem size="sm" value="overview">
          Overview
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="timeline">
          Timeline
        </SegmentedControlItem>
      </SegmentedControl>

      <ContentSwap className="flex flex-col gap-5" id={tab}>
        {tab === "timeline" ? (
          <ol className="relative flex flex-col gap-4 border-l pl-4">
            {events.map((e, i) => (
              // oxlint-disable-next-line react/no-array-index-key
              <li className="relative flex flex-col gap-0.5" key={i}>
                <span aria-hidden className={cn("absolute top-1.5 -left-[1.3rem] size-2 rounded-full ring-4 ring-background", "tone" in e && e.tone === "bad" ? "bg-destructive" : "bg-muted-foreground/60")} />
                <span className="text-sm">{e.text}</span>
                <span className="text-muted-foreground text-xs">{e.at}</span>
              </li>
            ))}
          </ol>
        ) : (
          <>
            {/* What needs doing */}
            {s === "failed" && (
              <div className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning/8 p-3 text-sm">
                <p className="flex items-start gap-2">
                  <CircleWarn /> {retry === "again" ? "It failed again: the card is still expired." : p.failure}
                </p>
                <div className="flex flex-wrap gap-2">
                  {retry !== "again" && (
                    <Button
                      disabled={retry === "trying"}
                      onClick={() => {
                        setRetry("trying");
                        setTimeout(
                          () => {
                            if (p.failure?.includes("expired")) {
                              setRetry("again");
                              onRetried({ ok: false });
                            } else {
                              setRetry("idle");
                              onRetried({ fee: Math.round(p.amount * 0.015 * 100) / 100, ok: true, payout: "Dec 31" });
                            }
                          },
                          reduce ? 0 : 1600,
                        );
                      }}
                      size="sm"
                    >
                      {retry === "trying" ? <Spinner className="size-3.5" /> : <RotateCwIcon className="size-3.5" />}
                      {retry === "trying" ? "Trying the card" : "Retry now"}
                    </Button>
                  )}
                  <Button disabled={linkSent} onClick={onCardLink} size="sm" variant={retry === "again" ? "default" : "outline"}>
                    {linkSent ? <CheckIcon className="size-3.5" variant="stroke" /> : <MailIcon className="size-3.5" />}
                    {linkSent ? "Card update link sent" : "Send card update link"}
                  </Button>
                </div>
              </div>
            )}

            {s === "disputed" && p.dispute && (
              <div className="flex flex-col gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
                <p className="flex items-start gap-2">
                  <ShieldAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
                  <span>
                    {p.dispute.reason} <span className="text-muted-foreground">Answer by {p.dispute.due}.</span>
                  </span>
                </p>
                <fieldset className="flex flex-col gap-1.5">
                  <legend className="mb-1 text-muted-foreground text-xs">Evidence</legend>
                  {EVIDENCE.map((e) => (
                    // oxlint-disable-next-line jsx-a11y/label-has-associated-control
                    <label className="flex cursor-pointer items-center gap-2" key={e}>
                      <Checkbox checked={evidence.includes(e)} onCheckedChange={(on) => setEvidence((all) => (on ? [...all, e] : all.filter((x) => x !== e)))} />
                      <span className={cn(evidence.includes(e) && "text-foreground", !evidence.includes(e) && "text-muted-foreground")}>{e}</span>
                      {evidence.includes(e) && <PaperclipIcon className="ml-auto size-3 text-muted-foreground" />}
                    </label>
                  ))}
                </fieldset>
                <textarea
                  aria-label="Note to the bank"
                  className="min-h-14 resize-y rounded-lg border bg-background px-2.5 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="What happened, in a line or two"
                  value={note}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <CaesuraButton
                    disabled={evidence.length < 2}
                    done="Evidence sent"
                    onAct={() => p.dispute && onDispute({ ...p.dispute, evidence, note: note.trim() || undefined, sent: true }, "Evidence sent to the bank")}
                    onUndo={() => p.dispute && onDispute({ ...p.dispute, sent: false })}
                    pending="Sending"
                    size="sm"
                  >
                    Send evidence
                  </CaesuraButton>
                  <Button onClick={() => p.dispute && onDispute({ ...p.dispute, lost: true }, "Dispute accepted", true)} size="sm" variant="ghost">
                    Accept dispute
                  </Button>
                  {evidence.length < 2 && <span className="text-muted-foreground text-xs">Attach at least two</span>}
                </div>
              </div>
            )}

            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <Row label="Method">
                <span className="flex items-center gap-1.5">
                  <MethodIcon className="size-3.5 text-muted-foreground" m={p.method} />
                  {methodLabel(p.method)}
                </span>
              </Row>
              <Row label="Date">{p.at}</Row>
              <Row label="Fee">{p.fee ? money(p.fee) : "None"}</Row>
              <Row label="You keep">
                <span className="tabular-nums">{p.status === "succeeded" ? money(net) : "—"}</span>
              </Row>
              <Row label="Paid out">{p.payout ?? (s === "pending" ? `Expected after ${now}` : "—")}</Row>
              <Row label="Refunded">{refunded(p) ? money(refunded(p)) : "—"}</Row>
            </dl>

            {/* Refund */}
            {p.status === "succeeded" && left > 0 && (
              <div className="flex flex-col gap-3 rounded-xl border bg-card p-3">
                {!refunding ? (
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={() => {
                        setAmount(left);
                        setRefunding(true);
                      }}
                      size="sm"
                      variant="outline"
                    >
                      <RotateCcwIcon className="size-3.5" /> Refund
                    </Button>
                    <Kbd>R</Kbd>
                    <Button className="ml-auto" onClick={onReceipt} size="sm" title={lastReceipt ? `Last sent ${lastReceipt}` : undefined} variant="ghost">
                      {lastReceipt ? <CheckIcon className="size-3.5" variant="stroke" /> : <FileTextIcon className="size-3.5" />}
                      {lastReceipt ? "Resend receipt" : "Send receipt"}
                    </Button>
                  </div>
                ) : (
                  <motion.div animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-3" initial={reduce ? false : { opacity: 0, y: 4 }} transition={spring.snappy}>
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm">Refund</p>
                      <button aria-label="Close refund" className="focus-ring rounded p-1 text-muted-foreground hover:text-foreground" onClick={() => setRefunding(false)} type="button">
                        <XIcon className="size-3.5" variant="stroke" />
                      </button>
                    </div>
                    <MoneyInput aria-label="Amount to refund" currency={currency} max={left} min={0} onValueChange={setAmount} value={amount} />
                    <div className="flex gap-1">
                      {[left, Math.round(left / 2)].map((v, i) => (
                        <button
                          className={cn("focus-ring rounded-full border px-2 py-0.5 text-xs", amount === v ? "border-ring/50 bg-accent text-foreground" : "text-muted-foreground hover:bg-accent")}
                          key={v}
                          onClick={() => setAmount(v)}
                          type="button"
                        >
                          {i === 0 ? `All of ${money(v)}` : `Half, ${money(v)}`}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Reason">
                      {REASONS.map((r) => (
                        <button
                          aria-checked={reason === r}
                          className={cn("focus-ring rounded-md border px-2 py-1 text-xs transition-colors", reason === r ? "border-ring/50 bg-accent text-foreground" : "text-muted-foreground hover:bg-accent")}
                          key={r}
                          onClick={() => setReason(r)}
                          role="radio"
                          type="button"
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                    {reason === "Looks like fraud" && <p className="text-muted-foreground text-xs">The card will be blocked for future bookings.</p>}
                    <Button
                      disabled={!amount || amount > left}
                      onClick={() => {
                        onRefund({ amount: amount ?? 0, at: `Today, ${now}`, reason: reason ?? "" });
                        setRefunding(false);
                      }}
                      size="sm"
                    >
                      {amount && amount > left ? `At most ${money(left)}` : `Refund ${money(amount ?? 0)}`}
                    </Button>
                  </motion.div>
                )}
              </div>
            )}
            {s === "refunded" && (
              <p className="flex items-center gap-2 text-muted-foreground text-sm">
                <BanIcon className="size-3.5" /> Fully refunded.
              </p>
            )}
          </>
        )}
      </ContentSwap>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="truncate">{children}</dd>
    </div>
  );
}

function CircleWarn() {
  return <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning" />;
}
