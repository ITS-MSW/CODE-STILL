"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/base/alert-dialog";
import { Button } from "@/components/base/button";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowUpRightIcon,
  BanIcon,
  BellRingIcon,
  CalendarClockIcon,
  CircleCheckIcon,
  CopyIcon,
  DownloadIcon,
  EllipsisIcon,
  FileTextIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewBulkAction, type DataViewColumn, DataViewHighlight, type DataViewProps, type DataViewState } from "@/components/blocks/data-view";
import { type Kpi, KpiStrip } from "@/components/blocks/kpi-strip";
import { duration, ease } from "@/lib/motion";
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
  /** New invoice, or N. Also the empty state's one action. */
  onNew?: () => void;
  /** Makes a new draft from an invoice. */
  onDuplicate?: (id: string) => void;
  /** PDFs of these documents were asked for. Drafts are left out. */
  onDownload?: (ids: string[]) => void;
  /** A reminder goes to the member of each open invoice. The list counts it at once. */
  onRemind?: (ids: string[]) => void;
  /** These open invoices were marked paid today. The list shows it at once. */
  onMarkPaid?: (ids: string[]) => void;
  /** Undo of a mark paid. Without it, Mark paid offers no undo. */
  onMarkUnpaid?: (ids: string[]) => void;
  /** An open invoice was voided, after a confirm. It stays listed as void. */
  onVoid?: (id: string) => void;
  /** A draft was deleted. The list hides it at once and offers undo. */
  onDelete?: (id: string) => void;
  /** Undo of a delete: the draft as it was, to put back. */
  onRestore?: (invoice: InvoiceListItem) => void;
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

const isOpen = (s: InvoiceListStatus) => s === "sent" || s === "viewed" || s === "overdue";
const nameOf = (i: InvoiceListItem) => i.number || (i.kind === "credit" ? "Credit note" : "Draft");
const plural = (n: number, one: string, other: string) => `${n} ${n === 1 ? one : other}`;

/** A change the list shows before the host hands back new rows. It holds only while the row is as it was. */
interface Patch {
  base: string;
  next: Partial<InvoiceListItem>;
}
const baseOf = (i: InvoiceListItem) => `${i.status}|${i.reminders ?? 0}|${i.activity.at}`;

/** What the row menu and the peek can do to one invoice. */
type Intent = "open" | "duplicate" | "download" | "remind" | "pay" | "void" | "delete";
interface Actions {
  /** Which actions the host handles. */
  can: Record<Intent, boolean>;
  today: string;
  run: (intent: Intent, i: InvoiceListItem) => void;
}
const ActionsContext = React.createContext<Actions | null>(null);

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
  onDuplicate,
  onDownload,
  onRemind,
  onMarkPaid,
  onMarkUnpaid,
  onVoid,
  onDelete,
  onRestore,
  initialState,
  className,
  ...passed
}: InvoiceListProps) {
  const nowMs = Date.parse(now);
  const today = now.slice(0, 10);
  const month = now.slice(0, 7);

  const money = React.useMemo(() => new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" }), [currency]);
  const fmt = React.useCallback((n: number) => money.format(n).replace("-", "−"), [money]);

  /* Changes show at once: deleted drafts hide, paid, reminded and voided rows patch over the host's. */
  const [gone, setGone] = React.useState<ReadonlySet<string>>(() => new Set());
  const [patches, setPatches] = React.useState<Record<string, Patch>>({});
  const rows = React.useMemo(
    () =>
      invoices.flatMap((i) => {
        if (gone.has(i.id)) return [];
        const p = patches[i.id];
        return [p && p.base === baseOf(i) ? { ...i, ...p.next } : i];
      }),
    [invoices, gone, patches],
  );
  const byId = React.useMemo(() => new Map(rows.map((i) => [i.id, i])), [rows]);
  const statusOf = React.useCallback((i: InvoiceListItem) => invoiceListStatus(i, today), [today]);

  const reduce = useReducedMotion();
  const wrap = React.useRef<HTMLDivElement>(null);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  /** After a dialog or menu that held focus, keys go back to the view. */
  const refocus = () => requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>("[data-slot=data-view]")?.focus({ preventScroll: true }));

  const patch = (list: InvoiceListItem[], next: (i: InvoiceListItem) => Partial<InvoiceListItem>) =>
    setPatches((all) => {
      const out = { ...all };
      for (const i of list) {
        const host = invoices.find((x) => x.id === i.id);
        if (host) out[i.id] = { base: baseOf(host), next: { ...all[i.id]?.next, ...next(i) } };
      }
      return out;
    });
  const pick = (ids: string[], can: (i: InvoiceListItem) => boolean) => ids.flatMap((id) => (byId.get(id) && can(byId.get(id) as InvoiceListItem) ? [byId.get(id) as InvoiceListItem] : []));

  const canRemind = (i: InvoiceListItem) => i.kind === "invoice" && isOpen(statusOf(i));
  const canDownload = (i: InvoiceListItem) => i.status !== "draft";
  const stamp = { at: now, what: "reminded" as const };
  const remind = (list: InvoiceListItem[]) => {
    if (!list.length || !onRemind) return;
    patch(list, (i) => ({ activity: stamp, reminders: (i.reminders ?? 0) + 1 }));
    onRemind(list.map((i) => i.id));
    say(list.length === 1 ? `Reminder sent to ${list[0].member}` : `${plural(list.length, "reminder", "reminders")} sent`);
  };
  /** Marks paid today and hands back how to take it back, when the host can. */
  const pay = (list: InvoiceListItem[]) => {
    if (!list.length || !onMarkPaid) return undefined;
    const ids = list.map((i) => i.id);
    const before = Object.fromEntries(ids.map((id) => [id, patches[id]]));
    patch(list, () => ({ activity: { at: now, what: "paid" }, paidOn: today, status: "paid" }));
    onMarkPaid(ids);
    if (!onMarkUnpaid) return undefined;
    return () => {
      setPatches((all) => {
        const out = { ...all };
        for (const id of ids) {
          if (before[id]) out[id] = before[id];
          else delete out[id];
        }
        return out;
      });
      onMarkUnpaid(ids);
    };
  };
  const download = (list: InvoiceListItem[]) => {
    if (!list.length || !onDownload) return;
    onDownload(list.map((i) => i.id));
    say(list.length === 1 ? `${nameOf(list[0])}.pdf` : `${plural(list.length, "PDF", "PDFs")}`);
  };

  const [voiding, setVoiding] = React.useState<InvoiceListItem | null>(null);
  const confirmVoid = () => {
    if (!voiding || !onVoid) return;
    patch([voiding], () => ({ activity: { at: now, what: "voided" }, status: "void" }));
    onVoid(voiding.id);
    say(`${nameOf(voiding)} voided`);
    setVoiding(null);
    refocus();
  };
  const remove = (i: InvoiceListItem) => {
    if (!onDelete) return;
    setGone((all) => new Set(all).add(i.id));
    onDelete(i.id);
    refocus();
    say(
      `${nameOf(i)} for ${i.member} deleted`,
      onRestore
        ? () => {
            setGone((all) => {
              const next = new Set(all);
              next.delete(i.id);
              return next;
            });
            onRestore(i);
          }
        : undefined,
    );
  };

  /** Every row action lands here, after the row's own check that it applies. */
  const handle = (intent: Intent, i: InvoiceListItem) => {
    const open = canRemind(i);
    if (intent === "open") onOpen?.(i.id);
    else if (intent === "duplicate" && i.kind === "invoice") onDuplicate?.(i.id);
    else if (intent === "download" && canDownload(i)) download([i]);
    else if (intent === "remind" && open) remind([i]);
    else if (intent === "pay" && open) say(`${nameOf(i)} marked paid`, pay([i]));
    else if (intent === "void" && open && onVoid) setVoiding(i);
    else if (intent === "delete" && i.status === "draft") remove(i);
  };
  const latest = React.useRef(handle);
  React.useEffect(() => {
    latest.current = handle;
  });
  const run = React.useCallback((intent: Intent, i: InvoiceListItem) => latest.current(intent, i), []);
  const shared = React.useMemo<Actions>(
    () => ({
      can: { delete: Boolean(onDelete), download: Boolean(onDownload), duplicate: Boolean(onDuplicate), open: Boolean(onOpen), pay: Boolean(onMarkPaid), remind: Boolean(onRemind), void: Boolean(onVoid) },
      run,
      today,
    }),
    [onDelete, onDownload, onDuplicate, onOpen, onMarkPaid, onRemind, onVoid, run, today],
  );

  /** Bulk actions skip what they don't apply to, and say so when nothing is left. */
  const eligible = (ids: string[], can: (i: InvoiceListItem) => boolean) => {
    const list = pick(ids, can);
    if (!list.length) say(ids.length === 1 ? "That one can't take this" : "None of these can take this");
    return list;
  };
  const bulk: DataViewBulkAction[] = [];
  if (onRemind) bulk.push({ icon: <BellRingIcon className="size-3.5" />, id: "remind", label: "Send reminders", run: (ids) => remind(eligible(ids, canRemind)) });
  if (onMarkPaid)
    bulk.push({
      icon: <CircleCheckIcon className="size-3.5" />,
      id: "paid",
      label: "Mark paid",
      run: (ids) => {
        const list = eligible(ids, canRemind);
        const undo = pay(list);
        if (list.length && !undo) say(`${plural(list.length, "invoice", "invoices")} marked paid`);
        return undo;
      },
    });
  if (onDownload) bulk.push({ icon: <DownloadIcon className="size-3.5" />, id: "pdf", label: "PDFs", run: (ids) => download(eligible(ids, canDownload)) });

  /* The selection bar rises over the list's foot; the toast sits above it then. */
  const [picking, setPicking] = React.useState(false);
  const { onSelectionChange, ...forward } = passed;
  const selected = (ids: string[]) => {
    setPicking(ids.length > 0);
    onSelectionChange?.(ids);
  };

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
    return [
      { format: whole, hint: plural(open.length, "open invoice", "open invoices"), label: "Outstanding", trend: trends.outstanding, value: sum(open) },
      { format: whole, hint: late.length ? `Oldest ${oldest}d late` : "None late", label: "Overdue", tone: late.length ? "negative" : "muted", trend: trends.overdue, value: sum(late) },
      { format: whole, hint: plural(paid.length, "invoice", "invoices"), label: "Paid this month", tone: "positive", trend: trends.paid, value: sum(paid) },
      { format: {}, hint: `${scheduled.length} scheduled`, label: "Drafts", tone: "muted", trend: trends.drafts, value: drafts.length },
    ];
  }, [rows, statusOf, month, today, currency, trends]);

  const columns = React.useMemo<DataViewColumn<InvoiceListItem>[]>(
    () => [
      {
        id: "number",
        label: "Invoice",
        render: (i, { query }) => (
          <span className="flex w-full min-w-0 items-center gap-2">
            {i.number ? (
              <span className="truncate font-mono text-xs tabular-nums" title={i.number}>
                <DataViewHighlight query={query} text={i.number} />
              </span>
            ) : (
              <span className="text-muted-foreground">{i.status === "draft" ? "Draft" : "—"}</span>
            )}
            {i.kind === "credit" && <span className="shrink-0 rounded-sm bg-muted px-1 font-normal text-2xs text-muted-foreground">Credit</span>}
            <RowMenu invoice={i} />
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
        format: (v) => (v ? fmtDay(String(v), String(v).slice(0, 4) !== today.slice(0, 4)) : ""),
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
        format: (v) => (v ? fmtDay(String(v), true) : ""),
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
                <span className="text-2xs text-muted-foreground tabular-nums" title={`${i.reminders} ${i.reminders === 1 ? "reminder" : "reminders"} sent`}>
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
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable], [role=dialog], [role=alertdialog], [role=menu]");
    if (typing || e.defaultPrevented) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && toast?.undo) {
      e.preventDefault();
      toast.undo();
      setToast(null);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if ((e.key === "n" || e.key === "N") && onNew) {
      e.preventDefault();
      onNew();
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- N reaches the list from anywhere inside it
    <div className={cn("relative flex min-h-0 flex-col gap-3", className)} data-slot="invoice-list" onKeyDown={onKey} ref={wrap}>
      {(title || onNew) && (
        <div className="flex items-center gap-3">
          {title && <h2 className="mr-auto text-balance font-semibold text-lg tracking-tight">{title}</h2>}
          {onNew && (
            <Button className="ml-auto" onClick={onNew} size="sm">
              <PlusIcon className="size-3.5" />
              New invoice
              <Kbd className="max-sm:hidden">N</Kbd>
            </Button>
          )}
        </div>
      )}
      <KpiStrip items={kpis} />
      <CurrencyContext value={currency}>
        <ActionsContext value={shared}>
          <DataView
            bulkActions={bulk}
            className="min-h-96 flex-1"
            columns={columns}
            defaultSort={DEFAULT_SORT}
            empty={
              <Empty className="h-full">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <FileTextIcon />
                  </EmptyMedia>
                  <EmptyTitle>No invoices yet</EmptyTitle>
                </EmptyHeader>
                {onNew && (
                  <EmptyContent>
                    <Button onClick={onNew} size="sm" variant="outline">
                      <PlusIcon className="size-3.5" />
                      New invoice
                    </Button>
                  </EmptyContent>
                )}
              </Empty>
            }
            exportName="invoices"
            getId={getId}
            initialState={startState}
            layouts={LAYOUTS}
            list={LIST}
            noun={NOUN}
            onOpen={onOpen ? (i) => onOpen(i.id) : undefined}
            onSelectionChange={selected}
            onStateChange={changed}
            peek={renderPeek}
            quickFilter={SHOW}
            rows={rows}
            summary={(list) => fmt(list.reduce((n, i) => n + (i.status === "void" ? 0 : i.amount), 0))}
            {...forward}
          />
        </ActionsContext>
      </CurrencyContext>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={cn("absolute left-3 z-40 flex", picking ? "bottom-28" : "bottom-12", "max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md")}
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="min-w-0 max-w-72 truncate" title={toast.text}>
              {toast.text}
            </span>
            {toast.undo && (
              <button
                className="focus-ring flex h-6 shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                type="button"
              >
                Undo <Kbd className="max-sm:hidden">⌘Z</Kbd>
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring -mr-1.5 grid size-6 shrink-0 place-items-center rounded text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <AlertDialog
        onOpenChange={(open) => {
          if (open) return;
          setVoiding(null);
          refocus();
        }}
        open={voiding !== null}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void {voiding ? nameOf(voiding) : ""}?</AlertDialogTitle>
            <AlertDialogDescription>
              {voiding ? `${fmt(voiding.amount)} · ${voiding.member}` : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              onClick={() => {
                setVoiding(null);
                refocus();
              }}
              variant="ghost"
            >
              Keep it
            </Button>
            <Button onClick={confirmVoid} variant="destructive">
              <BanIcon className="size-3.5" />
              Void invoice
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Parts                                                               */
/* ------------------------------------------------------------------ */

/** The ••• on each row. Its clicks stay out of the row, which would open. */
function RowMenu({ invoice: i }: { invoice: InvoiceListItem }) {
  const a = React.useContext(ActionsContext);
  if (!a) return null;
  const s = invoiceListStatus(i, a.today);
  const open = isOpen(s) && i.kind === "invoice";
  const items = {
    download: a.can.download && s !== "draft",
    duplicate: a.can.duplicate && i.kind === "invoice",
    pay: a.can.pay && open,
    remind: a.can.remind && open,
    remove: a.can.delete && s === "draft",
    void: a.can.void && open,
  };
  const label = nameOf(i);
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- only keeps the row from opening
    <span className="ml-auto flex shrink-0" onClick={(e) => e.stopPropagation()}>
      <Menu>
        <MenuTrigger
          render={
            <Button
              aria-label={`More for ${label}`}
              className="opacity-0 transition-opacity duration-(--duration-fast) group-hover/row:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100 pointer-coarse:opacity-100"
              size="icon-xs"
              variant="ghost"
            />
          }
        >
          <EllipsisIcon className="size-3.5" />
        </MenuTrigger>
        <MenuContent align="end" className="w-48 font-normal">
          {a.can.open && (
            <MenuItem onSelect={() => a.run("open", i)}>
              <ArrowUpRightIcon />
              <span className="flex-1">Open</span>
              <Kbd>↵</Kbd>
            </MenuItem>
          )}
          {items.duplicate && (
            <MenuItem onSelect={() => a.run("duplicate", i)}>
              <CopyIcon />
              Duplicate
            </MenuItem>
          )}
          {items.download && (
            <MenuItem onSelect={() => a.run("download", i)}>
              <DownloadIcon />
              Download PDF
            </MenuItem>
          )}
          {(items.remind || items.pay) && <MenuSeparator />}
          {items.remind && (
            <MenuItem onSelect={() => a.run("remind", i)}>
              <BellRingIcon />
              <span className="flex-1">Send reminder</span>
              {(i.reminders ?? 0) > 0 && <span className="text-muted-foreground text-xs tabular-nums">{i.reminders}</span>}
            </MenuItem>
          )}
          {items.pay && (
            <MenuItem onSelect={() => a.run("pay", i)}>
              <CircleCheckIcon />
              Mark paid
            </MenuItem>
          )}
          {(items.void || items.remove) && <MenuSeparator />}
          {items.void && (
            <MenuItem destructive onSelect={() => a.run("void", i)}>
              <BanIcon />
              Void…
            </MenuItem>
          )}
          {items.remove && (
            <MenuItem destructive onSelect={() => a.run("delete", i)}>
              <Trash2Icon />
              Delete draft
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
    </span>
  );
}

/** The peek's figures and the same actions as the row menu, one press each. */
function Peek({ invoice: i }: { invoice: InvoiceListItem }) {
  const a = React.useContext(ActionsContext);
  const s = a ? invoiceListStatus(i, a.today) : i.status;
  const open = isOpen(s) && i.kind === "invoice";
  const fields: [string, string | null][] = [
    ["Issued", i.issued ? fmtDay(i.issued, true) : null],
    ["Goes out", i.sendAt ? sendDate.format(new Date(i.sendAt)) : null],
    ["Due", i.due ? fmtDay(i.due, true) : null],
    ["Paid", i.paidOn ? fmtDay(i.paidOn, true) : null],
    ["Reminders", i.reminders ? String(i.reminders) : null],
  ];
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex items-center gap-2">
        <StatusPill tone={STATUS[s].tone}>{STATUS[s].label}</StatusPill>
        {i.kind === "credit" && <span className="text-muted-foreground text-xs">Credit note</span>}
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <GradientAvatar className="shrink-0" name={i.member} shape="square" size="md" />
        <span className="min-w-0 font-medium [overflow-wrap:anywhere]">{i.member}</span>
      </div>
      <PeekAmount invoice={i} />
      <dl className="grid grid-cols-2 gap-3">
        {fields.flatMap(([k, v]) =>
          v
            ? [
                <div key={k}>
                  <dt className="text-muted-foreground text-xs">{k}</dt>
                  <dd className="tabular-nums">{v}</dd>
                </div>,
              ]
            : [],
        )}
      </dl>
      {a && (
        <div className="flex flex-wrap gap-1.5">
          {open && a.can.remind && (
            <Button onClick={() => a.run("remind", i)} size="sm" variant="secondary">
              <BellRingIcon className="size-3.5" /> Remind
            </Button>
          )}
          {open && a.can.pay && (
            <Button onClick={() => a.run("pay", i)} size="sm" variant="secondary">
              <CircleCheckIcon className="size-3.5" /> Mark paid
            </Button>
          )}
          {s !== "draft" && a.can.download && (
            <Button aria-label="Download PDF" onClick={() => a.run("download", i)} size="icon-sm" title="Download PDF" variant="ghost">
              <DownloadIcon className="size-3.5" />
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/** The amount in large figures, in the list's currency through the nearest list. */
function PeekAmount({ invoice: i }: { invoice: InvoiceListItem }) {
  const currency = React.useContext(CurrencyContext);
  const text = new Intl.NumberFormat("en-IE", { currency, minimumFractionDigits: 2, style: "currency" }).format(i.amount).replace("-", "−");
  return <p className={cn("font-semibold text-2xl tabular-nums", i.status === "void" && "text-muted-foreground line-through")}>{text}</p>;
}

const CurrencyContext = React.createContext("EUR");
const renderPeek = (i: InvoiceListItem) => <Peek invoice={i} />;

const DEFAULT_SORT = [{ dir: "desc" as const, id: "activity" }];
const LAYOUTS: DataViewProps<unknown>["layouts"] = ["table", "list"];
const LIST = { meta: ["status", "amount"], secondary: ["member", "due"] };
const NOUN = { one: "invoice", other: "invoices" };
const getId = (i: InvoiceListItem) => i.id;
