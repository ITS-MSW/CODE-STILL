"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type Kpi, KpiStrip } from "@/components/blocks/kpi-strip";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowRightIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  CopyIcon,
  EllipsisIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareIcon,
  ReceiptIcon,
  Repeat2Icon,
  ArchiveIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { NumberInput } from "@/components/base/number-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Tabs, TabsList, TabsTab } from "@/components/base/tabs";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { BarSparkline } from "@/components/charts/bklit/sparkline";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ClientHealth = "healthy" | "watch" | "at-risk";
export type ClientRecordTab = "overview" | "people" | "billing" | "activity" | "notes";
export type ClientInvoiceStatus = "draft" | "open" | "late" | "paid";
export type ClientActivityKind = "email" | "booking" | "invoice" | "note";

/** The record's editable details, shown in the side panel. */
export interface ClientRecordDetails {
  legalName: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  vat: string;
  location: string;
  plan: string;
  owner: string;
  /** When they became a client, as shown. */
  since: string;
}

/** What `onUpdate` reports: only the fields that changed. */
export type ClientRecordUpdate = Partial<ClientRecordDetails> & {
  health?: ClientHealth;
  tags?: string[];
  /** Seats paid for. */
  seats?: number;
  autoRenew?: boolean;
  archived?: boolean;
};

export interface ClientRecordInvoice {
  id: string;
  number: string;
  /** ISO dates, YYYY-MM-DD. */
  issued: string;
  due: string;
  amount: number;
  status: ClientInvoiceStatus;
  /** For late invoices: days past due. */
  daysLate?: number;
  /** A reminder already went out, as onRemindInvoice reported it. */
  reminded?: boolean;
}

export interface ClientRecordContact {
  id: string;
  name: string;
  role: string;
  email: string;
  /** The main contact gets the star, invoices and the Email action. */
  main?: boolean;
}

export interface ClientRecordActivity {
  id: string;
  kind: ClientActivityKind;
  text: string;
  /** The day it belongs to, as a heading: "Today", "Dec 21". Newest first. */
  day: string;
  /** Time of day, as shown. */
  time?: string;
  who?: string;
}

export interface ClientRecordProps {
  name: string;
  /** Seed for the gradient logo. Defaults to the name. */
  logo?: string;
  details: ClientRecordDetails;
  health: ClientHealth;
  tags: string[];
  seats: { used: number; total: number };
  /** Monthly recurring revenue, and its last months oldest first for the trend. */
  mrr: number;
  mrrTrend?: number[];
  renewal: { date: string; daysLeft: number; autoRenew: boolean };
  /** Money received per month, oldest first. */
  payments: { month: string; amount: number }[];
  invoices: ClientRecordInvoice[];
  contacts: ClientRecordContact[];
  activity: ClientRecordActivity[];
  /** Staff, locations and plans the side panel offers. */
  owners: string[];
  archived?: boolean;
  currency?: string;
  /** Keys of attention items the host stored as dismissed: "invoice:<id>", "seats", "renewal". */
  dismissedAttention?: string[];
  /** Tab shown first, for restoring the view. */
  initialTab?: ClientRecordTab;
  onTabChange?: (tab: ClientRecordTab) => void;
  /** Fields changed (health, seats, auto-renew, archive, owner...). Undo reports the old values the same way. */
  onUpdate?: (fields: ClientRecordUpdate) => void | Promise<void>;
  /** Email the main contact. */
  onEmail?: (email: string) => void;
  onNewInvoice?: () => void;
  onNewBooking?: () => void;
  onOpenInvoice?: (id: string) => void;
  /** A reminder for a late invoice went to the main contact. */
  onRemindInvoice?: (id: string, email: string) => void | Promise<void>;
  /** An attention item was dismissed, or brought back with undo. */
  onAttentionDismiss?: (key: string, dismissed: boolean) => void;
  className?: string;
}

const HEALTH: Record<ClientHealth, { label: string; tone: StatusTone }> = {
  "at-risk": { label: "At risk", tone: "red" },
  healthy: { label: "Healthy", tone: "green" },
  watch: { label: "Watch", tone: "amber" },
};
const KIND_ICON: Record<ClientActivityKind, typeof MailIcon> = { booking: CalendarIcon, email: MailIcon, invoice: ReceiptIcon, note: MessageSquareIcon };
const TABS: { id: ClientRecordTab; label: string; key: string }[] = [{ id: "overview", key: "1", label: "Overview" }];
const RENEWAL_SOON = 60;
const NONE: string[] = [];

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};
const typing = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable]");
const parseIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
};
const longDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const formatDate = (iso: string) => longDate.format(parseIso(iso));
const clock = new Intl.DateTimeFormat("en", { hour: "2-digit", hour12: false, minute: "2-digit" });
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

type Toast = { id: number; text: string; undo?: () => void };

/**
 * A client company's record. The header carries who they are and the
 * quick actions; under it, the numbers that matter (MRR, outstanding,
 * seats, renewal) and tabs that switch with a content swap. Overview
 * puts what needs doing first, each with its fix one click away.
 */
export function ClientRecord(props: ClientRecordProps) {
  const { name, details, payments, owners, className } = props;
  const { onTabChange, onUpdate, onEmail, onNewInvoice, onNewBooking, onOpenInvoice, onRemindInvoice, onAttentionDismiss } = props;
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency: props.currency ?? "EUR", maximumFractionDigits: 0, style: "currency" }), [props.currency]);

  const [tab, setTabState] = React.useState<ClientRecordTab>(() => (TABS.some((t) => t.id === props.initialTab) ? (props.initialTab ?? "overview") : "overview"));
  const [health, setHealth] = React.useState(props.health);
  const [owner, setOwner] = React.useState(details.owner);
  const [seatsTotal, setSeatsTotal] = React.useState(props.seats.total);
  const [autoRenew, setAutoRenew] = React.useState(props.renewal.autoRenew);
  const [archived, setArchived] = React.useState(!!props.archived);
  const [invoices, setInvoices] = React.useState(props.invoices);
  const [contacts] = React.useState(props.contacts);
  const [activity, setActivity] = React.useState(props.activity);
  const [dismissed, setDismissed] = React.useState<string[]>(props.dismissedAttention ?? NONE);
  const [seatDraft, setSeatDraft] = React.useState<number | null>(props.seats.total + 2);
  const [seatsOpen, setSeatsOpen] = React.useState(false);
  const [hover, setHover] = React.useState<number | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);
  const counter = React.useRef(0);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((t) => (t?.id === toast.id ? null : t)), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  const freshId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${counter.current++}`;
  const log = (kind: ClientActivityKind, text: string) =>
    setActivity((all) => [{ day: "Today", id: freshId("a"), kind, text, time: clock.format(new Date()), who: "You" }, ...all]);

  const main = contacts.find((c) => c.main) ?? contacts[0];
  const logo = props.logo ?? name;
  const open = invoices.filter((i) => i.status === "open" || i.status === "late");
  const late = invoices.filter((i) => i.status === "late");
  const outstanding = open.reduce((n, i) => n + i.amount, 0);
  const full = props.seats.used >= seatsTotal;

  const setTab = (next: ClientRecordTab) => {
    if (next === tab) return;
    setTabState(next);
    onTabChange?.(next);
  };

  const update = (fields: ClientRecordUpdate) => emit(onUpdate, fields);

  const changeHealth = (next: ClientHealth) => {
    const was = health;
    if (next === was) return;
    setHealth(next);
    update({ health: next });
    say(`Marked ${HEALTH[next].label.toLowerCase()}`, () => {
      setHealth(was);
      update({ health: was });
    });
  };
  const changeOwner = (next: string) => {
    const was = owner;
    if (next === was) return;
    setOwner(next);
    update({ owner: next });
    say(`${next} owns ${name}`, () => {
      setOwner(was);
      update({ owner: was });
    });
  };
  const dismiss = (key: string, text: string) => {
    setDismissed((d) => [...d, key]);
    onAttentionDismiss?.(key, true);
    say(text, () => {
      setDismissed((d) => d.filter((k) => k !== key));
      onAttentionDismiss?.(key, false);
    });
  };
  const remind = (inv: ClientRecordInvoice) => {
    if (!main || inv.reminded) return;
    setInvoices((all) => all.map((i) => (i.id === inv.id ? { ...i, reminded: true } : i)));
    emit(onRemindInvoice, inv.id, main.email);
    log("email", `Reminder for ${inv.number} sent to ${main.email}`);
    say(`Reminder for ${inv.number} sent`);
  };
  const saveSeats = () => {
    const was = seatsTotal;
    const next = seatDraft ?? was;
    setSeatsOpen(false);
    refocus();
    if (next === was) return;
    setSeatsTotal(next);
    update({ seats: next });
    say(`${plural(next, "seat")} from the next invoice`, () => {
      setSeatsTotal(was);
      update({ seats: was });
    });
  };
  const turnOnRenew = () => {
    setAutoRenew(true);
    update({ autoRenew: true });
    say("Renews automatically", () => {
      setAutoRenew(false);
      update({ autoRenew: false });
    });
  };
  const toggleArchive = () => {
    const next = !archived;
    setArchived(next);
    update({ archived: next });
    say(next ? `${name} archived` : `${name} restored`, () => {
      setArchived(!next);
      update({ archived: !next });
    });
  };
  const email = () => main && onEmail?.(main.email);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (typing(event.target)) {
      if (event.key === "Escape") (event.target as HTMLElement).blur();
      return;
    }
    const byKey = TABS.find((t) => t.key === event.key);
    if (byKey) {
      event.preventDefault();
      setTab(byKey.id);
    } else if (event.key === "e" && main && onEmail) {
      event.preventDefault();
      email();
    } else if (event.key === "i" && onNewInvoice) {
      event.preventDefault();
      onNewInvoice();
    } else if (event.key === "b" && onNewBooking) {
      event.preventDefault();
      onNewBooking();
    }
  };

  // What needs doing, most urgent first.
  const attention: { key: string; tone: "bad" | "warn"; icon: typeof MailIcon; title: string; meta: string; actions: React.ReactNode; undoText: string }[] = [];
  for (const inv of late.toSorted((a, b) => (b.daysLate ?? 0) - (a.daysLate ?? 0))) {
    const key = `invoice:${inv.id}`;
    if (dismissed.includes(key)) continue;
    attention.push({
      actions: (
        <>
          <Button disabled={inv.reminded || !main} onClick={() => remind(inv)} size="xs" variant="outline">
            {inv.reminded ? (
              <>
                <CheckIcon variant="stroke" /> Reminded
              </>
            ) : (
              "Remind"
            )}
          </Button>
          {onOpenInvoice && (
            <Button onClick={() => onOpenInvoice(inv.id)} size="xs" variant="ghost">
              Open
            </Button>
          )}
        </>
      ),
      icon: ReceiptIcon,
      key,
      meta: `${money.format(inv.amount)} · ${inv.daysLate ? `${plural(inv.daysLate, "day")} late` : `due ${formatDate(inv.due)}`}`,
      title: `${inv.number} is late`,
      tone: "bad",
      undoText: `${inv.number} hidden`,
    });
  }
  if (full && !dismissed.includes("seats")) {
    attention.push({
      actions: (
        <Popover
          onOpenChange={(next) => {
            setSeatsOpen(next);
            if (next) setSeatDraft(seatsTotal + 2);
          }}
          open={seatsOpen}
        >
          <PopoverTrigger render={<Button size="xs" variant="outline" />}>Add seats</PopoverTrigger>
          <PopoverContent align="end" className="flex w-56 flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span className="font-medium text-sm">Seats</span>
              <NumberInput aria-label="Seats" className="w-28" max={999} min={props.seats.used} onValueChange={setSeatDraft} value={seatDraft} />
            </div>
            <p className="text-muted-foreground text-xs tabular-nums">
              +{Math.max(0, (seatDraft ?? seatsTotal) - seatsTotal)} · {plural(props.seats.used, "person", "people")} today
            </p>
            <Button disabled={(seatDraft ?? seatsTotal) === seatsTotal} onClick={saveSeats} size="sm">
              Save
            </Button>
          </PopoverContent>
        </Popover>
      ),
      icon: UsersIcon,
      key: "seats",
      meta: `${props.seats.used} of ${seatsTotal} used`,
      title: "Every seat is taken",
      tone: "warn",
      undoText: "Seats hidden",
    });
  }
  if (props.renewal.daysLeft <= RENEWAL_SOON && !dismissed.includes("renewal")) {
    attention.push({
      actions: (
        <>
          {!autoRenew && (
            <Button onClick={turnOnRenew} size="xs" variant="outline">
              <Repeat2Icon /> Auto-renew
            </Button>
          )}
          {main && onEmail && (
            <Button onClick={email} size="xs" variant="ghost">
              Email {main.name.split(" ")[0]}
            </Button>
          )}
        </>
      ),
      icon: CalendarIcon,
      key: "renewal",
      meta: `${formatDate(props.renewal.date)} · ${autoRenew ? "renews automatically" : "no auto-renew"}`,
      title: `Renews in ${plural(props.renewal.daysLeft, "day")}`,
      tone: autoRenew ? "warn" : "bad",
      undoText: "Renewal hidden",
    });
  }

  const kpis: Kpi[] = [
    {
      format: { currency: props.currency ?? "EUR", maximumFractionDigits: 0, style: "currency" },
      hint: props.mrrTrend && props.mrrTrend.length > 1 ? changeHint(props.mrrTrend, money) : props.details.plan,
      label: "MRR",
      tone: (props.mrrTrend?.at(-1) ?? 0) < (props.mrrTrend?.at(-2) ?? 0) ? "negative" : "muted",
      trend: props.mrrTrend,
      value: props.mrr,
    },
    {
      format: { currency: props.currency ?? "EUR", maximumFractionDigits: 0, style: "currency" },
      hint: open.length ? `${plural(open.length, "invoice")}${late.length ? ` · ${late.length} late` : ""}` : "All paid",
      label: "Outstanding",
      tone: late.length ? "negative" : "muted",
      value: outstanding,
    },
    { format: {}, hint: `of ${seatsTotal}`, label: "Seats used", tone: full ? "warning" : "muted", value: props.seats.used },
    {
      format: { style: "unit", unit: "day", unitDisplay: "long" },
      hint: `${formatDate(props.renewal.date)}${autoRenew ? " · auto" : ""}`,
      label: "Renewal",
      tone: props.renewal.daysLeft <= RENEWAL_SOON && !autoRenew ? "warning" : "muted",
      value: props.renewal.daysLeft,
    },
  ];

  const shownMonth = hover ?? payments.length - 1;
  const year = payments.reduce((n, p) => n + p.amount, 0);

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- record shortcuts; each has a button too
    <div className={cn("relative flex min-h-0 overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-start gap-x-4 gap-y-3 px-5 pt-5">
          <GradientAvatar aria-label={name} className={cn(archived && "grayscale")} name={logo} shape="square" size="2xl" />
          <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
            <div className="flex min-w-0 items-center gap-2">
              <h1 className="truncate font-semibold text-xl tracking-tight">{name}</h1>
              {archived && <StatusPill tone="gray">Archived</StatusPill>}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
              <span className="flex min-w-0 items-center gap-1">
                <MapPinIcon className="size-3.5 shrink-0" />
                <span className="truncate">{details.location}</span>
              </span>
              <span className="truncate">{details.plan}</span>
              <Menu>
                <MenuTrigger render={<button className="focus-ring -mx-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-accent hover:text-foreground" type="button" />}>
                  <GradientAvatar name={owner} size="xs" />
                  <span className="truncate">{owner}</span>
                </MenuTrigger>
                <MenuContent className="w-52">
                  <MenuGroup>
                    <MenuGroupLabel>Owner</MenuGroupLabel>
                    {owners.map((o) => (
                      <MenuItem key={o} onSelect={() => changeOwner(o)}>
                        <GradientAvatar name={o} size="xs" />
                        <span className="flex-1 truncate">{o}</span>
                        {o === owner && <CheckIcon className="size-3.5" variant="stroke" />}
                      </MenuItem>
                    ))}
                  </MenuGroup>
                </MenuContent>
              </Menu>
              <Menu>
                <MenuTrigger aria-label={`Health: ${HEALTH[health].label}`} render={<button className="focus-ring flex items-center gap-0.5 rounded-full" type="button" />}>
                  <StatusPill tone={HEALTH[health].tone}>{HEALTH[health].label}</StatusPill>
                  <ChevronDownIcon className="size-3" variant="stroke" />
                </MenuTrigger>
                <MenuContent className="w-40">
                  {(Object.keys(HEALTH) as ClientHealth[]).map((h) => (
                    <MenuItem key={h} onSelect={() => changeHealth(h)}>
                      <StatusPill tone={HEALTH[h].tone} variant="plain">
                        {HEALTH[h].label}
                      </StatusPill>
                      {h === health && <CheckIcon className="ms-auto size-3.5" variant="stroke" />}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <Action disabled={!main || !onEmail} icon={<MailIcon />} keys="E" label="Email" onClick={email} />
            <Action disabled={!onNewInvoice} icon={<ReceiptIcon />} keys="I" label="New invoice" onClick={() => onNewInvoice?.()} />
            <Action disabled={!onNewBooking} icon={<CalendarIcon />} keys="B" label="New booking" onClick={() => onNewBooking?.()} />
            <Menu>
              <MenuTrigger aria-label="More" render={<Button size="icon" variant="ghost" />}>
                <EllipsisIcon />
              </MenuTrigger>
              <MenuContent align="end" className="w-48">
                <MenuItem
                  disabled={!main}
                  onSelect={() => {
                    if (!main) return;
                    navigator.clipboard?.writeText(main.email).catch(() => {});
                    say(`Copied ${main.email}`);
                  }}
                >
                  <CopyIcon />
                  Copy email
                </MenuItem>
                <MenuSeparator />
                <MenuItem onSelect={toggleArchive}>
                  <ArchiveIcon />
                  {archived ? "Restore" : "Archive"}
                </MenuItem>
              </MenuContent>
            </Menu>
          </div>
        </header>

        <div className="px-5 pt-4">
          <KpiStrip items={kpis} />
        </div>

        <Tabs className="mt-3 gap-0" onValueChange={(v) => v && setTab(v as ClientRecordTab)} value={tab}>
          <TabsList aria-label="Sections" className="overflow-x-auto overflow-y-hidden px-5 scrollbar-none">
            {TABS.map((t) => (
              <TabsTab key={t.id} value={t.id}>
                {t.label}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>

        <ContentSwap className="flex min-w-0 flex-col gap-4 p-5" id={tab}>
          {tab === "overview" && (
            <>
              <section aria-label="Needs attention" className="overflow-hidden rounded-xl border bg-card">
                <ul className="flex flex-col">
                  <AnimatePresence initial={false}>
                    {attention.map((a) => {
                      const Icon = a.icon;
                      return (
                        <motion.li
                          animate={{ height: "auto", opacity: 1 }}
                          className="overflow-hidden border-b last:border-b-0"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          key={a.key}
                          transition={{ duration: duration.base, ease: ease.out }}
                        >
                          <div className="group flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg", a.tone === "bad" ? "bg-destructive/10 text-destructive" : "bg-warning/12 text-warning-foreground")}>
                              <Icon className="size-3.5" />
                            </span>
                            <div className="min-w-0 flex-1 basis-40">
                              <p className="truncate font-medium text-sm">{a.title}</p>
                              <p className="truncate text-muted-foreground text-xs tabular-nums">{a.meta}</p>
                            </div>
                            <div className="flex items-center gap-1 max-sm:ms-10">
                              {a.actions}
                              <Button
                                aria-label="Dismiss"
                                className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                                onClick={() => dismiss(a.key, a.undoText)}
                                size="icon-xs"
                                variant="ghost"
                              >
                                <XIcon variant="stroke" />
                              </Button>
                            </div>
                          </div>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                  {attention.length === 0 && (
                    <li className="flex items-center gap-3 px-3 py-3 text-muted-foreground text-sm">
                      <CircleCheckIcon className="size-4 text-success" />
                      Nothing needs you
                    </li>
                  )}
                </ul>
              </section>

              <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <section aria-label="Payments" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium text-sm">Payments</p>
                    <p className="text-muted-foreground text-xs tabular-nums">{money.format(year)}</p>
                  </div>
                  {payments.length > 0 ? (
                    <>
                      <div aria-live="polite" className="flex items-baseline gap-2">
                        <span className="font-semibold text-2xl tabular-nums">{money.format(payments[shownMonth]?.amount ?? 0)}</span>
                        <span className="text-muted-foreground text-xs">{payments[shownMonth]?.month}</span>
                      </div>
                      <BarSparkline
                        aria-label={`${name} payments by month`}
                        color="var(--chart-focus)"
                        crosshair="caesura"
                        data={payments}
                        dataKey="amount"
                        height={72}
                        inactiveOpacity={0.45}
                        onHoverChange={(i) => setHover(i)}
                      />
                      <div className="flex justify-between text-2xs text-muted-foreground">
                        <span>{payments[0]?.month}</span>
                        <span>{payments.at(-1)?.month}</span>
                      </div>
                    </>
                  ) : (
                    <p className="py-6 text-center text-muted-foreground text-sm">No payments yet</p>
                  )}
                </section>

                <section aria-label="Recent activity" className="flex flex-col rounded-xl border bg-card p-2">
                  <ul className="flex flex-col">
                    {activity.slice(0, 4).map((a) => {
                      const Icon = KIND_ICON[a.kind];
                      return (
                        <li className="flex items-start gap-2.5 rounded-lg px-2 py-2" key={a.id}>
                          <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-pretty text-sm">{a.text}</p>
                            <p className="text-muted-foreground text-xs">
                              {a.day}
                              {a.time ? ` · ${a.time}` : ""}
                            </p>
                          </div>
                        </li>
                      );
                    })}
                    {activity.length === 0 && <li className="px-2 py-6 text-center text-muted-foreground text-sm">No activity yet</li>}
                  </ul>
                  {TABS.some((t) => t.id === "activity") && activity.length > 4 && (
                    <Button className="mt-auto self-start text-muted-foreground" onClick={() => setTab("activity")} size="xs" variant="ghost">
                      All activity <ArrowRightIcon variant="stroke" />
                    </Button>
                  )}
                </section>
              </div>

            </>
          )}
        </ContentSwap>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={reduce ? { duration: 0 } : spring.snappy}
          >
            <span className="truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="shrink-0 font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                  refocus();
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** "+€320 on last month" from the last two points of a trend. */
function changeHint(trend: number[], money: Intl.NumberFormat) {
  const change = (trend.at(-1) ?? 0) - (trend.at(-2) ?? 0);
  if (change === 0) return "Same as last month";
  return `${change > 0 ? "+" : "−"}${money.format(Math.abs(change))} on last month`;
}

/** A header action: icon and label, the label folding away on phones, with its key in the tooltip. */
function Action({ icon, label, keys, onClick, disabled }: { icon: React.ReactNode; label: string; keys: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button disabled={disabled} onClick={onClick} size="sm" variant="outline" />}>
        {icon}
        <span className="max-md:sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        <TooltipShortcut>{keys}</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}
