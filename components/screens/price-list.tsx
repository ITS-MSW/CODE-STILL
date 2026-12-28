"use client";

import * as React from "react";
import { StatusDot, StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewColumn, DataViewHighlight, type DataViewState } from "@/components/blocks/data-view";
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
export function PriceList({ products, locations, currency, today, initialState, onStateChange, className }: PriceListProps) {
  const [list, setList] = React.useState<readonly PriceListProduct[]>(products);
  const [seen, setSeen] = React.useState(products);
  if (seen !== products) {
    setSeen(products);
    setList(products);
  }

  const money = React.useMemo(() => {
    const whole = new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: 0, style: "currency" });
    const cents = new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" });
    return (n: number) => (Number.isInteger(n) ? whole : cents).format(n);
  }, [currency]);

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

  return (
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} tabIndex={-1}>
      <header className="flex flex-col gap-4 border-b p-5">
        <div className="flex items-center gap-3">
          <h1 className="mr-auto text-balance font-semibold text-lg tracking-tight">Price list</h1>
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
        className="min-h-0 flex-1 rounded-none border-0"
        columns={columns}
        defaultGroup="kind"
        exportName="price-list"
        getId={getId}
        initialState={initialState}
        layouts={LAYOUTS}
        list={LIST}
        noun={NOUN}
        onStateChange={onStateChange}
        quickFilter="kind"
        rows={list}
        summary={(rows) => `${money(Math.round(rows.reduce((n, p) => n + monthly(p), 0)))} a month`}
      />
    </div>
  );
}

const LAYOUTS: ("table" | "list")[] = ["table", "list"];
const LIST = { meta: ["price", "status"], secondary: ["cycle", "locations"] };
const NOUN = { one: "product", other: "products" };
const getId = (p: PriceListProduct) => p.id;
