"use client";

import { addDays, addMonths, daysBetween, formatDate } from "@ui-sdk/react/date";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { DatePicker } from "@/components/base/date-picker";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/base/dialog";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowUpRightIcon,
  CheckIcon,
  ChevronDownIcon,
  BanIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  FileTextIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  SendIcon,
  Repeat2Icon,
  Trash2Icon,
  Undo2Icon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { NumberInput } from "@/components/base/number-input";
import { NumberTicker } from "@/components/base/number-ticker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { Property, PropertyEmpty, PropertyList } from "@/components/base/property-list";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
import { Tabs, TabsList, TabsTab } from "@/components/base/tabs";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ContractStatus = "draft" | "awaiting" | "active" | "expiring" | "ended";
export type ContractRecordTab = "overview" | "items" | "invoices" | "signers" | "activity";
export type ContractSignerStatus = "waiting" | "sent" | "viewed" | "signed";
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

/** Someone who signs the contract, on either side. Signing itself happens elsewhere; this is its status. */
export interface ContractSigner {
  id: string;
  name: string;
  email: string;
  role: string;
  /** "client" signs for the member company, "us" for the workspace company. */
  side: "client" | "us";
  status: ContractSignerStatus;
  /** When they signed or last opened it, as shown: "Feb 20, 18:31". */
  at?: string;
}

/** An add-on the contract can take on, for amendments. */
export interface ContractAddonOption {
  id: string;
  name: string;
  /** One unit a month. */
  price: number;
  unit: string;
}

/** A change to the line items that takes effect on a later day. */
export interface ContractAmendment {
  id: string;
  /** ISO date the new lines apply from. */
  effective: string;
  /** Every line as it will be from that day. */
  items: ContractLineItem[];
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
  /** A renewal moved it: the new renewal date and term. */
  renews?: string;
  termMonths?: number;
  /** The contract was ended on this day (ISO), or the end was called off (null). */
  endsOn?: string | null;
  endReason?: ContractEndReason | null;
}

export type ContractEndReason = "moving" | "downsizing" | "price" | "other";

/** Seats changed mid-term. Undo reports the change back the other way. */
export interface ContractSeatChange {
  from: number;
  to: number;
  /** Charged now for the rest of the billing period, at the contract price; negative is a credit. */
  prorated: number;
  /** ISO date it applies from: today. */
  effective: string;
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
  /** Length of the current term. */
  termMonths: number;
  /** Days of notice the contract asks for before it ends. */
  noticeDays?: number;
  /** Set when the contract has been ended: its last day, ISO. */
  endsOn?: string | null;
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
  /** Fields changed (name, plan, billing, owner, signer, auto-renew, status, renewal, end). */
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
  /** Our own company's name, on our side's signers. Defaults to "Us". */
  company?: string;
  /** Who signs, in signing order. */
  signers: ContractSigner[];
  /** A draft went out for signature: every waiting signer is sent the contract. */
  onSendForSignature?: () => void | Promise<void>;
  /** The contract went to a signer again. */
  onSignerResend?: (id: string, email: string) => void | Promise<void>;
  onSignerAdd?: (signer: ContractSigner) => void | Promise<void>;
  /** A signer who hadn't signed was removed. Undo calls onSignerRestore with them and their old position. */
  onSignerRemove?: (id: string) => void | Promise<void>;
  onSignerRestore?: (signer: ContractSigner, index: number) => void | Promise<void>;
  /** Add-ons an amendment can add. */
  addons?: ContractAddonOption[];
  /** Amendments waiting for their day. */
  pending?: ContractAmendment[];
  /** An amendment was scheduled; effective today, the screen applies it at once. Undo calls onAmendCancel. */
  onAmend?: (amendment: ContractAmendment) => void | Promise<void>;
  /** A pending amendment was called off. Undo calls onAmend with it again. */
  onAmendCancel?: (id: string) => void | Promise<void>;
  /** Seats were added or removed; the plan line's quantity follows. */
  onSeatsChange?: (change: ContractSeatChange) => void | Promise<void>;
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
  { id: "items", key: "2", label: "Line items" },
  { id: "invoices", key: "3", label: "Invoices" },
  { id: "signers", key: "4", label: "Signers" },
  { id: "activity", key: "5", label: "Activity" },
];
/** Within this many days of renewal without auto-renew, the countdown warns. */
const RENEWAL_SOON = 60;
const NO_CONTACTS: ContractContact[] = [];
const NO_ADDONS: ContractAddonOption[] = [];
const NO_PENDING: ContractAmendment[] = [];
const SIGNER: Record<ContractSignerStatus, { label: string; tone: StatusTone }> = {
  sent: { label: "Sent", tone: "blue" },
  signed: { label: "Signed", tone: "green" },
  viewed: { label: "Viewed", tone: "amber" },
  waiting: { label: "Waiting", tone: "gray" },
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TERMS = [12, 24, 36];
const END_REASONS: Record<ContractEndReason, string> = { downsizing: "Downsizing", moving: "Moving out", other: "Other", price: "Price" };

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

type DraftItem = ContractLineItem & { removed?: boolean; added?: boolean };
type Amend = { items: DraftItem[]; effective: string | null };

/** What an amendment changes, line by line, as shown. */
function diffItems(from: ContractLineItem[], to: ContractLineItem[], money: Intl.NumberFormat) {
  const lines: { id: string; name: string; text: string; tone: "add" | "remove" | "change" }[] = [];
  for (const next of to) {
    const was = from.find((i) => i.id === next.id);
    if (!was) {
      lines.push({ id: next.id, name: next.name, text: `${plural(next.qty, next.unit)} at ${money.format(next.price)}`, tone: "add" });
      continue;
    }
    const parts = [];
    if (was.qty !== next.qty) parts.push(`${was.qty} → ${plural(next.qty, next.unit)}`);
    if (was.price !== next.price) parts.push(`${money.format(was.price)} → ${money.format(next.price)}`);
    if (parts.length) lines.push({ id: next.id, name: next.name, text: parts.join(" · "), tone: "change" });
  }
  for (const was of from) if (!to.some((i) => i.id === was.id)) lines.push({ id: was.id, name: was.name, text: "Removed", tone: "remove" });
  return lines;
}

/** The billing period today falls in: from the start, one cycle at a time. */
function currentPeriod(start: string, months: number, today: string) {
  let from = start;
  for (let i = 0; i < 1200 && addMonths(from, months) <= today; i++) from = addMonths(from, months);
  const to = addMonths(from, months);
  return { from, to, left: Math.max(0, daysBetween(today, to)), total: Math.max(1, daysBetween(from, to)) };
}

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
  const [status, setStatus] = React.useState(props.status);
  const [renews, setRenews] = React.useState(props.renews);
  const [termMonths, setTermMonths] = React.useState(props.termMonths);
  const [endsOn, setEndsOn] = React.useState<string | null>(props.endsOn ?? null);
  const [plan, setPlan] = React.useState(props.plan);
  const [billing, setBilling] = React.useState(props.billing);
  const [owner, setOwner] = React.useState(props.owner);
  const [signer, setSigner] = React.useState(props.signer);
  const [autoRenew, setAutoRenew] = React.useState(props.autoRenew);
  const [items, setItems] = React.useState(props.items);
  const [seatsOpen, setSeatsOpen] = React.useState<"row" | "card" | null>(null);
  const [seatDraft, setSeatDraft] = React.useState<number | null>(null);
  const [renewOpen, setRenewOpen] = React.useState(false);
  const [renewTerm, setRenewTerm] = React.useState(props.termMonths);
  const [endOpen, setEndOpen] = React.useState(false);
  const [endDraft, setEndDraft] = React.useState<{ date: string | null; reason: ContractEndReason }>({ date: null, reason: "moving" });
  const [invoices, setInvoices] = React.useState(props.invoices);
  const [activity, setActivity] = React.useState(props.activity);
  const [kinds, setKinds] = React.useState<ContractActivityKind[]>([]);
  const [filter, setFilter] = React.useState<ContractInvoiceStatus | null>(null);
  const [hoverMonth, setHoverMonth] = React.useState<number | null>(null);
  const [hoverStatus, setHoverStatus] = React.useState<ContractInvoiceStatus | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);
  const [pending, setPending] = React.useState(props.pending ?? NO_PENDING);
  const [amend, setAmend] = React.useState<Amend | null>(null);
  const [signers, setSigners] = React.useState(props.signers);
  const [resent, setResent] = React.useState<string[]>([]);
  const [adding, setAdding] = React.useState(false);
  const [newSigner, setNewSigner] = React.useState({ email: "", name: "", role: "" });
  const addons = props.addons ?? NO_ADDONS;

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((t) => (t?.id === toast.id ? null : t)), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  const freshId = (prefix: string) => `${prefix}-${counter.current++}-${activity.length}`;
  /** Adds a line to the activity, and returns its id so undo can take it back out. */
  const log = (kind: ContractActivityKind, text: string) => {
    const id = freshId("a");
    setActivity((all) => [{ day: "Today", id, kind, text, time: clock.format(new Date()), who: me }, ...all]);
    return id;
  };
  const unlog = (id: string) => setActivity((all) => all.filter((a) => a.id !== id));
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
  const daysLeft = daysBetween(today, endsOn ?? renews);
  const noticeDays = props.noticeDays ?? 0;
  const noticeBy = addDays(renews, -noticeDays);
  const earliestEnd = addDays(today, noticeDays);
  const period = currentPeriod(props.start, BILLING[billing].months, today);
  const seatPrice = planLine?.price ?? 0;
  const termStart = addMonths(renews, -termMonths);
  const elapsed = Math.min(1, Math.max(0, daysBetween(termStart, today) / Math.max(1, daysBetween(termStart, renews))));
  const issued = invoices.filter((i) => i.status !== "draft");
  const invoiced = issued.reduce((n, i) => n + i.amount, 0);
  const owed = invoices.filter((i) => i.status === "open" || i.status === "late");
  const late = invoices.filter((i) => i.status === "late");
  const outstanding = owed.reduce((n, i) => n + i.amount, 0);
  const byStatus = Object.fromEntries(INVOICE_ORDER.map((s) => [s, invoices.filter((i) => i.status === s).reduce((n, i) => n + i.amount, 0)])) as Record<ContractInvoiceStatus, number>;
  const counts = Object.fromEntries(INVOICE_ORDER.map((s) => [s, invoices.filter((i) => i.status === s).length])) as Record<ContractInvoiceStatus, number>;
  const allInvoiced = INVOICE_ORDER.reduce((n, s) => n + byStatus[s], 0);
  const live = status === "active" || status === "expiring";
  const warnRenewal = live && !endsOn && !autoRenew && daysLeft <= RENEWAL_SOON;
  const nextSeats = seatDraft ?? seats;
  const seatDelta = nextSeats - seats;
  const prorated = Math.round(seatDelta * seatPrice * BILLING[billing].months * (period.left / period.total));

  /* ----- changes ----- */
  const change = <K extends keyof ContractRecordUpdate>(key: K, next: NonNullable<ContractRecordUpdate[K]>, was: NonNullable<ContractRecordUpdate[K]>, set: (v: NonNullable<ContractRecordUpdate[K]>) => void, text: string) => {
    if (next === was) return;
    set(next);
    update({ [key]: next });
    const entry = log("change", text);
    say(text, () => {
      unlog(entry);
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
    const entry = log("change", `${person.name} signs for ${client.name}`);
    say(`${person.name} signs`, () => {
      unlog(entry);
      setSigner(was);
      update({ signer: was.name });
    });
  };
  const toggleRenew = (next: boolean) => change("autoRenew", next, autoRenew, setAutoRenew, next ? "Renews automatically" : "Auto-renew off");

  const openSeats = (at: "row" | "card" | null) => {
    setSeatsOpen(at);
    if (at) setSeatDraft(seats);
    else refocus();
  };
  const saveSeats = () => {
    setSeatsOpen(null);
    refocus();
    if (!planLine || seatDelta === 0) return;
    const from = seats;
    const to = nextSeats;
    const charge = prorated;
    const setQty = (qty: number) => setItems((all) => all.map((i) => (i.id === planLine.id ? { ...i, qty } : i)));
    setQty(to);
    emit(props.onSeatsChange, { effective: today, from, prorated: charge, to });
    const text = `Seats ${from} → ${to}${charge ? `, ${money.format(Math.abs(charge))} ${charge > 0 ? "pro-rated" : "credit"}` : ""}`;
    const entry = log("change", text);
    say(text, () => {
      unlog(entry);
      setQty(from);
      emit(props.onSeatsChange, { effective: today, from: to, prorated: -charge, to: from });
    });
  };

  const seatEditor = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="flex items-center gap-1.5 font-medium text-sm">
          <UsersIcon className="size-3.5 text-muted-foreground" />
          Seats
        </span>
        <NumberInput aria-label="Seats" className="w-28" max={999} min={1} onValueChange={setSeatDraft} value={seatDraft ?? seats} />
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-xs tabular-nums">
        <dt className="text-muted-foreground">{seatDelta > 0 ? "Now, pro-rated" : seatDelta < 0 ? "Credit, pro-rated" : "Now"}</dt>
        <dd className={cn("text-right", seatDelta < 0 && "text-success")}>{money.format(Math.abs(prorated))}</dd>
        <dt className="text-muted-foreground">Then a month</dt>
        <dd className="text-right">{money.format(perMonth + seatDelta * seatPrice)}</dd>
        <dt className="text-muted-foreground">Period</dt>
        <dd className="text-right">
          {period.left} of {period.total} days
        </dd>
      </dl>
      <Button disabled={seatDelta === 0} onClick={saveSeats} size="sm">
        {seatDelta === 0 ? "Save" : `${seatDelta > 0 ? "Add" : "Remove"} ${plural(Math.abs(seatDelta), "seat")}`}
      </Button>
    </>
  );

  /* ----- amendments ----- */
  const canAmend = status !== "ended";
  const startAmend = () => {
    if (!canAmend) return;
    setTab("items");
    setAmend((a) => a ?? { effective: period.to, items: items.map((i) => ({ ...i })) });
  };
  const cancelAmend = () => {
    setAmend(null);
    refocus();
  };
  const draftItems = amend ? amend.items.filter((i) => !i.removed).map(({ removed: _r, added: _a, ...i }) => i) : items;
  const draftChanges = amend ? diffItems(items, draftItems, money) : [];
  const draftMonthly = monthly(draftItems);
  const editDraft = (id: string, patch: Partial<DraftItem>) => setAmend((a) => a && { ...a, items: a.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const addAddon = (o: ContractAddonOption) =>
    setAmend((a) => a && { ...a, items: [...a.items, { added: true, id: `${o.id}-${counter.current++}`, kind: "addon", name: o.name, price: o.price, qty: 1, unit: o.unit }] });
  const dropDraft = (i: DraftItem) => setAmend((a) => a && { ...a, items: i.added ? a.items.filter((x) => x.id !== i.id) : a.items.map((x) => (x.id === i.id ? { ...x, removed: !x.removed } : x)) });
  const amendReady = !!amend?.effective && amend.effective >= today && draftChanges.length > 0 && draftItems.some((i) => i.kind === "plan" && i.qty > 0);
  const schedule = () => {
    if (!amend?.effective || !amendReady) return;
    const amendment: ContractAmendment = { effective: amend.effective, id: freshId("am"), items: draftItems };
    const before = items;
    setAmend(null);
    refocus();
    emit(props.onAmend, amendment);
    const now = amendment.effective <= today;
    if (now) setItems(amendment.items);
    else setPending((all) => [...all, amendment].toSorted((a, b) => a.effective.localeCompare(b.effective)));
    const text = now ? "Line items amended" : `Amendment from ${longDate(amendment.effective)}`;
    const entry = log("change", `${text}: ${draftChanges.map((c) => `${c.name} ${c.text.toLowerCase()}`).join("; ")}`);
    say(text, () => {
      unlog(entry);
      if (now) setItems(before);
      else setPending((all) => all.filter((a) => a.id !== amendment.id));
      emit(props.onAmendCancel, amendment.id);
    });
  };
  const callOff = (a: ContractAmendment) => {
    setPending((all) => all.filter((x) => x.id !== a.id));
    emit(props.onAmendCancel, a.id);
    const entry = log("change", `Amendment from ${longDate(a.effective)} called off`);
    say("Amendment called off", () => {
      unlog(entry);
      setPending((all) => [...all, a].toSorted((x, y) => x.effective.localeCompare(y.effective)));
      emit(props.onAmend, a);
    });
  };

  /* ----- signers ----- */
  const signed = signers.filter((x) => x.status === "signed").length;
  const sendForSignature = () => {
    if (status !== "draft" || signers.length === 0) return;
    setStatus("awaiting");
    setSigners((all) => all.map((x) => (x.status === "waiting" ? { ...x, status: "sent" } : x)));
    emit(props.onSendForSignature);
    update({ status: "awaiting" });
    log("signature", `Sent for signature to ${plural(signers.filter((x) => x.status === "waiting").length, "signer")}`);
    say("Sent for signature");
  };
  const resend = (x: ContractSigner) => {
    if (resent.includes(x.id)) return;
    setResent((all) => [...all, x.id]);
    emit(props.onSignerResend, x.id, x.email);
    log("email", `Contract sent again to ${x.email}`);
    say(`Sent again to ${x.name}`);
  };
  const removeSigner = (x: ContractSigner) => {
    const index = signers.findIndex((y) => y.id === x.id);
    setSigners((all) => all.filter((y) => y.id !== x.id));
    emit(props.onSignerRemove, x.id);
    refocus();
    say(`${x.name} removed`, () => {
      setSigners((all) => [...all.slice(0, index), x, ...all.slice(index)]);
      emit(props.onSignerRestore, x, index);
    });
  };
  const signerOk = newSigner.name.trim().length > 1 && EMAIL.test(newSigner.email.trim()) && !signers.some((x) => x.email.toLowerCase() === newSigner.email.trim().toLowerCase());
  const addSigner = () => {
    if (!signerOk) return;
    const sending = status === "awaiting";
    const x: ContractSigner = { email: newSigner.email.trim(), id: freshId("s"), name: newSigner.name.trim(), role: newSigner.role.trim(), side: "client", status: sending ? "sent" : "waiting" };
    setSigners((all) => [...all, x]);
    emit(props.onSignerAdd, x);
    log("signature", `${x.name} added as a signer${sending ? ", contract sent" : ""}`);
    setNewSigner({ email: "", name: "", role: "" });
    say(`${x.name} added`);
  };

  const canRenew = status !== "draft" && status !== "awaiting";
  const renewFrom = endsOn && endsOn <= today ? today : renews;
  const openRenew = () => {
    if (!canRenew) return;
    setRenewTerm(termMonths);
    setRenewOpen(true);
  };
  const renew = () => {
    setRenewOpen(false);
    const was = { autoRenew, endsOn, renews, status, termMonths };
    const next = { endsOn: null, renews: addMonths(renewFrom, renewTerm), status: "active" as const, termMonths: renewTerm };
    setRenews(next.renews);
    setTermMonths(next.termMonths);
    setStatus(next.status);
    setEndsOn(null);
    update(next);
    const text = `Renewed for ${renewTerm} months, to ${longDate(next.renews)}`;
    const entry = log("change", text);
    say(text, () => {
      unlog(entry);
      setRenews(was.renews);
      setTermMonths(was.termMonths);
      setStatus(was.status);
      setEndsOn(was.endsOn);
      update({ endsOn: was.endsOn, renews: was.renews, status: was.status, termMonths: was.termMonths });
    });
  };

  const openEnd = () => {
    if (!live || endsOn) return;
    setEndDraft({ date: renews >= earliestEnd ? renews : earliestEnd, reason: "moving" });
    setEndOpen(true);
  };
  const end = () => {
    const date = endDraft.date;
    if (!date || date < earliestEnd) return;
    setEndOpen(false);
    const was = { autoRenew, status };
    const nextStatus: ContractStatus = date <= today ? "ended" : "expiring";
    setEndsOn(date);
    setStatus(nextStatus);
    setAutoRenew(false);
    update({ autoRenew: false, endReason: endDraft.reason, endsOn: date, status: nextStatus });
    const text = `Ends ${longDate(date)}`;
    const entry = log("change", `${text} · ${END_REASONS[endDraft.reason]}`);
    say(text, () => {
      unlog(entry);
      setEndsOn(null);
      setStatus(was.status);
      setAutoRenew(was.autoRenew);
      update({ autoRenew: was.autoRenew, endReason: null, endsOn: null, status: was.status });
    });
  };
  const keep = () => {
    if (!endsOn) return;
    const was = { endsOn, status };
    const back: ContractStatus = daysBetween(today, renews) <= RENEWAL_SOON ? "expiring" : "active";
    setEndsOn(null);
    setStatus(back);
    update({ endReason: null, endsOn: null, status: back });
    const entry = log("change", "End called off");
    say("End called off", () => {
      unlog(entry);
      setEndsOn(was.endsOn);
      setStatus(was.status);
      update({ endsOn: was.endsOn, status: was.status });
    });
  };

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
    // Keys from menus, popovers and dialogs (portalled, but bubbling through React) belong to them.
    if (event.defaultPrevented || event.altKey || !root.current?.contains(event.target as Node)) return;
    if (amend && event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      schedule();
      return;
    }
    if (event.metaKey || event.ctrlKey) return;
    if (typing(event.target)) {
      if (event.key === "Escape") (event.target as HTMLElement).blur();
      return;
    }
    if (event.key === "Escape" && amend) {
      event.preventDefault();
      cancelAmend();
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
    } else if (event.key === "a" && canAmend) {
      event.preventDefault();
      startAmend();
    } else if (event.key === "r" && canRenew) {
      event.preventDefault();
      openRenew();
    } else if (event.key === "s" && live && planLine) {
      event.preventDefault();
      openSeats(tab === "overview" ? "card" : "row");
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
  const shownMonth = hoverMonth ?? lastPaid(payments);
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
              <Action disabled={!onEmailSigner} icon={<MailIcon />} keys="E" label="Email" onClick={emailSigner} tip={`Email ${signer.name}`} />
              <Action disabled={!onDownload} icon={<DownloadIcon />} keys="P" label="PDF" onClick={() => onDownload?.()} tip="Download PDF" />
              {canRenew && <Action icon={<Repeat2Icon />} keys="R" label="Renew" onClick={openRenew} />}
              <Menu>
                <MenuTrigger aria-label="More" render={<Button size="icon-sm" variant="ghost" />}>
                  <EllipsisIcon />
                </MenuTrigger>
                <MenuContent align="start" className="w-48">
                  {canAmend && (
                    <MenuItem onSelect={startAmend}>
                      <PencilIcon />
                      Amend
                    </MenuItem>
                  )}
                  <MenuItem onSelect={copyNumber}>
                    <CopyIcon />
                    Copy number
                  </MenuItem>
                  <MenuItem
                    onSelect={() => {
                      navigator.clipboard?.writeText(signer.email).catch(() => {});
                      say(`Copied ${signer.email}`);
                    }}
                  >
                    <MailIcon />
                    Copy signer email
                  </MenuItem>
                  {live && (
                    <>
                      <MenuSeparator />
                      {endsOn ? (
                        <MenuItem onSelect={keep}>
                          <Undo2Icon />
                          Call off the end
                        </MenuItem>
                      ) : (
                        <MenuItem data-destructive="" onSelect={openEnd}>
                          <BanIcon />
                          End contract
                        </MenuItem>
                      )}
                    </>
                  )}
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
              {live && planLine ? (
                <Popover onOpenChange={(next) => openSeats(next ? "row" : null)} open={seatsOpen === "row"}>
                  <PopoverTrigger
                    aria-label={`Seats: ${seats}`}
                    render={<button className="focus-ring flex min-h-7 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent" type="button" />}
                  >
                    <span className="flex-1">{seats}</span>
                    <PencilIcon className="size-3 shrink-0 text-muted-foreground" />
                  </PopoverTrigger>
                  <PopoverContent align="start" className="flex w-64 flex-col gap-3">
                    {seatEditor}
                  </PopoverContent>
                </Popover>
              ) : (
                <span className="px-1.5 tabular-nums">{seats}</span>
              )}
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
            <Property label={endsOn ? "Ends" : "Renews"}>
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 px-1.5 tabular-nums">
                {longDate(endsOn ?? renews)}
                {status !== "ended" && <span className={cn("text-xs", warnRenewal || endsOn ? "text-warning-foreground" : "text-muted-foreground")}>{inDays(daysLeft)}</span>}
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
                  {t.id === "items" && pending.length > 0 && <span aria-label={`${pending.length} pending`} className="size-1.5 rounded-full bg-primary" />}
                  {t.id === "signers" && signers.length > 0 && (
                    <span className="font-mono text-muted-foreground text-xs tabular-nums">
                      {signed}/{signers.length}
                    </span>
                  )}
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
                    live && !endsOn && (
                      // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the switch inside is the control
                      <label className="flex cursor-pointer items-center gap-2 text-muted-foreground text-xs">
                        Auto-renew
                        <Switch aria-label="Auto-renew" checked={autoRenew} onCheckedChange={toggleRenew} />
                      </label>
                    )
                  }
                  label={endsOn ? "Ends" : "Renewal"}
                  tone={warnRenewal || (endsOn && status !== "ended") ? "warn" : undefined}
                >
                  <Figure className={cn((warnRenewal || (endsOn && status !== "ended")) && "text-warning-foreground")}>
                    {status === "ended" ? "Ended" : daysLeft < 0 ? "Due" : plural(daysLeft, "day")}
                  </Figure>
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs tabular-nums">
                    {longDate(endsOn ?? renews)} · {endsOn ? "last day" : autoRenew ? "renews itself" : `notice by ${shortDate(noticeBy)}`}
                    {canRenew && (warnRenewal || status === "ended") && (
                      <Button className="-my-1 ms-auto" onClick={openRenew} size="xs" variant="ghost">
                        <Repeat2Icon /> Renew
                      </Button>
                    )}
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

                <Card
                  action={
                    live &&
                    planLine && (
                      <Popover onOpenChange={(next) => openSeats(next ? "card" : null)} open={seatsOpen === "card"}>
                        <PopoverTrigger render={<Button size="xs" variant="outline" />}>Change</PopoverTrigger>
                        <PopoverContent align="end" className="flex w-64 flex-col gap-3">
                          {seatEditor}
                        </PopoverContent>
                      </Popover>
                    )
                  }
                  label="Seats"
                >
                  <Figure>{seats}</Figure>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {money.format(seats * seatPrice)} a month · {planLine?.name ?? plan}
                  </p>
                </Card>

                <Card label="Price per seat">
                  <Figure>
                    {money.format(seatPrice)}
                    {planLine?.list && planLine.list > seatPrice ? (
                      <span className="ms-2 align-middle font-medium text-success text-xs">−{Math.round((1 - seatPrice / planLine.list) * 100)}%</span>
                    ) : null}
                  </Figure>
                  {planLine?.list ? (
                    <>
                      <div aria-hidden className="relative h-1.5 rounded-full bg-(--chart-ink-3)">
                        <motion.div
                          animate={{ scaleX: 1 }}
                          className="absolute inset-y-0 left-0 origin-left rounded-full bg-(--chart-ink-1)"
                          initial={reduce ? false : { scaleX: 0 }}
                          style={{ width: `${Math.min(100, (seatPrice / Math.max(seatPrice, planLine.list)) * 100)}%` }}
                          transition={{ duration: duration.slow, ease: ease.out }}
                        />
                      </div>
                      <p className="text-muted-foreground text-xs tabular-nums">
                        List {money.format(planLine.list)}
                        {planLine.list > seatPrice && ` · ${money.format((planLine.list - seatPrice) * seats * 12)} a year off`}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground text-xs">No list price</p>
                  )}
                </Card>

                <Card className="@2xl:col-span-2" label="Term" meta={`${termMonths} months`}>
                  <div className="relative mt-1 h-1.5 rounded-full bg-(--chart-ink-3)">
                    <motion.div
                      animate={{ scaleX: 1 }}
                      className="absolute inset-y-0 left-0 origin-left rounded-full bg-(--chart-ink-1)"
                      initial={reduce ? false : { scaleX: 0 }}
                      style={{ width: `${elapsed * 100}%` }}
                      transition={{ duration: duration.slow, ease: ease.out }}
                    />
                    {live && (
                      <span
                        aria-hidden
                        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-card bg-(--chart-focus)"
                        style={{ left: `${elapsed * 100}%` }}
                      />
                    )}
                    {noticeDays > 0 && !endsOn && (
                      <span
                        aria-hidden
                        className="absolute -top-1 h-3.5 w-px bg-warning"
                        style={{ left: `${Math.min(100, Math.max(0, (daysBetween(termStart, noticeBy) / Math.max(1, daysBetween(termStart, renews))) * 100))}%` }}
                        title="Notice"
                      />
                    )}
                  </div>
                  <div className="flex justify-between gap-3 text-muted-foreground text-xs tabular-nums">
                    <span>{longDate(termStart)}</span>
                    {noticeDays > 0 && !endsOn && <span className="text-warning-foreground max-sm:hidden">Notice {shortDate(noticeBy)}</span>}
                    <span>{longDate(endsOn ?? renews)}</span>
                  </div>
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

            {tab === "items" && (
              <section aria-label="Line items" className="flex flex-col gap-3">
                <AnimatePresence initial={false}>
                  {!amend &&
                    pending.map((a) => {
                      const lines = diffItems(items, a.items, money);
                      const delta = monthly(a.items) - perMonth;
                      return (
                        <motion.div
                          animate={{ height: "auto", opacity: 1 }}
                          className="overflow-hidden"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          key={a.id}
                          transition={{ duration: duration.base, ease: ease.out }}
                        >
                          <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-primary/4 p-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <StatusPill tone="violet">Pending</StatusPill>
                              <span className="font-medium text-sm tabular-nums">From {longDate(a.effective)}</span>
                              <span className="text-muted-foreground text-xs tabular-nums">{inDays(daysBetween(today, a.effective))}</span>
                              <span className={cn("ms-auto text-xs tabular-nums", delta > 0 ? "text-foreground" : "text-success")}>
                                {delta >= 0 ? "+" : "−"}
                                {money.format(Math.abs(delta))} a month
                              </span>
                              <Button onClick={() => callOff(a)} size="xs" variant="ghost">
                                Call off
                              </Button>
                            </div>
                            <ul className="flex flex-col gap-0.5 text-sm">
                              {lines.map((l) => (
                                <li className="flex min-w-0 items-baseline gap-2" key={l.id}>
                                  <span className={cn("size-1.5 shrink-0 -translate-y-px rounded-full", l.tone === "add" ? "bg-success" : l.tone === "remove" ? "bg-destructive" : "bg-primary")} />
                                  <span className="truncate">{l.name}</span>
                                  <span className="truncate text-muted-foreground text-xs tabular-nums">{l.text}</span>
                                </li>
                              ))}
                              {lines.length === 0 && <li className="text-muted-foreground text-xs">No changes</li>}
                            </ul>
                          </div>
                        </motion.div>
                      );
                    })}
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-2">
                  {amend ? (
                    <>
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="shrink-0 text-muted-foreground text-xs" id="contract-amend-from">
                          From
                        </span>
                        <DatePicker
                          aria-labelledby="contract-amend-from"
                          className="w-44"
                          clearable={false}
                          invalid={!!amend.effective && amend.effective < today}
                          min={today}
                          onValueChange={(effective) => setAmend((a) => a && { ...a, effective })}
                          quickPicks={[
                            { label: "Today", shortcut: "t", value: today },
                            { label: "Next period", value: period.to },
                            { label: "Renewal", value: renews },
                          ]}
                          today={today}
                          value={amend.effective}
                        />
                      </div>
                      <Menu>
                        <MenuTrigger disabled={addons.length === 0} render={<Button size="sm" variant="outline" />}>
                          <PlusIcon />
                          Add-on
                        </MenuTrigger>
                        <MenuContent align="start" className="w-60">
                          {addons.map((o) => (
                            <MenuItem key={o.id} onSelect={() => addAddon(o)}>
                              <span className="flex-1 truncate">{o.name}</span>
                              <span className="text-muted-foreground text-xs tabular-nums">
                                {money.format(o.price)}/{o.unit}
                              </span>
                            </MenuItem>
                          ))}
                        </MenuContent>
                      </Menu>
                      <span className="ms-auto flex items-center gap-1.5">
                        <Button onClick={cancelAmend} size="sm" variant="ghost">
                          Cancel
                        </Button>
                        <Tooltip>
                          <TooltipTrigger render={<Button disabled={!amendReady} onClick={schedule} size="sm" />}>
                            {amend.effective && amend.effective <= today ? "Apply now" : "Schedule"}
                          </TooltipTrigger>
                          <TooltipContent>
                            {draftChanges.length === 0 ? "Nothing changed yet" : "Schedule"}
                            <TooltipShortcut>⌘↵</TooltipShortcut>
                          </TooltipContent>
                        </Tooltip>
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-muted-foreground text-xs tabular-nums">{plural(items.length, "line")}</span>
                      {canAmend && (
                        <Tooltip>
                          <TooltipTrigger render={<Button className="ms-auto" onClick={startAmend} size="sm" variant="outline" />}>
                            <PencilIcon />
                            Amend
                          </TooltipTrigger>
                          <TooltipContent>
                            Amend
                            <TooltipShortcut>A</TooltipShortcut>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </>
                  )}
                </div>

                <div className={cn("overflow-x-auto overflow-y-hidden rounded-xl border bg-card transition-colors duration-(--duration-base) scrollbar-none", amend && "border-primary/30")}>
                  <table className="w-full min-w-[34rem] text-sm">
                    <thead>
                      <tr className="border-b text-left text-muted-foreground text-xs">
                        <th className="px-3 py-2 font-normal">Item</th>
                        <th className="px-3 py-2 font-normal">Qty</th>
                        <th className="px-3 py-2 text-right font-normal">Unit price</th>
                        <th className="px-3 py-2 text-right font-normal">A month</th>
                        {amend && <th className="w-10 px-2 py-2" />}
                      </tr>
                    </thead>
                    <tbody>
                      {(amend ? amend.items : items).map((line) => {
                        const draft = line as DraftItem;
                        const was = items.find((i) => i.id === line.id);
                        const changed = !!amend && (draft.added || draft.removed || was?.qty !== line.qty || was?.price !== line.price);
                        return (
                          <tr className={cn("border-b transition-colors duration-(--duration-fast) last:border-b-0", changed && "bg-primary/4", draft.removed && "text-muted-foreground")} key={line.id}>
                            <td className="px-3 py-2">
                              <span className="flex min-w-0 items-center gap-2">
                                <span className={cn("truncate", draft.removed && "line-through")}>{line.name}</span>
                                {line.kind === "plan" && <span className="shrink-0 rounded-full border px-1.5 text-2xs text-muted-foreground">Plan</span>}
                                {draft.added && <StatusPill tone="green">New</StatusPill>}
                              </span>
                            </td>
                            <td className="px-3 py-2 tabular-nums">
                              {amend && !draft.removed ? (
                                <NumberInput aria-label={`${line.name} quantity`} className="w-28" max={999} min={1} onValueChange={(qty) => qty !== null && editDraft(line.id, { qty })} value={line.qty} />
                              ) : (
                                <span className="whitespace-nowrap">{plural(line.qty, line.unit)}</span>
                              )}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {amend && !draft.removed ? (
                                <NumberInput
                                  aria-label={`${line.name} unit price`}
                                  className="ms-auto w-32"
                                  format={currencyFormat}
                                  max={100000}
                                  min={0}
                                  onValueChange={(price) => price !== null && editDraft(line.id, { price })}
                                  value={line.price}
                                />
                              ) : (
                                <span className="whitespace-nowrap">
                                  {line.list && line.list > line.price && <span className="me-1.5 text-muted-foreground text-xs line-through">{money.format(line.list)}</span>}
                                  {money.format(line.price)}
                                </span>
                              )}
                            </td>
                            <td className={cn("whitespace-nowrap px-3 py-2 text-right tabular-nums", draft.removed && "line-through")}>{money.format(line.qty * line.price)}</td>
                            {amend && (
                              <td className="px-2 py-2 text-right">
                                {line.kind === "addon" && (
                                  <Button aria-label={draft.removed ? `Keep ${line.name}` : `Remove ${line.name}`} onClick={() => dropDraft(draft)} size="icon-xs" variant="ghost">
                                    {draft.removed ? <Undo2Icon /> : <Trash2Icon />}
                                  </Button>
                                )}
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t text-sm">
                        <td className="px-3 py-2.5 text-muted-foreground" colSpan={3}>
                          A month
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium tabular-nums">
                          {amend && draftMonthly !== perMonth ? (
                            <span className="flex items-baseline justify-end gap-1.5">
                              <span className="text-muted-foreground text-xs line-through">{money.format(perMonth)}</span>
                              <ContentSwap id={String(draftMonthly)}>{money.format(draftMonthly)}</ContentSwap>
                            </span>
                          ) : (
                            money.format(perMonth)
                          )}
                        </td>
                        {amend && <td />}
                      </tr>
                      <tr className="text-muted-foreground text-xs">
                        <td className="px-3 pb-2.5" colSpan={3}>
                          A year
                        </td>
                        <td className="whitespace-nowrap px-3 pb-2.5 text-right tabular-nums">{money.format((amend ? draftMonthly : perMonth) * 12)}</td>
                        {amend && <td />}
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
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

            {tab === "signers" && (
              <section aria-label="Signers" className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex min-w-0 flex-1 basis-48 flex-col gap-1.5">
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {signed} of {plural(signers.length, "signer")} signed
                    </span>
                    <div aria-hidden className="flex h-1.5 gap-0.5">
                      {signers.map((x) => (
                        <span className={cn("flex-1 rounded-full transition-colors duration-(--duration-base)", x.status === "signed" ? "bg-(--chart-focus)" : x.status === "waiting" ? "bg-(--chart-ink-3)" : "bg-(--chart-ink-2)")} key={x.id} />
                      ))}
                    </div>
                  </div>
                  {status === "draft" && (
                    <Button disabled={signers.length === 0} onClick={sendForSignature} size="sm">
                      <SendIcon />
                      Send for signature
                    </Button>
                  )}
                  <Button aria-expanded={adding} onClick={() => setAdding((v) => !v)} size="sm" variant={adding ? "secondary" : "outline"}>
                    <UserPlusIcon />
                    Add signer
                  </Button>
                </div>

                <AnimatePresence initial={false}>
                  {adding && (
                    <motion.form
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden"
                      exit={{ height: 0, opacity: 0 }}
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      onKeyDown={(e) => {
                        if (e.key !== "Escape" || e.defaultPrevented) return;
                        e.preventDefault();
                        setAdding(false);
                        refocus();
                      }}
                      onSubmit={(e) => {
                        e.preventDefault();
                        addSigner();
                      }}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <div className="grid gap-2 rounded-xl border border-dashed bg-muted/30 p-2.5 @xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,0.8fr)_auto]">
                        {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- the row opens for this */}
                        <Input aria-label="Name" autoFocus maxLength={80} onChange={(e) => setNewSigner((v) => ({ ...v, name: e.target.value }))} placeholder="Name" value={newSigner.name} />
                        <Input aria-label="Email" inputMode="email" maxLength={120} onChange={(e) => setNewSigner((v) => ({ ...v, email: e.target.value }))} placeholder="name@company.com" type="email" value={newSigner.email} />
                        <Input aria-label="Role" maxLength={60} onChange={(e) => setNewSigner((v) => ({ ...v, role: e.target.value }))} placeholder="Role" value={newSigner.role} />
                        <Button disabled={!signerOk} size="sm" type="submit">
                          Add
                        </Button>
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>

                <ol className="flex flex-col overflow-hidden rounded-xl border bg-card">
                  <AnimatePresence initial={false}>
                    {signers.map((x, i) => (
                      <motion.li
                        animate={{ height: "auto", opacity: 1 }}
                        className="overflow-hidden border-b last:border-b-0"
                        exit={{ height: 0, opacity: 0 }}
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        key={x.id}
                        transition={{ duration: duration.base, ease: ease.out }}
                      >
                        <div className="group flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5">
                          <span className="w-4 shrink-0 text-center font-mono text-muted-foreground text-xs tabular-nums">{i + 1}</span>
                          <GradientAvatar className={cn(x.status === "waiting" && "opacity-60")} name={x.name} size="lg" />
                          <div className="min-w-0 flex-1 basis-40">
                            <p className="flex min-w-0 items-center gap-1.5 text-sm">
                              <span className="truncate font-medium">{x.name}</span>
                              {x.side === "us" && <span className="shrink-0 rounded-full border px-1.5 text-2xs text-muted-foreground">{props.company ?? "Us"}</span>}
                            </p>
                            <p className="truncate text-muted-foreground text-xs" title={x.email}>
                              {[x.role, x.email].filter(Boolean).join(" · ")}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 max-sm:ms-7">
                            {(x.status === "sent" || x.status === "viewed") && (
                              <Button
                                className="opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100 data-disabled:opacity-60"
                                disabled={resent.includes(x.id)}
                                onClick={() => resend(x)}
                                size="xs"
                                variant="ghost"
                              >
                                {resent.includes(x.id) ? (
                                  <>
                                    <CheckIcon variant="stroke" /> Sent again
                                  </>
                                ) : (
                                  "Resend"
                                )}
                              </Button>
                            )}
                            <span className="flex flex-col items-end gap-0.5">
                              <StatusPill tone={SIGNER[x.status].tone}>{SIGNER[x.status].label}</StatusPill>
                              {x.at && <span className="text-2xs text-muted-foreground tabular-nums">{x.at}</span>}
                            </span>
                            {x.status !== "signed" && (
                              <Button
                                aria-label={`Remove ${x.name}`}
                                className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                                onClick={() => removeSigner(x)}
                                size="icon-xs"
                                variant="ghost"
                              >
                                <Trash2Icon />
                              </Button>
                            )}
                          </div>
                        </div>
                      </motion.li>
                    ))}
                  </AnimatePresence>
                  {signers.length === 0 && (
                    <li className="flex flex-col items-center gap-2 py-8 text-muted-foreground text-sm">
                      No signers yet
                      <Button onClick={() => setAdding(true)} size="xs" variant="outline">
                        <UserPlusIcon /> Add signer
                      </Button>
                    </li>
                  )}
                </ol>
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

      <Dialog onOpenChange={setRenewOpen} open={renewOpen}>
        <DialogContent className="w-[min(24rem,calc(100%-2rem))]">
          <DialogHeader>
            <DialogTitle>Renew {number}</DialogTitle>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <SegmentedControl aria-label="Term" onValueChange={(v) => v && setRenewTerm(Number(v))} value={String(renewTerm)}>
              {TERMS.map((t) => (
                <SegmentedControlItem key={t} value={String(t)}>
                  {t} months
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-sm tabular-nums">
              <dt className="text-muted-foreground">From</dt>
              <dd className="text-right">{longDate(renewFrom)}</dd>
              <dt className="text-muted-foreground">To</dt>
              <dd className="text-right font-medium">
                <ContentSwap id={String(renewTerm)}>{longDate(addMonths(renewFrom, renewTerm))}</ContentSwap>
              </dd>
              <dt className="text-muted-foreground">Value</dt>
              <dd className="text-right">{money.format(perMonth * renewTerm)}</dd>
            </dl>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setRenewOpen(false)} variant="ghost">
              Cancel
            </Button>
            <Button onClick={renew}>
              <Repeat2Icon />
              Renew
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog onOpenChange={setEndOpen} open={endOpen}>
        <DialogContent className="w-[min(24rem,calc(100%-2rem))]">
          <DialogHeader>
            <DialogTitle>End {number}</DialogTitle>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-xs" id="contract-end-date">
                Last day
              </span>
              <DatePicker
                aria-labelledby="contract-end-date"
                clearable={false}
                invalid={!!endDraft.date && endDraft.date < earliestEnd}
                min={earliestEnd}
                onValueChange={(date) => setEndDraft((d) => ({ ...d, date }))}
                quickPicks={[
                  { label: "End of term", value: renews >= earliestEnd ? renews : earliestEnd },
                  { label: "Earliest", value: earliestEnd },
                ]}
                today={today}
                value={endDraft.date}
              />
              {noticeDays > 0 && <span className="text-muted-foreground text-xs tabular-nums">{noticeDays} days notice · earliest {shortDate(earliestEnd)}</span>}
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-xs" id="contract-end-reason">
                Reason
              </span>
              <Select onValueChange={(v) => typeof v === "string" && setEndDraft((d) => ({ ...d, reason: v as ContractEndReason }))} value={endDraft.reason}>
                <SelectTrigger aria-labelledby="contract-end-reason">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(END_REASONS) as ContractEndReason[]).map((r) => (
                    <SelectItem key={r} value={r}>
                      {END_REASONS[r]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setEndOpen(false)} variant="ghost">
              Keep it
            </Button>
            <Button disabled={!endDraft.date || endDraft.date < earliestEnd} onClick={end} variant="destructive">
              End contract
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
function Action({ icon, label, keys, onClick, disabled, tip }: { icon: React.ReactNode; label: string; keys: string; onClick: () => void; disabled?: boolean; tip?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button disabled={disabled} onClick={onClick} size="sm" variant="outline" />}>
        {icon}
        {label}
      </TooltipTrigger>
      <TooltipContent>
        {tip ?? label}
        <TooltipShortcut>{keys}</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}

/** How far the bars beside the one in focus step aside, in px: a small pause around it. */
const BAR_GAP = 2;

/** The latest month with a payment, so a quiet current month doesn't open the chart on nothing. */
const lastPaid = (data: readonly { amount: number }[]) => {
  for (let i = data.length - 1; i >= 0; i -= 1) if (data[i].amount > 0) return i;
  return data.length - 1;
};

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
  const focus = active ?? lastPaid(data);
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

