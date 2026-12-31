"use client";

import { AnimatePresence, animate, type MotionValue, motion, useMotionValue, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button, buttonVariants } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { Calendar } from "@/components/base/calendar";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { Spinner } from "@/components/base/spinner";
import {
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  CircleCheckIcon,
  ClockIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  EyeIcon,
  GripVerticalIcon,
  HistoryIcon,
  LinkIcon,
  MessageSquareQuoteIcon,
  MonitorIcon,
  PencilIcon,
  PlusIcon,
  ReceiptIcon,
  SendIcon,
  Repeat2Icon,
  ShieldAlertIcon,
  SmartphoneIcon,
  TagIcon,
  Trash2Icon,
  XIcon,
} from "@/components/base/icons";
import { Input, InputGroup, InputGroupText } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { Textarea } from "@/components/base/textarea";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface InvoiceSeller {
  name: string;
  address: string[];
  /** ISO 3166 code, like NL. */
  country: string;
  vatNumber: string;
  iban: string;
  email: string;
}

/** Usage not billed yet, like meeting room hours over the plan's allowance. */
export interface InvoiceUsage {
  id: string;
  description: string;
  /** When and where, as shown: "Dec 3 · Boardroom, Atlas House". */
  detail: string;
  quantity: number;
  unit: string;
  price: number;
  /** VAT rate in percent. */
  vat: number;
}

export interface InvoicePastLine {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  price: number;
  vat: number;
}

/** An invoice already sent, which a credit note can take lines back from. */
export interface InvoicePast {
  number: string;
  /** YYYY-MM-DD. */
  issued: string;
  lines: InvoicePastLine[];
}

export interface InvoiceMember {
  id: string;
  name: string;
  contact: string;
  email: string;
  address: string[];
  /** ISO 3166 code, like PL. */
  country: string;
  /** A company rather than a person: decides whether VAT is reverse charged. */
  business: boolean;
  vatNumber?: string;
  plan: string;
  location: string;
  unbilled?: InvoiceUsage[];
  invoices?: InvoicePast[];
}

export interface InvoiceCatalogItem {
  id: string;
  name: string;
  /** Heading it sits under in the picker, like "Desks". */
  group: string;
  unit: string;
  price: number;
  vat: number;
}

export interface InvoiceLineDraft {
  description: string;
  quantity: number;
  unit: string;
  price: number;
  vat: number;
  /** Percent off this line. */
  discount?: number;
  catalogId?: string;
  /** The unbilled usage this line bills. */
  usageId?: string;
}

export type InvoiceStatus = { kind: "draft" } | { kind: "scheduled"; day: string; time: string } | { kind: "sent"; viewed: boolean };

/** Everything a backend needs to keep an invoice or credit note, and to open it again with initialInvoice. */
export interface InvoiceDocument {
  kind: "invoice" | "credit";
  number: string;
  memberId: string;
  currency: string;
  /** YYYY-MM-DD. */
  issued: string;
  /** Days to pay. */
  terms: number;
  /** YYYY-MM-DD, worked out from issued and terms. */
  due: string;
  /** What it bills. A credit note's lines have negative quantities. */
  lines: InvoiceLineDraft[];
  totals: { subtotal: number; discounts: number; vat: number; total: number; rates: { rate: number; base: number; vat: number }[] };
  /** Who pays the VAT. */
  regime: "domestic" | "reverse" | "export";
  vatNumber?: string;
  note?: string;
  /** A pay link goes with the invoice. */
  payLink: boolean;
  /** When it is split, each instalment; dates are YYYY-MM-DD. */
  instalments?: { amount: number; date: string }[];
  /** For a credit note: the invoice it credits, why, how it is settled, and how many of each past line it takes back. */
  credit?: { of: string; reason: string; settle: "next" | "refund"; picks: Record<string, number> };
  status: InvoiceStatus;
  /** Goes up each time a sent invoice is corrected. */
  version: number;
}

export interface InvoiceEditorProps {
  /** ISO 4217 code, like EUR. */
  currency: string;
  seller: InvoiceSeller;
  members: InvoiceMember[];
  /** The member the draft starts on. */
  memberId: string;
  catalog: InvoiceCatalogItem[];
  /** Lines the draft starts with. */
  lines: InvoiceLineDraft[];
  /** VAT rates on offer, in percent. */
  vatRates: number[];
  /** Invoice numbers run on from here: prefix + next. */
  sequence: { prefix: string; next: number };
  /** Credit notes keep their own run. */
  creditSequence: { prefix: string; next: number };
  /** Numbers already issued, so a typed one can't repeat. */
  used: string[];
  /** Saved notes to the member. */
  snippets: string[];
  /** Today, as YYYY-MM-DD. */
  today: string;
  /** A saved invoice to open instead of a fresh draft. Its worked-out fields (due, totals, regime) are ignored. */
  initialInvoice?: Partial<InvoiceDocument>;
  /** The draft changed; fires half a second after the last edit, while it is a draft. */
  onSaveDraft?: (invoice: InvoiceDocument) => void;
  /** It was sent, or sent again, once the send's pause ran out. */
  onSend?: (invoice: InvoiceDocument) => void;
  /** The member opened it (simulated a moment after the first send); status is sent and viewed. */
  onViewed?: (invoice: InvoiceDocument) => void;
  /** The send's Undo took it back; status says whether it is a draft again. */
  onSendUndo?: (invoice: InvoiceDocument) => void;
  /** It was scheduled; status holds the day and time. */
  onSchedule?: (invoice: InvoiceDocument) => void;
  /** A schedule was cancelled or undone; it is a draft again. */
  onCancelSchedule?: (invoice: InvoiceDocument) => void;
  /** A sent invoice was reopened as a draft to correct, with the next version. */
  onCorrect?: (invoice: InvoiceDocument) => void;
  /** A VAT number was checked and saved to a member. */
  onSaveVatNumber?: (memberId: string, vatNumber: string) => void;
  /** The note was saved as a snippet. */
  onSaveSnippet?: (text: string) => void;
  className?: string;
}

type Line = Omit<InvoiceLineDraft, "discount"> & { id: string; discount: number };
type Device = "desktop" | "phone";
type Mode = "invoice" | "credit";
type Settle = "next" | "refund";
type Toast = { id: number; text: string; undo?: () => void };
type Status = InvoiceStatus;

const TERMS = [
  { days: 0, label: "On receipt" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" },
];
const DISCOUNTS = [0, 5, 10, 15, 25];
const TIMES = ["08:00", "09:00", "13:00"];
const REASONS = ["Double-booked room", "Service outage", "Price correction", "Cancelled before start"];

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const exactOf = (l: Line) => l.quantity * l.price * (1 - l.discount / 100);
const netOf = (l: Line) => round2(exactOf(l));
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const addMonths = (iso: string, months: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + months);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.toISOString().slice(0, 10);
};
/** Splits a total into instalments that always add up: the first ones can be set, the last takes the rest. */
const splitTotal = (total: number, count: number, set: (number | null)[]) => {
  const even = Math.floor((total / count) * 100) / 100;
  const firsts = Array.from({ length: count - 1 }, (_, i) => set[i] ?? even);
  return [...firsts, round2(total - firsts.reduce((n, a) => n + a, 0))];
};
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => regionNames.of(code) ?? code;
const qtyText = (n: number) => `${n < 0 ? "−" : ""}${Number.isInteger(n) ? Math.abs(n) : Math.abs(round2(n))}`;
const draftOf = ({ description, quantity, unit, price, vat, discount, catalogId, usageId }: Line): InvoiceLineDraft => ({ catalogId, description, discount, price, quantity, unit, usageId, vat });
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest("input, textarea, [contenteditable]"));
const lineOf = (t: EventTarget | null) => (t instanceof HTMLElement ? (t.closest("[data-line]")?.getAttribute("data-line") ?? null) : null);

const EU = new Set(["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE"]);
type Regime = "domestic" | "reverse" | "export";
/** Who pays the VAT: we charge it at home and to people, an EU business abroad reverse charges it, outside the EU there's none. */
const regimeOf = (m: InvoiceMember, home: string): Regime => (!m.business || m.country === home ? "domestic" : EU.has(m.country) ? "reverse" : "export");
const REGIME: Record<Regime, { label: string; tone: StatusTone }> = {
  domestic: { label: "VAT charged", tone: "gray" },
  export: { label: "Outside the EU, no VAT", tone: "blue" },
  reverse: { label: "Reverse charge", tone: "violet" },
};
const REGIME_NOTE: Record<Regime, string | null> = {
  domestic: null,
  export: "Service supplied to a business outside the EU. No VAT charged.",
  reverse: "VAT reverse charged to the customer, Article 196 of Council Directive 2006/112/EC.",
};
/** VAT numbers start with the country code (Greece uses EL), then 8 to 12 letters and digits. */
const vatValid = (country: string, text: string) => new RegExp(`^${country === "GR" ? "EL" : country}[0-9A-Z]{8,12}$`).test(text.replace(/[\s.-]/g, "").toUpperCase());
const move = <T,>(list: T[], from: number, to: number) => {
  const next = [...list];
  const [item] = next.splice(from, 1);
  if (item !== undefined) next.splice(to, 0, item);
  return next;
};

function figures(lines: Line[], charge = true) {
  const subtotal = round2(lines.reduce((n, l) => n + netOf(l), 0));
  const exact = lines.reduce((n, l) => n + exactOf(l), 0);
  const discounts = round2(lines.reduce((n, l) => n + round2(l.quantity * l.price) - netOf(l), 0));
  const byRate = new Map<number, number>();
  for (const l of lines) byRate.set(l.vat, round2((byRate.get(l.vat) ?? 0) + netOf(l)));
  const rates = [...byRate.entries()].toSorted((a, b) => b[0] - a[0]).map(([rate, base]) => ({ base, rate, vat: charge ? round2((base * rate) / 100) : 0 }));
  const vat = round2(rates.reduce((n, r) => n + r.vat, 0));
  return { discounts, rates, rounding: round2(subtotal - round2(exact)), subtotal, total: round2(subtotal + vat), vat };
}

/**
 * An invoice written next to the page the member receives. Pick the
 * member, set the number, issue date and terms, then build the lines
 * from the catalog: description, quantity, price, a discount and a VAT
 * rate each. Totals break VAT down by rate. The preview follows every
 * change, at desktop or phone width. N adds a line, Cmd or Ctrl+D
 * duplicates the focused one, Delete removes it with undo.
 */
export function InvoiceEditor({
  currency,
  seller,
  members,
  memberId,
  catalog,
  lines: given,
  vatRates,
  sequence,
  creditSequence,
  used,
  snippets: savedSnippets,
  today,
  initialInvoice: init,
  onSaveDraft,
  onSend,
  onSendUndo,
  onViewed,
  onSchedule,
  onCancelSchedule,
  onCorrect,
  onSaveVatNumber,
  onSaveSnippet,
  className,
}: InvoiceEditorProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const start = init?.lines && init.kind !== "credit" ? init.lines : given;
  const counter = React.useRef(start.length);
  const fields = React.useRef(new Map<string, HTMLInputElement>());
  const [lines, setLines] = React.useState<Line[]>(() => start.map((l, i) => ({ ...l, discount: l.discount ?? 0, id: `l${i + 1}` })));
  const [memberKey, setMemberKey] = React.useState(init?.memberId ?? memberId);
  const [mode, setMode] = React.useState<Mode>(init?.kind ?? "invoice");
  const [numbers, setNumbers] = React.useState<Record<Mode, string>>(() => ({
    credit: `${creditSequence.prefix}${creditSequence.next}`,
    invoice: `${sequence.prefix}${sequence.next}`,
    ...(init?.number ? { [init.kind ?? "invoice"]: init.number } : {}),
  }));
  const [creditOf, setCreditOf] = React.useState<string | null>(init?.credit?.of ?? null);
  const [picks, setPicks] = React.useState<Record<string, number>>(init?.credit?.picks ?? {});
  const [reason, setReason] = React.useState(init?.credit?.reason ?? REASONS[0] ?? "");
  const [settle, setSettle] = React.useState<Settle>(init?.credit?.settle ?? "next");
  const [payLink, setPayLink] = React.useState(init?.payLink ?? true);
  const [split, setSplit] = React.useState<{ on: boolean; count: number; set: (number | null)[] }>(() =>
    init?.instalments && init.instalments.length > 1
      ? { count: Math.min(3, init.instalments.length), on: true, set: init.instalments.slice(0, Math.min(3, init.instalments.length) - 1).map((x) => x.amount) }
      : { count: 2, on: false, set: [] },
  );
  const [note, setNote] = React.useState(init?.note ?? "");
  const [snippets, setSnippets] = React.useState(savedSnippets);
  const [status, setStatus] = React.useState<Status>(init?.status ?? { kind: "draft" });
  const [version, setVersion] = React.useState(init?.version ?? 1);
  const [scheduleOpen, setScheduleOpen] = React.useState(false);
  const [when, setWhen] = React.useState({ day: addDays(today, 6), time: "09:00" });
  const [pdf, setPdf] = React.useState(false);
  const [sends, setSends] = React.useState(0);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const [issued, setIssued] = React.useState(init?.issued ?? today);
  const [dateOpen, setDateOpen] = React.useState(false);
  const [terms, setTerms] = React.useState(init?.terms ?? 14);
  const [device, setDevice] = React.useState<Device>("desktop");
  const [hot, setHot] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);
  const [vatNumbers, setVatNumbers] = React.useState<Record<string, string>>(() => (init?.vatNumber ? { [init.memberId ?? memberId]: init.vatNumber } : {}));
  const [vatDraft, setVatDraft] = React.useState("");
  const [vatCheck, setVatCheck] = React.useState<"idle" | "checking" | "bad">("idle");
  const [dragging, setDragging] = React.useState<string | null>(null);
  // While a line is dragged, the DOM keeps the order it had when the drag began, so the pointer capture holds; CSS order shows the new one.
  const [frozen, setFrozen] = React.useState<string[] | null>(null);
  const [said, setSaid] = React.useState("");
  const dragY = useMotionValue(0);
  const drag = React.useRef<{ id: string; pointer: number; startY: number; startTop: number; lastY: number; moved: boolean } | null>(null);
  const rows = React.useRef(new Map<string, HTMLDivElement>());

  const member = members.find((m) => m.id === memberKey) ?? members[0];
  const vatNumber = vatNumbers[member.id] ?? member.vatNumber;
  const regime = regimeOf(member, seller.country);
  const needsVat = regime === "reverse" && !vatNumber;
  const unbilled = (member.unbilled ?? []).filter((u) => !lines.some((l) => l.usageId === u.id));
  const credit = mode === "credit";
  const seq = credit ? creditSequence : sequence;
  const number = numbers[mode];
  const setNumber = (v: string) => setNumbers((all) => ({ ...all, [mode]: v }));
  const past = member.invoices?.find((i) => i.number === creditOf) ?? member.invoices?.[0];
  const creditLines: Line[] = (past?.lines ?? [])
    .filter((pl) => picks[pl.id])
    .map((pl) => ({ description: pl.description, discount: 0, id: `c-${pl.id}`, price: pl.price, quantity: -(picks[pl.id] ?? 0), unit: pl.unit, vat: pl.vat }));
  const shownLines = credit ? creditLines : lines;
  const due = addDays(issued, terms);
  const f = figures(shownLines, regime === "domestic");
  const plan = split.on && !credit ? splitTotal(f.total, split.count, split.set).map((amount, i) => ({ amount, date: addMonths(due, i) })) : [];
  const planBad = plan.some((x) => x.amount <= 0);
  const locked = status.kind !== "draft";
  const money = React.useCallback(
    (n: number) => new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" }).format(n).replace("-", "−"),
    [currency],
  );

  // The invoice as a host keeps it.
  const doc: InvoiceDocument = {
    credit: credit && past ? { of: past.number, picks, reason, settle } : undefined,
    currency,
    due,
    instalments: plan.length ? plan : undefined,
    issued,
    kind: mode,
    lines: shownLines.map(draftOf),
    memberId: member.id,
    note: note.trim() || undefined,
    number: number.trim(),
    payLink: payLink && !credit,
    regime,
    status,
    terms,
    totals: { discounts: f.discounts, rates: f.rates, subtotal: f.subtotal, total: f.total, vat: f.vat },
    vatNumber,
    version,
  };
  const docKey = JSON.stringify(doc);
  // Autosave: half a second after the last edit, and before the screen goes away.
  const saved = React.useRef<string | null>(null);
  const pending = React.useRef<(() => void) | null>(null);
  React.useEffect(() => {
    if (saved.current === null) saved.current = docKey;
    if (docKey === saved.current) return;
    const flush = () => {
      pending.current = null;
      saved.current = docKey;
      const d = JSON.parse(docKey) as InvoiceDocument;
      if (d.status.kind === "draft") onSaveDraft?.(d);
    };
    pending.current = flush;
    const t = setTimeout(flush, 500);
    return () => clearTimeout(t);
  }, [docKey, onSaveDraft, saved, pending]);
  React.useEffect(() => () => pending.current?.(), [pending]);

  const expected = `${seq.prefix}${seq.next}`;
  const numberIssue = !number.trim()
    ? { text: "Needs a number", tone: "bad" as const }
    : used.includes(number.trim())
      ? { text: `${number.trim()} is already used`, tone: "bad" as const }
      : number.trim() !== expected
        ? { text: `Leaves a gap after ${seq.prefix}${seq.next - 1}`, tone: "warn" as const }
        : null;

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, reduce ? Math.min(ms, 600) : ms));
  const kind = credit ? "credit note" : "invoice";
  const blocker = needsVat
    ? "Add the VAT number first"
    : numberIssue?.tone === "bad"
      ? numberIssue.text
      : shownLines.length === 0
        ? credit
          ? "Pick lines to credit"
          : "Add a line first"
        : planBad
          ? "Fix the instalments"
          : !credit && f.total <= 0
            ? `The total has to be more than ${money(0)}`
            : null;
  const send = () => {
    setSends((n) => n + 1);
    if (status.kind === "sent") return onSend?.(doc);
    setStatus({ kind: "sent", viewed: false });
    // Undo and correcting clear this timer, so it only lands while the invoice is still sent.
    later(2800, () => {
      setStatus({ kind: "sent", viewed: true });
      onViewed?.({ ...doc, status: { kind: "sent", viewed: true } });
    });
    onSend?.({ ...doc, status: { kind: "sent", viewed: false } });
  };
  const unsend = () => {
    setSends((n) => Math.max(0, n - 1));
    if (sends > 1) return onSendUndo?.(doc);
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStatus({ kind: "draft" });
    onSendUndo?.({ ...doc, status: { kind: "draft" } });
  };
  const correct = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setVersion((v) => v + 1);
    setSends(0);
    setStatus({ kind: "draft" });
    onCorrect?.({ ...doc, status: { kind: "draft" }, version: version + 1 });
    refocus();
  };
  const cancelSchedule = () => {
    setStatus({ kind: "draft" });
    onCancelSchedule?.({ ...doc, status: { kind: "draft" } });
  };
  const schedule = () => {
    const at: Status = { day: when.day, kind: "scheduled", time: when.time };
    setScheduleOpen(false);
    setStatus(at);
    say(`Goes out ${longDate(when.day)}, ${when.time}`, cancelSchedule);
    onSchedule?.({ ...doc, status: at });
    refocus();
  };
  const download = () => {
    setPdf(true);
    later(900, () => {
      setPdf(false);
      say(`${number || "Draft"}.pdf downloaded`);
    });
  };
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  const focusLine = (id: string) => requestAnimationFrame(() => fields.current.get(id)?.focus());
  const nextId = () => {
    counter.current += 1;
    return `l${counter.current}`;
  };

  const patch = (id: string, p: Partial<Line>) => setLines((all) => all.map((l) => (l.id === id ? { ...l, ...p } : l)));
  const addLine = (draft?: InvoiceLineDraft, at?: number) => {
    const id = nextId();
    const fresh: Line = { description: "", discount: 0, price: 0, quantity: 1, unit: "item", vat: vatRates[0] ?? 0, ...draft, id, ...(draft?.discount === undefined ? { discount: 0 } : {}) };
    setLines((all) => (at === undefined ? [...all, fresh] : [...all.slice(0, at), fresh, ...all.slice(at)]));
    if (!draft) focusLine(id);
    return id;
  };
  const addItem = (c: InvoiceCatalogItem) => addLine({ catalogId: c.id, description: c.name, price: c.price, quantity: 1, unit: c.unit, vat: c.vat });
  const duplicate = (id: string) => {
    const i = lines.findIndex((l) => l.id === id);
    const l = lines[i];
    if (!l) return;
    const copy = { ...l, id: nextId(), usageId: undefined };
    setLines((all) => [...all.slice(0, i + 1), copy, ...all.slice(i + 1)]);
    focusLine(copy.id);
    say("Line duplicated", () => setLines((all) => all.filter((x) => x.id !== copy.id)));
  };
  const remove = (id: string) => {
    const before = lines;
    const i = lines.findIndex((l) => l.id === id);
    const l = lines[i];
    if (!l) return;
    setLines((all) => all.filter((x) => x.id !== id));
    const neighbour = lines[i + 1] ?? lines[i - 1];
    if (neighbour) requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-line="${neighbour.id}"] [data-grip]`)?.focus());
    else refocus();
    say(`Removed ${l.description || "a blank line"}`, () => setLines(before));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const typing = isTyping(e.target);
    const id = lineOf(e.target);
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d" && id && !credit && !locked) {
      e.preventDefault();
      return duplicate(id);
    }
    if (e.key === "Escape" && typing) return (e.target as HTMLElement).blur();
    if (locked) return;
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (credit) return;
    if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      addLine();
    } else if ((e.key === "Delete" || e.key === "Backspace") && id) {
      e.preventDefault();
      remove(id);
    }
  };

  const switchMember = (id: string) => {
    if (id === member.id) return;
    const before = { key: member.id, lines };
    const dropped = lines.filter((l) => l.usageId);
    setMemberKey(id);
    setCreditOf(null);
    setPicks({});
    setVatDraft("");
    setVatCheck("idle");
    if (dropped.length) {
      setLines((all) => all.filter((l) => !l.usageId));
      say(`Took off ${dropped.length} usage ${dropped.length === 1 ? "line" : "lines"} from ${member.name}`, () => {
        setMemberKey(before.key);
        setLines(before.lines);
      });
    }
  };
  const bill = (u: InvoiceUsage[]) => {
    const fresh = u.map((x) => ({ description: x.description, discount: 0, id: nextId(), price: x.price, quantity: x.quantity, unit: x.unit, usageId: x.id, vat: x.vat }));
    setLines((all) => [...all, ...fresh]);
  };
  const checkVat = () => {
    const text = vatDraft.replace(/[\s.-]/g, "").toUpperCase();
    if (!vatValid(member.country, text)) return setVatCheck("bad");
    setVatCheck("checking");
    const who = member;
    setTimeout(
      () => {
        setVatNumbers((all) => ({ ...all, [who.id]: text }));
        setVatCheck("idle");
        setVatDraft("");
        say(`VAT number saved to ${who.name}`);
        onSaveVatNumber?.(who.id, text);
      },
      reduce ? 0 : 900,
    );
  };

  // Reordering: by pointer on the grip, or Alt+Arrow keys.
  const shift = (id: string, by: number) => {
    const from = lines.findIndex((l) => l.id === id);
    const to = Math.max(0, Math.min(lines.length - 1, from + by));
    if (from < 0 || from === to) return;
    setLines((all) => move(all, from, to));
    setSaid(`Moved to ${to + 1} of ${lines.length}`);
  };
  const follow = () => {
    const d = drag.current;
    const el = d && rows.current.get(d.id);
    if (!d || !el) return;
    dragY.set(d.lastY - d.startY - (el.offsetTop - d.startTop));
  };
  const onGripDown = (id: string, e: React.PointerEvent<HTMLButtonElement>) => {
    const el = rows.current.get(id);
    if (e.button !== 0 || !el) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { id, lastY: e.clientY, moved: false, pointer: e.pointerId, startTop: el.offsetTop, startY: e.clientY };
  };
  const onGripMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    const el = d && rows.current.get(d.id);
    if (!d || !el || e.pointerId !== d.pointer) return;
    d.lastY = e.clientY;
    if (!d.moved) {
      if (Math.abs(e.clientY - d.startY) < 4) return;
      d.moved = true;
      setDragging(d.id);
      setFrozen(lines.map((l) => l.id));
    }
    const centre = d.startTop + (e.clientY - d.startY) + el.offsetHeight / 2;
    const others = lines.filter((l) => l.id !== d.id);
    const to = others.filter((l) => {
      const r = rows.current.get(l.id);
      return r && r.offsetTop + r.offsetHeight / 2 < centre;
    }).length;
    const from = lines.findIndex((l) => l.id === d.id);
    if (to !== from) setLines((all) => move(all, all.findIndex((l) => l.id === d.id), to));
    follow();
  };
  const onGripUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    animate(dragY, 0, reduce ? { duration: 0 } : spring.snappy).then(() => {
      setDragging(null);
      setFrozen(null);
    });
    setSaid(`Moved to ${lines.findIndex((l) => l.id === d.id) + 1} of ${lines.length}`);
  };
  React.useLayoutEffect(follow);

  const groups = [...new Set(catalog.map((c) => c.group))];

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={cn("relative grid min-h-0 grid-rows-[minmax(0,3fr)_minmax(0,2fr)] overflow-hidden rounded-2xl border bg-background outline-none max-sm:grid-rows-[minmax(0,2fr)_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-1", className)}
      onKeyDown={onKey}
      ref={root}
      tabIndex={-1}
    >
      <section aria-label="Invoice" className="flex min-h-0 min-w-0 flex-col">
        <header className="flex items-center gap-3 border-b px-5 py-3.5 max-sm:gap-2">
          <ReceiptIcon className="size-4 text-muted-foreground max-sm:hidden" />
          <h1 className="truncate font-semibold text-base tracking-tight">{version > 1 ? `Correcting ${number}` : credit ? "New credit note" : "New invoice"}</h1>
          <StatusPill className="mr-auto" live={status.kind === "sent" && !status.viewed} tone={status.kind === "sent" ? (status.viewed ? "green" : "blue") : status.kind === "scheduled" ? "amber" : "gray"}>
            {status.kind === "sent" ? (status.viewed ? "Viewed" : "Sent") : status.kind === "scheduled" ? "Scheduled" : version > 1 ? `Draft, version ${version}` : "Draft"}
          </StatusPill>
          <SegmentedControl aria-label="Kind" disabled={locked || version > 1} onValueChange={(v) => v && setMode(v as Mode)} value={mode}>
            <SegmentedControlItem size="sm" value="invoice">
              Invoice
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="credit">
              Credit note
            </SegmentedControlItem>
          </SegmentedControl>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5">
          <AnimatePresence initial={false}>
            {locked && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="-mb-6 shrink-0 overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
              >
                <div className="mb-6 flex items-center gap-3 rounded-xl border bg-card p-3 text-sm">
                  <ContentSwap className="flex min-w-0 flex-1 flex-col gap-0.5" id={status.kind === "sent" ? (status.viewed ? "viewed" : "sent") : "scheduled"}>
                    {status.kind === "scheduled" ? (
                      <>
                        <span className="flex items-center gap-1.5 font-medium">
                          <ClockIcon className="size-3.5 text-muted-foreground" /> Goes out {longDate(status.day)}, {status.time}
                        </span>
                        <span className="truncate text-muted-foreground text-xs">To {member.email}</span>
                      </>
                    ) : status.kind === "sent" ? (
                      <>
                        <span className="flex items-center gap-1.5 font-medium">
                          {status.viewed ? <EyeIcon className="size-3.5 text-success-foreground" /> : <CircleCheckIcon className="size-3.5 text-muted-foreground" />}
                          {status.viewed ? `Viewed by ${member.contact}` : `Sent to ${member.email}`}
                        </span>
                        <span className="truncate text-muted-foreground text-xs">{status.viewed ? `Sent to ${member.email}, opened a moment later` : "Waiting for them to open it"}</span>
                      </>
                    ) : null}
                  </ContentSwap>
                  {status.kind === "scheduled" ? (
                    <Button onClick={cancelSchedule} size="sm" variant="outline">
                      Cancel
                    </Button>
                  ) : (
                    <Button onClick={correct} size="sm" variant="outline">
                      <PencilIcon className="size-3.5" /> Correct it
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <fieldset className={cn("m-0 flex min-w-0 flex-col gap-6 border-0 p-0 transition-opacity duration-(--duration-base)", locked && "opacity-70")} disabled={locked}>
          {/* Who it's for */}
          <div className="flex flex-col gap-2">
            <Menu>
              <MenuTrigger
                render={
                  <button
                    className="focus-ring flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left transition-colors duration-(--duration-fast) hover:bg-accent/40 data-open:bg-accent/40"
                    type="button"
                  />
                }
              >
                <GradientAvatar name={member.name} size="lg" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium text-sm">{member.name}</span>
                  <span className="truncate text-muted-foreground text-xs">
                    {member.contact} · {member.email}
                  </span>
                </span>
                <span className="hidden shrink-0 text-muted-foreground text-xs sm:block">
                  {member.plan} · {member.location}
                </span>
                <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
              </MenuTrigger>
              <MenuContent className="w-(--anchor-width)">
                <MenuRadioGroup onValueChange={(v) => switchMember(String(v))} value={member.id}>
                  {members.map((m) => (
                    <MenuRadioItem key={m.id} value={m.id}>
                      <GradientAvatar name={m.name} size="sm" />
                      <span className="truncate">{m.name}</span>
                      <span className="ml-auto pl-3 text-muted-foreground text-xs">{countryName(m.country)}</span>
                      {regimeOf(m, seller.country) === "reverse" && !(vatNumbers[m.id] ?? m.vatNumber) && <ShieldAlertIcon aria-label="VAT number missing" className="size-3.5 text-warning-foreground" />}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-muted-foreground text-xs">
              <span className="min-w-0 truncate">
                {member.address.join(", ")}, {countryName(member.country)}
              </span>
              {vatNumber && <span className="font-mono">{vatNumber}</span>}
              <StatusPill className="ml-auto" tone={REGIME[regime].tone}>
                {REGIME[regime].label}
              </StatusPill>
            </div>
            <AnimatePresence initial={false}>
              {needsVat && (
                <motion.div
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                >
                  <form
                    className="mt-1 flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning/8 p-3 text-sm"
                    onSubmit={(e) => {
                      e.preventDefault();
                      checkVat();
                    }}
                  >
                    <p className="flex items-center gap-2">
                      <ShieldAlertIcon className="size-4 shrink-0 text-warning-foreground" />
                      Reverse charge needs {member.name}&apos;s VAT number
                    </p>
                    <div className="flex gap-2">
                      <Input
                        aria-invalid={vatCheck === "bad" || undefined}
                        aria-label={`VAT number for ${member.name}`}
                        className={cn("bg-background font-mono", vatCheck === "bad" && "border-destructive/50")}
                        disabled={vatCheck === "checking"}
                        onChange={(e) => {
                          setVatDraft(e.target.value);
                          if (vatCheck === "bad") setVatCheck("idle");
                        }}
                        placeholder={`${member.country === "GR" ? "EL" : member.country}0123456789`}
                        value={vatDraft}
                      />
                      <Button disabled={!vatDraft.trim() || vatCheck === "checking"} type="submit" variant="outline">
                        {vatCheck === "checking" ? <Spinner className="size-3.5" /> : <CheckIcon className="size-3.5" variant="stroke" />}
                        {vatCheck === "checking" ? "Checking" : "Check and save"}
                      </Button>
                    </div>
                    {vatCheck === "bad" && <p className="text-destructive-foreground text-xs">Doesn&apos;t look like a {countryName(member.country)} VAT number</p>}
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Number, dates, terms */}
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-muted-foreground text-xs">Number</span>
              <div className="flex items-center gap-1.5">
                <Input
                  aria-invalid={numberIssue?.tone === "bad" || undefined}
                  aria-label="Invoice number"
                  className={cn("font-mono", numberIssue?.tone === "bad" && "border-destructive/50")}
                  onChange={(e) => setNumber(e.target.value.toUpperCase())}
                  value={number}
                />
                {number.trim() !== expected && (
                  <Button onClick={() => setNumber(expected)} size="sm" variant="ghost">
                    Use {expected}
                  </Button>
                )}
              </div>
              <AnimatePresence initial={false}>
                {numberIssue && (
                  <motion.p
                    animate={{ opacity: 1 }}
                    className={cn("text-xs", numberIssue.tone === "bad" ? "text-destructive-foreground" : "text-warning-foreground")}
                    exit={{ opacity: 0 }}
                    initial={reduce ? false : { opacity: 0 }}
                    transition={{ duration: duration.fast }}
                  >
                    {numberIssue.text}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-muted-foreground text-xs">Issued</span>
              <Popover
                onOpenChange={(open) => {
                  setDateOpen(open);
                }}
                open={dateOpen}
              >
                <PopoverTrigger render={<Button className="justify-start tabular-nums" variant="outline" />}>
                  <CalendarIcon className="size-3.5 text-muted-foreground" />
                  {longDate(issued)}
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-1">
                  <Calendar
                    defaultMonth={issued.slice(0, 7)}
                    onValueChange={(v) => {
                      if (typeof v === "string") setIssued(v);
                      setDateOpen(false);
                    }}
                    today={today}
                    value={issued}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="col-span-2 flex flex-col gap-1.5 sm:col-span-1">
              {credit ? (
                <>
                  <span className="text-muted-foreground text-xs">Settled by</span>
                  <SegmentedControl aria-label="Settled by" onValueChange={(v) => v && setSettle(v as Settle)} value={settle}>
                    <SegmentedControlItem value="next">Next invoice</SegmentedControlItem>
                    <SegmentedControlItem value="refund">Refund</SegmentedControlItem>
                  </SegmentedControl>
                </>
              ) : (
                <>
                  <span className="text-muted-foreground text-xs">
                    Terms · due <span className="text-foreground tabular-nums">{longDate(due)}</span>
                  </span>
                  <SegmentedControl aria-label="Payment terms" onValueChange={(v) => v && setTerms(Number(v))} value={String(terms)}>
                    {TERMS.map((t) => (
                      <SegmentedControlItem key={t.days} value={String(t.days)}>
                        {t.label}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </>
              )}
            </div>
          </div>

          <ContentSwap className="flex flex-col gap-6" id={mode}>
            {credit ? (
              <div className="flex flex-col gap-3">
                {past ? (
                  <>
                    <div className="flex items-center gap-2">
                      <h2 className="mr-auto font-medium text-sm">
                        Credit lines from{" "}
                        {(member.invoices?.length ?? 0) > 1 ? (
                          <Menu>
                            <MenuTrigger render={<Button className="font-mono" size="xs" variant="outline" />}>
                              {past.number} <ChevronDownIcon className="size-3" variant="stroke" />
                            </MenuTrigger>
                            <MenuContent>
                              <MenuRadioGroup
                                onValueChange={(v) => {
                                  setCreditOf(String(v));
                                  setPicks({});
                                }}
                                value={past.number}
                              >
                                {member.invoices?.map((inv) => (
                                  <MenuRadioItem key={inv.number} value={inv.number}>
                                    <span className="font-mono">{inv.number}</span>
                                    <span className="ml-auto pl-3 text-muted-foreground text-xs">{longDate(inv.issued)}</span>
                                  </MenuRadioItem>
                                ))}
                              </MenuRadioGroup>
                            </MenuContent>
                          </Menu>
                        ) : (
                          <span className="font-mono">{past.number}</span>
                        )}{" "}
                        <span className="font-normal text-muted-foreground">of {longDate(past.issued)}</span>
                      </h2>
                      <Button
                        onClick={() => setPicks(past.lines.every((pl) => picks[pl.id]) ? {} : Object.fromEntries(past.lines.map((pl) => [pl.id, pl.quantity])))}
                        size="xs"
                        variant="ghost"
                      >
                        {past.lines.every((pl) => picks[pl.id]) ? "Clear" : "Credit all"}
                      </Button>
                    </div>
                    <ul className="flex flex-col gap-1.5">
                      {past.lines.map((pl) => {
                        const on = Boolean(picks[pl.id]);
                        const take = picks[pl.id] ?? pl.quantity;
                        return (
                          <li className={cn("flex items-center gap-3 rounded-xl border p-2.5 transition-colors duration-(--duration-fast)", on ? "border-border-strong bg-card" : "bg-transparent")} key={pl.id}>
                            <Checkbox
                              aria-label={`Credit ${pl.description}`}
                              checked={on}
                              onCheckedChange={(v) =>
                                setPicks((all) => {
                                  const next = { ...all };
                                  if (v === true) next[pl.id] = pl.quantity;
                                  else delete next[pl.id];
                                  return next;
                                })
                              }
                            />
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className={cn("truncate text-sm", !on && "text-muted-foreground")}>{pl.description}</span>
                              <span className="text-muted-foreground text-xs tabular-nums">
                                {qtyText(pl.quantity)} × {money(pl.price)}
                              </span>
                            </span>
                            {on && pl.quantity > 1 && (
                              <NumberCell className="w-24" label={`How many of ${pl.description}`} max={pl.quantity} min={0.5} onValue={(n) => setPicks((all) => ({ ...all, [pl.id]: n }))} step={pl.unit === "hour" ? 0.5 : 1} suffix={`of ${qtyText(pl.quantity)}`} value={take} />
                            )}
                            <span className={cn("w-24 text-right text-sm tabular-nums", on ? "text-foreground" : "text-muted-foreground")}>{on ? money(-round2(take * pl.price)) : money(round2(pl.quantity * pl.price))}</span>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-muted-foreground text-xs">Reason</span>
                      <div className="flex flex-wrap gap-1">
                        {REASONS.map((r) => (
                          <Button key={r} onClick={() => setReason(r)} size="xs" variant={reason === r ? "secondary" : "ghost"}>
                            {r}
                          </Button>
                        ))}
                      </div>
                      <Input aria-label="Reason for the credit" onChange={(e) => setReason(e.target.value)} value={reason} />
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-muted-foreground text-sm">
                    No invoices to credit for {member.name}
                    <Button onClick={() => setMode("invoice")} size="sm" variant="outline">
                      Write an invoice
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <>
              {/* Lines */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="mr-auto font-medium text-sm">
                    Lines <span className="text-muted-foreground tabular-nums">{lines.length || ""}</span>
                  </h2>
                  <Menu>
                    <MenuTrigger render={<Button size="sm" variant="outline" />}>
                      <PlusIcon className="size-3.5" /> Add line <Kbd className="ml-0.5">N</Kbd>
                    </MenuTrigger>
                    <MenuContent align="end" className="w-64">
                      {groups.map((g) => (
                        <MenuGroup key={g}>
                          <MenuGroupLabel>{g}</MenuGroupLabel>
                          {catalog
                            .filter((c) => c.group === g)
                            .map((c) => (
                              <MenuItem key={c.id} onSelect={() => addItem(c)}>
                                <span className="truncate">{c.name}</span>
                                <span className="ml-auto pl-3 text-muted-foreground text-xs tabular-nums">{money(c.price)}</span>
                              </MenuItem>
                            ))}
                        </MenuGroup>
                      ))}
                      <MenuSeparator />
                      <MenuItem onSelect={() => addLine()}>
                        <PlusIcon className="size-3.5" /> Blank line
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                </div>

                {lines.length > 0 && (
                  <div className="hidden grid-cols-[1.75rem_minmax(0,1fr)_4.5rem_6.5rem_6.5rem_1.75rem] gap-2 px-2 text-muted-foreground text-xs sm:grid">
                    <span />
                    <span>Description</span>
                    <span className="text-right">Qty</span>
                    <span className="text-right">Unit price</span>
                    <span className="text-right">Amount</span>
                    <span />
                  </div>
                )}

                <div className="relative flex flex-col gap-1.5">
                  <AnimatePresence initial={false}>
                    {(frozen ? frozen.map((id) => lines.find((x) => x.id === id)).filter((x): x is Line => Boolean(x)) : lines).map((l) => (
                      <LineRow
                        drag={{
                          dragging: dragging === l.id,
                          onDown: (e) => onGripDown(l.id, e),
                          onKey: (e) => {
                            if (!e.altKey || (e.key !== "ArrowUp" && e.key !== "ArrowDown")) return;
                            e.preventDefault();
                            shift(l.id, e.key === "ArrowUp" ? -1 : 1);
                          },
                          onMove: onGripMove,
                          onUp: onGripUp,
                          order: lines.findIndex((x) => x.id === l.id),
                          y: dragY,
                        }}
                        hot={hot === l.id}
                        key={l.id}
                        line={l}
                        money={money}
                        onDuplicate={() => duplicate(l.id)}
                        onHot={(on) => setHot(on ? l.id : null)}
                        onPatch={(p) => patch(l.id, p)}
                        onRemove={() => remove(l.id)}
                        register={(el) => {
                          if (el) fields.current.set(l.id, el);
                          else fields.current.delete(l.id);
                        }}
                        rowRef={(el) => {
                          if (el) rows.current.set(l.id, el);
                          else rows.current.delete(l.id);
                        }}
                        usage={l.usageId ? member.unbilled?.find((u) => u.id === l.usageId)?.detail : undefined}
                        vatRates={vatRates}
                      />
                    ))}
                  </AnimatePresence>
                  <span aria-live="polite" className="sr-only">
                    {said}
                  </span>
                </div>

                {lines.length === 0 && (
                  <button
                    className="focus-ring flex flex-col items-center gap-1 rounded-xl border border-dashed py-8 text-muted-foreground text-sm transition-colors hover:bg-accent/40 hover:text-foreground"
                    onClick={() => addLine()}
                    type="button"
                  >
                    No lines yet
                    <span className="flex items-center gap-1 text-xs">
                      Press <Kbd>N</Kbd> or pick from the catalog
                    </span>
                  </button>
                )}
              </div>

              {/* Usage not billed yet */}
              <AnimatePresence initial={false}>
                {unbilled.length > 0 && (
                  <motion.div
                    animate={{ opacity: 1 }}
                    className="flex flex-col rounded-xl border border-dashed"
                    exit={{ opacity: 0 }}
                    initial={reduce ? false : { opacity: 0 }}
                    key={member.id}
                    transition={{ duration: duration.base }}
                  >
                    <div className="flex items-center gap-2 px-3 pt-2.5 pb-1.5">
                      <HistoryIcon className="size-3.5 text-muted-foreground" />
                      <h2 className="mr-auto font-medium text-sm">
                        Unbilled usage <span className="text-muted-foreground tabular-nums">{money(unbilled.reduce((n, u) => n + round2(u.quantity * u.price), 0))}</span>
                      </h2>
                      {unbilled.length > 1 && (
                        <Button onClick={() => bill(unbilled)} size="xs" variant="ghost">
                          Add all
                        </Button>
                      )}
                    </div>
                    <ul className="flex flex-col pb-1">
                      <AnimatePresence initial={false}>
                        {unbilled.map((u) => (
                          <motion.li
                            animate={{ height: "auto", opacity: 1 }}
                            className="overflow-hidden"
                            exit={{ height: 0, opacity: 0 }}
                            initial={reduce ? false : { height: 0, opacity: 0 }}
                            key={u.id}
                            transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                          >
                            <div className="flex items-center gap-3 px-3 py-1.5">
                              <span className="flex min-w-0 flex-1 flex-col">
                                <span className="truncate text-sm">{u.description}</span>
                                <span className="truncate text-muted-foreground text-xs">
                                  {u.detail} · {qtyText(u.quantity)} × {money(u.price)}
                                </span>
                              </span>
                              <span className="text-sm tabular-nums">{money(round2(u.quantity * u.price))}</span>
                              <Button aria-label={`Add ${u.description}`} onClick={() => bill([u])} size="icon" variant="outline">
                                <PlusIcon className="size-3.5" />
                              </Button>
                            </div>
                          </motion.li>
                        ))}
                      </AnimatePresence>
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
              </>
            )}
          </ContentSwap>

          {/* Totals */}
          <Totals className="ml-auto w-full max-w-xs" credit={credit} f={f} money={money} regime={regime} />

          {/* Options */}
          <div className="flex flex-col divide-y rounded-xl border">
            {!credit && (
              <>
                <Option icon={<LinkIcon className="size-3.5" />} label="Payment link" on={payLink} onChange={setPayLink} />
                <Option
                  icon={<Repeat2Icon className="size-3.5" />}
                  label="Split into instalments"
                  on={split.on}
                  onChange={(on) => setSplit((x) => ({ ...x, on }))}
                  trailing={
                    split.on && (
                      <SegmentedControl aria-label="Instalments" onValueChange={(v) => v && setSplit((x) => ({ ...x, count: Number(v), set: [] }))} value={String(split.count)}>
                        <SegmentedControlItem size="sm" value="2">
                          2
                        </SegmentedControlItem>
                        <SegmentedControlItem size="sm" value="3">
                          3
                        </SegmentedControlItem>
                      </SegmentedControl>
                    )
                  }
                >
                  <ol className="flex flex-col gap-1.5">
                    {plan.map((x, i) => {
                      const lastOne = i === plan.length - 1;
                      return (
                        <li className="grid grid-cols-[1.25rem_minmax(0,1fr)_7.5rem] items-center gap-2 text-sm" key={x.date}>
                          <span className="text-muted-foreground text-xs tabular-nums">{i + 1}</span>
                          <span className="tabular-nums">{longDate(x.date)}</span>
                          {lastOne ? (
                            <output className={cn("flex h-7 items-center justify-end px-2 tabular-nums", x.amount <= 0 && "text-destructive-foreground")}>{money(x.amount)}</output>
                          ) : (
                            <NumberCell
                              fixed
                              label={`Instalment ${i + 1}`}
                              onValue={(n) => setSplit((s0) => ({ ...s0, set: Object.assign([...s0.set], { [i]: n }) }))}
                              prefix="€"
                              value={x.amount}
                            />
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  <div className="flex items-center gap-2 text-xs">
                    <span className={cn("mr-auto", planBad ? "text-destructive-foreground" : "text-muted-foreground")}>
                      {planBad ? `The last instalment has to be more than ${money(0)}` : `Adds up to ${money(plan.reduce((n, x) => n + x.amount, 0))}`}
                    </span>
                    {split.set.length > 0 && (
                      <Button onClick={() => setSplit((x) => ({ ...x, set: [] }))} size="xs" variant="ghost">
                        Even split
                      </Button>
                    )}
                  </div>
                </Option>
              </>
            )}
            <Option icon={<MessageSquareQuoteIcon className="size-3.5" />} label="Note to the member" on={note.length > 0 || undefined} trailing={
              <Menu>
                <MenuTrigger render={<Button size="xs" variant="ghost" />}>
                  Snippets <ChevronDownIcon className="size-3" variant="stroke" />
                </MenuTrigger>
                <MenuContent align="end" className="w-72">
                  {snippets.map((sn) => (
                    <MenuItem key={sn} onSelect={() => setNote((n) => (n.trim() ? `${n.trimEnd()}\n${sn}` : sn))}>
                      <span className="line-clamp-2 whitespace-normal">{sn}</span>
                    </MenuItem>
                  ))}
                  {note.trim() && !snippets.includes(note.trim()) && (
                    <>
                      <MenuSeparator />
                      <MenuItem
                        onSelect={() => {
                          setSnippets((all) => [...all, note.trim()]);
                          say("Saved as a snippet");
                          onSaveSnippet?.(note.trim());
                        }}
                      >
                        <PlusIcon className="size-3.5" /> Save this note
                      </MenuItem>
                    </>
                  )}
                </MenuContent>
              </Menu>
            }>
              <Textarea aria-label="Note to the member" onChange={(e) => setNote(e.target.value)} placeholder="Shown under the totals" value={note} />
            </Option>
          </div>
          </fieldset>
        </div>

        <footer className="flex items-center gap-3 border-t bg-card/40 px-5 py-3">
          <div className="mr-auto flex flex-col">
            <span className="text-muted-foreground text-xs">{credit ? (settle === "next" ? "Taken off the next invoice" : "Refunded to the member") : plan.length ? `${plan.length} instalments, first due ${longDate(due)}` : `Total due ${longDate(due)}`}</span>
            <span className="font-semibold text-lg tabular-nums tracking-tight">{money(f.total)}</span>
          </div>
          {!locked && blocker && (
            <span className="hidden items-center gap-1.5 text-warning-foreground text-xs sm:flex">
              <ShieldAlertIcon className="size-3.5 shrink-0" /> {blocker}
            </span>
          )}
          <Button aria-label="Download as PDF" disabled={pdf || shownLines.length === 0} onClick={download} size="icon" variant="ghost">
            {pdf ? <Spinner className="size-3.5" /> : <DownloadIcon className="size-3.5" />}
          </Button>
          {status.kind !== "sent" && (
            <Popover onOpenChange={setScheduleOpen} open={scheduleOpen}>
              <PopoverTrigger render={<Button aria-label="Schedule" disabled={locked || Boolean(blocker)} size="icon" variant="ghost" />}>
                <ClockIcon className="size-3.5" />
              </PopoverTrigger>
              <PopoverContent align="end" className="flex w-auto flex-col gap-2 p-2">
                <Calendar defaultMonth={when.day.slice(0, 7)} min={addDays(today, 1)} onValueChange={(v) => typeof v === "string" && setWhen((w) => ({ ...w, day: v }))} today={today} value={when.day} />
                <SegmentedControl aria-label="Time" className="w-full" onValueChange={(v) => v && setWhen((w) => ({ ...w, time: v }))} value={when.time}>
                  {TIMES.map((t) => (
                    <SegmentedControlItem className="flex-1 tabular-nums" key={t} value={t}>
                      {t}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
                <Button onClick={schedule}>
                  Send {longDate(when.day)}, {when.time}
                </Button>
              </PopoverContent>
            </Popover>
          )}
          {status.kind === "draft" || status.kind === "sent" ? (
            <CaesuraButton
              disabled={Boolean(blocker) && status.kind === "draft"}
              key={version}
              done={sends > 1 ? "Sent again" : version > 1 ? `Version ${version} sent` : "Sent"}
              onAct={send}
              onUndo={unsend}
              pending={status.kind === "sent" ? "Sending again" : "Sending"}
            >
              <SendIcon className="size-3.5" /> {status.kind === "sent" ? "Send again" : version > 1 ? "Send correction" : `Send ${kind}`}
            </CaesuraButton>
          ) : (
            <Button disabled>
              <ClockIcon className="size-3.5" /> Scheduled
            </Button>
          )}
        </footer>
      </section>

      <aside aria-label="What the member receives" className="flex min-h-0 flex-col border-t bg-sunken lg:border-t-0 lg:border-l">
        <div className="flex items-center gap-2 border-b px-5 py-2.5">
          <span className="mr-auto flex min-w-0 items-center gap-1.5 truncate text-muted-foreground text-xs">
            {status.kind === "sent" && status.viewed && <EyeIcon className="size-3.5 shrink-0 text-success-foreground" />}
            {status.kind === "sent" && status.viewed ? `Opened by ${member.contact}` : `To ${member.email}`}
          </span>
          <SegmentedControl aria-label="Preview width" onValueChange={(v) => v && setDevice(v as Device)} value={device}>
            <SegmentedControlItem aria-label="Desktop" size="sm" value="desktop">
              <MonitorIcon className="size-3.5" />
            </SegmentedControlItem>
            <SegmentedControlItem aria-label="Phone" size="sm" value="phone">
              <SmartphoneIcon className="size-3.5" />
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 lg:p-8">
          <ContentSwap className={cn("mx-auto", device === "phone" ? "w-[22rem] max-w-full" : "w-full max-w-[40rem]")} id={`${device}-${mode}`}>
            <Paper
              credit={credit ? { of: past, reason, settle } : null}
              due={due}
              f={f}
              hot={hot}
              issued={issued}
              lines={shownLines}
              member={member}
              money={money}
              note={note}
              number={number}
              payLink={payLink && !credit}
              version={version}
              plan={plan}
              regime={regime}
              seller={seller}
              vatNumber={vatNumber}
            />
          </ContentSwap>
        </div>
      </aside>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-20 left-4 z-40 flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md lg:left-5"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="max-w-64 truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="focus-ring rounded font-medium text-primary hover:underline"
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
            <button aria-label="Dismiss" className="focus-ring -m-1 rounded-full p-1 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

type Figures = ReturnType<typeof figures>;

/** A number field that keeps what you type until you leave it. Arrow keys step; Shift steps by ten. */
function NumberCell({
  value,
  onValue,
  label,
  step = 1,
  min = 0,
  max,
  fixed,
  prefix,
  suffix,
  className,
  disabled,
}: {
  value: number;
  onValue: (n: number) => void;
  label: string;
  step?: number;
  min?: number;
  max?: number;
  /** Show two decimals when not editing, for money. */
  fixed?: boolean;
  prefix?: string;
  suffix?: string;
  className?: string;
  disabled?: boolean;
}) {
  const show = (n: number) => (fixed ? n.toFixed(2) : qtyText(n));
  const [text, setText] = React.useState<string | null>(null);
  const clamp = (n: number) => Math.min(max ?? Number.POSITIVE_INFINITY, Math.max(min, n));
  return (
    <InputGroup className={cn("gap-1 px-2", className)}>
      {prefix && <InputGroupText className="text-xs">{prefix}</InputGroupText>}
      <Input
        aria-label={label}
        className="text-right tabular-nums"
        disabled={disabled}
        inputMode="decimal"
        onBlur={() => setText(null)}
        onChange={(e) => {
          const raw = e.target.value.replace(",", ".").replace(/[^\d.]/g, "");
          setText(raw);
          if (raw !== "" && raw !== "." && !Number.isNaN(Number(raw))) onValue(clamp(Number(raw)));
        }}
        onFocus={(e) => {
          setText(qtyText(value));
          e.currentTarget.select();
        }}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const next = clamp(round2(value + (e.key === "ArrowUp" ? 1 : -1) * step * (e.shiftKey ? 10 : 1)));
          onValue(next);
          setText(qtyText(next));
        }}
        value={text ?? show(value)}
      />
      {suffix && <InputGroupText className="text-xs">{suffix}</InputGroupText>}
    </InputGroup>
  );
}

interface LineDrag {
  /** Where the line sits in the invoice, while its element keeps a stable place in the DOM. */
  order: number;
  dragging: boolean;
  y: MotionValue<number>;
  onDown: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onMove: (e: React.PointerEvent<HTMLButtonElement>) => void;
  onUp: () => void;
  onKey: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
}

interface LineRowProps {
  line: Line;
  drag: LineDrag;
  usage?: string;
  rowRef: (el: HTMLDivElement | null) => void;
  money: (n: number) => string;
  vatRates: number[];
  hot: boolean;
  onPatch: (p: Partial<Line>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onHot: (on: boolean) => void;
  register: (el: HTMLInputElement | null) => void;
}

function LineRow({ line: l, drag, usage, rowRef, money, vatRates, hot, onPatch, onDuplicate, onRemove, onHot, register }: LineRowProps) {
  const reduce = useReducedMotion();
  const amount = netOf(l);
  const rounded = Math.abs(exactOf(l) - amount) > 1e-9;
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "group/line relative flex flex-col gap-1.5 rounded-xl border bg-card p-2 transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:border-ring/50",
        hot && "border-border-strong",
        drag.dragging && "z-10 border-border-strong shadow-lg",
      )}
      data-line={l.id}
      exit={{ opacity: 0, transition: { duration: duration.fast } }}
      initial={reduce ? false : { opacity: 0, y: -4 }}
      layout={reduce || drag.dragging ? false : "position"}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onHot(false)}
      onFocus={() => onHot(true)}
      onPointerEnter={() => onHot(true)}
      onPointerLeave={(e) => !e.currentTarget.contains(document.activeElement) && onHot(false)}
      ref={rowRef}
      style={{ order: drag.order, y: drag.dragging ? drag.y : 0 }}
      transition={reduce ? { duration: 0 } : spring.smooth}
    >
      <div className="grid grid-cols-[1.75rem_minmax(0,1fr)_1.75rem] items-center gap-2 sm:grid-cols-[1.75rem_minmax(0,1fr)_4.5rem_6.5rem_6.5rem_1.75rem]">
        <button
          aria-label={`Line ${drag.order + 1}, ${l.description || "blank"}. Drag or Alt+Arrow keys to move, Delete removes it`}
          className={cn(
            "focus-ring flex size-7 touch-none items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground",
            drag.dragging ? "cursor-grabbing bg-accent text-foreground" : "cursor-grab",
          )}
          data-grip=""
          onKeyDown={drag.onKey}
          onLostPointerCapture={drag.onUp}
          onPointerDown={drag.onDown}
          onPointerMove={drag.onMove}
          onPointerUp={drag.onUp}
          type="button"
        >
          <GripVerticalIcon className="size-3.5" variant="stroke" />
        </button>
        <Input aria-label="Description" onChange={(e) => onPatch({ description: e.target.value })} placeholder="What it's for" ref={register} value={l.description} />
        <div className="col-span-2 col-start-2 grid grid-cols-3 gap-2 sm:contents">
          <NumberCell label="Quantity" min={0} onValue={(quantity) => onPatch({ quantity })} step={l.unit === "hour" ? 0.5 : 1} value={l.quantity} />
          <NumberCell fixed label="Unit price" onValue={(price) => onPatch({ price })} prefix="€" step={1} value={l.price} />
          <output className="flex h-7 items-center justify-end gap-1 font-medium text-sm tabular-nums" title={rounded ? `${exactOf(l).toFixed(4)} before rounding` : undefined}>
            {rounded && <span className="text-muted-foreground text-xs">≈</span>}
            {money(amount)}
          </output>
        </div>
        <Menu>
          <MenuTrigger render={<Button aria-label="Line actions" className="col-start-3 row-start-1 sm:col-auto sm:row-auto" size="icon" variant="ghost" />}>
            <EllipsisIcon className="size-3.5" />
          </MenuTrigger>
          <MenuContent align="end">
            <MenuItem onSelect={onDuplicate}>
              <CopyIcon className="size-3.5" /> Duplicate <span data-slot="menu-shortcut">⌘D</span>
            </MenuItem>
            <MenuItem data-destructive="" onSelect={onRemove}>
              <Trash2Icon className="size-3.5" /> Remove <span data-slot="menu-shortcut">Del</span>
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
      <div className="flex flex-wrap items-center gap-1 pl-9 text-xs">
        <Menu>
          <MenuTrigger render={<Button className="text-muted-foreground" size="xs" variant="ghost" />}>
            VAT {l.vat}% <ChevronDownIcon className="size-3" variant="stroke" />
          </MenuTrigger>
          <MenuContent>
            <MenuRadioGroup onValueChange={(v) => onPatch({ vat: Number(v) })} value={String(l.vat)}>
              {vatRates.map((r) => (
                <MenuRadioItem key={r} value={String(r)}>
                  {r}%
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <Popover>
          <PopoverTrigger render={<Button className={cn(l.discount ? "text-primary" : "text-muted-foreground")} size="xs" variant="ghost" />}>
            <TagIcon className="size-3" />
            {l.discount ? `−${qtyText(l.discount)}%` : "Discount"}
          </PopoverTrigger>
          <PopoverContent align="start" className="flex w-60 flex-col gap-2 p-2">
            <div className="flex gap-1">
              {DISCOUNTS.map((d) => (
                <Button className="flex-1 tabular-nums" key={d} onClick={() => onPatch({ discount: d })} size="xs" variant={l.discount === d ? "secondary" : "ghost"}>
                  {d ? `${d}%` : "None"}
                </Button>
              ))}
            </div>
            <NumberCell label="Discount in percent" max={100} onValue={(discount) => onPatch({ discount })} suffix="%" value={l.discount} />
            {l.discount > 0 && (
              <p className="text-muted-foreground tabular-nums">
                {money(round2(l.quantity * l.price))} less {money(round2(l.quantity * l.price) - amount)}
              </p>
            )}
          </PopoverContent>
        </Popover>
        {usage && (
          <span className="flex min-w-0 items-center gap-1 truncate text-muted-foreground">
            <HistoryIcon className="size-3 shrink-0" /> {usage}
          </span>
        )}
        <span className="ml-auto shrink-0 truncate pr-1 text-muted-foreground">
          {qtyText(l.quantity)} {l.unit}
          {l.quantity === 1 ? "" : "s"}
        </span>
      </div>
    </motion.div>
  );
}

function Option({ icon, label, on, onChange, trailing, children }: { icon: React.ReactNode; label: string; on?: boolean; onChange?: (on: boolean) => void; trailing?: React.ReactNode; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const open = onChange ? Boolean(on) : true;
  return (
    <div className="flex flex-col">
      <div className="flex min-h-11 items-center gap-2.5 px-3 py-2">
        <span className={cn("transition-colors duration-(--duration-fast)", on ? "text-primary" : "text-muted-foreground")}>{icon}</span>
        <span className="mr-auto text-sm">{label}</span>
        {trailing}
        {onChange && <Switch aria-label={label} checked={Boolean(on)} onCheckedChange={(v) => onChange(v === true)} />}
      </div>
      <AnimatePresence initial={false}>
        {open && children && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
          >
            <div className="flex flex-col gap-2 px-3 pt-0.5 pb-3">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Totals({ f, money, regime, credit, className }: { f: Figures; money: (n: number) => string; regime: Regime; credit?: boolean; className?: string }) {
  return (
    <dl className={cn("flex flex-col gap-1.5 text-sm", className)}>
      <Row label="Subtotal" value={money(f.subtotal)} />
      {f.discounts !== 0 && <Row label="Discounts included" muted value={`−${money(f.discounts)}`} />}
      {regime === "domestic" ? (
        f.rates.map((r) => <Row key={r.rate} label={`VAT ${r.rate}% on ${money(r.base)}`} value={money(r.vat)} />)
      ) : (
        <Row label={regime === "reverse" ? "VAT, reverse charged" : "VAT, outside the EU"} value={money(0)} />
      )}
      {f.rounding !== 0 && <Row label="Line rounding" muted value={`${f.rounding > 0 ? "+" : ""}${money(f.rounding)}`} />}
      <div className="mt-1 flex items-baseline justify-between border-t pt-2.5">
        <dt className="font-medium">{credit ? "Total credited" : "Total"}</dt>
        <dd className="font-semibold text-base tabular-nums">{money(f.total)}</dd>
      </div>
    </dl>
  );
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4", muted && "text-muted-foreground text-xs")}>
      <dt className={cn(!muted && "text-muted-foreground")}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

interface PaperProps {
  seller: InvoiceSeller;
  member: InvoiceMember;
  number: string;
  issued: string;
  due: string;
  lines: Line[];
  f: Figures;
  hot: string | null;
  regime: Regime;
  vatNumber?: string;
  credit: { of?: InvoicePast; reason: string; settle: Settle } | null;
  payLink: boolean;
  plan: { amount: number; date: string }[];
  note: string;
  version: number;
  money: (n: number) => string;
}

/** The invoice as the member receives it. Lays itself out by its own width. */
function Paper({ seller, member, number, issued, due, lines, f, hot, regime, vatNumber, credit, payLink, plan, note, version, money }: PaperProps) {
  return (
    <article className="@container flex flex-col gap-6 rounded-xl border bg-card p-6 text-card-foreground text-sm shadow-lg @lg:p-9">
      <header className="flex flex-col gap-4 @lg:flex-row @lg:items-start @lg:justify-between">
        <div className="flex flex-col gap-0.5">
          <span className="font-semibold tracking-tight">{seller.name}</span>
          {seller.address.map((a) => (
            <span className="text-muted-foreground text-xs" key={a}>
              {a}
            </span>
          ))}
          <span className="text-muted-foreground text-xs">VAT {seller.vatNumber}</span>
        </div>
        <div className="flex flex-col gap-0.5 @lg:items-end">
          <span className={cn("font-semibold text-xl tracking-tight", credit && "text-primary")}>{credit ? "Credit note" : "Invoice"}</span>
          <span className="font-mono text-muted-foreground text-xs">
            {number || "—"}
            {version > 1 && ` · version ${version}`}
          </span>
          {version > 1 && <span className="text-muted-foreground text-xs">Replaces the version sent earlier</span>}
          {credit?.of && (
            <span className="text-muted-foreground text-xs">
              Credits <span className="font-mono text-foreground">{credit.of.number}</span> of {longDate(credit.of.issued)}
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-2 gap-4 text-xs @lg:grid-cols-3">
        <div className="col-span-2 flex flex-col gap-0.5 @lg:col-span-1">
          <span className="text-muted-foreground">Billed to</span>
          <span className="font-medium text-sm">{member.name}</span>
          <span>{member.contact}</span>
          {member.address.map((a) => (
            <span key={a}>{a}</span>
          ))}
          <span>{countryName(member.country)}</span>
          {vatNumber && <span className="text-muted-foreground">VAT {vatNumber}</span>}
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground">Issued</span>
          <span className="tabular-nums">{longDate(issued)}</span>
        </div>
        {credit ? (
          <div className="flex flex-col gap-0.5">
            <span className="text-muted-foreground">Reason</span>
            <span>{credit.reason || "—"}</span>
          </div>
        ) : (
          <div className="flex flex-col gap-0.5">
            <span className="text-muted-foreground">Due</span>
            <span className="tabular-nums">{longDate(due)}</span>
          </div>
        )}
      </div>

      <div className="flex flex-col">
        <div className="hidden grid-cols-[minmax(0,1fr)_3.5rem_5.5rem_3rem_6rem] gap-3 border-b pb-2 text-muted-foreground text-xs @lg:grid">
          <span>Description</span>
          <span className="text-right">Qty</span>
          <span className="text-right">Price</span>
          <span className="text-right">VAT</span>
          <span className="text-right">Amount</span>
        </div>
        {lines.length === 0 && <p className="py-6 text-center text-muted-foreground text-xs">No lines</p>}
        {lines.map((l) => (
          <div
            className={cn(
              "-mx-2 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 rounded-md border-b border-dashed px-2 py-2.5 transition-colors duration-(--duration-base) last:border-b-0 @lg:grid-cols-[minmax(0,1fr)_3.5rem_5.5rem_3rem_6rem]",
              hot === l.id && "bg-primary/6",
            )}
            key={l.id}
          >
            <span className="min-w-0">
              <span className="block truncate">{l.description || "Untitled line"}</span>
              {l.discount > 0 && <span className="block text-muted-foreground text-xs">Includes {qtyText(l.discount)}% off</span>}
              <span className="block text-muted-foreground text-xs tabular-nums @lg:hidden">
                {qtyText(l.quantity)} × {money(l.price)}
                {regime === "domestic" && ` · VAT ${l.vat}%`}
              </span>
            </span>
            <span className="hidden text-right tabular-nums @lg:block">{qtyText(l.quantity)}</span>
            <span className="hidden text-right tabular-nums @lg:block">{money(l.price)}</span>
            <span className="hidden text-right text-muted-foreground tabular-nums @lg:block">{regime === "domestic" ? `${l.vat}%` : regime === "reverse" ? "RC" : "—"}</span>
            <span className="text-right tabular-nums">{money(netOf(l))}</span>
          </div>
        ))}
      </div>

      <Totals className="w-full @lg:ml-auto @lg:max-w-72" credit={Boolean(credit)} f={f} money={money} regime={regime} />

      {plan.length > 0 && (
        <div className="flex flex-col gap-1.5 text-xs">
          <span className="text-muted-foreground">Paid in {plan.length} instalments</span>
          {plan.map((x, i) => (
            <div className="flex justify-between border-b border-dashed pb-1.5 tabular-nums last:border-b-0" key={x.date}>
              <span>
                {i + 1}. {longDate(x.date)}
              </span>
              <span>{money(x.amount)}</span>
            </div>
          ))}
        </div>
      )}

      {payLink && f.total > 0 && (
        <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed p-4 @lg:flex-row @lg:justify-between">
          <span className="font-mono text-muted-foreground text-xs">pay.meridian.works/{number}</span>
          <span className={cn(buttonVariants({ size: "lg" }), "pointer-events-none w-full @lg:w-auto")}>Pay {money(plan[0]?.amount ?? f.total)}</span>
        </div>
      )}

      {note.trim() && <p className="whitespace-pre-line text-sm">{note}</p>}

      {REGIME_NOTE[regime] && <p className="rounded-md bg-muted px-3 py-2 text-muted-foreground text-xs">{REGIME_NOTE[regime]}</p>}

      <footer className="flex flex-col gap-1 border-t pt-4 text-muted-foreground text-xs">
        {credit ? (
          <span>{credit.settle === "next" ? "This amount comes off your next invoice." : "This amount is refunded to the account you paid from."}</span>
        ) : (
          <span>
            Pay by transfer to <span className="font-mono text-foreground">{seller.iban}</span>, reference <span className="font-mono text-foreground">{number}</span>
          </span>
        )}
        <span>Questions: {seller.email}</span>
      </footer>
    </article>
  );
}
