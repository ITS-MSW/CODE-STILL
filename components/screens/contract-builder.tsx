"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, CircleAlertIcon, ClockIcon, EyeIcon, MinusIcon, PlusIcon, SendIcon, ShieldCheckIcon, XIcon } from "@/components/base/icons";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ContractPlan {
  id: string;
  name: string;
  perSeat: number;
  note: string;
}

export interface ContractTerm {
  months: number;
  /** 0 to 1, taken off every month for committing this long. */
  discount: number;
}

export interface ContractSigner {
  name: string;
  role: string;
}

export interface ContractAddon {
  id: string;
  name: string;
  /** Per unit, per month. */
  price: number;
  unit: string;
}

export interface ContractBuilderProps {
  currency: string;
  customer: string;
  location: string;
  /** In words, as the contract states it. */
  start: string;
  /** Month names in order, starting with the contract's first month. Repeats as needed. */
  months: string[];
  plans: ContractPlan[];
  terms: ContractTerm[];
  addons: ContractAddon[];
  seats: number;
  signers: ContractSigner[];
  /** Who signs off on a deep discount or a free month. */
  approver: string;
  /** Plan id to start on, when there is no `initialDraft`. Defaults to the second plan. */
  initialPlan?: string;
  /** A saved contract to open with every choice as it was. */
  initialDraft?: ContractDraft;
  /** The contract changed: fires once an edit settles, and once a growth marker is let go rather than while it is dragged. `monthly` has one invoice per month of the term. */
  onChange?: (draft: ContractDraft, figures: { monthly: number[]; total: number }) => void;
  /** The contract went out for signature. */
  onSend?: (draft: ContractDraft) => void;
  /** The send was undone from its button. */
  onUnsend?: () => void;
  className?: string;
}

/** Seats added from a month of the term on. */
export interface ContractGrowthStep {
  id: number;
  /** Month index in the term, 1 or later. */
  at: number;
  seats: number;
}

export interface ContractDraft {
  /** Plan id. */
  plan: string;
  /** Term in months, one of the `terms`. */
  term: number;
  /** Seats from the start. */
  seats: number;
  growth: ContractGrowthStep[];
  /** Units of each addon a month, by addon id. */
  extras: Record<string, number>;
  freeMonth: boolean;
  /** A 3% rise each year, or the price locked. */
  priceRise: "3" | "locked";
  noticeMonths: 1 | 2 | 3;
  /** A break after the first year; only counts on terms over 12 months. */
  breakClause: boolean;
}

type Ramp = ContractGrowthStep;
const FIRST_RAMPS: Ramp[] = [{ at: 6, id: 0, seats: 4 }];
const FIRST_EXTRAS: Record<string, number> = { lockers: 4 };
type Tab = "billing" | "contract" | "signing";
type Event = { at: string; text: string; who?: string };

/** How far the months beside the one in focus step aside, in px. */
const BAR_GAP = 2;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** A value in the contract text that flashes when it changes. */
function V({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.mark
      animate={{ backgroundColor: "color-mix(in oklab, var(--primary) 10%, transparent)" }}
      className="rounded px-0.5 text-foreground"
      initial={reduce ? false : { backgroundColor: "color-mix(in oklab, var(--primary) 35%, transparent)" }}
      key={String(children)}
      transition={{ duration: 0.9, ease: "easeOut" }}
    >
      {children}
    </motion.mark>
  );
}

/**
 * A membership contract you shape by moving its billing. Pick a plan,
 * seats, term and extras, set the clauses (a free first month, yearly
 * increases, notice, a break clause), and drag growth markers to the
 * months the team gets bigger. Every month's invoice is drawn, the
 * contract text updates with the changes flashing, and deep discounts
 * wait for approval before it goes out for signature.
 */
export function ContractBuilder(props: ContractBuilderProps) {
  const { currency, customer, location, start, months, plans, terms, addons, seats: initialSeats, signers, approver, initialPlan, initialDraft: saved0, className } = props;
  const reduce = useReducedMotion();
  const [plan, setPlan] = React.useState(saved0?.plan ?? (plans.some((p) => p.id === initialPlan) ? initialPlan : (plans[1]?.id ?? plans[0]?.id)));
  const [term, setTerm] = React.useState(saved0?.term ?? terms[1]?.months ?? terms[0]?.months ?? 12);
  const [seats, setSeats] = React.useState(saved0?.seats ?? initialSeats);
  const [ramps, setRamps] = React.useState<Ramp[]>(saved0?.growth ?? FIRST_RAMPS);
  const [extras, setExtras] = React.useState<Record<string, number>>(saved0?.extras ?? FIRST_EXTRAS);
  const [freeMonth, setFreeMonth] = React.useState(saved0?.freeMonth ?? false);
  const [rise, setRise] = React.useState<"locked" | "3">(saved0?.priceRise ?? "3");
  const [notice, setNotice] = React.useState(String(saved0?.noticeMonths ?? 2));
  const [breakClause, setBreakClause] = React.useState(saved0?.breakClause ?? false);
  const [tab, setTab] = React.useState<Tab>("billing");
  const [hover, setHover] = React.useState<number | null>(null);
  const [approval, setApproval] = React.useState<"none" | "asked" | "approved">("none");
  const [approvedFor, setApprovedFor] = React.useState("");
  const [events, setEvents] = React.useState<Event[]>([]);
  const [drag, setDrag] = React.useState<number | null>(null);
  // The growth marker with keyboard focus; its month is the one in focus.
  const [poked, setPoked] = React.useState<number | null>(null);
  const track = React.useRef<HTMLDivElement>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  // New growth steps get ids after the highest one a saved draft holds.
  const nextId = React.useRef(Math.max(0, ...ramps.map((r) => r.id)) + 1);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const money = (n: number) => `${currency}${Math.round(n).toLocaleString("en-US")}`;
  const chosen = plans.find((p) => p.id === plan) ?? plans[0];
  const discount = terms.find((t) => t.months === term)?.discount ?? 0;
  const live = ramps.filter((r) => r.at < term).toSorted((a, b) => a.at - b.at);
  // One month in violet: the one under the pointer, else the marker being moved, else the first invoice.
  const lit = hover ?? live.find((r) => r.id === (drag ?? poked))?.at ?? 0;
  const seatsAt = (i: number) => seats + live.filter((r) => r.at <= i).reduce((n, r) => n + r.seats, 0);
  const extrasMonthly = addons.reduce((n, a) => n + (extras[a.id] ?? 0) * a.price, 0);
  const desks = (i: number) => seatsAt(i) * (chosen?.perSeat ?? 0) * (1 - discount) * (rise === "3" ? 1.03 ** Math.floor(i / 12) : 1);
  const bill = (i: number) => (freeMonth && i === 0 ? 0 : desks(i)) + extrasMonthly;
  const bills = Array.from({ length: term }, (_, i) => bill(i));
  const total = bills.reduce((n, b) => n + b, 0);
  const peak = Math.max(...bills, 1);
  const listPrice = Array.from({ length: term }, (_, i) => seatsAt(i) * (chosen?.perSeat ?? 0) + extrasMonthly).reduce((n, b) => n + b, 0);
  const saved = listPrice - total;
  // Deep discounts and free months need a second pair of eyes.
  const gated = [discount >= 0.15 && `${Math.round(discount * 100)}% off for ${term / 12} years`, freeMonth && "a free first month", rise === "locked" && term > 24 && "no increase for 3 years"].filter(Boolean) as string[];
  const gateKey = gated.join("|");
  const needsApproval = gated.length > 0 && !(approval === "approved" && approvedFor === gateKey);
  const sent = events.length > 0;
  const signed = events.filter((e) => e.text === "Signed").length;
  const firstYear = Number(start.match(/\d{4}/)?.[0] ?? 0);
  const month = (i: number) => `${months[i % months.length]}${firstYear ? ` ${firstYear + Math.floor(i / 12)}` : ""}`;

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, reduce ? 0 : ms));

  // The host's callbacks, read from timers without going stale.
  const host = React.useRef(props);
  React.useEffect(() => {
    host.current = props;
  });
  const draftNow = (): ContractDraft => ({
    breakClause,
    extras,
    freeMonth,
    growth: ramps,
    noticeMonths: Number(notice) as ContractDraft["noticeMonths"],
    plan: plan ?? "",
    priceRise: rise,
    seats,
    term,
  });
  const snapshot = JSON.stringify(draftNow());
  const latest = React.useRef({ draft: draftNow(), figures: { monthly: bills, total }, snapshot });
  React.useEffect(() => {
    latest.current = { draft: draftNow(), figures: { monthly: bills, total }, snapshot };
  });
  /** Tells the host about the contract once edits settle; a dragged marker waits until it is let go. */
  const reported = React.useRef(snapshot);
  const settle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const report = React.useCallback(() => {
    clearTimeout(settle.current);
    const now = latest.current;
    if (now.snapshot === reported.current) return;
    reported.current = now.snapshot;
    host.current.onChange?.(now.draft, now.figures);
  }, []);
  React.useEffect(() => {
    if (snapshot === reported.current || drag !== null) return;
    settle.current = setTimeout(report, 300);
    return () => clearTimeout(settle.current);
  }, [snapshot, drag, report]);
  React.useEffect(() => report, [report]);
  const ask = () => {
    setApproval("asked");
    later(2400, () => {
      setApproval("approved");
      setApprovedFor(gateKey);
    });
  };
  const send = () => {
    report();
    host.current.onSend?.(draftNow());
    setEvents([{ at: "Now", text: "Sent for signature" }]);
    later(1800, () => setEvents((e) => [...e, { at: "Now", text: "Opened", who: signers[1]?.name }]));
    later(3200, () => setEvents((e) => [...e, { at: "Now", text: "Signed", who: signers[0]?.name }]));
    later(5200, () => setEvents((e) => [...e, { at: "Now", text: "Signed", who: signers[1]?.name }]));
  };
  const unsend = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setEvents([]);
    host.current.onUnsend?.();
  };
  const monthFromX = (clientX: number) => {
    const box = track.current?.getBoundingClientRect();
    if (!box) return 1;
    return Math.min(term - 1, Math.max(1, Math.floor(((clientX - box.left) / box.width) * term)));
  };
  const setRamp = (id: number, p: Partial<Ramp>) => setRamps((all) => all.map((r) => (r.id === id ? { ...r, ...p } : r)));

  return (
    <div className={cn("relative grid items-start gap-5 rounded-2xl border bg-background p-5 lg:grid-cols-[20rem_1fr]", className)}>
      <section className="flex flex-col gap-5">
        <header>
          <h1 className="font-semibold text-lg tracking-tight">{customer}</h1>
          <p className="text-muted-foreground text-sm">
            New membership at {location} · {sent ? (signed === signers.length ? "Signed" : "Out for signature") : "Draft"}
          </p>
        </header>

        <fieldset className="flex flex-col gap-2" disabled={sent}>
          <legend className="mb-2 text-muted-foreground text-xs">Plan</legend>
          {plans.map((p) => (
            <button
              aria-pressed={plan === p.id}
              className={cn(
                "focus-ring flex items-start justify-between gap-3 rounded-xl border bg-card p-3 text-left transition-[border-color,box-shadow] duration-(--duration-fast) disabled:opacity-60",
                plan === p.id ? "border-primary shadow-xs ring-2 ring-primary/15" : "hover:border-border-strong",
              )}
              key={p.id}
              onClick={() => setPlan(p.id)}
              type="button"
            >
              <span className="flex flex-col">
                <span className="font-medium text-sm">{p.name}</span>
                <span className="text-muted-foreground text-xs">{p.note}</span>
              </span>
              <span className="shrink-0 text-right text-sm tabular-nums">
                {money(p.perSeat)}
                <span className="block text-muted-foreground text-xs">per seat</span>
              </span>
            </button>
          ))}
        </fieldset>

        <fieldset className="flex flex-col gap-3" disabled={sent}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm">Seats from the start</span>
            <Stepper label="seats" min={1} onChange={setSeats} value={seats} />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm">Term</span>
            <SegmentedControl aria-label="Term" onValueChange={(v) => v && setTerm(Number(v))} value={String(term)}>
              {terms.map((t) => (
                <SegmentedControlItem key={t.months} value={String(t.months)}>
                  {t.months / 12} {t.months === 12 ? "year" : "years"}
                  {t.discount > 0 && <span className="text-muted-foreground text-xs">−{Math.round(t.discount * 100)}%</span>}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
        </fieldset>

        <fieldset className="flex flex-col gap-2" disabled={sent}>
          <legend className="mb-2 text-muted-foreground text-xs">Extras each month</legend>
          {addons.map((a) => (
            <div className="flex items-center justify-between gap-3" key={a.id}>
              <span className="text-sm">
                {a.name} <span className="text-muted-foreground text-xs">{money(a.price)} a {a.unit}</span>
              </span>
              <Stepper label={a.name.toLowerCase()} min={0} onChange={(n) => setExtras((e) => ({ ...e, [a.id]: n }))} value={extras[a.id] ?? 0} />
            </div>
          ))}
        </fieldset>

        <fieldset className="flex flex-col gap-3" disabled={sent}>
          <legend className="mb-2 text-muted-foreground text-xs">Clauses</legend>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>First month free</span>
            <Switch aria-label="First month free" checked={freeMonth} onCheckedChange={setFreeMonth} />
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Yearly price</span>
            <SegmentedControl aria-label="Yearly price" onValueChange={(v) => v && setRise(v as "locked" | "3")} value={rise}>
              <SegmentedControlItem size="sm" value="3">
                +3% a year
              </SegmentedControlItem>
              <SegmentedControlItem size="sm" value="locked">
                Locked
              </SegmentedControlItem>
            </SegmentedControl>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Notice</span>
            <SegmentedControl aria-label="Notice" onValueChange={(v) => v && setNotice(v)} value={notice}>
              {["1", "2", "3"].map((n) => (
                <SegmentedControlItem key={n} size="sm" value={n}>
                  {n} mo
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>
          <div className="flex items-center justify-between gap-3 text-sm">
            <span>Break after year 1</span>
            <Switch aria-label="Break after year 1" checked={breakClause} disabled={term === 12} onCheckedChange={setBreakClause} />
          </div>
        </fieldset>
      </section>

      <section className="flex min-w-0 flex-col gap-4 rounded-xl border bg-card p-4">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Fact label="First month" value={money(bills[0] ?? 0)} />
          <Fact label="Peak month" value={money(peak)} />
          <Fact label="Contract value" value={money(total)} />
          <Fact label="Off the list price" tone={saved > 0 ? "text-success" : undefined} value={money(saved)} />
        </dl>

        <SegmentedControl aria-label="View" className="self-start" onValueChange={(v) => v && setTab(v as Tab)} value={tab}>
          <SegmentedControlItem size="sm" value="billing">
            Billing
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="contract">
            Contract
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="signing">
            Signing {needsApproval && <span className="size-1.5 rounded-full bg-warning" />}
          </SegmentedControlItem>
        </SegmentedControl>

        <ContentSwap className="flex flex-col gap-3" id={tab}>
          {tab === "billing" && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-sm">Billing, month by month</p>
                <Button
                  disabled={sent || live.length >= 3}
                  onClick={() => {
                    const used = new Set(live.map((r) => r.at));
                    const at = [3, 9, 12, 18, 24, 30].find((m) => m < term && !used.has(m)) ?? 1;
                    setRamps((all) => [...all, { at, id: nextId.current++, seats: 2 }]);
                  }}
                  size="sm"
                  variant="outline"
                >
                  <PlusIcon className="size-3.5" variant="stroke" /> Add growth step
                </Button>
              </div>
              {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- bars show their month on hover; the markers are keyboard sliders */}
              <div className="@container relative flex h-48 select-none items-end gap-px pt-10" onPointerLeave={() => setHover(null)} ref={track}>
                {bills.map((b, i) => (
                  <div
                    className="flex h-full min-w-0 flex-1 flex-col justify-end"
                    // oxlint-disable-next-line react/no-array-index-key -- a month's place is its identity
                    key={i}
                    onPointerEnter={() => setHover(i)}
                    style={{
                      // The months beside the one in focus step aside from it.
                      transform: lit !== i && !reduce ? `translateX(${Math.sign(i - lit) * BAR_GAP}px)` : undefined,
                      transition: "transform var(--duration-fast) var(--ease-out)",
                    }}
                  >
                    <motion.div
                      animate={{ scaleY: peak ? Math.max(0.02, b / peak) : 0.02 }}
                      className={cn(
                        "h-full origin-bottom rounded-t-[3px] transition-colors duration-(--duration-fast)",
                        i === lit ? "bg-(--chart-focus)" : freeMonth && i === 0 && b === extrasMonthly ? "bg-(--chart-ink-3)" : live.some((r) => r.at <= i) ? "bg-(--chart-ink-1)" : "bg-(--chart-ink-2)",
                      )}
                      initial={false}
                      transition={reduce ? { duration: 0 } : spring.snappy}
                    />
                  </div>
                ))}
                {live.map((r) => (
                  <div
                    aria-label={`Month ${r.seats} more seats start`}
                    aria-valuemax={term - 1}
                    aria-valuemin={1}
                    aria-valuenow={r.at}
                    aria-valuetext={month(r.at)}
                    className={cn(
                      "focus-ring absolute inset-y-0 left-0 z-10 -ml-px w-0.5 touch-none rounded-full bg-foreground transition-transform duration-(--duration-base) ease-out motion-reduce:transition-none",
                      sent ? "cursor-default" : "cursor-ew-resize",
                      drag === r.id && "transition-none",
                    )}
                    key={r.id}
                    onKeyDown={(event) => {
                      if (sent) return;
                      if (event.key === "ArrowRight") setRamp(r.id, { at: Math.min(term - 1, r.at + 1) });
                      else if (event.key === "ArrowLeft") setRamp(r.id, { at: Math.max(1, r.at - 1) });
                      else if (event.key === "ArrowUp") setRamp(r.id, { seats: r.seats + 1 });
                      else if (event.key === "ArrowDown") setRamp(r.id, { seats: Math.max(1, r.seats - 1) });
                      else return;
                      event.preventDefault();
                    }}
                    onPointerDown={(event) => {
                      if (sent) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      setDrag(r.id);
                    }}
                    onPointerMove={(event) => {
                      if (drag === r.id) setRamp(r.id, { at: monthFromX(event.clientX) });
                    }}
                    onBlur={() => setPoked(null)}
                    onFocus={() => setPoked(r.id)}
                    onPointerUp={() => setDrag(null)}
                    role="slider"
                    // Moved by transform along the track (cqw is the track's width); it follows the pointer without easing while dragged.
                    style={{ transform: `translateX(${(r.at / term) * 100}cqw)` }}
                    tabIndex={0}
                  >
                    <span className="absolute -top-0.5 left-1/2 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full bg-foreground py-0.5 pr-1 pl-2 font-medium text-2xs text-background">
                      +{r.seats} in {month(r.at)}
                      {!sent && (
                        <button aria-label="Remove this growth step" className="rounded-full p-0.5 hover:bg-background/20" onClick={() => setRamps((all) => all.filter((x) => x.id !== r.id))} onPointerDown={(e) => e.stopPropagation()} type="button">
                          <XIcon className="size-2.5" variant="stroke" />
                        </button>
                      )}
                    </span>
                  </div>
                ))}
                <AnimatePresence>
                  {hover !== null && (
                    <motion.div
                      animate={{ opacity: 1 }}
                      className="pointer-events-none absolute top-0 z-20 -translate-x-1/2 rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md"
                      exit={{ opacity: 0 }}
                      initial={reduce ? false : { opacity: 0 }}
                      style={{ left: `clamp(4rem, ${((hover + 0.5) / term) * 100}%, calc(100% - 4rem))` }}
                      transition={{ duration: duration.fast }}
                    >
                      <span className="font-medium">
                        {month(hover)}: {money(bills[hover] ?? 0)}
                      </span>
                      <span className="block text-muted-foreground tabular-nums">
                        {plural(seatsAt(hover), "seat")}
                        {extrasMonthly ? ` + ${money(extrasMonthly)} extras` : ""}
                        {freeMonth && hover === 0 ? ", desks free" : ""}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
              <div className="flex justify-between font-mono text-2xs text-muted-foreground">
                <span>{months[0]} · month 1</span>
                {term > 12 && <span>Year 2{rise === "3" ? " +3%" : ""}</span>}
                {term > 24 && <span>Year 3{rise === "3" ? " +3%" : ""}</span>}
                <span>month {term}</span>
              </div>
              <p className="text-muted-foreground text-xs">Drag a marker, or focus it and use ← → for the month and ↑ ↓ for the seats.</p>
            </>
          )}

          {tab === "contract" && (
            <article className="flex flex-col gap-3 rounded-lg border bg-background p-5 text-sm leading-relaxed">
              <h2 className="font-semibold">Membership agreement</h2>
              <p>
                Between Meridian Works and <V>{customer}</V>, for space at <V>{location}</V> starting <V>{start}</V>.
              </p>
              <h3 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">Space and fees</h3>
              <p>
                <V>{plural(seats, "seat")}</V> on the <V>{chosen?.name}</V> plan at <V>{money((chosen?.perSeat ?? 0) * (1 - discount))}</V> per seat each month
                {discount > 0 && (
                  <>
                    , which includes <V>{Math.round(discount * 100)}% off</V> for a {term / 12}-year term
                  </>
                )}
                .{freeMonth && (
                  <>
                    {" "}
                    The first month's desks are <V>free</V>.
                  </>
                )}{" "}
                {rise === "3" ? (
                  <>
                    Desk fees rise <V>3% each year</V>.
                  </>
                ) : (
                  <>
                    Desk fees are <V>locked</V> for the whole term.
                  </>
                )}
              </p>
              {extrasMonthly > 0 && (
                <p>
                  Extras each month:{" "}
                  {addons
                    .filter((a) => extras[a.id])
                    .map((a, i, arr) => (
                      <React.Fragment key={a.id}>
                        <V>
                          {extras[a.id]} {a.name.toLowerCase()}
                        </V>
                        {i < arr.length - 1 ? ", " : ""}
                      </React.Fragment>
                    ))}{" "}
                  for <V>{money(extrasMonthly)}</V>.
                </p>
              )}
              {live.length > 0 && (
                <>
                  <h3 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">Growth</h3>
                  <ul className="list-disc pl-5">
                    {live.map((r) => (
                      <li key={r.id}>
                        <V>{plural(r.seats, "more seat")}</V> from <V>{month(r.at)}</V>, at the same price per seat.
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h3 className="font-medium text-muted-foreground text-xs uppercase tracking-wide">Term</h3>
              <p>
                <V>{term} months</V>, worth <V>{money(total)}</V> in all. Either side gives <V>{plural(Number(notice), "month")}</V> notice before the end.
                {breakClause && term > 12 && (
                  <>
                    {" "}
                    {customer} may end it after <V>12 months</V> with the same notice.
                  </>
                )}
              </p>
            </article>
          )}

          {tab === "signing" && (
            <div className="flex flex-col gap-3">
              {gated.length > 0 && (
                <div className={cn("flex flex-wrap items-center gap-3 rounded-lg border p-3 text-sm", needsApproval ? "border-warning/40 bg-warning/8" : "border-success/40 bg-success/5")}>
                  {needsApproval ? <CircleAlertIcon className="size-4 text-warning" /> : <ShieldCheckIcon className="size-4 text-success" />}
                  <span className="min-w-0 flex-1">
                    {needsApproval ? `${approver} approves ${gated.join(" and ")} before it goes out.` : `${approver} approved ${gated.join(" and ")}.`}
                  </span>
                  {needsApproval && (
                    <Button disabled={approval === "asked"} onClick={ask} size="sm" variant="outline">
                      {approval === "asked" ? (
                        <>
                          <BreathingMark /> Waiting for {approver.split(" ")[0]}
                        </>
                      ) : (
                        `Ask ${approver.split(" ")[0]}`
                      )}
                    </Button>
                  )}
                </div>
              )}
              <ul className="flex flex-col gap-2">
                {signers.map((s) => {
                  const done = events.some((e) => e.text === "Signed" && e.who === s.name);
                  const opened = events.some((e) => e.who === s.name);
                  return (
                    <li className="flex items-center gap-3 rounded-lg border bg-background px-3 py-2 text-sm" key={s.name}>
                      <GradientAvatar name={s.name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{s.name}</span>
                        <span className="block truncate text-muted-foreground text-xs">{s.role}</span>
                      </span>
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                          animate={{ opacity: 1, scale: 1 }}
                          className={cn("flex items-center gap-1 text-xs", done ? "text-success" : opened ? "text-foreground" : "text-muted-foreground")}
                          exit={{ opacity: 0, scale: 0.9 }}
                          initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                          key={done ? "done" : opened ? "opened" : sent ? "sent" : "draft"}
                          transition={{ duration: duration.fast, ease: ease.out }}
                        >
                          {done ? <CheckIcon className="size-3" variant="stroke" /> : opened ? <EyeIcon className="size-3" /> : sent ? <ClockIcon className="size-3" /> : null}
                          {done ? "Signed" : opened ? "Reading it" : sent ? "Waiting" : "Not sent"}
                        </motion.span>
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
              {events.length > 0 && (
                <ol className="flex flex-col gap-1 border-l pl-3 text-xs">
                  <AnimatePresence initial={false}>
                    {events.map((e, i) => (
                      <motion.li animate={{ opacity: 1, x: 0 }} initial={reduce ? false : { opacity: 0, x: -4 }} key={`${e.text}-${e.who ?? ""}-${i.toString()}`} transition={{ duration: duration.fast, ease: ease.out }}>
                        {e.who ? `${e.who}: ` : ""}
                        {e.text.toLowerCase()}
                        <span className="text-muted-foreground"> · just now</span>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ol>
              )}
              <div className="flex items-center justify-between gap-3 border-t pt-3">
                <span className="text-muted-foreground text-xs">{signed === signers.length ? "Fully signed. Invoices start on the first month." : sent ? "Changes are locked while it's out for signature." : "Nothing goes out until you send it."}</span>
                {needsApproval ? (
                  <Button disabled size="sm">
                    <SendIcon className="size-3.5" /> Send for signature
                  </Button>
                ) : (
                  <CaesuraButton done="Sent for signature" key={gateKey} onAct={send} onUndo={unsend} pending="Sending" size="sm">
                    Send for signature
                  </CaesuraButton>
                )}
              </div>
            </div>
          )}
        </ContentSwap>
      </section>
    </div>
  );
}

function Fact({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className={cn("font-semibold text-lg tabular-nums tracking-tight", tone)}>{value}</dd>
    </div>
  );
}

function Stepper({ value, onChange, min, label }: { value: number; onChange: (n: number) => void; min: number; label: string }) {
  return (
    <div aria-label={label} className="flex items-center gap-1" role="group">
      <Button aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} size="icon-sm" variant="outline">
        <MinusIcon variant="stroke" />
      </Button>
      <span aria-live="polite" className="w-8 text-center text-sm tabular-nums">
        {value}
      </span>
      <Button aria-label={`More ${label}`} onClick={() => onChange(value + 1)} size="icon-sm" variant="outline">
        <PlusIcon variant="stroke" />
      </Button>
    </div>
  );
}
