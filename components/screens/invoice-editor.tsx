"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Calendar } from "@/components/base/calendar";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  CalendarIcon,
  ChevronDownIcon,
  ChevronsUpDownIcon,
  CopyIcon,
  EllipsisIcon,
  MonitorIcon,
  PlusIcon,
  ReceiptIcon,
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
  className?: string;
}

type Line = Omit<InvoiceLineDraft, "discount"> & { id: string; discount: number; usageId?: string };
type Device = "desktop" | "phone";
type Toast = { id: number; text: string; undo?: () => void };

const TERMS = [
  { days: 0, label: "On receipt" },
  { days: 14, label: "14 days" },
  { days: 30, label: "30 days" },
];
const DISCOUNTS = [0, 5, 10, 15, 25];

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
const exactOf = (l: Line) => l.quantity * l.price * (1 - l.discount / 100);
const netOf = (l: Line) => round2(exactOf(l));
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
};
const longDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const regionNames = new Intl.DisplayNames(["en"], { type: "region" });
const countryName = (code: string) => regionNames.of(code) ?? code;
const qtyText = (n: number) => (Number.isInteger(n) ? String(n) : String(round2(n)));
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest("input, textarea, [contenteditable]"));
const lineOf = (t: EventTarget | null) => (t instanceof HTMLElement ? (t.closest("[data-line]")?.getAttribute("data-line") ?? null) : null);

function figures(lines: Line[]) {
  const subtotal = round2(lines.reduce((n, l) => n + netOf(l), 0));
  const exact = lines.reduce((n, l) => n + exactOf(l), 0);
  const discounts = round2(lines.reduce((n, l) => n + round2(l.quantity * l.price) - netOf(l), 0));
  const byRate = new Map<number, number>();
  for (const l of lines) byRate.set(l.vat, round2((byRate.get(l.vat) ?? 0) + netOf(l)));
  const rates = [...byRate.entries()].toSorted((a, b) => b[0] - a[0]).map(([rate, base]) => ({ base, rate, vat: round2((base * rate) / 100) }));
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
export function InvoiceEditor({ currency, seller, members, memberId, catalog, lines: start, vatRates, sequence, used, today, className }: InvoiceEditorProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const counter = React.useRef(start.length);
  const fields = React.useRef(new Map<string, HTMLInputElement>());
  const [lines, setLines] = React.useState<Line[]>(() => start.map((l, i) => ({ ...l, discount: l.discount ?? 0, id: `l${i + 1}` })));
  const [memberKey, setMemberKey] = React.useState(memberId);
  const [number, setNumber] = React.useState(`${sequence.prefix}${sequence.next}`);
  const [issued, setIssued] = React.useState(today);
  const [dateOpen, setDateOpen] = React.useState(false);
  const [terms, setTerms] = React.useState(14);
  const [device, setDevice] = React.useState<Device>("desktop");
  const [hot, setHot] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);

  const member = members.find((m) => m.id === memberKey) ?? members[0];
  const due = addDays(issued, terms);
  const f = figures(lines);
  const money = React.useCallback(
    (n: number) => new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" }).format(n).replace("-", "−"),
    [currency],
  );

  const expected = `${sequence.prefix}${sequence.next}`;
  const numberIssue = !number.trim()
    ? { text: "Needs a number", tone: "bad" as const }
    : used.includes(number.trim())
      ? { text: `${number.trim()} is already used`, tone: "bad" as const }
      : number.trim() !== expected
        ? { text: `Leaves a gap after ${sequence.prefix}${sequence.next - 1}`, tone: "warn" as const }
        : null;

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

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
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "d" && id) {
      e.preventDefault();
      return duplicate(id);
    }
    if (e.key === "Escape" && typing) return (e.target as HTMLElement).blur();
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      addLine();
    } else if ((e.key === "Delete" || e.key === "Backspace") && id) {
      e.preventDefault();
      remove(id);
    }
  };

  const groups = [...new Set(catalog.map((c) => c.group))];

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={cn("relative grid min-h-0 grid-rows-[minmax(0,3fr)_minmax(0,2fr)] overflow-hidden rounded-2xl border bg-background outline-none lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:grid-rows-1", className)}
      onKeyDown={onKey}
      ref={root}
      tabIndex={-1}
    >
      <section aria-label="Invoice" className="flex min-h-0 min-w-0 flex-col">
        <header className="flex items-center gap-3 border-b px-5 py-3.5">
          <ReceiptIcon className="size-4 text-muted-foreground" />
          <h1 className="mr-auto truncate font-semibold text-base tracking-tight">New invoice</h1>
          <span className="font-mono text-muted-foreground text-xs">{number || "—"}</span>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-5">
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
                <MenuRadioGroup onValueChange={(v) => setMemberKey(String(v))} value={member.id}>
                  {members.map((m) => (
                    <MenuRadioItem key={m.id} value={m.id}>
                      <GradientAvatar name={m.name} size="sm" />
                      <span className="truncate">{m.name}</span>
                      <span className="ml-auto pl-3 text-muted-foreground text-xs">{countryName(m.country)}</span>
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <p className="truncate px-1 text-muted-foreground text-xs">
              {member.address.join(", ")}, {countryName(member.country)}
            </p>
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
            </div>
          </div>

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

            <div className="flex flex-col gap-1.5">
              <AnimatePresence initial={false}>
                {lines.map((l) => (
                  <LineRow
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
                    vatRates={vatRates}
                  />
                ))}
              </AnimatePresence>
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

          {/* Totals */}
          <Totals className="ml-auto w-full max-w-xs" f={f} money={money} />
        </div>

        <footer className="flex items-center gap-3 border-t bg-card/40 px-5 py-3">
          <div className="mr-auto flex flex-col">
            <span className="text-muted-foreground text-xs">Total due {longDate(due)}</span>
            <span className="font-semibold text-lg tabular-nums tracking-tight">{money(f.total)}</span>
          </div>
        </footer>
      </section>

      <aside aria-label="What the member receives" className="flex min-h-0 flex-col border-t bg-sunken lg:border-t-0 lg:border-l">
        <div className="flex items-center gap-2 border-b px-5 py-2.5">
          <span className="mr-auto truncate text-muted-foreground text-xs">To {member.email}</span>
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
          <ContentSwap className={cn("mx-auto", device === "phone" ? "w-[22rem] max-w-full" : "w-full max-w-[40rem]")} id={device}>
            <Paper due={due} f={f} hot={hot} issued={issued} lines={lines} member={member} money={money} number={number} seller={seller} />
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
                className="font-medium text-primary hover:underline"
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
            <button aria-label="Dismiss" className="text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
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

interface LineRowProps {
  line: Line;
  money: (n: number) => string;
  vatRates: number[];
  hot: boolean;
  onPatch: (p: Partial<Line>) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  onHot: (on: boolean) => void;
  register: (el: HTMLInputElement | null) => void;
}

function LineRow({ line: l, money, vatRates, hot, onPatch, onDuplicate, onRemove, onHot, register }: LineRowProps) {
  const reduce = useReducedMotion();
  const amount = netOf(l);
  const rounded = Math.abs(exactOf(l) - amount) > 1e-9;
  return (
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "group/line flex flex-col gap-1.5 rounded-xl border bg-card p-2 transition-[border-color,box-shadow] duration-(--duration-fast) focus-within:border-ring/50",
        hot && "border-border-strong",
      )}
      data-line={l.id}
      exit={{ opacity: 0, transition: { duration: duration.fast } }}
      initial={reduce ? false : { opacity: 0, y: -4 }}
      layout={reduce ? false : "position"}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && onHot(false)}
      onFocus={() => onHot(true)}
      onPointerEnter={() => onHot(true)}
      onPointerLeave={(e) => !e.currentTarget.contains(document.activeElement) && onHot(false)}
      transition={reduce ? { duration: 0 } : spring.smooth}
    >
      <div className="grid grid-cols-[1.75rem_minmax(0,1fr)_1.75rem] items-center gap-2 sm:grid-cols-[1.75rem_minmax(0,1fr)_4.5rem_6.5rem_6.5rem_1.75rem]">
        <button
          aria-label={`Line ${l.description || "blank"}. Delete removes it`}
          className="focus-ring flex size-7 items-center justify-center rounded-md text-muted-foreground/60 transition-colors hover:bg-accent hover:text-foreground"
          data-grip=""
          type="button"
        >
          <span aria-hidden className="size-1.5 rounded-full bg-current" />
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
          <MenuTrigger render={<Button aria-label="Line actions" className="row-start-1 sm:row-auto" size="icon" variant="ghost" />}>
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
        <span className="ml-auto truncate pr-1 text-muted-foreground">
          {qtyText(l.quantity)} {l.unit}
          {l.quantity === 1 ? "" : "s"}
        </span>
      </div>
    </motion.div>
  );
}

function Totals({ f, money, className }: { f: Figures; money: (n: number) => string; className?: string }) {
  return (
    <dl className={cn("flex flex-col gap-1.5 text-sm", className)}>
      <Row label="Subtotal" value={money(f.subtotal)} />
      {f.discounts > 0 && <Row label="Discounts included" muted value={`−${money(f.discounts)}`} />}
      {f.rates.map((r) => (
        <Row key={r.rate} label={`VAT ${r.rate}% on ${money(r.base)}`} value={money(r.vat)} />
      ))}
      {f.rounding !== 0 && <Row label="Line rounding" muted value={`${f.rounding > 0 ? "+" : ""}${money(f.rounding)}`} />}
      <div className="mt-1 flex items-baseline justify-between border-t pt-2.5">
        <dt className="font-medium">Total</dt>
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
  money: (n: number) => string;
}

/** The invoice as the member receives it. Lays itself out by its own width. */
function Paper({ seller, member, number, issued, due, lines, f, hot, money }: PaperProps) {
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
          <span className="font-semibold text-xl tracking-tight">Invoice</span>
          <span className="font-mono text-muted-foreground text-xs">{number || "—"}</span>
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
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground">Issued</span>
          <span className="tabular-nums">{longDate(issued)}</span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-muted-foreground">Due</span>
          <span className="tabular-nums">{longDate(due)}</span>
        </div>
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
                {qtyText(l.quantity)} × {money(l.price)} · VAT {l.vat}%
              </span>
            </span>
            <span className="hidden text-right tabular-nums @lg:block">{qtyText(l.quantity)}</span>
            <span className="hidden text-right tabular-nums @lg:block">{money(l.price)}</span>
            <span className="hidden text-right text-muted-foreground tabular-nums @lg:block">{l.vat}%</span>
            <span className="text-right tabular-nums">{money(netOf(l))}</span>
          </div>
        ))}
      </div>

      <Totals className="w-full @lg:ml-auto @lg:max-w-72" f={f} money={money} />

      <footer className="flex flex-col gap-1 border-t pt-4 text-muted-foreground text-xs">
        <span>
          Pay by transfer to <span className="font-mono text-foreground">{seller.iban}</span>, reference <span className="font-mono text-foreground">{number}</span>
        </span>
        <span>Questions: {seller.email}</span>
      </footer>
    </article>
  );
}
