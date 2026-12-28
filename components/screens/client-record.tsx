"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type Kpi, KpiStrip } from "@/components/blocks/kpi-strip";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { Input } from "@/components/base/input";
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
  PanelRightIcon,
  PencilIcon,
  PinIcon,
  ReceiptIcon,
  Repeat2Icon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CreditCardIcon,
  SearchIcon,
  SendIcon,
  StarIcon,
  Trash2Icon,
  UserPlusIcon,
  UsersIcon,
  WalletIcon,
  XIcon,
} from "@/components/base/icons";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { NumberInput } from "@/components/base/number-input";
import { Property, PropertyEmpty, PropertyList } from "@/components/base/property-list";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { TagInput } from "@/components/base/tag-input";
import { Tabs, TabsList, TabsTab } from "@/components/base/tabs";
import { Textarea } from "@/components/base/textarea";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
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
  /** Credit already put toward it, as onApplyCredit reported it. */
  credited?: number;
}

export interface ClientRecordContact {
  id: string;
  name: string;
  role: string;
  email: string;
  /** The main contact gets the star, invoices and the Email action. */
  main?: boolean;
  /** Invited and not signed in yet. */
  invited?: boolean;
}

export interface ClientRecordNote {
  id: string;
  text: string;
  author: string;
  /** When it was written, as shown. */
  when: string;
  pinned?: boolean;
  edited?: boolean;
}

export interface ClientPaymentMethod {
  brand: string;
  last4: string;
  /** As shown: "08/27". */
  expires: string;
  /** Expires within a month, or already has. */
  expiring?: boolean;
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
  /** Credit the client holds, in the currency. */
  credit?: number;
  paymentMethod?: ClientPaymentMethod | null;
  /** Staff who can own the account. */
  owners: string[];
  /** Roles a contact can have. */
  roles?: string[];
  /** Newest first. */
  notes?: ClientRecordNote[];
  /** Locations and plans the details panel offers; without them those rows are read-only. */
  locations?: string[];
  plans?: string[];
  /** Who is signed in, for the notes they write. */
  me?: string;
  /** The details panel starts open (wide layouts) or folded. */
  initialPanel?: boolean;
  onPanelChange?: (open: boolean) => void;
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
  /** Someone was invited; they show as invited until they sign in. */
  onContactInvite?: (contact: ClientRecordContact) => void | Promise<void>;
  /** A contact was removed. Undo calls onContactRestore with the contact and its old position. */
  onContactRemove?: (id: string) => void | Promise<void>;
  onContactRestore?: (contact: ClientRecordContact, index: number) => void | Promise<void>;
  /** Someone else became the main contact (undo included). */
  onContactMain?: (id: string) => void | Promise<void>;
  onContactRoleChange?: (id: string, role: string) => void | Promise<void>;
  /** Credit went toward an invoice. Undo calls onApplyCreditUndo with the same amount. */
  onApplyCredit?: (invoiceId: string, amount: number) => void | Promise<void>;
  onApplyCreditUndo?: (invoiceId: string, amount: number) => void | Promise<void>;
  /** Ask the client for a new card or mandate. */
  onUpdatePaymentMethod?: () => void;
  onNoteAdd?: (note: ClientRecordNote) => void | Promise<void>;
  onNoteEdit?: (id: string, text: string) => void | Promise<void>;
  onNotePin?: (id: string, pinned: boolean) => void | Promise<void>;
  /** A note was deleted. Undo calls onNoteRestore with the note and its old position. */
  onNoteDelete?: (id: string) => void | Promise<void>;
  onNoteRestore?: (note: ClientRecordNote, index: number) => void | Promise<void>;
  className?: string;
}

const HEALTH: Record<ClientHealth, { label: string; tone: StatusTone }> = {
  "at-risk": { label: "At risk", tone: "red" },
  healthy: { label: "Healthy", tone: "green" },
  watch: { label: "Watch", tone: "amber" },
};
const KIND_ICON: Record<ClientActivityKind, typeof MailIcon> = { booking: CalendarIcon, email: MailIcon, invoice: ReceiptIcon, note: MessageSquareIcon };
const TABS: { id: ClientRecordTab; label: string; key: string }[] = [
  { id: "overview", key: "1", label: "Overview" },
  { id: "people", key: "2", label: "People" },
  { id: "billing", key: "3", label: "Billing" },
  { id: "activity", key: "4", label: "Activity" },
  { id: "notes", key: "5", label: "Notes" },
];
const KIND_LABEL: Record<ClientActivityKind, string> = { booking: "Bookings", email: "Emails", invoice: "Invoices", note: "Notes" };
const NO_NOTES: ClientRecordNote[] = [];
/** Below this width the details panel folds into an overlay. */
const WIDE = 1000;
const WEB = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
type TextField = "legalName" | "email" | "phone" | "website" | "address" | "vat";
const FIELD_LABEL: Record<TextField | "location" | "plan", string> = { address: "Address", email: "Email", legalName: "Legal name", location: "Location", phone: "Phone", plan: "Plan", vat: "VAT", website: "Website" };
/** Returns whether a typed value can be saved. */
const FIELD_CHECK: Partial<Record<TextField, (v: string) => boolean>> = { email: (v) => !v || EMAIL.test(v), website: (v) => !v || WEB.test(v.replace(/^[a-z]+:\/\//i, "")) };
const ROLES = ["COO", "Office manager", "Finance", "Head of People", "CTO", "Member"];
const STATUS: Record<ClientInvoiceStatus, { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "gray" },
  late: { label: "Late", tone: "red" },
  open: { label: "Open", tone: "blue" },
  paid: { label: "Paid", tone: "green" },
};
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const shortDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC" });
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
type InvoiceFilter = "open" | "late" | "paid" | "draft";
type Sort = { by: "issued" | "amount"; dir: 1 | -1 };
/** What is left to pay on an invoice once credit went toward it. */
const due = (i: ClientRecordInvoice) => Math.max(0, i.amount - (i.credited ?? 0));

/**
 * A client company's record. The header carries who they are and the
 * quick actions; under it, the numbers that matter (MRR, outstanding,
 * seats, renewal) and tabs that switch with a content swap. Overview
 * puts what needs doing first, each with its fix one click away.
 */
export function ClientRecord(props: ClientRecordProps) {
  const { name, details, payments, owners, className } = props;
  const { onTabChange, onUpdate, onEmail, onNewInvoice, onNewBooking, onOpenInvoice, onRemindInvoice, onAttentionDismiss } = props;
  const { onNoteAdd, onNoteEdit, onNotePin, onNoteDelete, onNoteRestore, onPanelChange } = props;
  const me = props.me ?? "You";
  const { onContactInvite, onContactRemove, onContactRestore, onContactMain, onContactRoleChange, onApplyCredit, onApplyCreditUndo, onUpdatePaymentMethod } = props;
  const roles = props.roles ?? ROLES;
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency: props.currency ?? "EUR", maximumFractionDigits: 0, style: "currency" }), [props.currency]);

  const [tab, setTabState] = React.useState<ClientRecordTab>(() => (TABS.some((t) => t.id === props.initialTab) ? (props.initialTab ?? "overview") : "overview"));
  const [health, setHealth] = React.useState(props.health);
  const [owner, setOwner] = React.useState(details.owner);
  const [info, setInfo] = React.useState(details);
  const [tags, setTags] = React.useState(props.tags);
  const [notes, setNotes] = React.useState(props.notes ?? NO_NOTES);
  const [note, setNote] = React.useState("");
  const [editing, setEditing] = React.useState<{ id: string; text: string } | null>(null);
  const [kinds, setKinds] = React.useState<ClientActivityKind[]>([]);
  const [find, setFind] = React.useState("");
  const [wide, setWide] = React.useState(true);
  const [pinnedPanel, setPinnedPanel] = React.useState(props.initialPanel ?? true);
  const [peek, setPeek] = React.useState(false);
  const findRef = React.useRef<HTMLInputElement>(null);
  const panelRef = React.useRef<HTMLElement>(null);
  const focusComposer = React.useRef(false);
  const [seatsTotal, setSeatsTotal] = React.useState(props.seats.total);
  const [autoRenew, setAutoRenew] = React.useState(props.renewal.autoRenew);
  const [archived, setArchived] = React.useState(!!props.archived);
  const [invoices, setInvoices] = React.useState(props.invoices);
  const [contacts, setContacts] = React.useState(props.contacts);
  const [credit, setCredit] = React.useState(props.credit ?? 0);
  const [who, setWho] = React.useState("");
  const [inviting, setInviting] = React.useState(false);
  const [invite, setInvite] = React.useState({ email: "", name: "", role: roles.at(-1) ?? "" });
  const [filter, setFilter] = React.useState<InvoiceFilter | null>(null);
  const [sort, setSort] = React.useState<Sort>({ by: "issued", dir: -1 });
  const search = React.useRef<HTMLInputElement>(null);
  const [activity, setActivity] = React.useState(props.activity);
  const [dismissed, setDismissed] = React.useState<string[]>(props.dismissedAttention ?? NONE);
  const [seatDraft, setSeatDraft] = React.useState<number | null>(props.seats.total + 2);
  const [seatsOpen, setSeatsOpen] = React.useState(false);
  const [hover, setHover] = React.useState<number | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);
  const counter = React.useRef(0);

  // The details panel sits beside the record when there is room, and over it when there isn't.
  React.useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWide((entry?.contentRect.width ?? WIDE) >= WIDE));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
  const outstanding = open.reduce((n, i) => n + due(i), 0);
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

  const panelOpen = wide ? pinnedPanel : peek;
  const togglePanel = () => {
    if (wide) {
      setPinnedPanel((v) => !v);
      onPanelChange?.(!pinnedPanel);
    } else {
      setPeek((v) => !v);
      if (peek) refocus();
      else requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    }
  };
  const closePeek = () => {
    setPeek(false);
    refocus();
  };

  const saveField = (field: TextField | "location" | "plan", value: string) => {
    const was = info[field];
    if (value === was) return;
    setInfo((d) => ({ ...d, [field]: value }));
    update({ [field]: value });
    say(`${FIELD_LABEL[field]} updated`, () => {
      setInfo((d) => ({ ...d, [field]: was }));
      update({ [field]: was });
    });
  };
  const changeTags = (next: string[]) => {
    setTags(next);
    update({ tags: next });
  };

  const addNote = () => {
    const text = note.trim();
    if (!text) return;
    const created: ClientRecordNote = { author: me, id: freshId("n"), text, when: "Just now" };
    setNotes((all) => [created, ...all]);
    emit(onNoteAdd, created);
    log("note", text);
    setNote("");
  };
  const saveEdit = () => {
    if (!editing) return;
    const text = editing.text.trim();
    const before = notes.find((n) => n.id === editing.id);
    setEditing(null);
    if (!before || !text || text === before.text) return;
    setNotes((all) => all.map((n) => (n.id === before.id ? { ...n, edited: true, text } : n)));
    emit(onNoteEdit, before.id, text);
    say("Note updated", () => {
      setNotes((all) => all.map((n) => (n.id === before.id ? before : n)));
      emit(onNoteEdit, before.id, before.text);
    });
  };
  const pinNote = (n: ClientRecordNote) => {
    setNotes((all) => all.map((x) => (x.id === n.id ? { ...x, pinned: !n.pinned } : x)));
    emit(onNotePin, n.id, !n.pinned);
  };
  const deleteNote = (n: ClientRecordNote) => {
    const index = notes.findIndex((x) => x.id === n.id);
    setNotes((all) => all.filter((x) => x.id !== n.id));
    emit(onNoteDelete, n.id);
    refocus();
    say("Note deleted", () => {
      setNotes((all) => [...all.slice(0, index), n, ...all.slice(index)]);
      emit(onNoteRestore, n, index);
    });
  };
  // The notes tab mounts after the swap; its composer takes focus when it lands if N asked for it.
  const composerEl = React.useRef<HTMLTextAreaElement | null>(null);
  const composerRef = React.useCallback((node: HTMLTextAreaElement | null) => {
    composerEl.current = node;
    if (!node || !focusComposer.current) return;
    focusComposer.current = false;
    node.focus({ preventScroll: true });
  }, []);

  const kindCounts = { booking: 0, email: 0, invoice: 0, note: 0 } satisfies Record<ClientActivityKind, number>;
  for (const a of activity) kindCounts[a.kind]++;
  const q = find.trim().toLowerCase();
  const shownActivity = activity.filter((a) => (!kinds.length || kinds.includes(a.kind)) && (!q || `${a.text} ${a.who ?? ""}`.toLowerCase().includes(q)));
  const days: { day: string; items: ClientRecordActivity[] }[] = [];
  for (const a of shownActivity) {
    const group = days.at(-1);
    if (group?.day === a.day) group.items.push(a);
    else days.push({ day: a.day, items: [a] });
  }
  const shownNotes = notes.toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned));

  const setMain = (id: string) => setContacts((all) => all.map((x) => ({ ...x, main: x.id === id })));
  const makeMain = (c: ClientRecordContact) => {
    const was = main;
    if (!was || was.id === c.id) return;
    setMain(c.id);
    emit(onContactMain, c.id);
    say(`${c.name} is the main contact`, () => {
      setMain(was.id);
      emit(onContactMain, was.id);
    });
  };
  const setRole = (c: ClientRecordContact, role: string) => {
    if (role === c.role) return;
    setContacts((all) => all.map((x) => (x.id === c.id ? { ...x, role } : x)));
    emit(onContactRoleChange, c.id, role);
  };
  const removeContact = (c: ClientRecordContact) => {
    const index = contacts.findIndex((x) => x.id === c.id);
    setContacts((all) => {
      const rest = all.filter((x) => x.id !== c.id);
      // The star moves to the next person, so there is always a main contact.
      return c.main && rest[0] ? rest.map((x, i) => ({ ...x, main: i === 0 })) : rest;
    });
    emit(onContactRemove, c.id);
    const heir = c.main ? contacts.find((x) => x.id !== c.id) : undefined;
    if (heir) emit(onContactMain, heir.id);
    refocus();
    say(`${c.name} removed`, () => {
      setContacts((all) => {
        const back = c.main ? all.map((x) => ({ ...x, main: false })) : all;
        return [...back.slice(0, index), c, ...back.slice(index)];
      });
      emit(onContactRestore, c, index);
      if (heir) emit(onContactMain, c.id);
    });
  };
  const inviteOk = invite.name.trim().length > 1 && EMAIL.test(invite.email.trim()) && !contacts.some((c) => c.email.toLowerCase() === invite.email.trim().toLowerCase());
  const sendInvite = () => {
    if (!inviteOk) return;
    const contact: ClientRecordContact = { email: invite.email.trim(), id: freshId("p"), invited: true, main: contacts.length === 0, name: invite.name.trim(), role: invite.role };
    setContacts((all) => [...all, contact]);
    emit(onContactInvite, contact);
    log("email", `Invited ${contact.name} (${contact.email})`);
    setInvite({ email: "", name: "", role: invite.role });
    say(`Invite sent to ${contact.email}`);
  };

  // Credit goes to the oldest unpaid invoice first.
  const creditTarget = open.toSorted((a, b) => a.due.localeCompare(b.due))[0];
  const applyCredit = () => {
    if (!creditTarget || credit <= 0) return;
    const amount = Math.min(credit, due(creditTarget));
    const id = creditTarget.id;
    const paidOff = amount >= due(creditTarget);
    const before = creditTarget;
    setCredit((c) => c - amount);
    setInvoices((all) => all.map((i) => (i.id === id ? { ...i, credited: (i.credited ?? 0) + amount, status: paidOff ? "paid" : i.status } : i)));
    emit(onApplyCredit, id, amount);
    log("invoice", `${money.format(amount)} credit put toward ${before.number}`);
    say(`${money.format(amount)} credit on ${before.number}`, () => {
      setCredit((c) => c + amount);
      setInvoices((all) => all.map((i) => (i.id === id ? before : i)));
      emit(onApplyCreditUndo, id, amount);
    });
  };

  const counts = { draft: 0, late: 0, open: 0, paid: 0 } satisfies Record<InvoiceFilter, number>;
  for (const i of invoices) counts[i.status]++;
  const shownInvoices = invoices
    .filter((i) => !filter || i.status === filter)
    .toSorted((a, b) => sort.dir * (sort.by === "amount" ? a.amount - b.amount : a.issued.localeCompare(b.issued)));
  const paidYear = invoices.filter((i) => i.status === "paid").reduce((n, i) => n + i.amount, 0);
  const shownContacts = contacts.filter((c) => !who || `${c.name} ${c.role} ${c.email}`.toLowerCase().includes(who.trim().toLowerCase()));
  const sortBy = (by: Sort["by"]) => setSort((s) => (s.by === by ? { by, dir: s.dir === 1 ? -1 : 1 } : { by, dir: -1 }));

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
    } else if (event.key === "/" && (tab === "people" || tab === "activity")) {
      event.preventDefault();
      (tab === "people" ? search : findRef).current?.focus();
    } else if (event.key === "n") {
      event.preventDefault();
      if (tab === "notes") composerEl.current?.focus();
      else {
        focusComposer.current = true;
        setTab("notes");
      }
    } else if (event.key === "]") {
      event.preventDefault();
      togglePanel();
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
      meta: `${money.format(due(inv))} · ${inv.daysLate ? `${plural(inv.daysLate, "day")} late` : `due ${formatDate(inv.due)}`}`,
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

  const shownMonth = hover ?? lastPaid(payments);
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
                <span className="truncate">{info.location}</span>
              </span>
              <span className="truncate">{info.plan}</span>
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
            <Tooltip>
              <TooltipTrigger render={<Button aria-label="Details" aria-pressed={panelOpen} onClick={togglePanel} size="icon" variant="ghost" />}>
                <PanelRightIcon />
              </TooltipTrigger>
              <TooltipContent>
                Details
                <TooltipShortcut>]</TooltipShortcut>
              </TooltipContent>
            </Tooltip>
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
                {t.id === "people" && <span className="font-mono text-muted-foreground text-xs tabular-nums">{contacts.length}</span>}
                {t.id === "notes" && notes.length > 0 && <span className="font-mono text-muted-foreground text-xs tabular-nums">{notes.length}</span>}
                {t.id === "billing" && late.length > 0 && <span aria-label={`${late.length} late`} className="size-1.5 rounded-full bg-destructive" />}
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
                      <MonthBars active={hover} aria-label={`${name} payments by month`} data={payments} format={money.format} onActive={setHover} />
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
          {tab === "people" && (
            <section aria-label="People" className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                {contacts.length > 4 && (
                  <div className="relative min-w-0 flex-1 sm:max-w-64">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input aria-label="Search people" className="pl-8" onChange={(e) => setWho(e.target.value)} placeholder="Search" ref={search} value={who} />
                  </div>
                )}
                <Button
                  aria-expanded={inviting}
                  className="ms-auto"
                  onClick={() => setInviting((v) => !v)}
                  size="sm"
                  variant={inviting ? "secondary" : "outline"}
                >
                  <UserPlusIcon />
                  Invite
                </Button>
              </div>

              <AnimatePresence initial={false}>
                {inviting && (
                  <motion.form
                    animate={{ height: "auto", opacity: 1 }}
                    className="overflow-hidden"
                    exit={{ height: 0, opacity: 0 }}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    onKeyDown={(e) => {
                      // Escape inside the role list closes the list, not the row.
                      if (e.key !== "Escape" || e.defaultPrevented || !e.currentTarget.contains(e.target as Node)) return;
                      e.preventDefault();
                      setInviting(false);
                      refocus();
                    }}
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendInvite();
                    }}
                    transition={{ duration: duration.base, ease: ease.out }}
                  >
                    <div className="grid gap-2 rounded-xl border border-dashed bg-muted/30 p-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_9rem_auto]">
                      {/* oxlint-disable-next-line jsx-a11y/no-autofocus -- the row opens for this */}
                      <Input aria-label="Name" autoFocus onChange={(e) => setInvite((v) => ({ ...v, name: e.target.value }))} placeholder="Name" value={invite.name} />
                      <Input aria-label="Email" inputMode="email" onChange={(e) => setInvite((v) => ({ ...v, email: e.target.value }))} placeholder="name@company.com" type="email" value={invite.email} />
                      <Select onValueChange={(v) => typeof v === "string" && setInvite((x) => ({ ...x, role: v }))} value={invite.role}>
                        <SelectTrigger aria-label="Role">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {roles.map((r) => (
                            <SelectItem key={r} value={r}>
                              {r}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button disabled={!inviteOk} size="sm" type="submit">
                        <SendIcon />
                        Send
                      </Button>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>

              <ul className="flex flex-col overflow-hidden rounded-xl border bg-card">
                <AnimatePresence initial={false}>
                  {shownContacts.map((c) => (
                    <motion.li
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden border-b last:border-b-0"
                      exit={{ height: 0, opacity: 0 }}
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      key={c.id}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <div className="group flex items-center gap-3 px-3 py-2">
                        <GradientAvatar className={cn(c.invited && "opacity-50")} name={c.name} size="lg" />
                        <div className="min-w-0 flex-1">
                          <p className="flex min-w-0 items-center gap-1.5 text-sm">
                            <span className="truncate font-medium">{c.name}</span>
                            {c.invited && (
                              <StatusPill tone="blue" variant="outline">
                                Invited
                              </StatusPill>
                            )}
                          </p>
                          <p className="flex min-w-0 items-center gap-1 text-muted-foreground text-xs">
                            <Menu>
                              <MenuTrigger render={<button className="focus-ring -mx-1 flex shrink-0 items-center gap-0.5 rounded px-1 hover:bg-accent hover:text-foreground" type="button" />}>
                                {c.role}
                                <ChevronDownIcon className="size-2.5" variant="stroke" />
                              </MenuTrigger>
                              <MenuContent className="w-44">
                                {roles.map((r) => (
                                  <MenuItem key={r} onSelect={() => setRole(c, r)}>
                                    <span className="flex-1">{r}</span>
                                    {r === c.role && <CheckIcon className="size-3.5" variant="stroke" />}
                                  </MenuItem>
                                ))}
                              </MenuContent>
                            </Menu>
                            <span aria-hidden>·</span>
                            <span className="truncate">{c.email}</span>
                          </p>
                        </div>
                        <Button
                          aria-label={c.main ? `${c.name} is the main contact` : `Make ${c.name} the main contact`}
                          aria-pressed={!!c.main}
                          className={cn(!c.main && "text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100")}
                          onClick={() => makeMain(c)}
                          size="icon-sm"
                          variant="ghost"
                        >
                          <StarIcon className={cn(c.main && "text-warning")} variant={c.main ? "fill" : "stroke"} />
                        </Button>
                        <Button
                          aria-label={`Remove ${c.name}`}
                          className="text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                          onClick={() => removeContact(c)}
                          size="icon-sm"
                          variant="ghost"
                        >
                          <Trash2Icon />
                        </Button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {shownContacts.length === 0 && (
                  <li className="flex flex-col items-center gap-2 py-8 text-muted-foreground text-sm">
                    {contacts.length === 0 ? "No contacts yet" : `No one matches “${who.trim()}”`}
                    {contacts.length > 0 ? (
                      <Button onClick={() => setWho("")} size="xs" variant="ghost">
                        Clear search
                      </Button>
                    ) : (
                      <Button onClick={() => setInviting(true)} size="xs" variant="outline">
                        <UserPlusIcon /> Invite
                      </Button>
                    )}
                  </li>
                )}
              </ul>
            </section>
          )}

          {tab === "billing" && (
            <section aria-label="Billing" className="flex flex-col gap-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
                  <span className="text-muted-foreground text-xs">Outstanding</span>
                  <span className={cn("font-semibold text-2xl tabular-nums", late.length > 0 && "text-destructive")}>{money.format(outstanding)}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">{money.format(paidYear)} paid</span>
                </div>
                <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
                  <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    <WalletIcon className="size-3.5" />
                    Credit
                  </span>
                  <span className="font-semibold text-2xl tabular-nums">{money.format(credit)}</span>
                  {credit > 0 && creditTarget ? (
                    <Button className="-ms-1.5 self-start" onClick={applyCredit} size="xs" variant="ghost">
                      Apply to {creditTarget.number}
                      <ArrowRightIcon variant="stroke" />
                    </Button>
                  ) : (
                    <span className="text-muted-foreground text-xs">{credit > 0 ? "Nothing to apply it to" : "None held"}</span>
                  )}
                </div>
                <div className={cn("flex flex-col gap-1 rounded-xl border p-4", props.paymentMethod?.expiring ? "border-warning/40 bg-warning/6" : "bg-card")}>
                  <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    <CreditCardIcon className="size-3.5" />
                    Pays by
                  </span>
                  {props.paymentMethod ? (
                    <>
                      <span className="truncate font-medium text-sm">
                        {props.paymentMethod.brand} <span className="font-mono tabular-nums">•••• {props.paymentMethod.last4}</span>
                      </span>
                      <span className={cn("text-xs tabular-nums", props.paymentMethod.expiring ? "text-warning-foreground" : "text-muted-foreground")}>Expires {props.paymentMethod.expires}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground text-sm">Bank transfer</span>
                  )}
                  {onUpdatePaymentMethod && (
                    <Button className="-ms-1.5 mt-auto self-start" onClick={onUpdatePaymentMethod} size="xs" variant="ghost">
                      {props.paymentMethod ? "Update" : "Add a card"}
                    </Button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <FilterChips
                  all="All"
                  aria-label="Status"
                  onValueChange={setFilter}
                  options={(["open", "late", "paid", "draft"] as const).map((f) => ({ count: counts[f], label: STATUS[f].label, value: f }))}
                  value={filter}
                />
                {onNewInvoice && (
                  <Button className="ms-auto" onClick={onNewInvoice} size="sm" variant="outline">
                    <ReceiptIcon />
                    New invoice
                  </Button>
                )}
              </div>

              <div className="overflow-x-auto overflow-y-hidden rounded-xl border bg-card scrollbar-none">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground text-xs">
                      <th className="px-3 py-2 font-normal">Invoice</th>
                      <th className="px-3 py-2 font-normal" aria-sort={sort.by === "issued" ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                        <SortButton active={sort.by === "issued"} dir={sort.dir} label="Issued" onClick={() => sortBy("issued")} />
                      </th>
                      <th className="px-3 py-2 font-normal">Due</th>
                      <th className="px-3 py-2 text-right font-normal" aria-sort={sort.by === "amount" ? (sort.dir === 1 ? "ascending" : "descending") : "none"}>
                        <SortButton active={sort.by === "amount"} dir={sort.dir} label="Amount" onClick={() => sortBy("amount")} />
                      </th>
                      <th className="px-3 py-2 text-right font-normal">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shownInvoices.map((inv) => (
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
                        <td className="whitespace-nowrap px-3 py-2.5 text-muted-foreground tabular-nums">{shortDate.format(parseIso(inv.issued))}</td>
                        <td className="whitespace-nowrap px-3 py-2.5 tabular-nums">
                          <span className="text-muted-foreground">{shortDate.format(parseIso(inv.due))}</span>
                          {inv.status === "late" && inv.daysLate ? <span className="ms-1.5 text-destructive text-xs">{inv.daysLate}d late</span> : null}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right tabular-nums">
                          {money.format(inv.amount)}
                          {(inv.credited ?? 0) > 0 && <span className="block text-success text-xs">−{money.format(inv.credited ?? 0)} credit</span>}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="relative z-10 flex items-center justify-end gap-2">
                            {inv.status === "late" && main && (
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
                            <StatusPill tone={STATUS[inv.status].tone}>{STATUS[inv.status].label}</StatusPill>
                          </span>
                        </td>
                      </tr>
                    ))}
                    {shownInvoices.length === 0 && (
                      <tr>
                        <td className="py-8 text-center text-muted-foreground" colSpan={5}>
                          {invoices.length === 0 ? "No invoices yet" : `No ${filter ? STATUS[filter].label.toLowerCase() : ""} invoices`}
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
              <div className="flex flex-wrap items-center gap-2">
                <FilterChips
                  all="All"
                  aria-label="Kinds"
                  multiple
                  onValueChange={setKinds}
                  options={(Object.keys(KIND_LABEL) as ClientActivityKind[]).map((k) => ({ count: kindCounts[k], label: KIND_LABEL[k], value: k }))}
                  value={kinds}
                />
                <div className="relative ms-auto w-full sm:w-52">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input aria-label="Search activity" className="pl-8" onChange={(e) => setFind(e.target.value)} placeholder="Search" ref={findRef} value={find} />
                </div>
              </div>
              {days.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {days.map((group) => (
                    <section aria-label={group.day} className="flex flex-col" key={group.day}>
                      <h3 className="mb-1 font-medium text-muted-foreground text-xs">{group.day}</h3>
                      <ol className="relative flex flex-col">
                        <span aria-hidden className="absolute top-4 bottom-4 left-[13px] w-px bg-border" />
                        {group.items.map((a) => {
                          const Icon = KIND_ICON[a.kind];
                          return (
                            <li className="relative flex gap-3 py-1.5" key={a.id}>
                              <span className={cn("z-10 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground", a.kind === "note" && "border-primary/40 text-primary")}>
                                <Icon className="size-3.5" />
                              </span>
                              <div className="min-w-0 flex-1 pt-1">
                                <p className="text-pretty text-sm [overflow-wrap:anywhere]">{a.text}</p>
                                <p className="text-muted-foreground text-xs tabular-nums">{[a.who, a.time].filter(Boolean).join(" · ")}</p>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-muted-foreground text-sm">
                  {activity.length === 0 ? "No activity yet" : "Nothing matches"}
                  {activity.length > 0 && (
                    <Button
                      onClick={() => {
                        setKinds([]);
                        setFind("");
                      }}
                      size="xs"
                      variant="ghost"
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              )}
            </section>
          )}

          {tab === "notes" && (
            <section aria-label="Notes" className="flex flex-col gap-3">
              <form
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote();
                }}
              >
                <Textarea
                  aria-label="New note"
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      addNote();
                    }
                  }}
                  placeholder="Write a note"
                  ref={composerRef}
                  value={note}
                />
                <div className="flex items-center justify-end gap-2">
                  <span className="text-muted-foreground text-xs max-sm:hidden">⌘↵</span>
                  <Button disabled={!note.trim()} size="sm" type="submit">
                    Add note
                  </Button>
                </div>
              </form>

              <ul className="flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {shownNotes.map((n) => {
                    const edit = editing?.id === n.id ? editing : null;
                    return (
                      <motion.li
                        animate={{ opacity: 1, y: 0 }}
                        className={cn("group flex gap-3 rounded-xl border p-3", n.pinned ? "border-primary/25 bg-primary/4" : "bg-card")}
                        exit={{ opacity: 0, scale: 0.98, transition: { duration: duration.fast } }}
                        initial={reduce ? false : { opacity: 0, y: -6 }}
                        key={n.id}
                        layout={reduce ? false : "position"}
                        transition={reduce ? { duration: 0 } : spring.snappy}
                      >
                        <GradientAvatar className="mt-0.5" name={n.author} size="md" />
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <p className="flex min-w-0 items-center gap-1.5 text-xs">
                            <span className="truncate font-medium">{n.author}</span>
                            <span className="shrink-0 text-muted-foreground">
                              {n.when}
                              {n.edited ? " · edited" : ""}
                            </span>
                            {n.pinned && <PinIcon aria-label="Pinned" className="size-3 shrink-0 text-primary" />}
                          </p>
                          {edit ? (
                            <form
                              className="flex flex-col gap-2"
                              onSubmit={(e) => {
                                e.preventDefault();
                                saveEdit();
                              }}
                            >
                              <Textarea
                                aria-label="Edit note"
                                // oxlint-disable-next-line jsx-a11y/no-autofocus -- editing was just asked for
                                autoFocus
                                onChange={(e) => setEditing({ id: n.id, text: e.target.value })}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                    e.preventDefault();
                                    saveEdit();
                                  } else if (e.key === "Escape") {
                                    e.preventDefault();
                                    setEditing(null);
                                    refocus();
                                  }
                                }}
                                value={edit.text}
                              />
                              <div className="flex justify-end gap-1.5">
                                <Button
                                  onClick={() => {
                                    setEditing(null);
                                    refocus();
                                  }}
                                  size="xs"
                                  variant="ghost"
                                >
                                  Cancel
                                </Button>
                                <Button disabled={!edit.text.trim()} size="xs" type="submit">
                                  Save
                                </Button>
                              </div>
                            </form>
                          ) : (
                            <p className="whitespace-pre-wrap text-pretty text-sm [overflow-wrap:anywhere]">{n.text}</p>
                          )}
                        </div>
                        {!edit && (
                          <div className="flex shrink-0 items-start gap-0.5 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
                            <Button aria-label={n.pinned ? "Unpin" : "Pin"} aria-pressed={!!n.pinned} onClick={() => pinNote(n)} size="icon-xs" variant="ghost">
                              <PinIcon className={cn(n.pinned && "text-primary")} />
                            </Button>
                            <Button aria-label="Edit" onClick={() => setEditing({ id: n.id, text: n.text })} size="icon-xs" variant="ghost">
                              <PencilIcon />
                            </Button>
                            <Button aria-label="Delete" className="hover:text-destructive" onClick={() => deleteNote(n)} size="icon-xs" variant="ghost">
                              <Trash2Icon />
                            </Button>
                          </div>
                        )}
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
                {notes.length === 0 && <li className="rounded-xl border border-dashed py-8 text-center text-muted-foreground text-sm">No notes yet</li>}
              </ul>
            </section>
          )}
        </ContentSwap>
      </div>

      {!wide && (
        <AnimatePresence>
          {peek && (
            <motion.button
              animate={{ opacity: 1 }}
              aria-label="Close details"
              className="absolute inset-0 z-20 cursor-default bg-foreground/5"
              exit={{ opacity: 0 }}
              initial={reduce ? false : { opacity: 0 }}
              key="scrim"
              onClick={closePeek}
              tabIndex={-1}
              transition={{ duration: duration.fast }}
              type="button"
            />
          )}
        </AnimatePresence>
      )}
      <AnimatePresence initial={false}>
        {panelOpen && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label="Details"
            className={cn(
              "flex w-72 shrink-0 flex-col gap-4 overflow-y-auto border-s p-4 outline-none",
              wide ? "bg-card/40" : "absolute inset-y-0 right-0 z-30 w-[min(20rem,calc(100%-2.5rem))] bg-popover shadow-xl",
            )}
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 12 }}
            initial={reduce ? false : { opacity: 0, x: 12 }}
            key={wide ? "inline" : "overlay"}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !wide && !e.defaultPrevented && !typing(e.target)) {
                e.preventDefault();
                closePeek();
              }
            }}
            ref={panelRef}
            tabIndex={-1}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-muted-foreground text-xs">Details</h2>
              <Button aria-label="Fold details" className="-me-1.5 text-muted-foreground" onClick={togglePanel} size="icon-xs" variant="ghost">
                {wide ? <PanelRightIcon /> : <XIcon variant="stroke" />}
              </Button>
            </div>
            <PropertyList className="grid-cols-[minmax(0,5.5rem)_minmax(0,1fr)]">
              {(["legalName", "email", "phone", "website", "address", "vat"] as const).map((f) => (
                <Property key={f} label={FIELD_LABEL[f]}>
                  <EditableText check={FIELD_CHECK[f]} label={FIELD_LABEL[f]} mono={f === "vat"} onSave={(v) => saveField(f, v)} value={info[f]} />
                </Property>
              ))}
              <Property label="Location">
                <PickProperty label="Location" onPick={(v) => saveField("location", v)} options={props.locations} value={info.location} />
              </Property>
              <Property label="Plan">
                <PickProperty label="Plan" onPick={(v) => saveField("plan", v)} options={props.plans} value={info.plan} />
              </Property>
              <Property label="Owner">
                <PickProperty avatars label="Owner" onPick={changeOwner} options={owners} value={owner} />
              </Property>
              <Property label="Since">
                <span className="px-1.5 text-muted-foreground">{info.since || <PropertyEmpty />}</span>
              </Property>
            </PropertyList>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-medium text-muted-foreground text-xs">Tags</h2>
              <TagInput aria-label="Tags" onValueChange={changeTags} placeholder="Add a tag" value={tags} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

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

/**
 * A detail you edit in place: click it (or Enter on it) to type, Enter or
 * leaving the field saves, Escape puts it back. A value that fails `check`
 * stays open, marked, and is not saved.
 */
function EditableText({ label, value, onSave, check, mono }: { label: string; value: string; onSave: (value: string) => void; check?: (value: string) => boolean; mono?: boolean }) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const ok = draft === null || !check || check(draft.trim());
  const commit = () => {
    if (draft === null) return;
    if (ok) onSave(draft.trim());
    setDraft(null);
  };
  if (draft !== null)
    return (
      <Input
        aria-invalid={!ok || undefined}
        aria-label={label}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- the value was just clicked to edit
        autoFocus
        className={cn("-mx-1.5 h-7", mono && "font-mono text-xs")}
        onBlur={commit}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (ok) commit();
          } else if (e.key === "Escape") {
            // Escape here only cancels the edit.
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
      aria-label={`${label}: ${value || "empty"}`}
      className={cn("focus-ring -mx-1.5 min-h-7 w-full min-w-0 cursor-text rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent [overflow-wrap:anywhere]", mono && "font-mono text-xs")}
      onClick={() => setDraft(value)}
      type="button"
    >
      {value || <PropertyEmpty />}
    </button>
  );
}

/** A detail picked from a list, in a menu. Read-only without options. */
function PickProperty({ label, value, options, onPick, avatars }: { label: string; value: string; options?: string[]; onPick: (value: string) => void; avatars?: boolean }) {
  if (!options?.length) return <span className="truncate px-1.5">{value || <PropertyEmpty />}</span>;
  return (
    <Menu>
      <MenuTrigger
        aria-label={`${label}: ${value}`}
        render={<button className="focus-ring -mx-1.5 flex min-h-7 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent" type="button" />}
      >
        {avatars && value && <GradientAvatar name={value} size="xs" />}
        <span className="min-w-0 flex-1 truncate">{value || <PropertyEmpty />}</span>
        <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" variant="stroke" />
      </MenuTrigger>
      <MenuContent align="start" className="w-52">
        {options.map((o) => (
          <MenuItem key={o} onSelect={() => onPick(o)}>
            {avatars && <GradientAvatar name={o} size="xs" />}
            <span className="flex-1 truncate">{o}</span>
            {o === value && <CheckIcon className="size-3.5" variant="stroke" />}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

/** A column header that sorts the table; the arrow shows the direction. */
function SortButton({ label, active, dir, onClick }: { label: string; active: boolean; dir: 1 | -1; onClick: () => void }) {
  const Arrow = dir === 1 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <button className={cn("focus-ring -mx-1 inline-flex items-center gap-1 rounded px-1 hover:text-foreground", active && "text-foreground")} onClick={onClick} type="button">
      {label}
      <Arrow className={cn("size-3 transition-opacity", !active && "opacity-0")} variant="stroke" />
    </button>
  );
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
      className="focus-ring flex h-18 cursor-default items-end gap-1 rounded-md"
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
