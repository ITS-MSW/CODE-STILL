"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Calendar } from "@/components/base/calendar";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ContentSwap } from "@/components/base/content-swap";
import { Highlight } from "@/components/base/highlight";
import {
  AlarmClockIcon,
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpRightIcon,
  ArrowUpIcon,
  BanIcon,
  BuildingIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  KanbanIcon,
  ListIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  NotebookPenIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SendIcon,
  TrophyIcon,
  XIcon,
} from "@/components/base/icons";
import { Input, InputGroup, InputGroupText } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { NumberTicker } from "@/components/base/number-ticker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { type Slot, SlotPicker } from "@/components/base/slot-picker";
import { StageStepper } from "@/components/base/stage-stepper";
import { StatusDot, StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type DealStage = "lead" | "tour" | "proposal" | "negotiating" | "won" | "lost";

export interface DealActivity {
  id: string;
  kind: "call" | "tour" | "email" | "note" | "stage";
  /** Local time, YYYY-MM-DDTHH:mm. */
  at: string;
  by: string;
  text: string;
}

export interface Deal {
  id: string;
  company: string;
  /** The person you deal with, and their role. */
  contact: string;
  seats: number;
  /** Monthly value. */
  monthly: number;
  location: string;
  owner: string;
  stage: DealStage;
  /** Day it entered its stage, YYYY-MM-DD. */
  since: string;
  /** Expected move-in, or the agreed one once won. YYYY-MM-DD. */
  start: string;
  next?: { text: string; due: string };
  lostReason?: string;
  /** The stage it was in when it was lost, so it can reopen there. */
  lostFrom?: DealStage;
  activity: DealActivity[];
}

/** A tour already on the calendar, in minutes from midnight. */
export interface PipelineTour {
  date: string;
  location: string;
  start: number;
  end: number;
}

export interface SalesPipelineProps {
  /** ISO 4217 code, like EUR. */
  currency: string;
  deals: Deal[];
  staff: string[];
  locations: string[];
  /** New monthly revenue to sign per month, keyed YYYY-MM. */
  targets: Record<string, number>;
  /** Tours already booked, so a proposed slot avoids them. */
  tours: PipelineTour[];
  /** Who is signed in. */
  you: string;
  /** Today, YYYY-MM-DD. */
  today: string;
  /** Board or table on first render. */
  initialView?: PipelineView;
  /** The column the board opens scrolled to, so a narrow frame can start at the late stages. */
  initialColumn?: DealStage;
  /** Owner, location and needs-action filters on first render. */
  initialFilters?: Partial<PipelineFilters>;
  /** A deal changed: a stage move, an edit in its panel, its next step or timeline. Text and number edits arrive about half a second after typing stops; an undo sends the restored fields. */
  onDealChange?: (id: string, fields: Partial<Omit<Deal, "id">>) => void;
  /** A deal was added from a column's quick add, or came back when its removal was undone. */
  onDealAdd?: (deal: Deal) => void;
  /** A deal left the pipeline, which today happens when its quick add is undone. */
  onDealRemove?: (id: string) => void;
  /** Shows an open button in the deal panel that hands the deal to the host's own record page. */
  onOpenDeal?: (id: string) => void;
  /** A tour slot was proposed from a deal's panel. */
  onTourBook?: (tour: PipelineTour, dealId: string) => void;
  /** The board or table was picked. */
  onViewChange?: (view: PipelineView) => void;
  /** An owner, location or needs-action filter changed. */
  onFiltersChange?: (filters: PipelineFilters) => void;
  className?: string;
}

export type PipelineView = "board" | "table";

export interface PipelineFilters {
  owners: string[];
  locations: string[];
  /** Only deals that are late, stale or have no next step. */
  needsAction: boolean;
}

const STAGES: { id: DealStage; label: string; p: number; tone: StatusTone }[] = [
  { id: "lead", label: "New lead", p: 0.1, tone: "gray" },
  { id: "tour", label: "Tour booked", p: 0.25, tone: "blue" },
  { id: "proposal", label: "Proposal sent", p: 0.5, tone: "violet" },
  { id: "negotiating", label: "Negotiating", p: 0.75, tone: "amber" },
  { id: "won", label: "Won", p: 1, tone: "green" },
  { id: "lost", label: "Lost", p: 0, tone: "red" },
];
const STAGE = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<DealStage, (typeof STAGES)[number]>;
const STALE_AFTER = 14;
const NONE: string[] = [];

const DAY = 86_400_000;
const epoch = (d: string) => Date.parse(`${d}T00:00:00Z`);
const daysBetween = (from: string, to: string) => Math.round((epoch(to) - epoch(from)) / DAY);
const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weekDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", weekday: "short" });
const dayName = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "long" });
const addDays = (d: string, n: number) => new Date(epoch(d) + n * DAY).toISOString().slice(0, 10);
const nextMonday = (d: string) => addDays(d, ((8 - new Date(epoch(d)).getUTCDay()) % 7) || 7);
/** The time on the clock now, HH:mm. Only call it from events. */
const clock = () => new Date().toTimeString().slice(0, 5);
const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
const monthName = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC" });
const isOpen = (d: Deal) => d.stage !== "won" && d.stage !== "lost";
const byValue = (a: Deal, b: Deal) => b.monthly - a.monthly || (a.id < b.id ? -1 : 1);

/** How a next step reads against today. */
function dueOf(due: string, today: string) {
  const n = daysBetween(today, due);
  if (n < 0) return { label: n === -1 ? "Yesterday" : `${-n} days late`, tone: "late" as const };
  if (n === 0) return { label: "Today", tone: "today" as const };
  if (n === 1) return { label: "Tomorrow", tone: "soon" as const };
  return { label: n < 7 ? dayName(due) : shortDay(due), tone: "later" as const };
}

/** Likely move-in days: next Monday and the turn of the next months. */
function moveInOptions(deal: Deal, today: string) {
  const next = addMonths(today.slice(0, 7), 1);
  const days = [nextMonday(today), `${next}-01`, `${next}-15`, `${addMonths(next, 1)}-01`];
  if (deal.start > today) days.push(deal.start);
  return [...new Set(days)].toSorted().map((date) => ({ date, label: shortDay(date) }));
}

/** The fields that differ between two versions of a deal, or null when none do. */
function changedFields(a: Deal, b: Deal): Partial<Deal> | null {
  const out: Partial<Record<keyof Deal, unknown>> = {};
  let any = false;
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof Deal>) {
    if (k !== "id" && a[k] !== b[k]) {
      out[k] = b[k];
      any = true;
    }
  }
  return any ? (out as Partial<Deal>) : null;
}

const needsAction = (d: Deal, today: string) => isOpen(d) && (!d.next || daysBetween(today, d.next.due) < 0 || daysBetween(d.since, today) > STALE_AFTER);

/**
 * The sales pipeline for desks and offices: deals move from a first lead
 * through a tour, a proposal and the haggling to won or lost. Columns
 * total what each stage is worth, raw and weighted by its odds, and a
 * strip above forecasts the next three months against target. Drag a
 * card to move it (or Shift and an arrow key): Lost asks why, Won asks
 * the move-in date, and every move can be undone. Click a deal for its
 * panel: edit the numbers, set or finish the next step, propose a tour
 * slot and add to the timeline; J and K step through the deals.
 */
export function SalesPipeline({ currency, deals: start, staff, locations, targets, tours, today, you, initialView = "board", initialColumn, initialFilters, className, ...events }: SalesPipelineProps) {
  const reduce = useReducedMotion();
  const [deals, setDealsState] = React.useState(start);
  const [past, setPast] = React.useState<{ deals: Deal[]; text: string }[]>([]);
  const [owners, setOwnersState] = React.useState<string[]>(initialFilters?.owners ?? NONE);
  const [places, setPlacesState] = React.useState<string[]>(initialFilters?.locations ?? NONE);
  const [action, setActionState] = React.useState(initialFilters?.needsAction ?? false);
  const [query, setQuery] = React.useState("");
  const [drag, setDrag] = React.useState<{ id: string; x: number; y: number; w: number; h: number; over: DealStage | null } | null>(null);
  const [ask, setAsk] = React.useState<{ kind: "lost" | "won"; id: string; left: number; top: number } | null>(null);
  const [cheer, setCheer] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo: boolean } | null>(null);
  const [openId, setOpenId] = React.useState<string | null>(null);
  const [view, setViewState] = React.useState<PipelineView>(initialView);
  const [sort, setSort] = React.useState<{ by: SortKey; dir: 1 | -1 }>({ by: "monthly", dir: -1 });
  const [adding, setAdding] = React.useState<DealStage | null>(null);
  const [fresh, setFresh] = React.useState<string | null>(null);
  const [booked, setBooked] = React.useState(tours);
  const panel = React.useRef<HTMLElement>(null);
  /** Moves focus into the panel when it opens, so J, K and Escape reach it. */
  const panelRef = React.useCallback((el: HTMLElement | null) => {
    el?.focus({ preventScroll: true });
    panel.current = el;
  }, []);
  const root = React.useRef<HTMLDivElement>(null);
  const board = React.useRef<HTMLDivElement>(null);
  const openAt = React.useRef(initialColumn);
  React.useLayoutEffect(() => {
    const strip = board.current;
    const column = openAt.current && strip?.querySelector(`[data-stage="${openAt.current}"]`);
    if (strip && column) strip.scrollLeft += column.getBoundingClientRect().left - strip.getBoundingClientRect().left - 12;
  }, []);
  const search = React.useRef<HTMLInputElement>(null);
  const grab = React.useRef<{ id: string; x: number; y: number; ox: number; oy: number; w: number; h: number; moved: boolean; over: DealStage | null } | null>(null);
  const dragged = React.useRef(false);
  const counter = React.useRef(1);

  // The host's callbacks, read from timers and handlers without going stale.
  const host = React.useRef(events);
  React.useEffect(() => {
    host.current = events;
  });
  // Typing in the panel gathers its fields here and reports them once it settles.
  const pending = React.useRef(new Map<string, Partial<Deal>>());
  const settle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const flush = React.useCallback(() => {
    clearTimeout(settle.current);
    for (const [id, fields] of pending.current) host.current.onDealChange?.(id, fields);
    pending.current.clear();
  }, []);
  React.useEffect(() => flush, [flush]);

  /** Sets the deals and tells the host what changed. Soft changes wait for typing to settle. */
  const setDeals = (next: Deal[], soft = false) => {
    setDealsState(next);
    const before = new Map(deals.map((d) => [d.id, d]));
    if (!soft) flush();
    for (const d of next) {
      const was = before.get(d.id);
      before.delete(d.id);
      if (!was) {
        host.current.onDealAdd?.(d);
        continue;
      }
      const fields = changedFields(was, d);
      if (!fields) continue;
      if (soft) pending.current.set(d.id, { ...pending.current.get(d.id), ...fields });
      else host.current.onDealChange?.(d.id, fields);
    }
    for (const id of before.keys()) {
      pending.current.delete(id);
      host.current.onDealRemove?.(id);
    }
    if (soft) {
      clearTimeout(settle.current);
      settle.current = setTimeout(flush, 500);
    }
  };
  const setView = (next: PipelineView | ((v: PipelineView) => PipelineView)) => {
    const v = typeof next === "function" ? next(view) : next;
    if (v === view) return;
    setViewState(v);
    host.current.onViewChange?.(v);
  };
  const filtered = (patch: Partial<PipelineFilters>) => {
    const next = { locations: places, needsAction: action, owners, ...patch };
    setOwnersState(next.owners);
    setPlacesState(next.locations);
    setActionState(next.needsAction);
    host.current.onFiltersChange?.(next);
  };
  const setOwners = (fn: (all: string[]) => string[]) => filtered({ owners: fn(owners) });
  const setPlaces = (picked: string[]) => filtered({ locations: picked });
  const setAction = (fn: (a: boolean) => boolean) => filtered({ needsAction: fn(action) });

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  React.useEffect(() => {
    if (!fresh) return;
    const t = setTimeout(() => setFresh(null), 1400);
    return () => clearTimeout(t);
  }, [fresh]);
  React.useEffect(() => {
    if (!cheer) return;
    const t = setTimeout(() => setCheer(null), 1600);
    return () => clearTimeout(t);
  }, [cheer]);

  const money = React.useCallback((n: number) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: 0, style: "currency" }).format(n), [currency]);
  const short = (n: number) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: n >= 10_000 ? 0 : 1, notation: "compact", style: "currency" }).format(n);
  const say = (text: string, undo = false) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = (id?: string) =>
    requestAnimationFrame(() => {
      const card = id ? root.current?.querySelector<HTMLElement>(`[data-deal="${id}"]`) : null;
      (card ?? (openId ? panel.current : null) ?? root.current)?.focus({ preventScroll: !card });
    });

  const q = query.trim().toLowerCase();
  const scoped = deals.filter((d) => (!owners.length || owners.includes(d.owner)) && (!places.length || places.includes(d.location)));
  const shown = scoped.filter((d) => (!action || needsAction(d, today)) && (!q || `${d.company} ${d.contact}`.toLowerCase().includes(q)));
  const open = scoped.filter(isOpen);
  const anyFilter = owners.length > 0 || places.length > 0 || action || q.length > 0;
  const moving = drag ? deals.find((d) => d.id === drag.id) : undefined;
  const target = moving && drag?.over && drag.over !== moving.stage ? drag.over : null;
  const clear = () => {
    if (owners.length || places.length || action) filtered({ locations: NONE, needsAction: false, owners: NONE });
    setQuery("");
  };

  /** Saves a change with a line in the toast and a step to undo it. */
  const commit = (next: Deal[], text: string) => {
    setPast((p) => [...p.slice(-19), { deals, text }]);
    setDeals(next);
    say(text, true);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast((p) => p.slice(0, -1));
    setDeals(last.deals);
    setAsk(null);
    say(`Undone: ${last.text}`);
  };
  const log = (kind: DealActivity["kind"], text: string): DealActivity => ({ at: `${today}T${clock()}`, by: you, id: `n${counter.current++}`, kind, text });
  const staged = (d: Deal, to: DealStage, patch: Partial<Deal> = {}): Deal => ({
    ...d,
    lostFrom: to === "lost" ? d.stage : undefined,
    lostReason: undefined,
    ...patch,
    activity: [log("stage", `Moved to ${STAGE[to].label}`), ...d.activity],
    since: today,
    stage: to,
  });

  /** Where a question about a column sits: under its header, kept on screen. */
  const anchor = (stage: DealStage) => {
    const box = root.current?.getBoundingClientRect();
    const col = root.current?.querySelector(`[data-stage="${stage}"]`)?.getBoundingClientRect();
    if (!box) return { left: 16, top: 120 };
    if (!col) return { left: Math.max(12, (box.width - 288) / 2 - (openId ? 200 : 0)), top: 120 };
    return { left: Math.max(12, Math.min(box.width - 300, col.left - box.left + 8)), top: Math.max(12, Math.min(box.height - 280, col.top - box.top + 52)) };
  };

  const move = (id: string, to: DealStage) => {
    const d = deals.find((x) => x.id === id);
    if (!d || d.stage === to) return;
    if (to === "lost") {
      setAsk({ id, kind: "lost", ...anchor("lost") });
      return;
    }
    commit(
      deals.map((x) => (x.id === id ? staged(x, to) : x)),
      `${d.company} moved to ${STAGE[to].label}`,
    );
    if (to === "won") {
      setCheer(id);
      setAsk({ id, kind: "won", ...anchor("won") });
    } else refocus(openId === id ? undefined : id);
  };
  const markLost = (id: string, reason: string, note: string) => {
    const d = deals.find((x) => x.id === id);
    if (!d) return;
    commit(
      deals.map((x) => (x.id === id ? { ...staged(x, "lost", { lostReason: reason }), activity: [log("stage", `Lost: ${reason}`), ...(note ? [log("note", note)] : []), ...x.activity] } : x)),
      `${d.company} lost · ${reason}`,
    );
    setAsk(null);
    refocus();
  };
  const setMoveIn = (id: string, date: string) => {
    setDeals(deals.map((x) => (x.id === id ? { ...x, activity: [log("note", `Move-in set for ${weekDay(date)}`), ...x.activity], start: date } : x)));
    setAsk(null);
    refocus();
  };
  const step = (d: Deal, by: 1 | -1) => {
    const i = STAGES.findIndex((s) => s.id === d.stage) + by;
    if (i >= 0 && i < STAGES.length) move(d.id, STAGES[i].id);
  };

  /** Pointer drag for a card: the card stays put, a copy follows the pointer. */
  const handlers = (d: Deal) => ({
    onClick: () => {
      if (!dragged.current) setOpenId(d.id);
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.shiftKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault();
        step(d, e.key === "ArrowRight" ? 1 : -1);
      }
    },
    onPointerCancel: () => {
      grab.current = null;
      setDrag(null);
    },
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || ask) return;
      const r = e.currentTarget.getBoundingClientRect();
      grab.current = { h: r.height, id: d.id, moved: false, over: null, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      const g = grab.current;
      const box = root.current?.getBoundingClientRect();
      if (!g || g.id !== d.id || !box) return;
      if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
      g.moved = true;
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.stage);
      g.over = ((hit as HTMLElement | undefined)?.dataset.stage as DealStage | undefined) ?? null;
      const b = board.current?.getBoundingClientRect();
      if (b && board.current) {
        if (e.clientX > b.right - 64) board.current.scrollLeft += 16;
        else if (e.clientX < b.left + 64) board.current.scrollLeft -= 16;
      }
      setDrag({ h: g.h, id: d.id, over: g.over, w: g.w, x: e.clientX - box.left - g.ox, y: e.clientY - box.top - g.oy });
    },
    onPointerUp: () => {
      const g = grab.current;
      grab.current = null;
      if (!g?.moved) return;
      dragged.current = true;
      setDrag(null);
      if (g.over) move(g.id, g.over);
      requestAnimationFrame(() => {
        dragged.current = false;
      });
    },
  });

  const onKey = (e: React.KeyboardEvent) => {
    if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea");
    if (e.key === "Escape" && typing) return (e.target as HTMLElement).blur();
    if (typing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      return undo();
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape" && ask) {
      setAsk(null);
      refocus();
    } else if (e.key === "Escape" && openId) {
      close();
    } else if (openId && (e.key === "o" || e.key === "O") && events.onOpenDeal) {
      e.preventDefault();
      host.current.onOpenDeal?.(openId);
    } else if (openId && (e.key === "j" || e.key === "k")) {
      e.preventDefault();
      const i = ordered.findIndex((d) => d.id === openId);
      const next = ordered[e.key === "j" ? Math.min(ordered.length - 1, i + 1) : Math.max(0, i - 1)];
      if (next && next.id !== openId) {
        setOpenId(next.id);
        root.current?.querySelector(`[data-deal="${next.id}"]`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest", inline: "nearest" });
      }
      panel.current?.focus({ preventScroll: true });
    } else if (e.key === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if ((e.key === "n" || e.key === "N") && !ask) {
      e.preventDefault();
      startAdding("lead");
    } else if (e.key === "v" || e.key === "V") {
      setView((v) => (v === "board" ? "table" : "board"));
    }
  };

  const asked = ask && deals.find((d) => d.id === ask.id);
  const rows = shown.toSorted((a, b) => {
    const k = sort.by;
    const av = k === "stage" ? STAGES.findIndex((x) => x.id === a.stage) : a[k];
    const bv = k === "stage" ? STAGES.findIndex((x) => x.id === b.stage) : b[k];
    return ((av < bv ? -1 : av > bv ? 1 : 0) || (a.id < b.id ? -1 : 1)) * sort.dir;
  });
  const ordered = view === "table" ? rows : STAGES.flatMap((s) => shown.filter((d) => d.stage === s.id).toSorted(byValue));
  const sortBy = (by: SortKey) => setSort((x) => (x.by === by ? { by, dir: x.dir === 1 ? -1 : 1 } : { by, dir: by === "monthly" ? -1 : 1 }));
  const startAdding = (stage: DealStage) => {
    setView("board");
    setAdding(stage);
    requestAnimationFrame(() => root.current?.querySelector(`[data-stage="${stage}"]`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest", inline: "nearest" }));
  };
  const add = (draft: Pick<Deal, "company" | "seats" | "monthly" | "location" | "owner">, stage: DealStage) => {
    const id = `new${counter.current++}`;
    const deal: Deal = {
      ...draft,
      activity: [log("stage", `Created in ${STAGE[stage].label}`)],
      contact: "",
      id,
      next: { due: addDays(today, 1), text: SUGGEST[stage][0] },
      since: today,
      stage,
      start: `${addMonths(today.slice(0, 7), 1)}-01`,
    };
    const hidden = (owners.length > 0 && !owners.includes(deal.owner)) || (places.length > 0 && !places.includes(deal.location)) || (q.length > 0 && !deal.company.toLowerCase().includes(q));
    commit([...deals, deal], `${deal.company} added to ${STAGE[stage].label}${hidden ? ", hidden by filters" : ""}`);
    setAdding(null);
    setFresh(id);
    refocus(id);
  };
  const opened = openId ? deals.find((d) => d.id === openId) : undefined;
  const close = () => {
    setOpenId(null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  const patch = (id: string, fn: (d: Deal) => Deal) => setDeals(deals.map((d) => (d.id === id ? fn(d) : d)), true);
  const forecastDeals = target && moving ? scoped.map((d) => (d.id === moving.id ? { ...d, stage: target } : d)) : scoped;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", drag && "cursor-grabbing select-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
        <h2 className="font-semibold text-sm">Pipeline</h2>
        <span className="text-muted-foreground text-xs tabular-nums">
          {open.length} open · {money(open.reduce((n, d) => n + d.monthly, 0))}/mo · {money(open.reduce((n, d) => n + d.monthly * STAGE[d.stage].p, 0))} weighted
        </span>
        <div className="ml-auto flex items-center gap-1.5">
          <SegmentedControl aria-label="View" onValueChange={(v) => v && setView(v as typeof view)} value={view}>
            <SegmentedControlItem size="sm" value="board">
              <KanbanIcon className="size-3.5" /> Board
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="table">
              <ListIcon className="size-3.5" /> Table
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search deals" className="w-52 pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search deals" ref={search} size="sm" value={query} />
          {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
        </div>
        <Button onClick={() => startAdding("lead")} size="sm">
          <PlusIcon className="size-3.5" variant="stroke" /> New deal
        </Button>
      </header>

      <Forecast currency={currency} deals={forecastDeals} money={money} preview={Boolean(target)} targets={targets} today={today} />

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2">
        <div aria-label="Owner" className="flex items-center" role="group">
          {staff.map((s) => {
            const on = owners.includes(s);
            return (
              <Tooltip key={s}>
                <TooltipTrigger
                  render={
                    <button
                      aria-label={s}
                      aria-pressed={on}
                      className={cn(
                        "focus-ring -ml-1 rounded-full ring-2 ring-background transition-[opacity,translate,box-shadow] duration-(--duration-fast) first:ml-0 hover:z-10 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0",
                        on ? "z-10 ring-primary" : owners.length > 0 && "opacity-40 hover:opacity-100",
                      )}
                      onClick={() => setOwners((all) => (on ? all.filter((x) => x !== s) : [...all, s]))}
                      type="button"
                    />
                  }
                >
                  <GradientAvatar name={s} size="md" />
                </TooltipTrigger>
                <TooltipContent>{s}</TooltipContent>
              </Tooltip>
            );
          })}
        </div>
        <span aria-hidden className="h-4 w-px bg-border" />
        <FilterChips
          all="All locations"
          aria-label="Location"
          multiple
          onValueChange={setPlaces}
          options={locations.map((l) => ({ count: deals.filter((d) => d.location === l && (!owners.length || owners.includes(d.owner)) && isOpen(d)).length, label: l, value: l }))}
          value={places}
        />
        <span aria-hidden className="h-4 w-px bg-border" />
        <button
          aria-pressed={action}
          className={cn(
            "focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors duration-(--duration-fast)",
            action ? "border-warning/50 bg-warning/12 text-warning-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
          )}
          onClick={() => setAction((a) => !a)}
          type="button"
        >
          <AlarmClockIcon className="size-3.5" /> Needs action
          <span className="font-mono text-2xs tabular-nums">{scoped.filter((d) => needsAction(d, today)).length}</span>
        </button>
        <AnimatePresence initial={false}>
          {anyFilter && (
            <motion.span animate={{ opacity: 1 }} exit={{ opacity: 0 }} initial={{ opacity: 0 }} transition={{ duration: duration.fast }}>
              <Button onClick={clear} size="xs" variant="ghost">
                <XIcon className="size-3" variant="stroke" /> Clear
              </Button>
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <ContentSwap className="flex min-h-0 flex-1 flex-col" id={view}>
        {view === "table" ? (
          <DealTable active={openId} money={money} onOpen={setOpenId} onSort={sortBy} q={q} rows={rows} sort={sort} today={today} />
        ) : (
          <div className="scrollbar-none flex min-h-0 flex-1 gap-3 overflow-x-auto overflow-y-hidden p-3" ref={board}>
            {STAGES.map((s) => {
              const cards = shown.filter((d) => d.stage === s.id).toSorted(byValue);
              const all = scoped.filter((d) => d.stage === s.id);
              const total = all.reduce((n, d) => n + d.monthly, 0);
              const closed = s.id === "won" || s.id === "lost";
              const landing = target === s.id && moving;
              const slotAt = landing ? cards.findIndex((d) => byValue(moving, d) < 0) : -2;
              const slot = (at: number) => (
                <AnimatePresence initial={false}>
                  {landing && (slotAt === at || (slotAt === -1 && at === cards.length)) && (
                    <motion.div
                      animate={{ height: drag?.h ?? 0, opacity: 1 }}
                      className={cn("shrink-0 rounded-lg border border-dashed", s.id === "lost" ? "border-destructive/40 bg-destructive/5" : s.id === "won" ? "border-success/50 bg-success/8" : "border-primary/40 bg-primary/5")}
                      exit={{ height: 0, opacity: 0 }}
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                    />
                  )}
                </AnimatePresence>
              );
              return (
                <section
                  aria-label={s.label}
                  className={cn(
                    "flex min-h-0 shrink-0 flex-col rounded-xl bg-sunken ring-1 ring-transparent transition-[background-color,box-shadow] duration-(--duration-fast)",
                    closed ? "w-64" : "w-72",
                    landing && (s.id === "lost" ? "bg-destructive/6 ring-destructive/30" : s.id === "won" ? "bg-success/8 ring-success/40" : "bg-selected ring-primary/30"),
                  )}
                  data-stage={s.id}
                  key={s.id}
                >
                  <header className="flex flex-col gap-1 px-3 pt-2.5 pb-2">
                    <div className="flex items-center gap-2">
                      <StatusDot tone={s.tone} />
                      <h3 className="font-medium text-sm">{s.label}</h3>
                      <span className="text-muted-foreground text-xs tabular-nums">{all.length}</span>
                      {!closed && (
                        <>
                          <span className="ml-auto font-mono text-2xs text-muted-foreground tabular-nums">{Math.round(s.p * 100)}%</span>
                          <Button aria-label={`Add a deal to ${s.label}`} className="-my-1 -mr-1.5" onClick={() => startAdding(s.id)} size="icon-xs" variant="ghost">
                            <PlusIcon className="size-3.5" variant="stroke" />
                          </Button>
                        </>
                      )}
                    </div>
                    <p className="flex items-baseline gap-1.5 text-xs tabular-nums">
                      <span className="font-medium">{short(total)}/mo</span>
                      <span className="text-muted-foreground">{s.id === "won" ? "signed" : s.id === "lost" ? "lost" : `· ${short(total * s.p)} weighted`}</span>
                      <AnimatePresence>
                        {landing && (
                          <motion.span
                            animate={{ opacity: 1, y: 0 }}
                            className={cn("ml-auto font-medium", s.id === "lost" ? "text-destructive" : s.id === "won" ? "text-success-foreground" : "text-primary")}
                            exit={{ opacity: 0, transition: { duration: duration.fast } }}
                            initial={reduce ? false : { opacity: 0, y: 3 }}
                            transition={{ duration: duration.fast, ease: ease.out }}
                          >
                            +{short(moving.monthly)}
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </p>
                  </header>
                  <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                    <AnimatePresence initial={false}>
                      {adding === s.id && (
                        <motion.div
                          animate={{ height: "auto", opacity: 1 }}
                          className="shrink-0 overflow-hidden"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          key="add"
                          transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                        >
                          <QuickAdd
                            currency={currency}
                            locations={locations}
                            onAdd={(draft) => add(draft, s.id)}
                            onCancel={() => {
                              setAdding(null);
                              refocus();
                            }}
                            staff={staff}
                            you={you}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                    {cards.map((d, i) => (
                      <React.Fragment key={d.id}>
                        {slot(i)}
                        <DealCard active={openId === d.id} cheer={cheer === d.id} deal={d} fresh={fresh === d.id} dragging={drag?.id === d.id} handlers={handlers(d)} money={money} q={q} today={today} />
                      </React.Fragment>
                    ))}
                    {slot(cards.length)}
                    {cards.length === 0 && !landing && adding !== s.id && (
                      <div className="grid min-h-20 place-items-center rounded-lg border border-dashed text-muted-foreground text-xs">{all.length ? "None match" : "No deals"}</div>
                    )}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </ContentSwap>

      <footer className="hidden items-center gap-3 border-t px-4 py-1.5 text-2xs text-muted-foreground md:flex">
        <span className="tabular-nums">
          {shown.length} of {deals.length} {deals.length === 1 ? "deal" : "deals"}
        </span>
        <span className="ml-auto flex items-center gap-1">
          <Kbd>/</Kbd> search <Kbd>N</Kbd> new <Kbd>V</Kbd> view <Kbd>J</Kbd>
          <Kbd>K</Kbd> step <Kbd>⇧←→</Kbd> move <Kbd>⌘Z</Kbd> undo
        </span>
      </footer>

      {shown.length === 0 && anyFilter && (
        <div className="pointer-events-none absolute inset-x-0 bottom-6 flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md">
            No deals match.
            <Button onClick={clear} size="xs" variant="outline">
              Clear filters
            </Button>
          </div>
        </div>
      )}

      <AnimatePresence>
        {opened && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label={opened.company}
            className="absolute inset-y-2 right-2 z-20 flex w-[min(26rem,calc(100%-1rem))] flex-col overflow-hidden rounded-xl border bg-popover shadow-lg outline-none"
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: 16 }}
            initial={reduce ? false : { opacity: 0, x: 16 }}
            ref={panelRef}
            tabIndex={-1}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <ContentSwap className="flex min-h-0 flex-1 flex-col" id={opened.id}>
              <DealPanel
                currency={currency}
                deal={opened}
                locations={locations}
                money={money}
                onClose={close}
                onOpen={events.onOpenDeal && (() => host.current.onOpenDeal?.(opened.id))}
                onCommit={(fn, text) => commit(deals.map((d) => (d.id === opened.id ? fn(d) : d)), text)}
                onLog={log}
                onMove={(to) => move(opened.id, to)}
                onPatch={(fn) => patch(opened.id, fn)}
                onTour={(t) => {
                  setBooked((all) => [...all, t]);
                  host.current.onTourBook?.(t, opened.id);
                }}
                staff={staff}
                today={today}
                tours={booked}
              />
            </ContentSwap>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* The copy that follows the pointer */}
      <AnimatePresence>
        {drag && moving && (
          <motion.div
            animate={{ rotate: reduce ? 0 : -1.5, scale: reduce ? 1 : 1.03 }}
            className="pointer-events-none absolute top-0 left-0 z-30"
            exit={{ opacity: 0, transition: { duration: duration.fast } }}
            initial={{ rotate: 0, scale: 1 }}
            style={{ width: drag.w, x: drag.x, y: drag.y }}
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            <div className="flex flex-col gap-2.5 rounded-lg border border-border-strong bg-card p-3 shadow-lg">
              <CardBody deal={moving} money={money} q="" today={today} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {ask && asked && (
          <motion.div
            animate={{ opacity: 1, scale: 1, y: 0 }}
            className="absolute z-40 w-72 origin-top"
            exit={{ opacity: 0, scale: 0.98, transition: { duration: duration.fast } }}
            initial={reduce ? false : { opacity: 0, scale: 0.97, y: -4 }}
            key={`${ask.kind}-${ask.id}`}
            style={{ left: ask.left, top: ask.top }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {ask.kind === "lost" ? (
              <LostAsk
                deal={asked}
                onCancel={() => {
                  setAsk(null);
                  refocus(asked.id);
                }}
                onConfirm={(reason, note) => markLost(asked.id, reason, note)}
              />
            ) : (
              <WonAsk
                deal={asked}
                money={money}
                onLater={() => {
                  setAsk(null);
                  refocus();
                }}
                onPick={(date) => setMoveIn(asked.id, date)}
                today={today}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={cn("absolute bottom-4 z-40 flex items-center gap-3 whitespace-nowrap rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md", opened ? "left-4" : "left-1/2 -translate-x-1/2")}
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            {toast.undo && (
              <button className="focus-ring flex items-center gap-1.5 rounded font-medium text-primary hover:underline" onClick={undo} type="button">
                Undo <Kbd>⌘Z</Kbd>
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

type Handlers = {
  onClick: () => void;
  onKeyDown: (e: React.KeyboardEvent) => void;
  onPointerCancel: () => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
};

const BURST = [0, 45, 90, 135, 180, 225, 270, 315];

/** One deal on the board. Drag it, or Shift and an arrow key, to move it. */
function DealCard({ deal: d, money, q, today, active, dragging, cheer, fresh, handlers }: { deal: Deal; money: (n: number) => string; q: string; today: string; active: boolean; dragging: boolean; cheer: boolean; fresh: boolean; handlers: Handlers }) {
  const reduce = useReducedMotion();
  return (
    <button
      aria-keyshortcuts="Shift+ArrowLeft Shift+ArrowRight"
      className={cn(
        "focus-ring group/card relative flex w-full shrink-0 cursor-grab flex-col gap-2.5 rounded-lg border bg-card p-3 text-left shadow-xs transition-[box-shadow,border-color,opacity] duration-(--duration-fast) hover:border-border-strong hover:shadow-sm",
        active && "border-primary/50 ring-1 ring-primary/30",
        dragging && "border-dashed opacity-40 shadow-none",
      )}
      data-deal={d.id}
      type="button"
      {...handlers}
    >
      <CardBody deal={d} money={money} q={q} today={today} />
      {fresh && (
        <motion.span
          animate={{ opacity: [0, 1, 0] }}
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-lg bg-primary/6 ring-2 ring-primary/40"
          initial={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: ease.out, times: [0, 0.15, 1] }}
        />
      )}
      {cheer && (
        <span aria-hidden className="pointer-events-none absolute inset-0">
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            className="absolute -inset-px rounded-lg ring-2 ring-success/60"
            initial={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: ease.out, times: [0, 0.2, 1] }}
          />
          {!reduce &&
            BURST.map((deg, i) => (
              <motion.span
                animate={{ opacity: [0, 1, 0], scale: [0.4, 1, 0.6], x: Math.cos((deg * Math.PI) / 180) * 26, y: Math.sin((deg * Math.PI) / 180) * 26 }}
                className={cn("absolute top-5 left-7 size-1.5 rounded-full", i % 2 ? "bg-primary" : "bg-success")}
                initial={{ opacity: 0, scale: 0.4, x: 0, y: 0 }}
                key={deg}
                transition={{ delay: 0.05, duration: 0.7, ease: ease.out }}
              />
            ))}
        </span>
      )}
    </button>
  );
}

const LOST_REASONS = ["Price", "Went elsewhere", "Too far", "Timing", "Size didn't fit", "No response"];

/** Asks why a deal was lost before it moves. 1–6 pick a reason, Enter confirms. */
function LostAsk({ deal, onCancel, onConfirm }: { deal: Deal; onCancel: () => void; onConfirm: (reason: string, note: string) => void }) {
  const [reason, setReason] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      aria-label={`Why was ${deal.company} lost?`}
      className="flex flex-col gap-2.5 rounded-xl border bg-popover p-3 shadow-lg outline-none"
      onKeyDown={(e) => {
        if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
        e.stopPropagation();
        const typing = e.target instanceof HTMLInputElement;
        if (e.key === "Escape") onCancel();
        else if (e.key === "Enter" && reason) {
          e.preventDefault();
          onConfirm(reason, note.trim());
        } else if (!typing && /^[1-6]$/.test(e.key)) setReason(LOST_REASONS[Number(e.key) - 1]);
      }}
      ref={focusOnMount}
      role="dialog"
      tabIndex={-1}
    >
      <p className="font-medium text-sm">
        Why was <span className="text-foreground">{deal.company}</span> lost?
      </p>
      <div className="flex flex-wrap gap-1.5">
        {LOST_REASONS.map((r, i) => (
          <button
            aria-pressed={reason === r}
            className={cn(
              "focus-ring inline-flex h-7 items-center gap-1.5 rounded-full border px-2 text-xs transition-colors duration-(--duration-fast)",
              reason === r ? "border-destructive/50 bg-destructive/8 text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
            )}
            key={r}
            onClick={() => setReason(r)}
            type="button"
          >
            <span className="font-mono text-2xs opacity-60">{i + 1}</span>
            {r}
          </button>
        ))}
      </div>
      <Input aria-label="Note" onChange={(e) => setNote(e.target.value)} placeholder="Add a note" size="sm" value={note} />
      <div className="flex justify-end gap-1.5">
        <Button onClick={onCancel} size="sm" variant="ghost">
          Keep it open
        </Button>
        <Button disabled={!reason} onClick={() => reason && onConfirm(reason, note.trim())} size="sm" variant="destructive">
          Mark lost
        </Button>
      </div>
    </div>
  );
}

/** After a win: when do they move in? */
function WonAsk({ deal, money, today, onPick, onLater }: { deal: Deal; money: (n: number) => string; today: string; onPick: (date: string) => void; onLater: () => void }) {
  const [date, setDate] = React.useState(deal.start > today ? deal.start : nextMonday(today));
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div
      aria-label={`${deal.company} won. Pick a move-in date.`}
      className="flex flex-col gap-3 rounded-xl border bg-popover p-3 shadow-lg outline-none"
      onKeyDown={(e) => {
        if (!(e.target instanceof Node) || !e.currentTarget.contains(e.target)) return;
        e.stopPropagation();
        if (e.key === "Escape") onLater();
      }}
      ref={focusOnMount}
      role="dialog"
      tabIndex={-1}
    >
      <div className="flex items-start gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-success/12 text-success-foreground">
          <TrophyIcon className="size-4" />
        </span>
        <div className="min-w-0">
          <p className="truncate font-medium text-sm">{deal.company} signed</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            {money(deal.monthly)}/mo · {deal.seats} {deal.seats === 1 ? "seat" : "seats"} · {deal.location}
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-muted-foreground text-xs">Move-in</span>
        <DatePick onChange={setDate} options={moveInOptions(deal, today)} today={today} value={date} />
      </div>
      <div className="flex justify-end gap-1.5">
        <Button onClick={onLater} size="sm" variant="ghost">
          Later
        </Button>
        <Button onClick={() => onPick(date)} size="sm">
          Move in {shortDay(date)}
        </Button>
      </div>
    </div>
  );
}

/** A few likely days as chips, and a calendar for any other. */
function DatePick({ value, onChange, options, today, label = "Pick a date" }: { value: string; onChange: (date: string) => void; options: { date: string; label: string }[]; today: string; label?: string }) {
  const [open, setOpen] = React.useState(false);
  const custom = !options.some((o) => o.date === value);
  return (
    <div className="flex flex-wrap items-center gap-1">
      {options.map((o) => (
        <button
          aria-pressed={o.date === value}
          className={cn(
            "focus-ring inline-flex h-6 items-center rounded-md border px-2 text-xs transition-colors duration-(--duration-fast)",
            o.date === value ? "border-primary/50 bg-selected text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
          )}
          key={o.date}
          onClick={() => onChange(o.date)}
          title={weekDay(o.date)}
          type="button"
        >
          {o.label}
        </button>
      ))}
      <Popover onOpenChange={setOpen} open={open}>
        <PopoverTrigger
          render={
            <button
              aria-label={label}
              className={cn(
                "focus-ring inline-flex h-6 items-center gap-1 rounded-md border px-1.5 text-xs transition-colors duration-(--duration-fast)",
                custom ? "border-primary/50 bg-selected text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
              )}
              type="button"
            />
          }
        >
          <CalendarIcon className="size-3" />
          {custom && shortDay(value)}
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            defaultMonth={value.slice(0, 7)}
            min={today}
            mode="single"
            onValueChange={(v) => {
              if (typeof v === "string") {
                onChange(v);
                setOpen(false);
              }
            }}
            today={today}
            value={value}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function CardBody({ deal: d, money, q, today }: { deal: Deal; money: (n: number) => string; q: string; today: string }) {
  const days = daysBetween(d.since, today);
  const stale = isOpen(d) && days > STALE_AFTER;
  const due = d.next && dueOf(d.next.due, today);
  return (
    <>
      <div className="flex items-start gap-2.5">
        <GradientAvatar name={d.company} shape="square" size="lg" variant="initials" />
        <div className="min-w-0 flex-1">
          <p className={cn("truncate font-medium text-sm leading-tight", d.stage === "lost" && "text-muted-foreground")}>
            <Highlight query={q} text={d.company} />
          </p>
          <p className="mt-0.5 truncate text-muted-foreground text-xs">
            <Highlight query={q} text={d.contact || "No contact yet"} />
          </p>
        </div>
        <GradientAvatar name={d.owner} size="sm" />
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        <span className={cn("font-semibold tabular-nums", d.stage === "lost" && "text-muted-foreground line-through decoration-muted-foreground/50")}>{money(d.monthly)}</span>
        <span className="text-muted-foreground">
          /mo · {d.seats} {d.seats === 1 ? "seat" : "seats"}
        </span>
        <span className="ml-auto flex min-w-0 items-center gap-1 text-muted-foreground">
          <MapPinIcon className="size-3 shrink-0" />
          <span className="truncate">{d.location}</span>
        </span>
      </div>
      <div className="flex items-center gap-1.5 border-t border-dashed pt-2 text-xs">
        {d.stage === "won" ? (
          <span className="flex min-w-0 items-center gap-1.5 text-success-foreground">
            <TrophyIcon className="size-3.5 shrink-0" />
            <span className="truncate">Moves in {weekDay(d.start)}</span>
          </span>
        ) : d.stage === "lost" ? (
          <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
            <BanIcon className="size-3.5 shrink-0" />
            <span className="truncate">{d.lostReason ?? "No reason given"}</span>
          </span>
        ) : d.next && due ? (
          <span className={cn("flex min-w-0 items-center gap-1.5", due.tone === "late" ? "text-destructive" : due.tone === "today" ? "text-warning-foreground" : "text-muted-foreground")}>
            {due.tone === "late" ? <AlarmClockIcon className="size-3.5 shrink-0" /> : <CalendarIcon className="size-3.5 shrink-0" />}
            <span className="shrink-0 font-medium">{due.label}</span>
            <span className="truncate text-foreground/80">{d.next.text}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1.5 text-warning-foreground">
            <AlarmClockIcon className="size-3.5" /> No next step
          </span>
        )}
        {isOpen(d) && (
          <span className={cn("ml-auto flex shrink-0 items-center gap-1 font-mono text-2xs tabular-nums", stale ? "text-warning-foreground" : "text-muted-foreground")} title={`${days} ${days === 1 ? "day" : "days"} in this stage`}>
            {stale && <span aria-hidden className="size-1.5 rounded-full bg-warning" />}
            {days}d
          </span>
        )}
      </div>
    </>
  );
}

/** Committed, weighted and best case for the next three months, against target. */
function Forecast({ currency, deals, money, preview, targets, today }: { currency: string; deals: Deal[]; money: (n: number) => string; preview: boolean; targets: Record<string, number>; today: string }) {
  const reduce = useReducedMotion();
  const format = React.useMemo<Intl.NumberFormatOptions>(() => ({ currency, maximumFractionDigits: 0, style: "currency" }), [currency]);
  const first = addMonths(today.slice(0, 7), 1);
  const months = [0, 1, 2].map((i) => {
    const key = addMonths(first, i);
    const inMonth = deals.filter((d) => d.start.startsWith(key));
    const committed = inMonth.filter((d) => d.stage === "won").reduce((n, d) => n + d.monthly, 0);
    const open = inMonth.filter(isOpen);
    return {
      best: committed + open.reduce((n, d) => n + d.monthly, 0),
      committed,
      key,
      target: targets[key] ?? 0,
      weighted: committed + open.reduce((n, d) => n + d.monthly * STAGE[d.stage].p, 0),
    };
  });
  const scale = Math.max(1, ...months.map((m) => Math.max(m.best, m.target))) * 1.08;
  const bar = (v: number) => ({ scaleX: Math.min(1, v / scale) });
  const move = reduce ? { duration: 0 } : { duration: duration.panel, ease: ease.out };

  return (
    <div aria-label="Forecast" className={cn("grid grid-cols-1 divide-y border-b transition-colors duration-(--duration-base) sm:grid-cols-3 sm:divide-x sm:divide-y-0", preview && "bg-selected/40")} role="group">
      {months.map((m) => {
        const pct = m.target ? Math.round((m.weighted / m.target) * 100) : 0;
        const hit = m.target > 0 && m.weighted >= m.target;
        return (
          <div className="flex flex-col gap-2 px-4 py-3" key={m.key}>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="font-medium">{monthName(m.key)}</span>
              <span className={cn("flex items-center gap-1 tabular-nums", hit ? "text-success-foreground" : "text-muted-foreground")}>
                {hit && <CheckIcon className="size-3" variant="stroke" />}
                {pct}% of {money(m.target)}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <NumberTicker className="font-semibold text-lg leading-none" duration={0.5} options={format} value={m.weighted} />
              <span className="text-muted-foreground text-xs">weighted</span>
            </div>
            <div className="relative h-2 overflow-hidden rounded-full bg-muted">
              <motion.span animate={bar(m.best)} className="absolute inset-0 origin-left rounded-full bg-primary/15" initial={false} transition={move} />
              <motion.span animate={bar(m.weighted)} className="absolute inset-0 origin-left rounded-full bg-primary/45" initial={false} transition={move} />
              <motion.span animate={bar(m.committed)} className="absolute inset-0 origin-left rounded-full bg-primary" initial={false} transition={move} />
              {m.target > 0 && (
                <motion.span animate={{ x: `${(m.target / scale) * 100}%` }} aria-hidden className="absolute inset-0" initial={false} transition={move}>
                  <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-1/2 bg-foreground/70" />
                </motion.span>
              )}
            </div>
            <div className="flex gap-3 text-2xs text-muted-foreground tabular-nums">
              <span className="flex items-center gap-1">
                <span aria-hidden className="size-1.5 rounded-full bg-primary" /> Committed {money(m.committed)}
              </span>
              <span className="flex items-center gap-1">
                <span aria-hidden className="size-1.5 rounded-full bg-primary/25" /> Best case {money(m.best)}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}


const KIND: Record<DealActivity["kind"], { icon: React.ComponentType<{ className?: string }>; label: string }> = {
  call: { icon: MessageCircleIcon, label: "Call" },
  email: { icon: MailIcon, label: "Email" },
  note: { icon: NotebookPenIcon, label: "Note" },
  stage: { icon: ArrowRightIcon, label: "Stage" },
  tour: { icon: BuildingIcon, label: "Tour" },
};
const SUGGEST: Record<DealStage, string[]> = {
  lead: ["Call to qualify", "Book a tour", "Send the brochure"],
  lost: ["Check in next quarter"],
  negotiating: ["Send the contract", "Agree the terms"],
  proposal: ["Chase the proposal", "Review it on a call"],
  tour: ["Follow up after the tour", "Send a proposal"],
  won: ["Plan the move-in", "Order key cards"],
};
const OPEN_STAGES = STAGES.filter((s) => s.id !== "lost");
const hm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const guessKind = (text: string): DealActivity["kind"] => (/call|phone|ring/i.test(text) ? "call" : /tour|visit/i.test(text) ? "tour" : /email|send|sent|mail/i.test(text) ? "email" : "note");
const when = (at: string, today: string) => {
  const day = at.slice(0, 10);
  const n = daysBetween(day, today);
  const time = at.slice(11, 16);
  if (n === 0) return `Today ${time}`;
  if (n === 1) return `Yesterday ${time}`;
  if (n > 1 && n < 7) return `${dayName(day).slice(0, 3)} ${time}`;
  return shortDay(day);
};
/** The next few working days, from tomorrow. */
const workingDays = (today: string, count: number) => {
  const out: string[] = [];
  for (let d = addDays(today, 1); out.length < count; d = addDays(d, 1)) {
    const wd = new Date(epoch(d)).getUTCDay();
    if (wd !== 0 && wd !== 6) out.push(d);
  }
  return out;
};

interface PanelProps {
  deal: Deal;
  staff: string[];
  locations: string[];
  tours: PipelineTour[];
  today: string;
  currency: string;
  money: (n: number) => string;
  onPatch: (fn: (d: Deal) => Deal) => void;
  onCommit: (fn: (d: Deal) => Deal, text: string) => void;
  onMove: (to: DealStage) => void;
  onLog: (kind: DealActivity["kind"], text: string) => DealActivity;
  onTour: (tour: PipelineTour) => void;
  onClose: () => void;
  /** Opens the deal in the host's own page. */
  onOpen?: () => void;
}

/** Everything about one deal: its numbers, its next step and what happened so far. */
function DealPanel({ deal: d, staff, locations, tours, today, currency, money, onPatch, onCommit, onMove, onLog, onTour, onClose, onOpen }: PanelProps) {
  const reduce = useReducedMotion();
  const [touring, setTouring] = React.useState(false);
  const days = workingDays(today, 5);
  const [day, setDay] = React.useState(days[0]);
  const [slot, setSlot] = React.useState<Slot | null>(null);
  const [draft, setDraft] = React.useState("");
  const [kind, setKind] = React.useState<DealActivity["kind"]>("note");
  const [nextText, setNextText] = React.useState("");
  const stage = STAGE[d.stage];
  const due = d.next && dueOf(d.next.due, today);
  const dueOptions = [
    { date: today, label: "Today" },
    { date: addDays(today, 1), label: "Tomorrow" },
    { date: nextMonday(today), label: "Monday" },
    { date: addDays(today, 7), label: "In a week" },
  ].filter((o, i, all) => all.findIndex((x) => x.date === o.date) === i);
  const booked = tours.filter((t) => t.date === day && t.location === d.location).map((t) => ({ end: t.end, label: "Tour", start: t.start }));
  const timeline = d.activity.toSorted((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));

  const addNote = () => {
    const text = draft.trim();
    if (!text) return;
    onPatch((x) => ({ ...x, activity: [onLog(kind, text), ...x.activity] }));
    setDraft("");
  };
  const setNext = (text: string, date = addDays(today, 1)) => {
    if (!text.trim()) return;
    onPatch((x) => ({ ...x, next: { due: date, text: text.trim() } }));
    setNextText("");
  };
  const propose = () => {
    if (!slot) return;
    const text = `Tour at ${d.location}, ${hm(slot.start)}`;
    onTour({ date: day, end: slot.end, location: d.location, start: slot.start });
    onCommit((x) => ({ ...x, activity: [onLog("email", `Proposed a tour: ${weekDay(day)}, ${hm(slot.start)}–${hm(slot.end)} at ${x.location}`), ...x.activity], next: { due: day, text } }), `Tour proposed to ${d.company}`);
    setTouring(false);
    setSlot(null);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-start gap-3 border-b p-4">
        <GradientAvatar name={d.company} shape="square" size="xl" variant="initials" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{d.company}</p>
          <p className="truncate text-muted-foreground text-xs">{d.contact || "No contact yet"}</p>
        </div>
        <span className="hidden items-center gap-0.5 sm:flex">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd>
        </span>
        {onOpen && (
          <Tooltip>
            <TooltipTrigger render={<Button aria-label={`Open ${d.company}`} onClick={onOpen} size="icon-sm" variant="ghost" />}>
              <ArrowUpRightIcon className="size-3.5" variant="stroke" />
            </TooltipTrigger>
            <TooltipContent>
              Open <Kbd>O</Kbd>
            </TooltipContent>
          </Tooltip>
        )}
        <Button aria-label="Close" onClick={onClose} size="icon-sm" variant="ghost">
          <XIcon className="size-3.5" variant="stroke" />
        </Button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        {/* Stage */}
        {d.stage === "lost" ? (
          <div className="flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
            <BanIcon className="size-4 shrink-0 text-destructive" />
            <span className="min-w-0 flex-1 truncate">
              Lost{d.lostFrom && ` at ${STAGE[d.lostFrom].label}`} · {d.lostReason ?? "No reason"}
            </span>
            <Button onClick={() => onMove(d.lostFrom ?? "lead")} size="xs" variant="outline">
              <RotateCcwIcon className="size-3" /> Reopen
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <StageStepper onChange={(label) => onMove(OPEN_STAGES.find((s) => s.label === label)?.id ?? d.stage)} stages={OPEN_STAGES.map((s) => s.label)} value={stage.label} />
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground tabular-nums">
                {daysBetween(d.since, today)} {daysBetween(d.since, today) === 1 ? "day" : "days"} in {stage.label.toLowerCase()}
              </span>
              {d.stage !== "won" && (
                <button className="focus-ring rounded text-muted-foreground hover:text-destructive" onClick={() => onMove("lost")} type="button">
                  Mark lost
                </button>
              )}
            </div>
          </div>
        )}

        {/* Numbers */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-3.5">
          <Field
            aside={
              <span className="tabular-nums">
                {money(d.monthly * stage.p)} weighted at {Math.round(stage.p * 100)}%
              </span>
            }
            className="col-span-2"
            label="Monthly"
          >
            <MoneyInput aria-label="Monthly value" currency={currency} min={0} onValueChange={(v) => onPatch((x) => ({ ...x, monthly: v ?? 0 }))} per={{ count: d.seats, period: "month", unit: ["seat", "seats"] }} value={d.monthly} />
          </Field>
          <Field label="Seats">
            <NumberInput aria-label="Seats" max={200} min={1} onValueChange={(v) => onPatch((x) => ({ ...x, seats: v ?? 1 }))} value={d.seats} />
          </Field>
          <Field label={d.stage === "won" ? "Moves in" : "Expected start"}>
            <DatePick label="Pick the start date" onChange={(v) => onPatch((x) => ({ ...x, start: v }))} options={NO_DATES} today={today} value={d.start} />
          </Field>
          <Field label="Owner">
            <Menu>
              <MenuTrigger render={<Button className="w-full justify-start" size="sm" variant="outline" />}>
                <GradientAvatar name={d.owner} size="xs" />
                <span className="truncate">{d.owner}</span>
                <ChevronDownIcon className="ml-auto size-3 text-muted-foreground" variant="stroke" />
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup onValueChange={(v) => onCommit((x) => ({ ...x, owner: String(v) }), `${d.company} handed to ${String(v).split(" ")[0]}`)} value={d.owner}>
                  {staff.map((s) => (
                    <MenuRadioItem key={s} value={s}>
                      {s}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          </Field>
          <Field label="Location">
            <Menu>
              <MenuTrigger render={<Button className="w-full justify-start" size="sm" variant="outline" />}>
                <MapPinIcon className="size-3.5 text-muted-foreground" />
                <span className="truncate">{d.location}</span>
                <ChevronDownIcon className="ml-auto size-3 text-muted-foreground" variant="stroke" />
              </MenuTrigger>
              <MenuContent>
                <MenuRadioGroup onValueChange={(v) => onPatch((x) => ({ ...x, location: String(v) }))} value={d.location}>
                  {locations.map((l) => (
                    <MenuRadioItem key={l} value={l}>
                      {l}
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
          </Field>
        </div>

        {/* Next step */}
        <section aria-label="Next step" className="flex flex-col gap-2.5 rounded-lg border bg-card p-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium">Next step</span>
            {due && (
              <span className={cn("ml-auto font-medium", due.tone === "late" ? "text-destructive" : due.tone === "today" ? "text-warning-foreground" : "text-muted-foreground")}>{due.label}</span>
            )}
          </div>
          <ContentSwap className="flex flex-col gap-2.5" id={d.next ? "set" : "empty"}>
            {d.next ? (
              <>
                <Input aria-label="Next step" onChange={(e) => onPatch((x) => (x.next ? { ...x, next: { ...x.next, text: e.target.value } } : x))} size="sm" value={d.next.text} />
                <DatePick label="Pick the due date" onChange={(v) => onPatch((x) => (x.next ? { ...x, next: { ...x.next, due: v } } : x))} options={dueOptions} today={today} value={d.next.due} />
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    onClick={() => {
                      const text = d.next?.text ?? "";
                      onCommit((x) => ({ ...x, activity: [onLog(guessKind(text), text), ...x.activity], next: undefined }), `Done: ${text}`);
                    }}
                    size="sm"
                    variant="secondary"
                  >
                    <CheckIcon className="size-3.5" variant="stroke" /> Done
                  </Button>
                  {isOpen(d) && (
                    <Button aria-expanded={touring} onClick={() => setTouring((t) => !t)} size="sm" variant={touring ? "secondary" : "ghost"}>
                      <BuildingIcon className="size-3.5" /> Propose a tour
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <>
                <form
                  className="flex gap-1.5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    setNext(nextText);
                  }}
                >
                  <Input aria-label="What's next" onChange={(e) => setNextText(e.target.value)} placeholder="What's next?" size="sm" value={nextText} />
                  <Button disabled={!nextText.trim()} size="sm" type="submit" variant="secondary">
                    Set
                  </Button>
                </form>
                <div className="flex flex-wrap gap-1">
                  {SUGGEST[d.stage].map((s) => (
                    <button className="focus-ring inline-flex h-6 items-center gap-1 rounded-md border border-dashed px-2 text-muted-foreground text-xs hover:border-border-strong hover:text-foreground" key={s} onClick={() => setNext(s)} type="button">
                      <PlusIcon className="size-3" variant="stroke" /> {s}
                    </button>
                  ))}
                  {isOpen(d) && (
                    <button className="focus-ring inline-flex h-6 items-center gap-1 rounded-md border border-dashed px-2 text-muted-foreground text-xs hover:border-border-strong hover:text-foreground" onClick={() => setTouring(true)} type="button">
                      <BuildingIcon className="size-3" /> Propose a tour
                    </button>
                  )}
                </div>
              </>
            )}
          </ContentSwap>
          <AnimatePresence initial={false}>
            {touring && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
              >
                <div className="flex flex-col gap-2.5 border-t border-dashed pt-2.5">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className="font-medium">Tour at {d.location}</span>
                    <span className="ml-auto text-muted-foreground">{booked.length ? `${booked.length} booked` : "All free"}</span>
                  </div>
                  <div aria-label="Day" className="scrollbar-none flex gap-1 overflow-x-auto overflow-y-hidden" role="group">
                    {days.map((x) => (
                      <button
                        aria-pressed={x === day}
                        className={cn(
                          "focus-ring flex shrink-0 flex-col items-center rounded-md border px-2 py-1 text-xs transition-colors duration-(--duration-fast)",
                          x === day ? "border-primary/50 bg-selected" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
                        )}
                        key={x}
                        onClick={() => {
                          setDay(x);
                          setSlot(null);
                        }}
                        type="button"
                      >
                        <span className="text-2xs">{dayName(x).slice(0, 3)}</span>
                        <span className="font-medium tabular-nums">{Number(x.slice(8))}</span>
                      </button>
                    ))}
                  </div>
                  <SlotPicker aria-label="Tour time" booked={booked} closes={19 * 60} onValueChange={setSlot} opens={8 * 60} step={30} value={slot} />
                  <Button disabled={!slot} onClick={propose} size="sm" variant="secondary">
                    <SendIcon className="size-3.5" /> {slot ? `Propose ${dayName(day).slice(0, 3)} ${hm(slot.start)}` : "Pick a time"}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Activity */}
        <section aria-label="Activity" className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <SegmentedControl aria-label="Kind" onValueChange={(v) => v && setKind(v as DealActivity["kind"])} value={kind}>
              {(["note", "call", "email"] as const).map((k) => {
                const Icon = KIND[k].icon;
                return (
                  <SegmentedControlItem key={k} size="sm" value={k}>
                    <Icon className="size-3.5" /> {KIND[k].label}
                  </SegmentedControlItem>
                );
              })}
            </SegmentedControl>
            <Textarea
              aria-label="Add to the timeline"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  addNote();
                }
              }}
              placeholder={kind === "note" ? "Add a note" : kind === "call" ? "How did the call go?" : "What did you send?"}
              value={draft}
            />
            <div className="flex justify-end">
              <Button disabled={!draft.trim()} onClick={addNote} size="sm" variant="secondary">
                Add <Kbd>⌘↵</Kbd>
              </Button>
            </div>
          </div>
          <ol className="relative flex flex-col">
            <span aria-hidden className="absolute top-3 bottom-3 left-3 w-px bg-border" />
            <AnimatePresence initial={false}>
              {timeline.map((a) => {
                const Icon = KIND[a.kind].icon;
                return (
                  <motion.li
                    animate={{ height: "auto", opacity: 1 }}
                    className="relative overflow-hidden"
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    key={a.id}
                    transition={{ duration: duration.base, ease: ease.out }}
                  >
                    <div className="flex gap-3 pb-3">
                      <span className={cn("relative grid size-6 shrink-0 place-items-center rounded-full border bg-background", a.kind === "stage" ? "text-muted-foreground" : "text-foreground")}>
                        <Icon className="size-3" />
                      </span>
                      <div className="min-w-0 flex-1 pt-0.5">
                        <p className={cn("text-sm leading-snug", a.kind === "stage" && "text-muted-foreground")}>{a.text}</p>
                        <p className="mt-0.5 text-2xs text-muted-foreground tabular-nums">
                          {a.by.split(" ")[0]} · {when(a.at, today)}
                        </p>
                      </div>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ol>
        </section>
      </div>
    </div>
  );
}

const NO_DATES: { date: string; label: string }[] = [];

function Field({ label, aside, className, children }: { label: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="flex items-baseline justify-between gap-2 text-muted-foreground text-xs">
        {label}
        {aside}
      </span>
      {children}
    </div>
  );
}

type SortKey = "company" | "stage" | "owner" | "monthly" | "start";

/** Every shown deal as a row, sorted by any column with a header button. */
function DealTable({ rows, sort, onSort, active, onOpen, money, q, today }: { rows: Deal[]; sort: { by: SortKey; dir: 1 | -1 }; onSort: (by: SortKey) => void; active: string | null; onOpen: (id: string) => void; money: (n: number) => string; q: string; today: string }) {
  const th = (by: SortKey, label: string, align?: "right") => (
    <th aria-sort={sort.by === by ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={cn("whitespace-nowrap py-2 pr-5 font-normal", align === "right" && "text-right")}>
      <button className={cn("focus-ring inline-flex items-center gap-1 rounded hover:text-foreground", sort.by === by && "text-foreground")} onClick={() => onSort(by)} type="button">
        {label}
        {sort.dir === 1 ? <ArrowUpIcon className={cn("size-3", sort.by !== by && "opacity-0")} /> : <ArrowDownIcon className={cn("size-3", sort.by !== by && "opacity-0")} />}
      </button>
    </th>
  );
  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 z-10 bg-background/95 text-left text-muted-foreground text-xs backdrop-blur">
          <tr className="border-b">
            <th className="w-4" />
            {th("company", "Company")}
            {th("stage", "Stage")}
            {th("monthly", "Monthly", "right")}
            <th className="whitespace-nowrap py-2 pr-5 text-right font-normal">Weighted</th>
            <th className="py-2 pr-5 font-normal">Seats</th>
            <th className="py-2 pr-5 font-normal">Location</th>
            {th("owner", "Owner")}
            {th("start", "Start")}
            <th className="py-2 pr-5 font-normal">Next step</th>
            <th className="whitespace-nowrap py-2 pr-4 text-right font-normal">In stage</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => {
            const due = d.next && dueOf(d.next.due, today);
            const days = daysBetween(d.since, today);
            const stale = isOpen(d) && days > STALE_AFTER;
            return (
              <tr
                className={cn("cursor-pointer border-b transition-colors duration-(--duration-fast)", active === d.id ? "bg-accent" : "hover:bg-accent/50", d.stage === "lost" && "text-muted-foreground")}
                data-deal={d.id}
                key={d.id}
                onClick={() => onOpen(d.id)}
              >
                <td className="w-4" />
                <td className="max-w-0 min-w-48 py-2 pr-5">
                  <button className="focus-ring flex w-full min-w-0 items-center gap-2 rounded text-left" onClick={() => onOpen(d.id)} type="button">
                    <GradientAvatar name={d.company} shape="square" size="md" variant="initials" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        <Highlight query={q} text={d.company} />
                      </span>
                      <span className="block truncate text-muted-foreground text-xs">{d.contact || "No contact yet"}</span>
                    </span>
                  </button>
                </td>
                <td className="whitespace-nowrap py-2 pr-5">
                  <StatusPill tone={STAGE[d.stage].tone}>{STAGE[d.stage].label}</StatusPill>
                </td>
                <td className={cn("whitespace-nowrap py-2 pr-5 text-right font-medium tabular-nums", d.stage === "lost" && "line-through decoration-muted-foreground/50")}>{money(d.monthly)}</td>
                <td className="whitespace-nowrap py-2 pr-5 text-right text-muted-foreground tabular-nums">{money(d.monthly * STAGE[d.stage].p)}</td>
                <td className="py-2 pr-5 tabular-nums">{d.seats}</td>
                <td className="whitespace-nowrap py-2 pr-5 text-muted-foreground">{d.location}</td>
                <td className="whitespace-nowrap py-2 pr-5">
                  <span className="flex items-center gap-1.5">
                    <GradientAvatar name={d.owner} size="xs" />
                    <span className="text-muted-foreground">{d.owner.split(" ")[0]}</span>
                  </span>
                </td>
                <td className="whitespace-nowrap py-2 pr-5 text-muted-foreground tabular-nums">{shortDay(d.start)}</td>
                <td className="max-w-0 min-w-44 py-2 pr-5 text-xs">
                  {d.stage === "won" ? (
                    <span className="text-success-foreground">Moves in {weekDay(d.start)}</span>
                  ) : d.stage === "lost" ? (
                    <span>{d.lostReason ?? "No reason given"}</span>
                  ) : d.next && due ? (
                    <span className="flex min-w-0 gap-1.5">
                      <span className={cn("shrink-0 font-medium", due.tone === "late" ? "text-destructive" : due.tone === "today" ? "text-warning-foreground" : "text-muted-foreground")}>{due.label}</span>
                      <span className="truncate">{d.next.text}</span>
                    </span>
                  ) : (
                    <span className="text-warning-foreground">No next step</span>
                  )}
                </td>
                <td className={cn("whitespace-nowrap py-2 pr-4 text-right font-mono text-2xs tabular-nums", stale ? "text-warning-foreground" : "text-muted-foreground")}>
                  {isOpen(d) ? (
                    <span className="inline-flex items-center gap-1">
                      {stale && <span aria-hidden className="size-1.5 rounded-full bg-warning" />}
                      {days}d
                    </span>
                  ) : (
                    "–"
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
        {rows.length > 0 && (
          <tfoot>
            <tr className="text-muted-foreground text-xs">
              <td />
              <td className="py-2 pr-5">{rows.length} {rows.length === 1 ? "deal" : "deals"}</td>
              <td />
              <td className="py-2 pr-5 text-right font-medium text-foreground tabular-nums">{money(rows.filter((d) => d.stage !== "lost").reduce((n, d) => n + d.monthly, 0))}</td>
              <td className="py-2 pr-5 text-right tabular-nums">{money(rows.reduce((n, d) => n + d.monthly * STAGE[d.stage].p, 0))}</td>
              <td className="py-2 pr-5 tabular-nums">{rows.filter((d) => d.stage !== "lost").reduce((n, d) => n + d.seats, 0)}</td>
              <td colSpan={5} />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

/** A deal in a few fields, added at the top of a column. Enter adds, Escape cancels. */
function QuickAdd({ currency, locations, staff, you, onAdd, onCancel }: { currency: string; locations: string[]; staff: string[]; you: string; onAdd: (draft: Pick<Deal, "company" | "seats" | "monthly" | "location" | "owner">) => void; onCancel: () => void }) {
  const [company, setCompany] = React.useState("");
  const [seats, setSeats] = React.useState<number | null>(4);
  const [monthly, setMonthly] = React.useState("");
  const [location, setLocation] = React.useState(locations[0] ?? "");
  const [owner, setOwner] = React.useState(staff.includes(you) ? you : (staff[0] ?? you));
  const symbol = new Intl.NumberFormat("en-IE", { currency, style: "currency" }).formatToParts(0).find((x) => x.type === "currency")?.value ?? currency;
  const estimate = (seats ?? 1) * PER_SEAT;
  const submit = () => {
    if (!company.trim()) return;
    const value = Number(monthly.replace(/[^\d.]/g, ""));
    onAdd({ company: company.trim(), location, monthly: value > 0 ? value : estimate, owner, seats: seats ?? 1 });
  };
  return (
    // Escape cancels from any field; the fields keep their own keys.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <form
      aria-label="New deal"
      className="flex flex-col gap-2 rounded-lg border border-primary/40 bg-card p-2.5 shadow-sm"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <Input aria-label="Company" onChange={(e) => setCompany(e.target.value)} placeholder="Company" ref={focusOnMount} size="sm" value={company} />
      <div className="grid grid-cols-2 gap-1.5">
        <NumberInput aria-label="Seats" max={200} min={1} onValueChange={setSeats} value={seats} />
        <InputGroup className="gap-1 px-2">
          <InputGroupText className="text-xs">{symbol}</InputGroupText>
          <Input aria-label="Monthly value" className="tabular-nums" inputMode="decimal" onChange={(e) => setMonthly(e.target.value)} placeholder={estimate.toLocaleString("en-IE")} size="sm" value={monthly} />
          <InputGroupText className="text-2xs">/mo</InputGroupText>
        </InputGroup>
      </div>
      <div aria-label="Location" className="flex flex-wrap gap-1" role="group">
        {locations.map((l) => (
          <button
            aria-pressed={l === location}
            className={cn(
              "focus-ring inline-flex h-6 items-center rounded-md border px-2 text-xs transition-colors duration-(--duration-fast)",
              l === location ? "border-primary/50 bg-selected text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
            )}
            key={l}
            onClick={() => setLocation(l)}
            type="button"
          >
            {l}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-1">
        <Menu>
          <MenuTrigger render={<Button aria-label={`Owner: ${owner}`} className="-ml-1" size="xs" variant="ghost" />}>
            <GradientAvatar name={owner} size="xs" />
            <span className="text-muted-foreground">{owner.split(" ")[0]}</span>
          </MenuTrigger>
          <MenuContent>
            <MenuRadioGroup onValueChange={(v) => setOwner(String(v))} value={owner}>
              {staff.map((x) => (
                <MenuRadioItem key={x} value={x}>
                  {x}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <Button className="ml-auto" onClick={onCancel} size="xs" variant="ghost">
          Cancel
        </Button>
        <Button disabled={!company.trim()} size="xs" type="submit" variant="secondary">
          Add
        </Button>
      </div>
    </form>
  );
}

/** A rough monthly price per seat, for a deal added without a value. */
const PER_SEAT = 300;

/** Moves focus into a question as it opens, so its keys reach it. */
function focusOnMount(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
}
