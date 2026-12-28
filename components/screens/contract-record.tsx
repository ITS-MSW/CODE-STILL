"use client";

import { daysBetween, formatDate } from "@ui-sdk/react/date";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  FileTextIcon,
  MailIcon,
  PencilIcon,
  ReceiptIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/base/menu";
import { NumberTicker } from "@/components/base/number-ticker";
import { Property, PropertyEmpty, PropertyList } from "@/components/base/property-list";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
import { Tabs, TabsList, TabsTab } from "@/components/base/tabs";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ContractStatus = "draft" | "awaiting" | "active" | "expiring" | "ended";
export type ContractRecordTab = "overview" | "invoices" | "activity";
export type ContractBilling = "monthly" | "quarterly" | "yearly";
export type ContractInvoiceStatus = "draft" | "open" | "late" | "paid";
export type ContractActivityKind = "change" | "invoice" | "email" | "signature";

/** One line of the contract: the plan (its quantity is the seats) or an add-on. */
export interface ContractLineItem {
  id: string;
  name: string;
  kind: "plan" | "addon";
  qty: number;
  /** What one unit costs a month under this contract. */
  price: number;
  /** One unit's list price a month, to compare with. */
  list?: number;
  /** "seat", "locker", "hour"... */
  unit: string;
}

export interface ContractInvoice {
  id: string;
  number: string;
  /** ISO dates, YYYY-MM-DD. */
  issued: string;
  due: string;
  amount: number;
  status: ContractInvoiceStatus;
  /** A reminder already went out, as onRemindInvoice reported it. */
  reminded?: boolean;
}

export interface ContractActivity {
  id: string;
  kind: ContractActivityKind;
  text: string;
  /** The day it belongs to, as a heading: "Today", "Dec 21". Newest first. */
  day: string;
  /** Time of day, as shown. */
  time?: string;
  who?: string;
}

/** Someone at the client who can sign, for the Signer row. */
export interface ContractContact {
  name: string;
  email: string;
}

/** What `onUpdate` reports: only the fields that changed. Undo reports the old values the same way. */
export interface ContractRecordUpdate {
  name?: string;
  plan?: string;
  billing?: ContractBilling;
  owner?: string;
  /** The client's signer, by name. */
  signer?: string;
  autoRenew?: boolean;
  status?: ContractStatus;
}

export interface ContractRecordProps {
  /** Contract name, like "Private office, 40 desks". */
  name: string;
  /** As shown: "CT-2041". */
  number: string;
  client: { name: string; logo?: string };
  /** The lead it came from, by name. */
  lead?: string;
  status: ContractStatus;
  plan: string;
  /** Plans the Plan row offers; without them it is read-only. */
  plans?: string[];
  billing: ContractBilling;
  /** ISO dates. */
  start: string;
  renews: string;
  autoRenew: boolean;
  owner: string;
  /** Staff who can own the contract. */
  owners: string[];
  /** The client's signer. */
  signer: ContractContact;
  /** People at the client the Signer row offers. */
  contacts?: ContractContact[];
  /** The plan line first; its quantity is the seats. */
  items: ContractLineItem[];
  invoices: ContractInvoice[];
  /** Money received under the contract per month, oldest first. */
  payments: { month: string; amount: number }[];
  /** Newest first. */
  activity: ContractActivity[];
  /** Today, YYYY-MM-DD: the base for every countdown. */
  today: string;
  currency?: string;
  /** Who is signed in, for the activity they add. */
  me?: string;
  /** Tab shown first, for restoring the view. */
  initialTab?: ContractRecordTab;
  onTabChange?: (tab: ContractRecordTab) => void;
  /** Fields changed (name, plan, billing, owner, signer, auto-renew, status). */
  onUpdate?: (fields: ContractRecordUpdate) => void | Promise<void>;
  /** Email the client's signer. */
  onEmailSigner?: (email: string) => void;
  /** Download the contract as a PDF. */
  onDownload?: () => void;
  onOpenClient?: () => void;
  onOpenLead?: () => void;
  onOpenInvoice?: (id: string) => void;
  /** A reminder for a late invoice went to the signer. */
  onRemindInvoice?: (id: string, email: string) => void | Promise<void>;
  className?: string;
}

const STATUS: Record<ContractStatus, { label: string; tone: StatusTone }> = {
  active: { label: "Active", tone: "green" },
  awaiting: { label: "Awaiting signature", tone: "blue" },
  draft: { label: "Draft", tone: "gray" },
  ended: { label: "Ended", tone: "gray" },
  expiring: { label: "Expiring", tone: "amber" },
};
const BILLING: Record<ContractBilling, { label: string; months: number }> = {
  monthly: { label: "Monthly", months: 1 },
  quarterly: { label: "Quarterly", months: 3 },
  yearly: { label: "Yearly", months: 12 },
};
const INVOICE: Record<ContractInvoiceStatus, { label: string; tone: StatusTone; bar: string }> = {
  draft: { bar: "bg-(--chart-ink-3)", label: "Draft", tone: "gray" },
  late: { bar: "bg-destructive", label: "Late", tone: "red" },
  open: { bar: "bg-(--chart-ink-2)", label: "Open", tone: "blue" },
  paid: { bar: "bg-(--chart-ink-1)", label: "Paid", tone: "green" },
};
const INVOICE_ORDER: ContractInvoiceStatus[] = ["paid", "open", "late", "draft"];
const KIND_LABEL: Record<ContractActivityKind, string> = { change: "Changes", email: "Emails", invoice: "Invoices", signature: "Signatures" };
const KIND_ICON: Record<ContractActivityKind, typeof MailIcon> = { change: PencilIcon, email: MailIcon, invoice: ReceiptIcon, signature: FileTextIcon };
const TABS: { id: ContractRecordTab; label: string; key: string }[] = [
  { id: "overview", key: "1", label: "Overview" },
  { id: "invoices", key: "2", label: "Invoices" },
  { id: "activity", key: "3", label: "Activity" },
];
/** Within this many days of renewal without auto-renew, the countdown warns. */
const RENEWAL_SOON = 60;
const NO_CONTACTS: ContractContact[] = [];

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};
const typing = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable], [role=combobox]");
const longDate = (iso: string) => formatDate(iso, "en", { day: "numeric", month: "short", year: "numeric" });
const shortDate = (iso: string) => formatDate(iso, "en", { day: "numeric", month: "short" });
const clock = new Intl.DateTimeFormat("en", { hour: "2-digit", hour12: false, minute: "2-digit" });
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;
const monthly = (items: ContractLineItem[]) => items.reduce((n, i) => n + i.qty * i.price, 0);
/** Days from `from` to `to`, said the way a countdown reads. */
const inDays = (days: number) => (days === 0 ? "today" : days > 0 ? `in ${plural(days, "day")}` : `${plural(-days, "day")} ago`);

type Toast = { id: number; text: string; undo?: () => void };

/**
 * One membership contract. The left column is who and what: the client,
 * the plan, seats, money and dates, each editable in place where it makes
 * sense. The right side switches between an overview of cards (value,
 * renewal, what was invoiced and what is still owed, payments by month)
 * and the contract's invoices and history.
 */
export function ContractRecord(props: ContractRecordProps) {
  const { number, client, owners, payments, today, className } = props;
  const { onTabChange, onUpdate, onEmailSigner, onDownload, onOpenClient, onOpenLead, onOpenInvoice, onRemindInvoice } = props;
  const contacts = props.contacts ?? NO_CONTACTS;
  const me = props.me ?? "You";
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const counter = React.useRef(0);
  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency: props.currency ?? "EUR", maximumFractionDigits: 0, style: "currency" }), [props.currency]);
  const currencyFormat = React.useMemo<Intl.NumberFormatOptions>(() => ({ currency: props.currency ?? "EUR", maximumFractionDigits: 0, style: "currency" }), [props.currency]);

  const [tab, setTabState] = React.useState<ContractRecordTab>(() => (TABS.some((t) => t.id === props.initialTab) ? (props.initialTab ?? "overview") : "overview"));
  const [name, setName] = React.useState(props.name);
  const [status] = React.useState(props.status);
  const [plan, setPlan] = React.useState(props.plan);
  const [billing, setBilling] = React.useState(props.billing);
  const [owner, setOwner] = React.useState(props.owner);
  const [signer, setSigner] = React.useState(props.signer);
  const [autoRenew, setAutoRenew] = React.useState(props.autoRenew);
  const [items] = React.useState(props.items);
  const [invoices, setInvoices] = React.useState(props.invoices);
  const [activity, setActivity] = React.useState(props.activity);
  const [kinds, setKinds] = React.useState<ContractActivityKind[]>([]);
  const [filter, setFilter] = React.useState<ContractInvoiceStatus | null>(null);
  const [hoverMonth, setHoverMonth] = React.useState<number | null>(null);
  const [hoverStatus, setHoverStatus] = React.useState<ContractInvoiceStatus | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((t) => (t?.id === toast.id ? null : t)), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  const freshId = (prefix: string) => `${prefix}-${counter.current++}-${activity.length}`;
  const log = (kind: ContractActivityKind, text: string) =>
    setActivity((all) => [{ day: "Today", id: freshId("a"), kind, text, time: clock.format(new Date()), who: me }, ...all]);
  const update = (fields: ContractRecordUpdate) => emit(onUpdate, fields);

  const setTab = (next: ContractRecordTab) => {
    if (next === tab) return;
    setTabState(next);
    onTabChange?.(next);
  };

  /* ----- figures ----- */
  const planLine = items.find((i) => i.kind === "plan");
  const seats = planLine?.qty ?? 0;
  const perMonth = monthly(items);
  const annual = perMonth * 12;
  const daysLeft = daysBetween(today, props.renews);
  const issued = invoices.filter((i) => i.status !== "draft");
  const invoiced = issued.reduce((n, i) => n + i.amount, 0);
  const owed = invoices.filter((i) => i.status === "open" || i.status === "late");
  const late = invoices.filter((i) => i.status === "late");
  const outstanding = owed.reduce((n, i) => n + i.amount, 0);
  const byStatus = Object.fromEntries(INVOICE_ORDER.map((s) => [s, invoices.filter((i) => i.status === s).reduce((n, i) => n + i.amount, 0)])) as Record<ContractInvoiceStatus, number>;
  const counts = Object.fromEntries(INVOICE_ORDER.map((s) => [s, invoices.filter((i) => i.status === s).length])) as Record<ContractInvoiceStatus, number>;
  const allInvoiced = INVOICE_ORDER.reduce((n, s) => n + byStatus[s], 0);
  const warnRenewal = status !== "ended" && !autoRenew && daysLeft <= RENEWAL_SOON;

  /* ----- changes ----- */
  const change = <K extends keyof ContractRecordUpdate>(key: K, next: NonNullable<ContractRecordUpdate[K]>, was: NonNullable<ContractRecordUpdate[K]>, set: (v: NonNullable<ContractRecordUpdate[K]>) => void, text: string) => {
    if (next === was) return;
    set(next);
    update({ [key]: next });
    log("change", text);
    say(text, () => {
      set(was);
      update({ [key]: was });
    });
  };
  const rename = (next: string) => next && change("name", next, name, setName, "Contract renamed");
  const pickPlan = (next: string) => change("plan", next, plan, setPlan, `Plan set to ${next}`);
  const pickBilling = (next: ContractBilling) => change("billing", next, billing, setBilling, `Billed ${BILLING[next].label.toLowerCase()}`);
  const pickOwner = (next: string) => change("owner", next, owner, setOwner, `${next} owns the contract`);
  const pickSigner = (next: string) => {
    const person = contacts.find((c) => c.name === next);
    if (!person || person.name === signer.name) return;
    const was = signer;
    setSigner(person);
    update({ signer: person.name });
    log("change", `${person.name} signs for ${client.name}`);
    say(`${person.name} signs`, () => {
      setSigner(was);
      update({ signer: was.name });
    });
  };
  const toggleRenew = (next: boolean) => change("autoRenew", next, autoRenew, setAutoRenew, next ? "Renews automatically" : "Auto-renew off");

  const emailSigner = () => onEmailSigner?.(signer.email);
  const remind = (inv: ContractInvoice) => {
    if (inv.reminded) return;
    setInvoices((all) => all.map((i) => (i.id === inv.id ? { ...i, reminded: true } : i)));
    emit(onRemindInvoice, inv.id, signer.email);
    log("email", `Reminder for ${inv.number} sent to ${signer.email}`);
    say(`Reminder for ${inv.number} sent`);
  };
  const copyNumber = () => {
    navigator.clipboard?.writeText(number).catch(() => {});
    say(`Copied ${number}`);
  };

  /* ----- keys ----- */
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
    } else if (event.key === "e" && onEmailSigner) {
      event.preventDefault();
      emailSigner();
    } else if (event.key === "p" && onDownload) {
      event.preventDefault();
      onDownload();
    }
  };

  /* ----- views ----- */
  const shownInvoices = invoices.filter((i) => !filter || i.status === filter).toSorted((a, b) => b.issued.localeCompare(a.issued));
  const kindCounts = { change: 0, email: 0, invoice: 0, signature: 0 } satisfies Record<ContractActivityKind, number>;
  for (const a of activity) kindCounts[a.kind]++;
  const days: { day: string; items: ContractActivity[] }[] = [];
  for (const a of activity.filter((x) => !kinds.length || kinds.includes(x.kind))) {
    const group = days.at(-1);
    if (group?.day === a.day) group.items.push(a);
    else days.push({ day: a.day, items: [a] });
  }
  const shownMonth = hoverMonth ?? payments.length - 1;
  const oldestLate = late.toSorted((a, b) => a.due.localeCompare(b.due))[0];

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- record shortcuts; each has a button too
    <div className={cn("@container relative overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      <div className="flex min-h-full flex-col @4xl:flex-row">
        {/* Who and what */}
        <aside aria-label="Contract" className="flex flex-col gap-5 border-b bg-card/40 p-5 @4xl:w-80 @4xl:shrink-0 @4xl:border-e @4xl:border-b-0">
          <header className="flex flex-col gap-3">
            <GradientAvatar aria-label={client.name} className={cn(status === "ended" && "grayscale")} name={client.logo ?? client.name} shape="square" size="xl" />
            <div className="flex min-w-0 flex-col gap-1">
              <EditableText className="font-semibold text-lg tracking-tight" label="Contract name" onSave={rename} value={name} />
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <button className="focus-ring -mx-1 rounded px-1 font-mono text-muted-foreground text-xs tabular-nums hover:text-foreground" onClick={copyNumber} title="Copy" type="button">
                  {number}
                </button>
                <StatusPill tone={STATUS[status].tone}>{STATUS[status].label}</StatusPill>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Action disabled={!onEmailSigner} icon={<MailIcon />} keys="E" label="Email signer" onClick={emailSigner} />
              <Action disabled={!onDownload} icon={<DownloadIcon />} keys="P" label="PDF" onClick={() => onDownload?.()} />
              <Menu>
                <MenuTrigger aria-label="More" render={<Button size="icon-sm" variant="ghost" />}>
                  <EllipsisIcon />
                </MenuTrigger>
                <MenuContent align="start" className="w-48">
                  <MenuItem onSelect={copyNumber}>
                    <CopyIcon />
                    Copy number
                  </MenuItem>
                  <MenuItem onSelect={() => navigator.clipboard?.writeText(signer.email).catch(() => {})}>
                    <MailIcon />
                    Copy signer email
                  </MenuItem>
                </MenuContent>
              </Menu>
            </div>
          </header>

          <PropertyList className="grid-cols-[minmax(0,6rem)_minmax(0,1fr)]">
            <Property label="Client">
              <LinkValue avatar={client.logo ?? client.name} onClick={onOpenClient}>
                {client.name}
              </LinkValue>
            </Property>
            <Property label="From lead">{props.lead ? <LinkValue onClick={onOpenLead}>{props.lead}</LinkValue> : <PropertyEmpty />}</Property>
            <Property label="Plan">
              <PickProperty label="Plan" onPick={pickPlan} options={props.plans} value={plan} />
            </Property>
            <Property label="Seats">
              <span className="px-1.5 tabular-nums">{seats}</span>
            </Property>
            <Property label="Annual value">
              <span className="px-1.5 tabular-nums">{money.format(annual)}</span>
            </Property>
            <Property label="Billing">
              <PickProperty
                label="Billing"
                onPick={(v) => pickBilling((Object.keys(BILLING) as ContractBilling[]).find((b) => BILLING[b].label === v) ?? billing)}
                options={Object.values(BILLING).map((b) => b.label)}
                value={BILLING[billing].label}
              />
            </Property>
            <Property label="Start">
              <span className="px-1.5 tabular-nums">{longDate(props.start)}</span>
            </Property>
            <Property label="Renews">
              <span className="flex min-w-0 items-baseline gap-1.5 px-1.5 tabular-nums">
                {longDate(props.renews)}
                {status !== "ended" && <span className={cn("text-xs", warnRenewal ? "text-warning-foreground" : "text-muted-foreground")}>{inDays(daysLeft)}</span>}
              </span>
            </Property>
            <Property label="Owner">
              <PickProperty avatars label="Owner" onPick={pickOwner} options={owners} value={owner} />
            </Property>
            <Property label="Signer">
              <PickProperty avatars label="Signer" onPick={pickSigner} options={contacts.map((c) => c.name)} value={signer.name} />
            </Property>
          </PropertyList>
        </aside>

        {/* Overview and records */}
        <section aria-label="Contract details" className="@container flex min-w-0 flex-1 flex-col">
          <Tabs className="gap-0 pt-2" onValueChange={(v) => v && setTab(v as ContractRecordTab)} value={tab}>
            <TabsList aria-label="Sections" className="overflow-x-auto overflow-y-hidden px-5 scrollbar-none">
              {TABS.map((t) => (
                <TabsTab key={t.id} value={t.id}>
                  {t.label}
                  {t.id === "invoices" && <span className="font-mono text-muted-foreground text-xs tabular-nums">{invoices.length}</span>}
                  {t.id === "invoices" && late.length > 0 && <span aria-label={`${late.length} late`} className="size-1.5 rounded-full bg-destructive" />}
                </TabsTab>
              ))}
            </TabsList>
          </Tabs>

          <ContentSwap className="flex min-w-0 flex-col gap-3 p-5" id={tab}>
            {tab === "overview" && (
              <div className="grid gap-3 @2xl:grid-cols-2">
                <Card label="Annual value">
                  <Figure>
                    <NumberTicker options={currencyFormat} value={annual} />
                  </Figure>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs tabular-nums">
                    <span className="max-w-full truncate rounded-full border px-1.5 py-px text-foreground">{plan}</span>
                    {money.format(perMonth)} a month · {BILLING[billing].label.toLowerCase()}
                  </p>
                </Card>

                <Card
                  action={
                    status !== "ended" && (
                      // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the switch inside is the control
                      <label className="flex cursor-pointer items-center gap-2 text-muted-foreground text-xs">
                        Auto-renew
                        <Switch aria-label="Auto-renew" checked={autoRenew} onCheckedChange={toggleRenew} />
                      </label>
                    )
                  }
                  label="Renewal"
                  tone={warnRenewal ? "warn" : undefined}
                >
                  <Figure className={cn(warnRenewal && "text-warning-foreground")}>{status === "ended" ? "Ended" : daysLeft < 0 ? "Due" : plural(daysLeft, "day")}</Figure>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {longDate(props.renews)} · {autoRenew ? "renews itself" : "manual renewal"}
                  </p>
                </Card>

                <Card label="Invoiced to date">
                  <Figure>
                    <NumberTicker options={currencyFormat} value={invoiced} />
                  </Figure>
                  <p className="text-muted-foreground text-xs tabular-nums">{plural(issued.length, "invoice")}</p>
                </Card>

                <Card
                  action={
                    oldestLate && (
                      <Button disabled={oldestLate.reminded} onClick={() => remind(oldestLate)} size="xs" variant="outline">
                        {oldestLate.reminded ? (
                          <>
                            <CheckIcon variant="stroke" /> Reminded
                          </>
                        ) : (
                          "Remind"
                        )}
                      </Button>
                    )
                  }
                  label="Outstanding"
                  tone={late.length ? "bad" : undefined}
                >
                  <Figure className={cn(late.length > 0 && "text-destructive")}>
                    <NumberTicker options={currencyFormat} value={outstanding} />
                  </Figure>
                  <p className="text-muted-foreground text-xs tabular-nums">{owed.length ? `${plural(owed.length, "invoice")}${late.length ? ` · ${late.length} late` : ""}` : "All paid"}</p>
                </Card>

                <Card className="@2xl:col-span-2" label="Invoices by status" meta={money.format(allInvoiced)}>
                  {allInvoiced > 0 ? (
                    <>
                      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- hover only dims; the legend carries the figures */}
                      <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" onPointerLeave={() => setHoverStatus(null)}>
                        {INVOICE_ORDER.filter((s) => byStatus[s] > 0).map((s) => (
                          // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- hover only dims; the legend carries the figures
                          <div
                            className={cn("h-full transition-opacity duration-(--duration-fast) first:rounded-s-full last:rounded-e-full", INVOICE[s].bar, hoverStatus && hoverStatus !== s && "opacity-35")}
                            key={s}
                            onPointerEnter={() => setHoverStatus(s)}
                            style={{ flexGrow: byStatus[s] }}
                          />
                        ))}
                      </div>
                      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs">
                        {INVOICE_ORDER.map((s) => (
                          <li key={s}>
                            <button
                              className={cn("focus-ring -mx-1 flex items-center gap-1.5 rounded px-1 tabular-nums transition-opacity duration-(--duration-fast)", counts[s] === 0 && "opacity-45", hoverStatus && hoverStatus !== s && "opacity-45")}
                              onBlur={() => setHoverStatus(null)}
                              onClick={() => {
                                setFilter(s);
                                setTab("invoices");
                              }}
                              onFocus={() => setHoverStatus(s)}
                              onPointerEnter={() => setHoverStatus(s)}
                              onPointerLeave={() => setHoverStatus(null)}
                              type="button"
                            >
                              <span className={cn("size-2 rounded-full", INVOICE[s].bar)} />
                              <span className="text-muted-foreground">{INVOICE[s].label}</span>
                              {money.format(byStatus[s])}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <p className="py-2 text-muted-foreground text-sm">No invoices yet</p>
                  )}
                </Card>

                <Card className="@2xl:col-span-2" label="Payments" meta={money.format(payments.reduce((n, p) => n + p.amount, 0))}>
                  {payments.length > 0 ? (
                    <>
                      <div aria-live="polite" className="flex items-baseline gap-2">
                        <span className="font-semibold text-xl tabular-nums">{money.format(payments[shownMonth]?.amount ?? 0)}</span>
                        <span className="text-muted-foreground text-xs">{payments[shownMonth]?.month}</span>
                      </div>
                      <MonthBars active={hoverMonth} aria-label={`${name} payments by month`} data={payments} format={money.format} onActive={setHoverMonth} />
                      <div className="flex justify-between text-2xs text-muted-foreground">
                        <span>{payments[0]?.month}</span>
                        <span>{payments.at(-1)?.month}</span>
                      </div>
                    </>
                  ) : (
                    <p className="py-2 text-muted-foreground text-sm">No payments yet</p>
                  )}
                </Card>
              </div>
            )}

            {tab === "invoices" && (
              <section aria-label="Invoices" className="flex flex-col gap-3">
                <FilterChips
                  all="All"
                  aria-label="Status"
                  onValueChange={setFilter}
                  options={INVOICE_ORDER.map((s) => ({ count: counts[s], label: INVOICE[s].label, value: s }))}
                  value={filter}
                />
                <div className="overflow-x-auto overflow-y-hidden rounded-xl border bg-card scrollbar-none">
                  <table className="w-full min-w-[34rem] text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground text-xs">
                        <th className="px-3 py-2 font-normal">Invoice</th>
                        <th className="px-3 py-2 font-normal">Issued</th>
                        <th className="px-3 py-2 font-normal">Due</th>
                        <th className="px-3 py-2 text-right font-normal">Amount</th>
                        <th className="px-3 py-2 text-right font-normal">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shownInvoices.map((inv) => {
                        const overdue = inv.status === "late" ? daysBetween(inv.due, today) : 0;
                        return (
                          <tr className="group relative border-b transition-colors duration-(--duration-fast) last:border-b-0 hover:bg-muted/50" key={inv.id}>
                            <td className="px-3 py-2.5">
                              <button
                                className="focus-ring rounded font-mono text-xs after:absolute after:inset-0 disabled:cursor-default"
                                disabled={!onOpenInvoice}
                                onClick={() => onOpenInvoice?.(inv.id)}
                                type="button"
                              >
                                {inv.number}
                              </button>
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground tabular-nums">{shortDate(inv.issued)}</td>
                            <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                              <span className="text-muted-foreground">{shortDate(inv.due)}</span>
                              {overdue > 0 && <span className="ms-1.5 text-destructive text-xs">{overdue}d late</span>}
                            </td>
                            <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">{money.format(inv.amount)}</td>
                            <td className="px-3 py-2.5">
                              <span className="relative z-10 flex items-center justify-end gap-2">
                                {inv.status === "late" && (
                                  <Button
                                    className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 data-disabled:opacity-60"
                                    disabled={inv.reminded}
                                    onClick={() => remind(inv)}
                                    size="xs"
                                    variant="ghost"
                                  >
                                    {inv.reminded ? "Reminded" : "Remind"}
                                  </Button>
                                )}
                                <StatusPill tone={INVOICE[inv.status].tone}>{INVOICE[inv.status].label}</StatusPill>
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                      {shownInvoices.length === 0 && (
                        <tr>
                          <td className="py-8 text-center text-muted-foreground" colSpan={5}>
                            {invoices.length === 0 ? "No invoices yet" : (
                              <span className="flex flex-col items-center gap-2">
                                No {filter ? INVOICE[filter].label.toLowerCase() : ""} invoices
                                <Button onClick={() => setFilter(null)} size="xs" variant="ghost">
                                  Show all
                                </Button>
                              </span>
                            )}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {tab === "activity" && (
              <section aria-label="Activity" className="flex flex-col gap-3">
                <FilterChips
                  all="All"
                  aria-label="Kinds"
                  multiple
                  onValueChange={setKinds}
                  options={(Object.keys(KIND_LABEL) as ContractActivityKind[]).map((k) => ({ count: kindCounts[k], label: KIND_LABEL[k], value: k }))}
                  value={kinds}
                />
                {days.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {days.map((group) => (
                      <section aria-label={group.day} className="flex flex-col" key={group.day}>
                        <h3 className="mb-1 font-medium text-muted-foreground text-xs">{group.day}</h3>
                        <ol className="relative flex flex-col">
                          <span aria-hidden className="absolute top-4 bottom-4 left-[13px] w-px bg-border" />
                          <AnimatePresence initial={false}>
                            {group.items.map((a) => {
                              const Icon = KIND_ICON[a.kind];
                              return (
                                <motion.li
                                  animate={{ opacity: 1, y: 0 }}
                                  className="relative flex gap-3 py-1.5"
                                  initial={reduce ? false : { opacity: 0, y: -4 }}
                                  key={a.id}
                                  transition={{ duration: duration.base, ease: ease.out }}
                                >
                                  <span className={cn("z-10 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground", a.kind === "signature" && "border-primary/40 text-primary")}>
                                    <Icon className="size-3.5" />
                                  </span>
                                  <div className="min-w-0 flex-1 pt-1">
                                    <p className="text-pretty text-sm [overflow-wrap:anywhere]">{a.text}</p>
                                    <p className="text-muted-foreground text-xs tabular-nums">{[a.who, a.time].filter(Boolean).join(" · ")}</p>
                                  </div>
                                </motion.li>
                              );
                            })}
                          </AnimatePresence>
                        </ol>
                      </section>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-muted-foreground text-sm">
                    {activity.length === 0 ? "No activity yet" : "Nothing matches"}
                    {activity.length > 0 && (
                      <Button onClick={() => setKinds([])} size="xs" variant="ghost">
                        Show all
                      </Button>
                    )}
                  </div>
                )}
              </section>
            )}
          </ContentSwap>
        </section>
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

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

/** An overview card: a quiet label, an optional action or figure on its right, then its content. */
function Card({ label, meta, action, tone, className, children }: { label: string; meta?: string; action?: React.ReactNode; tone?: "warn" | "bad"; className?: string; children: React.ReactNode }) {
  return (
    <section
      aria-label={label}
      className={cn(
        "flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-4 transition-colors duration-(--duration-base)",
        tone === "warn" && "border-warning/40",
        tone === "bad" && "border-destructive/30",
        className,
      )}
    >
      <div className="flex min-h-6 items-center justify-between gap-3">
        <h3 className="truncate text-muted-foreground text-xs">{label}</h3>
        {action}
        {meta && <span className="text-muted-foreground text-xs tabular-nums">{meta}</span>}
      </div>
      {children}
    </section>
  );
}

/** The large number on a card. */
function Figure({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn("font-semibold text-2xl tabular-nums tracking-tight transition-colors duration-(--duration-base)", className)}>{children}</p>;
}

/** A value that opens its own record. Plain text without a handler. */
function LinkValue({ children, onClick, avatar }: { children: React.ReactNode; onClick?: () => void; avatar?: string }) {
  const inner = (
    <>
      {avatar && <GradientAvatar name={avatar} shape="square" size="xs" />}
      <span className="min-w-0 truncate" title={typeof children === "string" ? children : undefined}>
        {children}
      </span>
    </>
  );
  if (!onClick) return <span className="flex min-w-0 items-center gap-1.5 px-1.5">{inner}</span>;
  return (
    <button className="group/link focus-ring flex min-h-7 min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent" onClick={onClick} type="button">
      {inner}
      <ArrowUpRightIcon className="size-3 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover/link:opacity-100 group-focus-visible/link:opacity-100" variant="stroke" />
    </button>
  );
}

/**
 * Text edited in place: click it (or Enter on it) to type, Enter or
 * leaving the field saves, Escape puts it back.
 */
function EditableText({ label, value, onSave, className }: { label: string; value: string; onSave: (value: string) => void; className?: string }) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const next = draft.trim();
    if (next) onSave(next);
    setDraft(null);
  };
  if (draft !== null)
    return (
      <Input
        aria-label={label}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- the value was just clicked to edit
        autoFocus
        className={cn("-mx-1.5 h-8", className)}
        maxLength={120}
        onBlur={commit}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setDraft(null);
          }
        }}
        value={draft}
      />
    );
  return (
    <button
      aria-label={`${label}: ${value}`}
      className={cn("focus-ring -mx-1.5 min-h-8 min-w-0 cursor-text rounded-md px-1.5 text-left text-balance transition-colors duration-(--duration-fast) hover:bg-accent [overflow-wrap:anywhere]", className)}
      onClick={() => setDraft(value)}
      type="button"
    >
      {value}
    </button>
  );
}

/** A detail picked from a list, in a menu. Read-only without options. */
function PickProperty({ label, value, options, onPick, avatars }: { label: string; value: string; options?: string[]; onPick: (value: string) => void; avatars?: boolean }) {
  if (!options?.length)
    return (
      <span className="flex min-w-0 items-center gap-1.5 px-1.5">
        {avatars && value && <GradientAvatar name={value} size="xs" />}
        <span className="truncate">{value || <PropertyEmpty />}</span>
      </span>
    );
  return (
    <Menu>
      <MenuTrigger
        aria-label={`${label}: ${value}`}
        render={<button className="focus-ring flex min-h-7 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent" type="button" />}
      >
        {avatars && value && <GradientAvatar name={value} size="xs" />}
        <span className="min-w-0 flex-1 truncate">{value || <PropertyEmpty />}</span>
        <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" variant="stroke" />
      </MenuTrigger>
      <MenuContent align="start" className="w-52">
        <MenuGroup>
          <MenuGroupLabel>{label}</MenuGroupLabel>
          {options.map((o) => (
            <MenuItem key={o} onSelect={() => onPick(o)}>
              {avatars && <GradientAvatar name={o} size="xs" />}
              <span className="flex-1 truncate">{o}</span>
              {o === value && <CheckIcon className="size-3.5" variant="stroke" />}
            </MenuItem>
          ))}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

/** A header action: icon and label, with its key in the tooltip. */
function Action({ icon, label, keys, onClick, disabled }: { icon: React.ReactNode; label: string; keys: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button disabled={disabled} onClick={onClick} size="sm" variant="outline" />}>
        {icon}
        {label}
      </TooltipTrigger>
      <TooltipContent>
        {label}
        <TooltipShortcut>{keys}</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}

/** How far the bars beside the one in focus step aside, in px: a small pause around it. */
const BAR_GAP = 2;

/**
 * Money per month as ink bars with one in violet: the latest, or the one
 * under the pointer or the arrow keys, while the others step aside from it.
 */
function MonthBars({
  data,
  active,
  onActive,
  format,
  "aria-label": label,
}: {
  data: { month: string; amount: number }[];
  active: number | null;
  onActive: (index: number | null) => void;
  format: (n: number) => string;
  "aria-label": string;
}) {
  const reduce = useReducedMotion();
  const top = Math.max(1, ...data.map((d) => d.amount));
  const last = data.length - 1;
  const focus = active ?? last;
  const move = (event: React.KeyboardEvent) => {
    const to = { ArrowLeft: focus - 1, ArrowRight: focus + 1, End: last, Home: 0 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    onActive(Math.max(0, Math.min(last, to)));
  };
  return (
    <div
      aria-label={label}
      aria-valuemax={last}
      aria-valuemin={0}
      aria-valuenow={focus}
      aria-valuetext={data[focus] ? `${data[focus].month}: ${format(data[focus].amount)}` : undefined}
      className="focus-ring flex h-24 cursor-default items-end gap-1 rounded-md"
      onBlur={() => onActive(null)}
      onKeyDown={move}
      onPointerLeave={() => onActive(null)}
      role="slider"
      tabIndex={0}
    >
      {data.map((p, i) => (
        <div
          className="flex h-full min-w-0 flex-1 flex-col justify-end"
          key={p.month}
          onPointerEnter={() => onActive(i)}
          style={{
            transform: active !== null && active !== i && !reduce ? `translateX(${Math.sign(i - active) * BAR_GAP}px)` : undefined,
            transition: "transform var(--duration-fast) var(--ease-out)",
          }}
        >
          <motion.div
            animate={{ scaleY: 1 }}
            className={cn("origin-bottom rounded-t-[3px] transition-colors duration-(--duration-fast)", i === focus ? "bg-(--chart-focus)" : "bg-(--chart-ink-1)")}
            initial={reduce ? false : { scaleY: 0 }}
            style={{ height: `${Math.max(3, (p.amount / top) * 100)}%` }}
            transition={{ delay: reduce ? 0 : i * 0.025, duration: duration.slow, ease: ease.out }}
          />
        </div>
      ))}
    </div>
  );
}

