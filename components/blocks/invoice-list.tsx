"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CalendarClockIcon, PlusIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewColumn, DataViewHighlight, type DataViewProps, type DataViewState } from "@/components/blocks/data-view";
import { type Kpi, KpiStrip } from "@/components/blocks/kpi-strip";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Where an invoice stands. A sent or viewed invoice past its due date shows as overdue on its own. */
export type InvoiceListStatus = "draft" | "scheduled" | "sent" | "viewed" | "overdue" | "paid" | "void";

/** The tabs over the list: what stage the document is at. Credit notes sit apart whatever their status. */
export type InvoiceListTab = "drafts" | "scheduled" | "sent" | "credit";

/** The last thing that happened to an invoice. */
export type InvoiceListActivity = "created" | "edited" | "scheduled" | "sent" | "viewed" | "reminded" | "paid" | "voided";

export interface InvoiceListItem {
  id: string;
  kind: "invoice" | "credit";
  /** Empty until the invoice is numbered. */
  number: string;
  member: string;
  /** YYYY-MM-DD, or null before it goes out. */
  issued: string | null;
  /** YYYY-MM-DD, or null when nothing is owed (drafts without terms, credit notes). */
  due: string | null;
  /** In the list's currency. Credit notes are negative. */
  amount: number;
  status: InvoiceListStatus;
  /** When a scheduled invoice goes out, as an ISO date-time. */
  sendAt?: string;
  /** YYYY-MM-DD the money arrived. */
  paidOn?: string;
  activity: { what: InvoiceListActivity; at: string };
  /** Reminders sent so far. */
  reminders?: number;
}

/** The headline figures' recent values for their sparklines, oldest first. */
export type InvoiceListTrends = Partial<Record<"outstanding" | "overdue" | "paid" | "drafts", number[]>>;

type Passed = "initialState" | "views" | "initialViews" | "onViewsChange" | "viewId" | "initialViewId" | "onViewChange" | "layout" | "initialLayout" | "onLayoutChange" | "onSelectionChange";

export interface InvoiceListProps extends Pick<DataViewProps<InvoiceListItem>, Passed> {
  invoices: readonly InvoiceListItem[];
  /** ISO 4217 code for every amount, like EUR. */
  currency: string;
  /** The moment the list reads as now, as an ISO date-time: overdue, relative times and "this month" follow it. */
  now: string;
  /** A heading beside New invoice. */
  title?: string;
  trends?: InvoiceListTrends;
  /** The tabs picked at first. None shows everything. */
  initialTabs?: InvoiceListTab[];
  /** Tabs were picked or cleared. */
  onTabsChange?: (tabs: InvoiceListTab[]) => void;
  /** Filters, sort, grouping, columns, density or layout changed. */
  onStateChange?: (state: DataViewState) => void;
  /** A row was clicked, or Enter was pressed on it. */
  onOpen?: (id: string) => void;
  /** New invoice, or N. */
  onNew?: () => void;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Values                                                              */
/* ------------------------------------------------------------------ */

const TABS: { id: InvoiceListTab; label: string }[] = [
  { id: "drafts", label: "Drafts" },
  { id: "scheduled", label: "Scheduled" },
  { id: "sent", label: "Sent" },
  { id: "credit", label: "Credit notes" },
];
const TAB_LABELS = TABS.map((t) => t.label);
const NO_TABS: InvoiceListTab[] = [];
const NO_TRENDS: InvoiceListTrends = {};
const SHOW = "show";

const STATUS: Record<InvoiceListStatus, { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "gray" },
  overdue: { label: "Overdue", tone: "red" },
  paid: { label: "Paid", tone: "green" },
  scheduled: { label: "Scheduled", tone: "amber" },
  sent: { label: "Sent", tone: "blue" },
  viewed: { label: "Viewed", tone: "violet" },
  void: { label: "Void", tone: "gray" },
};
const STATUS_ORDER: InvoiceListStatus[] = ["overdue", "viewed", "sent", "scheduled", "draft", "paid", "void"];
const STATUS_LABELS = STATUS_ORDER.map((s) => STATUS[s].label);
const STATUS_BY_LABEL = new Map(STATUS_ORDER.map((s) => [STATUS[s].label, s]));

const DID: Record<InvoiceListActivity, string> = {
  created: "Created",
  edited: "Edited",
  paid: "Paid",
  reminded: "Reminded",
  scheduled: "Scheduled",
  sent: "Sent",
  viewed: "Viewed",
  voided: "Voided",
};

const DAY = 86_400_000;
const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const sendDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", hour: "2-digit", minute: "2-digit", month: "short", timeZone: "UTC" });
const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto", style: "short" });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["minute", 60],
  ["hour", 24],
  ["day", 7],
  ["week", 5],
];

const dayMs = (d: string) => Date.parse(`${d}T00:00:00Z`);
const fmtDay = (d: string, year: boolean) => (year ? longDate : shortDate).format(new Date(dayMs(d)));

/** "2h ago", "Yesterday", "3w ago", from minutes up to months. */
function ago(at: string, now: number) {
  let n = Math.round((Date.parse(at) - now) / 60_000);
  if (n > -1) return "now";
  for (const [unit, size] of STEPS) {
    if (Math.abs(n) < size) return relative.format(n, unit);
    n = Math.round(n / size);
  }
  return relative.format(n, "month");
}

/** The status the list shows: sent and viewed turn overdue once the due date has passed. */
export function invoiceListStatus(i: InvoiceListItem, today: string): InvoiceListStatus {
  return (i.status === "sent" || i.status === "viewed") && i.kind === "invoice" && i.due !== null && i.due < today ? "overdue" : i.status;
}

/** The tab a document files under. */
export function invoiceListTab(i: InvoiceListItem): InvoiceListTab {
  if (i.kind === "credit") return "credit";
  if (i.status === "draft") return "drafts";
  if (i.status === "scheduled") return "scheduled";
  return "sent";
}

const tabLabel = (t: InvoiceListTab) => TABS.find((x) => x.id === t)?.label ?? "";
const tabsOf = (s: DataViewState): InvoiceListTab[] => {
  const f = s.filters[SHOW];
  return f?.type === "select" ? TABS.filter((t) => f.values.includes(t.label)).map((t) => t.id) : [];
};

/* ------------------------------------------------------------------ */
/* InvoiceList                                                         */
/* ------------------------------------------------------------------ */

/**
 * Every invoice and credit note, from first draft to paid: tabs by stage,
 * headline figures over the list, and the Data View's search, filters,
 * sorting, saved views and export underneath. Data comes in as props;
 * every change goes out through callbacks.
 */
export function InvoiceList({
  invoices,
  currency,
  now,
  title,
  trends = NO_TRENDS,
  initialTabs = NO_TABS,
  onTabsChange,
  onStateChange,
  onOpen,
  onNew,
  initialState,
  className,
  ...passed
}: InvoiceListProps) {
  const nowMs = Date.parse(now);
  const today = now.slice(0, 10);
  const month = now.slice(0, 7);

  const money = React.useMemo(() => new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" }), [currency]);
  const fmt = React.useCallback((n: number) => money.format(n).replace("-", "−"), [money]);

  const rows = invoices;
  const statusOf = React.useCallback((i: InvoiceListItem) => invoiceListStatus(i, today), [today]);

  /* Headline figures: what is owed, what is late, what came in this month, what is still being written. */
  const kpis = React.useMemo<Kpi[]>(() => {
    const open = rows.filter((i) => i.kind === "invoice" && ["sent", "viewed", "overdue"].includes(statusOf(i)));
    const late = open.filter((i) => statusOf(i) === "overdue");
    const paid = rows.filter((i) => i.status === "paid" && i.paidOn?.startsWith(month));
    const drafts = rows.filter((i) => i.status === "draft");
    const scheduled = rows.filter((i) => i.status === "scheduled");
    const oldest = late.reduce((n, i) => Math.max(n, Math.round((dayMs(today) - dayMs(i.due as string)) / DAY)), 0);
    const sum = (list: InvoiceListItem[]) => list.reduce((n, i) => n + i.amount, 0);
    const whole: Intl.NumberFormatOptions = { currency, maximumFractionDigits: 0, style: "currency" };
    const count = (n: number, one: string, other: string) => `${n} ${n === 1 ? one : other}`;
    return [
      { format: whole, hint: count(open.length, "open invoice", "open invoices"), label: "Outstanding", trend: trends.outstanding, value: sum(open) },
      { format: whole, hint: late.length ? `Oldest ${oldest}d late` : "None late", label: "Overdue", tone: late.length ? "negative" : "muted", trend: trends.overdue, value: sum(late) },
      { format: whole, hint: count(paid.length, "invoice", "invoices"), label: "Paid this month", tone: "positive", trend: trends.paid, value: sum(paid) },
      { format: {}, hint: `${scheduled.length} scheduled`, label: "Drafts", tone: "muted", trend: trends.drafts, value: drafts.length },
    ];
  }, [rows, statusOf, month, today, currency, trends]);

  const columns = React.useMemo<DataViewColumn<InvoiceListItem>[]>(
    () => [
      {
        id: "number",
        label: "Invoice",
        render: (i, { query }) => (
          <span className="flex min-w-0 items-center gap-2">
            {i.number ? (
              <span className="truncate font-mono text-xs tabular-nums" title={i.number}>
                <DataViewHighlight query={query} text={i.number} />
              </span>
            ) : (
              <span className="text-muted-foreground">{i.status === "draft" ? "Draft" : "—"}</span>
            )}
            {i.kind === "credit" && <span className="shrink-0 rounded-sm bg-muted px-1 font-normal text-2xs text-muted-foreground">Credit</span>}
          </span>
        ),
        value: (i) => i.number,
        width: 172,
      },
      {
        filter: "select",
        group: true,
        id: "member",
        label: "Member",
        render: (i, { query }) => (
          <span className="flex min-w-0 items-center gap-2">
            <GradientAvatar className="shrink-0" name={i.member} shape="square" size="sm" />
            <span className="max-w-56 truncate" title={i.member}>
              <DataViewHighlight query={query} text={i.member} />
            </span>
          </span>
        ),
        value: (i) => i.member,
        width: 200,
      },
      {
        filter: "range",
        format: (v) => fmtDay(String(v), String(v).slice(0, 4) !== today.slice(0, 4)),
        id: "issued",
        label: "Issued",
        render: (i) =>
          i.issued ? (
            <span className="text-muted-foreground tabular-nums">{fmtDay(i.issued, i.issued.slice(0, 4) !== today.slice(0, 4))}</span>
          ) : i.sendAt ? (
            <span className="flex items-center gap-1 text-muted-foreground tabular-nums" title="Goes out">
              <CalendarClockIcon className="size-3.5" />
              {sendDate.format(new Date(i.sendAt))}
            </span>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
        type: "date",
        value: (i) => i.issued,
      },
      {
        filter: "range",
        format: (v) => fmtDay(String(v), true),
        id: "due",
        label: "Due",
        render: (i) => {
          if (!i.due) return <span className="text-muted-foreground">—</span>;
          const s = statusOf(i);
          const left = Math.round((dayMs(i.due) - dayMs(today)) / DAY);
          const open = s === "sent" || s === "viewed" || s === "overdue";
          return (
            <span className={cn("tabular-nums", !open ? "text-muted-foreground" : s === "overdue" ? "text-destructive" : left <= 3 ? "text-warning-foreground" : "")}>
              {fmtDay(i.due, i.due.slice(0, 4) !== today.slice(0, 4))}
              {s === "overdue" && <span className="ml-1.5 text-xs">{-left}d late</span>}
            </span>
          );
        },
        type: "date",
        value: (i) => i.due,
      },
      {
        csv: (i) => i.amount,
        filter: "range",
        format: (v) => fmt(Number(v)),
        id: "amount",
        label: "Amount",
        render: (i) => <span className={cn("tabular-nums", (i.status === "void" || i.status === "draft") && "text-muted-foreground", i.status === "void" && "line-through")}>{fmt(i.amount)}</span>,
        type: "number",
        value: (i) => i.amount,
        width: 120,
      },
      {
        filter: "select",
        group: true,
        id: "status",
        label: "Status",
        options: STATUS_LABELS,
        render: (i) => {
          const s = statusOf(i);
          return (
            <span className="flex items-center gap-1.5">
              <StatusPill tone={STATUS[s].tone}>{STATUS[s].label}</StatusPill>
              {(i.reminders ?? 0) > 0 && s !== "paid" && (
                <span className="text-2xs text-muted-foreground tabular-nums" title={`${i.reminders} reminders sent`}>
                  ×{i.reminders}
                </span>
              )}
            </span>
          );
        },
        renderValue: (v) => {
          const s = STATUS_BY_LABEL.get(v) ?? "draft";
          return <StatusPill tone={STATUS[s].tone}>{v}</StatusPill>;
        },
        value: (i) => STATUS[statusOf(i)].label,
      },
      {
        align: "start",
        csv: (i) => i.activity.at,
        format: (v) => (typeof v === "number" ? ago(new Date(v).toISOString(), nowMs) : ""),
        id: "activity",
        label: "Last activity",
        render: (i) => (
          <span className="text-muted-foreground" title={new Date(i.activity.at).toLocaleString("en-GB", { timeZone: "UTC" })}>
            {DID[i.activity.what]} · <span className="tabular-nums">{ago(i.activity.at, nowMs)}</span>
          </span>
        ),
        search: false,
        type: "number",
        value: (i) => Date.parse(i.activity.at),
      },
      { filter: "select", hidden: true, id: SHOW, label: "Show", options: TAB_LABELS, search: false, value: (i) => tabLabel(invoiceListTab(i)) },
    ],
    [fmt, statusOf, today, nowMs],
  );

  /* Tabs live in the view's state as a filter, so saved views keep them too. */
  const startState = React.useMemo<Partial<DataViewState> | undefined>(() => {
    if (!initialTabs.length) return initialState;
    const filters = { ...initialState?.filters, [SHOW]: { type: "select" as const, values: initialTabs.map(tabLabel) } };
    return { ...initialState, filters };
  }, [initialState, initialTabs]);
  const lastTabs = React.useRef(initialTabs.join());
  const changed = (s: DataViewState) => {
    onStateChange?.(s);
    const tabs = tabsOf(s);
    if (tabs.join() === lastTabs.current) return;
    lastTabs.current = tabs.join();
    onTabsChange?.(tabs);
  };

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable], [role=dialog], [role=menu]");
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === "n" || e.key === "N") && onNew) {
      e.preventDefault();
      onNew();
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- N reaches the list from anywhere inside it
    <div className={cn("flex min-h-0 flex-col gap-3", className)} data-slot="invoice-list" onKeyDown={onKey}>
      <div className="flex items-center gap-3">
        {title && <h2 className="mr-auto text-balance font-semibold text-lg tracking-tight">{title}</h2>}
        {onNew && (
          <Button className="ml-auto" onClick={onNew} size="sm">
            <PlusIcon className="size-3.5" />
            New invoice
            <Kbd className="bg-primary-foreground/15 text-primary-foreground max-sm:hidden">N</Kbd>
          </Button>
        )}
      </div>
      <KpiStrip items={kpis} />
      <DataView
        className="min-h-96 flex-1"
        columns={columns}
        defaultSort={DEFAULT_SORT}
        exportName="invoices"
        getId={getId}
        initialState={startState}
        layouts={LAYOUTS}
        list={LIST}
        noun={NOUN}
        onOpen={onOpen ? (i) => onOpen(i.id) : undefined}
        onStateChange={changed}
        quickFilter={SHOW}
        rows={rows}
        summary={(list) => fmt(list.reduce((n, i) => n + (i.status === "void" ? 0 : i.amount), 0))}
        {...passed}
      />
    </div>
  );
}

const DEFAULT_SORT = [{ dir: "desc" as const, id: "activity" }];
const LAYOUTS: DataViewProps<unknown>["layouts"] = ["table", "list"];
const LIST = { meta: ["status", "amount"], secondary: ["member", "due"] };
const NOUN = { one: "invoice", other: "invoices" };
const getId = (i: InvoiceListItem) => i.id;
