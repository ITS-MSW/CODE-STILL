"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Calendar } from "@/components/base/calendar";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { ArchiveIcon, ArrowRightIcon, CalendarClockIcon, CalendarIcon, CopyIcon, EllipsisIcon, PlusIcon, RotateCcwIcon, Trash2Icon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Slider } from "@/components/base/slider";
import { Switch } from "@/components/base/switch";
import { StatusDot, StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewBulkAction, type DataViewColumn, DataViewHighlight, type DataViewState } from "@/components/blocks/data-view";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Memberships, extras on top of one, rooms by the hour or day, and things charged once. */
export type PriceListKind = "plan" | "addon" | "room" | "oneoff";

/** What one price buys. */
export type PriceListUnit = "seat-month" | "month" | "hour" | "day" | "item";

/** How often it is charged. Usage is billed for what was booked. */
export type PriceListCycle = "monthly" | "yearly" | "once" | "usage";

/** A cheaper price from a quantity up, for every unit (volume pricing). */
export interface PriceListTier {
  from: number;
  price: number;
}

/** A price that takes over on a day, and why. */
export interface PriceListChange {
  price: number;
  /** YYYY-MM-DD. */
  effective: string;
  note?: string;
}

export interface PriceListProduct {
  id: string;
  name: string;
  kind: PriceListKind;
  unit: PriceListUnit;
  /** For one unit, before VAT, from the first unit. */
  price: number;
  /** For rooms: a whole day's price, which caps the hourly total. */
  dayRate?: number;
  cycle: PriceListCycle;
  /** Percent. */
  vat: number;
  archived?: boolean;
  /** Where it is sold. */
  locations: string[];
  /** A location's own first-unit price. Tiers move by the same share. */
  overrides?: Record<string, number>;
  /** Cheaper steps after the first, by quantity. */
  tiers?: PriceListTier[];
  /** Active contracts that bill it. */
  contracts: number;
  /** Units in use: seats, months, hours or items in the last cycle. */
  sold: number;
  scheduled?: PriceListChange;
}

export interface PriceListProps {
  products: readonly PriceListProduct[];
  /** Every location, in order. */
  locations: readonly string[];
  /** ISO 4217 code for every price, like EUR. */
  currency: string;
  /** YYYY-MM-DD: scheduled changes must start after it. */
  today: string;
  /** View state to restore, like last session's filters. */
  initialState?: Partial<DataViewState>;
  /** Filters, sort, grouping, columns, density or layout changed. */
  onStateChange?: (state: DataViewState) => void;
  /** The product open in the side panel at first. */
  initialProductId?: string | null;
  /** The side panel opened on a product ("new" for a new one) or closed (null). */
  onOpenChange?: (id: string | null) => void;
  /** A new product was saved. Its id is made here; contracts and use start at 0. */
  onCreate?: (product: PriceListProduct) => void;
  /** A product's changes were saved: the whole product as it now stands. */
  onUpdate?: (product: PriceListProduct) => void;
  /** A new price was scheduled for a product, or a scheduled one changed. Null when it was cancelled. */
  onSchedulePrice?: (id: string, change: PriceListChange | null) => void;
  /** Products were archived: no longer sold, contracts that bill them carry on. */
  onArchive?: (ids: string[]) => void;
  /** Archived products were put back on sale, or an archive was undone. */
  onRestore?: (ids: string[]) => void;
  /** A copy was made of a product, with a new id, no contracts and nothing scheduled. */
  onDuplicate?: (id: string, copy: PriceListProduct) => void;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Values                                                              */
/* ------------------------------------------------------------------ */

export const PRICE_LIST_KINDS: Record<PriceListKind, { label: string; plural: string; tone: StatusTone }> = {
  addon: { label: "Add-on", plural: "Add-ons", tone: "blue" },
  oneoff: { label: "One-off", plural: "One-offs", tone: "amber" },
  plan: { label: "Plan", plural: "Plans", tone: "violet" },
  room: { label: "Room", plural: "Rooms", tone: "teal" },
};
const KIND_ORDER: PriceListKind[] = ["plan", "addon", "room", "oneoff"];
const KIND_PLURALS = KIND_ORDER.map((k) => PRICE_LIST_KINDS[k].plural);
const KIND_BY_PLURAL = new Map(KIND_ORDER.map((k) => [PRICE_LIST_KINDS[k].plural, k]));

export const PRICE_LIST_UNITS: Record<PriceListUnit, { label: string; short: string; one: string; other: string }> = {
  day: { label: "Per day", one: "day", other: "days", short: "day" },
  hour: { label: "Per hour", one: "hour", other: "hours", short: "h" },
  item: { label: "Each", one: "item", other: "items", short: "each" },
  month: { label: "Per month", one: "month", other: "months", short: "mo" },
  "seat-month": { label: "Per seat a month", one: "seat", other: "seats", short: "seat · mo" },
};

export const PRICE_LIST_CYCLES: Record<PriceListCycle, string> = { monthly: "Monthly", once: "Once", usage: "Per use", yearly: "Yearly" };
const CYCLE_ORDER: PriceListCycle[] = ["monthly", "yearly", "usage", "once"];

const STATUS: Record<"Active" | "Price change" | "Archived", StatusTone> = { Active: "green", Archived: "gray", "Price change": "amber" };
const statusOf = (p: PriceListProduct) => (p.archived ? "Archived" : p.scheduled ? "Price change" : "Active");

const round = (n: number) => Math.round(n * 100) / 100;
const plural = (n: number, one: string, other: string) => `${n.toLocaleString("en")} ${n === 1 ? one : other}`;
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const dayText = (d: string) => shortDate.format(new Date(`${d}T00:00:00Z`));

/**
 * What one unit costs for a quantity at a location: down the tier the
 * quantity reaches, moved by the location's own price. Give `base` to
 * price against a new first price (a scheduled change): tiers and own
 * prices move by the same share.
 */
export function priceListUnitPrice(p: Pick<PriceListProduct, "price" | "tiers" | "overrides">, quantity: number, location?: string, base = p.price): { price: number; tier: number } {
  const own = location ? p.overrides?.[location] : undefined;
  const ladder = [{ from: 1, price: p.price }, ...(p.tiers ?? []).toSorted((a, b) => a.from - b.from)];
  let tier = 0;
  ladder.forEach((t, i) => {
    if (quantity >= t.from) tier = i;
  });
  if (p.price <= 0) return { price: round(tier === 0 ? (own ?? base) : ladder[tier].price), tier };
  const share = ((own ?? p.price) / p.price) * (base / p.price);
  return { price: round(ladder[tier].price * share), tier };
}

/** The units and cycles each kind can take, the first being where a new one starts. */
const UNITS_FOR: Record<PriceListKind, PriceListUnit[]> = { addon: ["month", "item"], oneoff: ["item"], plan: ["seat-month", "month", "item"], room: ["hour", "day"] };
const CYCLES_FOR: Record<PriceListKind, PriceListCycle[]> = { addon: ["monthly", "yearly"], oneoff: ["once"], plan: ["monthly", "yearly"], room: ["usage"] };
const VAT_RATES = [0, 9, 21];
/** Volume pricing fits units counted in more than ones. */
const tiered = (p: Pick<PriceListProduct, "unit" | "kind">) => p.kind !== "room" && (p.unit === "seat-month" || p.unit === "item");
const NEW = "new";

/** What is wrong with a draft, by field; tiers by their place in the list. */
function problemsOf(d: PriceListProduct) {
  const tiers: Record<number, string> = {};
  const list = d.tiers ?? [];
  list.forEach((t, i) => {
    const prev = i === 0 ? { from: 1, price: d.price } : list[i - 1];
    if (t.from <= prev.from) tiers[i] = `From ${prev.from + 1} up`;
    else if (t.price >= prev.price) tiers[i] = "Lower than the step before";
  });
  return { locations: d.locations.length === 0, name: d.name.trim() === "", tiers };
}

/** What a product brings in a month at list price, from what is in use. */
const monthly = (p: PriceListProduct) => (p.archived ? 0 : p.cycle === "monthly" ? p.price * p.sold : p.cycle === "yearly" ? (p.price * p.sold) / 12 : 0);

/* ------------------------------------------------------------------ */
/* PriceList                                                           */
/* ------------------------------------------------------------------ */

/**
 * Plans, add-ons, rooms and one-off charges with their prices: what each
 * costs, how it bills, where it is sold and how many contracts use it.
 * Data comes in as props; every change goes out through callbacks.
 */
export function PriceList({ products, locations, currency, today, initialState, onStateChange, initialProductId = null, onOpenChange, onCreate, onUpdate, onSchedulePrice, onArchive, onRestore, onDuplicate, className }: PriceListProps) {
  const [list, setList] = React.useState<readonly PriceListProduct[]>(products);
  const [seen, setSeen] = React.useState(products);
  if (seen !== products) {
    setSeen(products);
    setList(products);
  }
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const money = React.useMemo(() => {
    const whole = new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: 0, style: "currency" });
    const cents = new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" });
    return (n: number) => (Number.isInteger(n) ? whole : cents).format(n);
  }, [currency]);

  const [openId, setOpenId] = React.useState<string | null>(initialProductId);
  const opened = openId === NEW ? null : list.find((p) => p.id === openId);
  /* The panel says when its draft has changes; leaving it then asks first, and goes where it was asked to after a discard. */
  const [dirty, setDirty] = React.useState(false);
  const [leaving, setLeaving] = React.useState<{ to: string | null } | null>(null);
  const open = (id: string | null) => {
    setLeaving(null);
    if (id === openId) return;
    setDirty(false);
    setOpenId(id);
    onOpenChange?.(id);
    if (id === null) requestAnimationFrame(() => root.current?.querySelector<HTMLElement>("[data-slot=data-view]")?.focus({ preventScroll: true }));
  };
  const request = (id: string | null) => {
    if (openId !== null && dirty && id !== openId) setLeaving({ to: id });
    else open(id);
  };

  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  const [picking, setPicking] = React.useState(false);

  const save = (p: PriceListProduct) => {
    if (openId === NEW) {
      const made = { ...p, contracts: 0, id: `prod-${Math.random().toString(36).slice(2, 8)}`, sold: 0 };
      setList((all) => [...all, made]);
      onCreate?.(made);
      say(`${made.name} added`);
    } else {
      const live = list.find((x) => x.id === p.id);
      const next = { ...p, archived: live?.archived, scheduled: live?.scheduled };
      setList((all) => all.map((x) => (x.id === p.id ? next : x)));
      onUpdate?.(next);
      say(`${p.name} saved`);
    }
    open(null);
  };

  /* Scheduling, archiving and copying act at once on the list, apart from the draft, and each can be undone. */
  const patch = (ids: string[], fn: (p: PriceListProduct) => PriceListProduct) => setList((all) => all.map((x) => (ids.includes(x.id) ? fn(x) : x)));
  const schedule = (p: PriceListProduct, change: PriceListChange | null) => {
    const before = p.scheduled ?? null;
    patch([p.id], (x) => ({ ...x, scheduled: change ?? undefined }));
    onSchedulePrice?.(p.id, change);
    say(change ? `${p.name}: ${money(change.price)} from ${dayText(change.effective)}` : `${p.name}: change cancelled`, () => {
      patch([p.id], (x) => ({ ...x, scheduled: before ?? undefined }));
      onSchedulePrice?.(p.id, before);
    });
  };
  /** Archives or restores, and hands back how to take it back. */
  const shelve = (ids: string[], archived: boolean) => {
    const moved = list.filter((x) => ids.includes(x.id) && Boolean(x.archived) !== archived).map((x) => x.id);
    if (!moved.length) return undefined;
    patch(moved, (x) => ({ ...x, archived: archived || undefined }));
    (archived ? onArchive : onRestore)?.(moved);
    return () => {
      patch(moved, (x) => ({ ...x, archived: !archived || undefined }));
      (archived ? onRestore : onArchive)?.(moved);
    };
  };
  const shelveOne = (p: PriceListProduct) => {
    const undo = shelve([p.id], !p.archived);
    say(`${p.name} ${p.archived ? "back on sale" : "archived"}`, undo);
  };
  const duplicate = (p: PriceListProduct) => {
    const copy: PriceListProduct = { ...p, archived: undefined, contracts: 0, id: `prod-${Math.random().toString(36).slice(2, 8)}`, name: `${p.name} copy`, scheduled: undefined, sold: 0 };
    setList((all) => all.flatMap((x) => (x.id === p.id ? [x, copy] : [x])));
    onDuplicate?.(p.id, copy);
    setDirty(false);
    setOpenId(copy.id);
    onOpenChange?.(copy.id);
    say(`${copy.name} made`, () => {
      setList((all) => all.filter((x) => x.id !== copy.id));
      open(null);
    });
  };
  const bulk: DataViewBulkAction[] = [
    { icon: <ArchiveIcon className="size-3.5" />, id: "archive", label: "Archive", run: (ids) => shelve(ids, true), tone: "destructive" },
    { icon: <RotateCcwIcon className="size-3.5" />, id: "restore", label: "Restore", run: (ids) => shelve(ids, false) },
  ];

  const columns = React.useMemo<DataViewColumn<PriceListProduct>[]>(
    () => [
      {
        id: "name",
        label: "Product",
        render: (p, { query }) => (
          <span className={cn("flex min-w-0 items-center gap-2", p.archived && "text-muted-foreground")}>
            <StatusDot tone={PRICE_LIST_KINDS[p.kind].tone} />
            <span className="truncate" title={p.name}>
              <DataViewHighlight query={query} text={p.name} />
            </span>
          </span>
        ),
        value: (p) => p.name,
        width: 220,
      },
      {
        filter: "select",
        group: true,
        id: "kind",
        label: "Kind",
        options: KIND_PLURALS,
        render: (p) => <span className="text-muted-foreground">{PRICE_LIST_KINDS[p.kind].label}</span>,
        renderValue: (v) => (
          <span className="flex items-center gap-1.5">
            <StatusDot tone={PRICE_LIST_KINDS[KIND_BY_PLURAL.get(v) ?? "plan"].tone} />
            {v}
          </span>
        ),
        search: false,
        value: (p) => PRICE_LIST_KINDS[p.kind].plural,
      },
      {
        csv: (p) => p.price,
        filter: "range",
        format: (v) => money(Number(v)),
        id: "price",
        label: "Price",
        render: (p) => (
          <span className="inline-flex items-baseline gap-1 tabular-nums">
            <span className={cn(p.archived && "text-muted-foreground")}>{money(p.price)}</span>
            <span className="text-muted-foreground text-xs">/ {PRICE_LIST_UNITS[p.unit].short}</span>
            {p.dayRate !== undefined && <span className="text-muted-foreground text-xs">· {money(p.dayRate)} / day</span>}
            {p.scheduled && (
              <span className="ml-1 text-warning-foreground text-xs" title={`From ${dayText(p.scheduled.effective)}`}>
                → {money(p.scheduled.price)}
              </span>
            )}
          </span>
        ),
        type: "number",
        value: (p) => p.price,
        width: 150,
      },
      {
        filter: "select",
        group: true,
        id: "cycle",
        label: "Billing",
        options: CYCLE_ORDER.map((c) => PRICE_LIST_CYCLES[c]),
        render: (p) => (
          <span className="text-muted-foreground">
            {PRICE_LIST_CYCLES[p.cycle]}
            {(p.tiers?.length ?? 0) > 0 && <span className="text-xs"> · {(p.tiers?.length ?? 0) + 1} tiers</span>}
          </span>
        ),
        search: false,
        value: (p) => PRICE_LIST_CYCLES[p.cycle],
      },
      {
        filter: "select",
        id: "locations",
        label: "Sold at",
        options: locations,
        render: (p) => {
          const all = locations.every((l) => p.locations.includes(l));
          const own = Object.keys(p.overrides ?? {}).filter((l) => p.locations.includes(l)).length;
          return (
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="max-w-48 truncate" title={p.locations.join(", ")}>
                {all ? "Everywhere" : p.locations.length ? p.locations.join(", ") : "Nowhere"}
              </span>
              {own > 0 && <span className="shrink-0 rounded-sm bg-muted px-1 text-2xs text-muted-foreground">{plural(own, "own price", "own prices")}</span>}
            </span>
          );
        },
        search: false,
        value: (p) => p.locations,
      },
      { filter: "select", format: (v) => `${v}%`, id: "vat", label: "VAT", search: false, type: "number", value: (p) => p.vat },
      {
        filter: "range",
        id: "contracts",
        label: "Contracts",
        render: (p) => (p.contracts ? <span className="tabular-nums">{p.contracts.toLocaleString("en")}</span> : <span className="text-muted-foreground">—</span>),
        type: "number",
        value: (p) => p.contracts,
      },
      {
        csv: (p) => p.sold,
        filter: "range",
        id: "sold",
        label: "In use",
        render: (p) => <span className="text-muted-foreground tabular-nums">{plural(p.sold, PRICE_LIST_UNITS[p.unit].one, PRICE_LIST_UNITS[p.unit].other)}</span>,
        type: "number",
        value: (p) => p.sold,
      },
      {
        filter: "select",
        group: true,
        id: "status",
        label: "Status",
        options: Object.keys(STATUS),
        render: (p) => (
          <StatusPill title={p.scheduled ? `${money(p.scheduled.price)} from ${dayText(p.scheduled.effective)}` : undefined} tone={STATUS[statusOf(p)]}>
            {p.scheduled && !p.archived ? dayText(p.scheduled.effective) : statusOf(p)}
          </StatusPill>
        ),
        renderValue: (v) => <StatusPill tone={STATUS[v as keyof typeof STATUS]}>{v}</StatusPill>,
        search: false,
        value: statusOf,
      },
    ],
    [money, locations],
  );

  /* Figures over the list: what is live, what it brings in a month, what is about to change. */
  const live = list.filter((p) => !p.archived);
  const changes = live.filter((p) => p.scheduled).toSorted((a, b) => (a.scheduled?.effective ?? "").localeCompare(b.scheduled?.effective ?? ""));
  const figures: { label: string; value: string; tone?: "warn" }[] = [
    { label: "Live products", value: String(live.length) },
    { label: "A month at list price", value: money(Math.round(live.reduce((n, p) => n + monthly(p), 0))) },
    { label: "Price changes", tone: changes.length ? "warn" : undefined, value: changes.length ? `${changes.length} · next ${dayText(changes[0].scheduled?.effective ?? today)}` : "None" },
    { label: "Archived", value: String(list.length - live.length) },
  ];

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const t = e.target instanceof HTMLElement ? e.target : null;
    if (!t || t.closest("input, textarea, [contenteditable], [role=dialog], [role=menu]") || e.defaultPrevented) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && toast?.undo) {
      e.preventDefault();
      toast.undo();
      setToast(null);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey || t.closest("[data-editor]")) return;
    if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      request(NEW);
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <header className="flex flex-col gap-4 border-b p-5">
        <div className="flex items-center gap-3">
          <h1 className="mr-auto text-balance font-semibold text-lg tracking-tight">Price list</h1>
          <Button onClick={() => request(NEW)} size="sm">
            <PlusIcon className="size-3.5" />
            New product
            <Kbd className="bg-primary-foreground/15 text-primary-foreground max-sm:hidden">N</Kbd>
          </Button>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {figures.map((f) => (
            <div className="flex min-w-0 flex-col" key={f.label}>
              <dt className="truncate text-muted-foreground text-xs">{f.label}</dt>
              <dd className={cn("font-semibold text-xl [overflow-wrap:anywhere] tabular-nums tracking-tight", f.tone === "warn" && "text-warning-foreground")}>{f.value}</dd>
            </div>
          ))}
        </dl>
      </header>

      <DataView
        bulkActions={bulk}
        className="min-h-0 flex-1 rounded-none border-0"
        columns={columns}
        defaultGroup="kind"
        exportName="price-list"
        getId={getId}
        initialState={initialState}
        layouts={LAYOUTS}
        list={LIST}
        noun={NOUN}
        onOpen={(p) => request(p.id)}
        onSelectionChange={(ids) => setPicking(ids.length > 0)}
        onStateChange={onStateChange}
        quickFilter="kind"
        rows={list}
        summary={(rows) => `${money(Math.round(rows.reduce((n, p) => n + monthly(p), 0)))} a month`}
      />

      <AnimatePresence>
        {openId !== null && (openId === NEW || opened) && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label={opened ? opened.name : "New product"}
            className="absolute inset-y-2 right-2 z-30 flex w-[27rem] flex-col overflow-hidden rounded-xl border bg-popover shadow-lg max-sm:left-2 max-sm:w-auto"
            data-editor=""
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 16 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
            key={openId}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <Editor
              asking={leaving !== null}
              currency={currency}
              locations={locations}
              money={money}
              onDirty={setDirty}
              onDiscard={() => open(leaving ? leaving.to : null)}
              onKeep={() => setLeaving(null)}
              onLeave={() => request(null)}
              onDuplicate={duplicate}
              onSave={save}
              onSchedule={schedule}
              onShelve={shelveOne}
              start={opened ?? blank(locations)}
              today={today}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={cn("absolute left-3 z-40 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md", picking ? "bottom-28" : "bottom-12")}
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="max-w-72 truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="focus-ring flex shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                type="button"
              >
                Undo <Kbd className="max-sm:hidden">⌘Z</Kbd>
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring shrink-0 rounded text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const blank = (locations: readonly string[]): PriceListProduct => ({ contracts: 0, cycle: "monthly", id: "", kind: "plan", locations: [...locations], name: "", price: 0, sold: 0, unit: "seat-month", vat: 21 });

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

type EditorTab = "details" | "pricing" | "schedule" | "preview";

interface EditorProps {
  start: PriceListProduct;
  locations: readonly string[];
  currency: string;
  money: (n: number) => string;
  onSave: (p: PriceListProduct) => void;
  /** Close, asking first when there are changes. */
  onLeave: () => void;
  onDirty: (dirty: boolean) => void;
  /** Whether "Discard changes?" shows. */
  asking: boolean;
  onKeep: () => void;
  onDiscard: () => void;
  today: string;
  onSchedule: (p: PriceListProduct, change: PriceListChange | null) => void;
  onShelve: (p: PriceListProduct) => void;
  onDuplicate: (p: PriceListProduct) => void;
}

/** One product's details and prices, kept as a draft until saved. Leaving with changes asks first. */
function Editor({ start, locations, currency, money, onSave, onLeave, onDirty, asking, onKeep, onDiscard, today, onSchedule, onShelve, onDuplicate }: EditorProps) {
  const isNew = start.id === "";
  const [draft, setDraft] = React.useState(start);
  const [tab, setTab] = React.useState<EditorTab>("details");
  /* Scheduling and archiving save on their own, so they don't count as changes to the draft. */
  const dirty = JSON.stringify({ ...draft, archived: undefined, scheduled: undefined }) !== JSON.stringify({ ...start, archived: undefined, scheduled: undefined });
  React.useEffect(() => onDirty(dirty), [dirty, onDirty]);
  const problems = problemsOf(draft);
  const valid = !problems.name && !problems.locations && Object.keys(problems.tiers).length === 0;
  const set = (patch: Partial<PriceListProduct>) => {
    setDraft((d) => ({ ...d, ...patch }));
    if (asking) onKeep();
  };
  const save = () => {
    if (!valid) {
      setTab(problems.name || problems.locations ? "details" : "pricing");
      return;
    }
    if (!dirty) return onDiscard();
    const overrides = Object.fromEntries(Object.entries(draft.overrides ?? {}).filter(([l]) => draft.locations.includes(l)));
    const tiers = draft.tiers?.toSorted((a, b) => a.from - b.from);
    onSave({ ...draft, name: draft.name.trim(), overrides: Object.keys(overrides).length ? overrides : undefined, tiers: tiers?.length ? tiers : undefined });
  };
  const close = onLeave;
  /** Focus lands in the panel so its keys work: on the name for a new product. */
  const land = React.useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const first = el.querySelector<HTMLElement>("[data-first]");
    (first ?? el).focus({ preventScroll: true });
  }, []);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.stopPropagation();
      if (asking) onKeep();
      else close();
    } else if (e.altKey && /^Digit[1-4]$/.test(e.code)) {
      const tabs: EditorTab[] = isNew ? ["details", "pricing", "preview"] : ["details", "pricing", "schedule", "preview"];
      const next = tabs[Number(e.code.slice(5)) - 1];
      if (next) {
        e.preventDefault();
        setTab(next);
      }
    } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      e.stopPropagation();
      save();
    }
  };

  const kind = (k: PriceListKind) => {
    const units = UNITS_FOR[k];
    const cycles = CYCLES_FOR[k];
    const unit = units.includes(draft.unit) ? draft.unit : units[0];
    set({ cycle: cycles.includes(draft.cycle) ? draft.cycle : cycles[0], dayRate: k === "room" ? draft.dayRate : undefined, kind: k, tiers: tiered({ kind: k, unit }) ? draft.tiers : undefined, unit });
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape and ⌘↵ for the panel
    <div className="flex min-h-0 flex-1 flex-col outline-none" onKeyDown={onKey} ref={land} tabIndex={-1}>
      <div className="flex items-center gap-2 border-b px-4 py-2.5">
        <StatusDot tone={PRICE_LIST_KINDS[draft.kind].tone} />
        <h2 className="min-w-0 flex-1 truncate font-semibold text-sm">{draft.name.trim() || (isNew ? "New product" : start.name)}</h2>
        {start.archived && <StatusPill tone="gray">Archived</StatusPill>}
        {!isNew && (
          <Menu>
            <MenuTrigger render={<Button aria-label={`More for ${start.name}`} size="icon-xs" variant="ghost" />}>
              <EllipsisIcon className="size-3.5" />
            </MenuTrigger>
            <MenuContent align="end" className="w-44">
              <MenuItem disabled={dirty} onSelect={() => onDuplicate(start)}>
                <CopyIcon />
                Duplicate
              </MenuItem>
              <MenuSeparator />
              {start.archived ? (
                <MenuItem onSelect={() => onShelve(start)}>
                  <RotateCcwIcon />
                  Restore
                </MenuItem>
              ) : (
                <MenuItem destructive onSelect={() => onShelve(start)}>
                  <ArchiveIcon />
                  Archive
                </MenuItem>
              )}
            </MenuContent>
          </Menu>
        )}
        <Button aria-label="Close" onClick={close} size="icon-xs" variant="ghost">
          <XIcon className="size-3.5" variant="stroke" />
        </Button>
      </div>
      <div className="border-b px-4 py-2">
        <SegmentedControl aria-label="Section" onValueChange={(v) => v && setTab(v as EditorTab)} value={tab}>
          <SegmentedControlItem size="sm" value="details">
            Details
            {(problems.name || problems.locations) && <StatusDot tone="red" />}
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="pricing">
            Pricing
            {Object.keys(problems.tiers).length > 0 && <StatusDot tone="red" />}
          </SegmentedControlItem>
          {!isNew && (
            <SegmentedControlItem size="sm" value="schedule">
              Schedule
              {start.scheduled && <StatusDot tone="amber" />}
            </SegmentedControlItem>
          )}
          <SegmentedControlItem size="sm" value="preview">
            Preview
          </SegmentedControlItem>
        </SegmentedControl>
      </div>

      <ContentSwap className="min-h-0 flex-1 overflow-y-auto" id={tab}>
        {tab === "details" ? (
          <Details draft={draft} isNew={isNew} kind={kind} locations={locations} problems={problems} set={set} />
        ) : tab === "pricing" ? (
          <Pricing currency={currency} draft={draft} money={money} problems={problems} set={set} />
        ) : tab === "schedule" && !isNew ? (
          <Schedule currency={currency} money={money} onSchedule={(c) => onSchedule(start, c)} product={start} today={today} />
        ) : (
          <Preview draft={{ ...draft, scheduled: start.scheduled }} money={money} />
        )}
      </ContentSwap>

      <div className="flex items-center gap-2 border-t px-4 py-2.5">
        <ContentSwap className="flex min-w-0 flex-1 items-center gap-2" id={asking ? "ask" : "edit"}>
          {asking ? (
            <>
              <span className="mr-auto truncate text-sm">Discard changes?</span>
              <Button onClick={onKeep} size="sm" variant="ghost">
                Keep editing
              </Button>
              <Button onClick={onDiscard} size="sm" variant="destructive-outline">
                Discard
              </Button>
            </>
          ) : (
            <>
              <span className="mr-auto flex items-center gap-1.5 text-muted-foreground text-xs">{dirty && <StatusDot tone="amber" />}{dirty ? "Unsaved" : ""}</span>
              <Button onClick={close} size="sm" variant="ghost">
                Cancel
              </Button>
              <Button disabled={!dirty && !isNew} onClick={save} size="sm">
                {isNew ? "Add product" : "Save"}
                <Kbd className="bg-primary-foreground/15 text-primary-foreground max-sm:hidden">⌘↵</Kbd>
              </Button>
            </>
          )}
        </ContentSwap>
      </div>
    </div>
  );
}

type Problems = ReturnType<typeof problemsOf>;
type SetDraft = (patch: Partial<PriceListProduct>) => void;

function Details({ draft, isNew, kind, locations, problems, set }: { draft: PriceListProduct; isNew: boolean; kind: (k: PriceListKind) => void; locations: readonly string[]; problems: Problems; set: SetDraft }) {
  const units = UNITS_FOR[draft.kind];
  const cycles = CYCLES_FOR[draft.kind];
  return (
    <div className="flex flex-col gap-5 p-4">
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input aria-invalid={problems.name && draft.name !== "" ? true : undefined} data-first={isNew ? "" : undefined} onChange={(e) => set({ name: e.target.value })} placeholder="Dedicated desk" value={draft.name} />
      </Field>
      <Row label="Kind">
        <SegmentedControl aria-label="Kind" onValueChange={(v) => v && kind(v as PriceListKind)} value={draft.kind}>
          {KIND_ORDER.map((k) => (
            <SegmentedControlItem key={k} size="sm" value={k}>
              {PRICE_LIST_KINDS[k].label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Row>
      {units.length > 1 && (
        <Row label="Priced">
          <SegmentedControl aria-label="Priced" onValueChange={(v) => v && set({ tiers: tiered({ kind: draft.kind, unit: v as PriceListUnit }) ? draft.tiers : undefined, unit: v as PriceListUnit })} value={draft.unit}>
            {units.map((u) => (
              <SegmentedControlItem key={u} size="sm" value={u}>
                {PRICE_LIST_UNITS[u].label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Row>
      )}
      {cycles.length > 1 && (
        <Row label="Billing">
          <SegmentedControl aria-label="Billing" onValueChange={(v) => v && set({ cycle: v as PriceListCycle })} value={draft.cycle}>
            {cycles.map((c) => (
              <SegmentedControlItem key={c} size="sm" value={c}>
                {PRICE_LIST_CYCLES[c]}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </Row>
      )}
      <Row label="VAT">
        <SegmentedControl aria-label="VAT" onValueChange={(v) => v && set({ vat: Number(v) })} value={String(draft.vat)}>
          {[...new Set([...VAT_RATES, draft.vat])].toSorted((a, b) => a - b).map((r) => (
            <SegmentedControlItem key={r} size="sm" value={String(r)}>
              {r}%
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Row>
      <fieldset className="flex flex-col gap-2">
        <legend className={cn("mb-2 font-medium text-sm", problems.locations && "text-destructive")}>Sold at</legend>
        {locations.map((l) => {
          const on = draft.locations.includes(l);
          return (
            // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the checkbox inside is the control
            <label className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md text-sm" key={l}>
              <Checkbox checked={on} onCheckedChange={(next) => set({ locations: next === true ? locations.filter((x) => x === l || draft.locations.includes(x)) : draft.locations.filter((x) => x !== l) })} />
              <span className="min-w-0 truncate" title={l}>
                {l}
              </span>
            </label>
          );
        })}
      </fieldset>
    </div>
  );
}

/** A label beside its control, wrapping under it when the panel is narrow. */
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-medium text-sm">{label}</span>
      <div className="scrollbar-none -mx-1 overflow-x-auto overflow-y-hidden px-1">{children}</div>
    </div>
  );
}

function Pricing({ draft, currency, money, problems, set }: { draft: PriceListProduct; currency: string; money: (n: number) => string; problems: Problems; set: SetDraft }) {
  const unit = PRICE_LIST_UNITS[draft.unit];
  const tiers = draft.tiers ?? [];
  const canTier = tiered(draft);
  const ladder = [{ from: 1, price: draft.price }, ...tiers];
  const top = ladder[ladder.length - 1].from;
  const span = Math.max(40, top + 15);
  const [sample, setSample] = React.useState(() => Math.min(span, Math.max(12, tiers[0]?.from ?? 12)));
  const at = Math.min(sample, span);
  const { price: each, tier } = priceListUnitPrice(draft, at);
  const setTier = (i: number, patch: Partial<PriceListTier>) => set({ tiers: tiers.map((t, j) => (j === i ? { ...t, ...patch } : t)) });
  const addTier = () => {
    const last = ladder[ladder.length - 1];
    set({ tiers: [...tiers, { from: last.from === 1 ? 10 : last.from + 15, price: Math.max(0, Math.round(last.price * 0.92)) }] });
  };
  const sold = draft.locations;

  return (
    <div className="flex flex-col gap-6 p-4">
      <div className={cn("grid gap-3", draft.kind === "room" && "grid-cols-2")}>
        <Field>
          <FieldLabel>{draft.kind === "room" ? unit.label : `Price · ${unit.label.toLowerCase()}`}</FieldLabel>
          <MoneyInput aria-label="Price" currency={currency} min={0} onValueChange={(v) => set({ price: v ?? 0 })} value={draft.price} />
        </Field>
        {draft.kind === "room" && draft.unit === "hour" && (
          <Field>
            <FieldLabel>Per day</FieldLabel>
            <MoneyInput aria-label="Price per day" currency={currency} min={0} onValueChange={(v) => set({ dayRate: v ?? undefined })} value={draft.dayRate ?? null} />
          </Field>
        )}
      </div>

      {canTier && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="font-medium text-sm">Volume pricing</span>
            <Switch aria-label="Volume pricing" checked={tiers.length > 0} onCheckedChange={(on) => (on ? addTier() : set({ tiers: undefined }))} />
          </div>
          <AnimatePresence initial={false}>
            {tiers.length > 0 && (
              <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={{ duration: duration.base, ease: ease.out }}>
                <div className="flex flex-col gap-3 pt-0.5">
                  <ol className="flex flex-col gap-1.5">
                    {ladder.map((t, i) => {
                      const next = ladder[i + 1];
                      const range = next ? (next.from - 1 > t.from ? `${t.from}–${next.from - 1}` : `${t.from}`) : `${t.from}+`;
                      const problem = i > 0 ? problems.tiers[i - 1] : undefined;
                      return (
                        <li className={cn("grid grid-cols-[5.5rem_1fr_1.5rem] items-start gap-2 rounded-lg p-1 transition-colors duration-(--duration-fast)", i === tier && "bg-accent")} key={i === 0 ? "base" : `t${i}-${tiers.length}`}>
                          {i === 0 ? (
                            <span className="flex h-7 items-center px-1 text-sm tabular-nums">{range}</span>
                          ) : (
                            <NumberInput aria-label={`Tier ${i + 1} starts at`} max={100_000} min={2} onValueChange={(v) => v !== null && setTier(i - 1, { from: Math.round(v) })} value={t.from} />
                          )}
                          <div className="flex min-w-0 flex-col gap-1">
                            {i === 0 ? (
                              <span className="flex h-7 items-center text-muted-foreground text-sm tabular-nums">{money(draft.price)}</span>
                            ) : (
                              <MoneyInput aria-label={`Tier ${i + 1} price`} currency={currency} min={0} onValueChange={(v) => setTier(i - 1, { price: v ?? 0 })} value={t.price} />
                            )}
                            {problem && <span className="text-destructive text-xs">{problem}</span>}
                            {i > 0 && !next && <span className="sr-only">{range}</span>}
                          </div>
                          {i > 0 && (
                            <Button aria-label={`Remove tier ${i + 1}`} onClick={() => set({ tiers: tiers.filter((_, j) => j !== i - 1).length ? tiers.filter((_, j) => j !== i - 1) : undefined })} size="icon-xs" variant="ghost">
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  <Button className="self-start" onClick={addTier} size="xs" variant="ghost">
                    <PlusIcon className="size-3" /> Step
                  </Button>
                  <TierRuler ladder={ladder} money={money} span={span} tier={tier} />
                  <Slider aria-label={`Example ${unit.other}`} bubble format={{ maximumFractionDigits: 0 }} max={span} min={1} onValueChange={(v) => setSample(typeof v === "number" ? v : v[0])} step={1} value={at} />
                  <p className="text-sm tabular-nums">
                    {plural(at, unit.one, unit.other)} × {money(each)} = <span className="font-semibold">{money(round(at * each))}</span>
                    {draft.cycle === "monthly" ? <span className="text-muted-foreground"> a month</span> : draft.cycle === "yearly" ? <span className="text-muted-foreground"> a year</span> : null}
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      )}

      {sold.length > 0 && (
        <section className="flex flex-col gap-2">
          <span className="font-medium text-sm">Price by location</span>
          <ul className="flex flex-col gap-1.5">
            {sold.map((l) => {
              const own = draft.overrides?.[l];
              const diff = own !== undefined && draft.price > 0 ? Math.round(((own - draft.price) / draft.price) * 100) : null;
              return (
                <li className="grid grid-cols-[minmax(0,1fr)_8.5rem_3rem] items-center gap-2" key={l}>
                  <span className="truncate text-sm" title={l}>
                    {l}
                  </span>
                  <MoneyInput
                    aria-label={`Price at ${l}`}
                    currency={currency}
                    min={0}
                    onValueChange={(v) => {
                      const rest = { ...draft.overrides };
                      delete rest[l];
                      set({ overrides: v === null ? (Object.keys(rest).length ? rest : undefined) : { ...rest, [l]: v } });
                    }}
                    value={own ?? null}
                  />
                  <span className={cn("text-right text-xs tabular-nums", diff === null ? "text-muted-foreground" : diff > 0 ? "text-warning-foreground" : "text-success")}>{diff === null ? "List" : `${diff > 0 ? "+" : ""}${diff}%`}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/**
 * The tiers as one bar, each step as wide as the quantities it covers, so
 * the example slider under it lands on the step it prices.
 */
function TierRuler({ ladder, span, tier, money }: { ladder: PriceListTier[]; span: number; tier: number; money: (n: number) => string }) {
  return (
    <div aria-hidden className="flex h-9 w-full gap-0.5">
      {ladder.map((t, i) => {
        const end = Math.min(span, (ladder[i + 1]?.from ?? span + 1) - 1);
        const width = Math.max(0, end - t.from + 1);
        if (width === 0) return null;
        const on = i === tier;
        return (
          <div
            className={cn("flex min-w-0 flex-col justify-center rounded-md border px-1.5 transition-colors duration-(--duration-fast)", on ? "border-primary/40 bg-primary/10 text-foreground" : "border-transparent bg-muted text-muted-foreground")}
            key={t.from}
            style={{ flexGrow: width, flexBasis: 0 }}
            title={`${t.from}${ladder[i + 1] ? `–${ladder[i + 1].from - 1}` : "+"}`}
          >
            <span className="truncate text-2xs tabular-nums">{money(t.price)}</span>
            <span className="truncate text-2xs tabular-nums opacity-70">{ladder[i + 1] ? `${t.from}–${ladder[i + 1].from - 1}` : `${t.from}+`}</span>
          </div>
        );
      })}
    </div>
  );
}

const LAYOUTS: ("table" | "list")[] = ["table", "list"];
const LIST = { meta: ["price", "status"], secondary: ["cycle", "locations"] };
const NOUN = { one: "product", other: "products" };
const getId = (p: PriceListProduct) => p.id;

/* ------------------------------------------------------------------ */
/* Schedule                                                            */
/* ------------------------------------------------------------------ */

const dayAfter = (d: string) => new Date(Date.parse(`${d}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
const longDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC", year: "numeric" });

/**
 * A new price from a day on, with who it reaches: the contracts that bill
 * it and what they pay more or less each month once it starts.
 */
function Schedule({ product: p, currency, money, today, onSchedule }: { product: PriceListProduct; currency: string; money: (n: number) => string; today: string; onSchedule: (change: PriceListChange | null) => void }) {
  const first = dayAfter(today);
  const [editing, setEditing] = React.useState(!p.scheduled);
  const [price, setPrice] = React.useState<number | null>(p.scheduled?.price ?? null);
  const [effective, setEffective] = React.useState(p.scheduled?.effective ?? firstOfNextMonth(today));
  const [note, setNote] = React.useState(p.scheduled?.note ?? "");
  const [picking, setPicking] = React.useState(false);
  const shown = p.scheduled;
  const target = editing ? price : (shown?.price ?? null);
  const delta = target === null ? 0 : target - p.price;
  const perMonth = p.cycle === "monthly" ? delta * p.sold : p.cycle === "yearly" ? (delta * p.sold) / 12 : null;
  const pct = p.price > 0 && target !== null ? Math.round((delta / p.price) * 1000) / 10 : null;
  const unit = PRICE_LIST_UNITS[p.unit];
  const valid = price !== null && price !== p.price && effective > today;

  const impact = (
    <dl className="grid grid-cols-2 gap-3 rounded-lg border bg-card p-3">
      <div>
        <dt className="text-muted-foreground text-xs">Contracts</dt>
        <dd className="font-semibold text-lg tabular-nums">{p.contracts.toLocaleString("en")}</dd>
      </div>
      <div>
        <dt className="text-muted-foreground text-xs">In use</dt>
        <dd className="font-semibold text-lg tabular-nums">{plural(p.sold, unit.one, unit.other)}</dd>
      </div>
      <div className="col-span-2">
        <dt className="text-muted-foreground text-xs">{perMonth === null ? `Per ${unit.one}` : "A month, once it starts"}</dt>
        <dd className={cn("font-semibold text-lg tabular-nums [overflow-wrap:anywhere]", delta > 0 && "text-success", delta < 0 && "text-destructive")}>
          {target === null || delta === 0 ? "—" : `${delta > 0 ? "+" : "−"}${money(Math.abs(round(perMonth ?? delta)))}`}
          {pct !== null && delta !== 0 && <span className="ml-1.5 font-normal text-muted-foreground text-xs">{`${delta > 0 ? "+" : ""}${pct}%`}</span>}
        </dd>
      </div>
    </dl>
  );

  return (
    <ContentSwap className="flex flex-col gap-5 p-4" id={editing ? "edit" : "shown"}>
      {!editing && shown ? (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-lg text-muted-foreground tabular-nums line-through decoration-1">{money(p.price)}</span>
            <ArrowRightIcon className="size-4 text-muted-foreground" variant="stroke" />
            <span className="font-semibold text-2xl tabular-nums">{money(shown.price)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <CalendarClockIcon className="size-4 text-muted-foreground" />
            <span className="tabular-nums">{longDay.format(new Date(`${shown.effective}T00:00:00Z`))}</span>
          </div>
          {shown.note && <p className="text-pretty text-muted-foreground text-sm">{shown.note}</p>}
          {impact}
          <div className="flex gap-2">
            <Button onClick={() => setEditing(true)} size="sm" variant="secondary">
              Change
            </Button>
            <Button onClick={() => onSchedule(null)} size="sm" variant="destructive-outline">
              Cancel change
            </Button>
          </div>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel>New price</FieldLabel>
              <MoneyInput aria-label="New price" currency={currency} min={0} onValueChange={setPrice} value={price} />
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="font-medium text-sm">From</span>
              <Popover onOpenChange={setPicking} open={picking}>
                <PopoverTrigger render={<Button className="justify-start tabular-nums" variant="outline" />}>
                  <CalendarIcon className="size-3.5 text-muted-foreground" />
                  {dayText(effective)}
                </PopoverTrigger>
                <PopoverContent align="end" className="w-auto p-1">
                  <Calendar
                    defaultMonth={effective.slice(0, 7)}
                    min={first}
                    onValueChange={(v) => {
                      if (typeof v === "string") setEffective(v);
                      setPicking(false);
                    }}
                    today={today}
                    value={effective}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <Field>
            <FieldLabel>Note</FieldLabel>
            <Input onChange={(e) => setNote(e.target.value)} placeholder="Yearly indexation" value={note} />
          </Field>
          {impact}
          <div className="flex gap-2">
            <Button
              disabled={!valid}
              onClick={() => {
                onSchedule({ effective, note: note.trim() || undefined, price: price ?? p.price });
                setEditing(false);
              }}
              size="sm"
            >
              <CalendarClockIcon className="size-3.5" />
              Schedule
            </Button>
            {shown && (
              <Button onClick={() => setEditing(false)} size="sm" variant="ghost">
                Back
              </Button>
            )}
          </div>
        </>
      )}
    </ContentSwap>
  );
}

/** The first day of the month after `today`, where most price changes land. */
function firstOfNextMonth(today: string) {
  const [y, m] = today.split("-").map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

/* ------------------------------------------------------------------ */
/* Preview                                                             */
/* ------------------------------------------------------------------ */

/**
 * What a client pays for a quantity at a location, from the draft as it
 * stands: the tier it reaches, a room's day rate as a cap, VAT, and the
 * same bill once a scheduled price starts.
 */
function Preview({ draft: p, money }: { draft: PriceListProduct; money: (n: number) => string }) {
  const unit = PRICE_LIST_UNITS[p.unit];
  const [where, setWhere] = React.useState(p.locations[0] ?? "");
  const [count, setCount] = React.useState(p.unit === "seat-month" ? 12 : p.unit === "hour" ? 3 : 1);
  const location = p.locations.includes(where) ? where : p.locations[0];
  const bill = (base: number) => {
    const { price, tier } = priceListUnitPrice(p, count, location, base);
    const day = p.dayRate !== undefined && p.price > 0 ? round(p.dayRate * (base / p.price)) : undefined;
    const raw = round(count * price);
    const capped = day !== undefined && p.unit === "hour" && raw > day * Math.ceil(count / 24);
    const subtotal = capped && day !== undefined ? day * Math.ceil(count / 24) : raw;
    const vat = round((subtotal * p.vat) / 100);
    return { capped, price, subtotal, tier, total: round(subtotal + vat), vat };
  };
  const now = bill(p.price);
  const later = p.scheduled ? bill(p.scheduled.price) : null;
  const per = p.cycle === "monthly" ? " a month" : p.cycle === "yearly" ? " a year" : "";
  const lines: [string, (b: ReturnType<typeof bill>) => string][] = [
    [`${plural(count, unit.one, unit.other)} × price`, (b) => (b.capped ? "Day rate" : money(b.price))],
    ["Subtotal", (b) => money(b.subtotal)],
    [`VAT ${p.vat}%`, (b) => money(b.vat)],
  ];

  if (!location) return <p className="p-4 text-muted-foreground text-sm">Not sold anywhere</p>;
  return (
    <div className="flex flex-col gap-5 p-4">
      {p.locations.length > 1 && (
        <div className="scrollbar-none -mx-1 overflow-x-auto overflow-y-hidden px-1">
          <SegmentedControl aria-label="Location" onValueChange={(v) => v && setWhere(v)} value={location}>
            {p.locations.map((l) => (
              <SegmentedControlItem className="max-w-40" key={l} size="sm" title={l} value={l}>
                <span className="truncate">{l}</span>
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      )}
      <Field>
        <FieldLabel>{unit.other[0].toUpperCase() + unit.other.slice(1)}</FieldLabel>
        <NumberInput className="w-36" max={100_000} min={1} onValueChange={(v) => v !== null && setCount(Math.max(1, Math.round(v)))} value={count} />
      </Field>
      <table className="w-full text-sm tabular-nums [overflow-wrap:anywhere]">
        {later && (
          <thead className="text-muted-foreground text-xs">
            <tr>
              <th className="pb-2 text-left font-normal" scope="col">
                <span className="sr-only">Line</span>
              </th>
              <th className="pb-2 text-right font-normal" scope="col">
                Today
              </th>
              <th className="pb-2 text-right font-normal text-warning-foreground" scope="col">
                From {dayText(later && p.scheduled ? p.scheduled.effective : "")}
              </th>
            </tr>
          </thead>
        )}
        <tbody>
          {lines.map(([label, read]) => (
            <tr className="border-b" key={label}>
              <th className="py-2 text-left font-normal text-muted-foreground" scope="row">
                {label}
              </th>
              <td className="py-2 text-right">{read(now)}</td>
              {later && <td className="py-2 pl-3 text-right">{read(later)}</td>}
            </tr>
          ))}
          <tr>
            <th className="pt-3 text-left font-medium" scope="row">
              Total
              <span className="font-normal text-muted-foreground">{per}</span>
            </th>
            <td className="pt-3 text-right font-semibold text-lg">{money(now.total)}</td>
            {later && <td className="pt-3 pl-3 text-right font-semibold text-lg">{money(later.total)}</td>}
          </tr>
        </tbody>
      </table>
      {now.tier > 0 && <p className="text-muted-foreground text-xs">Step {now.tier + 1} of {(p.tiers?.length ?? 0) + 1}</p>}
    </div>
  );
}
