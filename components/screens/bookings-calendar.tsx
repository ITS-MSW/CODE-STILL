"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { ChevronLeftIcon, ChevronRightIcon, CopyIcon, MinusIcon, PlusIcon, Repeat2Icon, TriangleAlertIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { statusTone } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type BookingKind = "room" | "event" | "tour" | "maintenance";

export interface CalendarBooking {
  id: string;
  title: string;
  kind: BookingKind;
  location: string;
  member?: string;
  /** First day, YYYY-MM-DD. */
  start: string;
  /** Last day, for bookings over several days. */
  end?: string;
  time?: string;
  /** Repeats every week until this day. */
  repeat?: { until: string };
  /** Days of a repeating booking that left the series, by original date: the day it moved to, or "skip". Matches onOccurrenceChange. */
  overrides?: Record<string, string | "skip">;
  tentative?: boolean;
  cancelled?: boolean;
}

export interface BookingsCalendarProps {
  bookings: CalendarBooking[];
  locations: string[];
  /** Today, YYYY-MM-DD. */
  today: string;
  /** Month shown first, YYYY-MM, for restoring the view after a remount. Defaults to today's month. */
  initialMonth?: string;
  /** Another month was opened, YYYY-MM. */
  onMonthChange?: (month: string) => void;
  /** A booking was added from the new booking panel. */
  onCreate?: (booking: CalendarBooking) => void | Promise<void>;
  /** A booking was copied a week later. The copy never repeats. */
  onDuplicate?: (booking: CalendarBooking, sourceId: string) => void | Promise<void>;
  /** A booking, or a whole series, moved; undo fires it again with the old dates. */
  onMove?: (bookingId: string, dates: Pick<CalendarBooking, "start" | "end" | "repeat">) => void | Promise<void>;
  /** A booking, or a whole series, was cancelled. */
  onCancel?: (bookingId: string) => void | Promise<void>;
  /** A tentative booking was confirmed. */
  onConfirm?: (bookingId: string) => void | Promise<void>;
  /** The title changed, sent once typing pauses. */
  onRename?: (bookingId: string, title: string) => void | Promise<void>;
  /**
   * One day of a repeating booking changed, by its original date: moved to
   * another day, "skip" when only that one was cancelled, or null when undo
   * puts it back in step with the series.
   */
  onOccurrenceChange?: (bookingId: string, date: string, override: string | "skip" | null) => void | Promise<void>;
  /** Undo took away a booking that was added or copied. */
  onCreateUndo?: (bookingId: string) => void | Promise<void>;
  /** Undo brought a cancelled booking back. */
  onCancelUndo?: (bookingId: string) => void | Promise<void>;
  /** Undo made a confirmed booking tentative again. */
  onConfirmUndo?: (bookingId: string) => void | Promise<void>;
  className?: string;
}

type Occ = { key: string; id: string; start: string; end: string; booking: CalendarBooking };
type Selection = { type: "day"; date: string } | { type: "event"; key: string } | { type: "new"; date: string };
type Drag = { key: string; id: string; from: string; over: string; x: number; y: number; moved: boolean };

const DAY = 86_400_000;
const LANES = 3;
const KINDS: { value: BookingKind; label: string; tone: keyof typeof statusTone }[] = [
  { label: "Rooms", tone: "violet", value: "room" },
  { label: "Events", tone: "amber", value: "event" },
  { label: "Tours", tone: "teal", value: "tour" },
  { label: "Works", tone: "gray", value: "maintenance" },
];
const TIMES = [
  { label: "Morning", value: "09:00–12:00" },
  { label: "Afternoon", value: "13:00–17:00" },
  { label: "Evening", value: "18:00–21:00" },
  { label: "All day", value: "All day" },
];
const ms = (d: string) => Date.parse(`${d}T00:00:00Z`);
const add = (d: string, n: number) => new Date(ms(d) + n * DAY).toISOString().slice(0, 10);
const diff = (a: string, b: string) => Math.round((ms(b) - ms(a)) / DAY);
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const monthKey = (m: { y: number; m: number }) => `${m.y}-${String(m.m + 1).padStart(2, "0")}`;
const sameDates = (a: CalendarBooking, b: CalendarBooking) => a.start === b.start && a.end === b.end && a.repeat?.until === b.repeat?.until;

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};
/** Overrides live in the screen's own map, keyed booking@date, so they can't travel with a copy. */
const withoutOverrides = (b: CalendarBooking): CalendarBooking => {
  const copy = { ...b };
  delete copy.overrides;
  return copy;
};
const overridesOf = (bookings: CalendarBooking[]) =>
  Object.fromEntries(bookings.flatMap((b) => (b.repeat ? Object.entries(b.overrides ?? {}).map(([date, to]) => [`${b.id}@${date}`, to] as const) : [])));
const toneOf = (k: BookingKind) => statusTone[KINDS.find((x) => x.value === k)?.tone ?? "gray"];

function monthWeeks(y: number, m: number) {
  const first = new Date(Date.UTC(y, m, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const start = add(first.toISOString().slice(0, 10), -offset);
  const last = new Date(Date.UTC(y, m + 1, 0)).toISOString().slice(0, 10);
  const weeks: string[][] = [];
  for (let w = start; w <= last; w = add(w, 7)) weeks.push(Array.from({ length: 7 }, (_, i) => add(w, i)));
  return weeks;
}

/**
 * A month of bookings across every location. Bookings over several days
 * run as one bar; repeating ones fill each week. Drag a booking to
 * another day, and for a repeating one choose this day or the whole
 * series. Click a day for its agenda, or add a booking with a clash
 * check. Filter by location and kind. Arrows move between days, N adds,
 * T jumps to today, [ and ] change month, and every change can be undone.
 */
export function BookingsCalendar({
  bookings: start,
  locations,
  today,
  initialMonth,
  onMonthChange,
  onCreate,
  onDuplicate,
  onMove,
  onCancel,
  onConfirm,
  onRename,
  onOccurrenceChange,
  onCreateUndo,
  onCancelUndo,
  onConfirmUndo,
  className,
}: BookingsCalendarProps) {
  const reduce = useReducedMotion();
  const [list, setList] = React.useState(() => start.map(withoutOverrides));
  const [skips, setSkips] = React.useState<Record<string, string>>(() => overridesOf(start));
  const [month, setMonthState] = React.useState(() => {
    const from = /^\d{4}-(0[1-9]|1[0-2])$/.test(initialMonth ?? "") ? `${initialMonth}-01` : today;
    return { m: Number(from.slice(5, 7)) - 1, y: Number(from.slice(0, 4)) };
  });
  const renames = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const [places, setPlaces] = React.useState<string[]>([]);
  const [kinds, setKinds] = React.useState<BookingKind[]>(KINDS.map((k) => k.value));
  const [sel, setSel] = React.useState<Selection>({ date: today, type: "day" });
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [pending, setPending] = React.useState<{ id: string; occ: string; delta: number } | null>(null);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: [CalendarBooking[], Record<string, string>] } | null>(null);
  const [created, setCreated] = React.useState<string | null>(null);
  const counter = React.useRef(1);
  const root = React.useRef<HTMLDivElement>(null);
  // Keeps the keys working after a panel or dialog that held focus closes.
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const weeks = monthWeeks(month.y, month.m);
  const first = weeks[0]?.[0] ?? today;
  const last = weeks.at(-1)?.[6] ?? today;
  const say = (text: string, undoable = true) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo: undoable ? [list, skips] : undefined }));
  const setMonth = (next: { y: number; m: number }) => {
    if (next.y === month.y && next.m === month.m) return;
    setMonthState(next);
    emit(onMonthChange, monthKey(next));
  };
  /** Waits for typing to pause before telling the host about a new title. */
  const rename = (id: string, title: string) => {
    setList((all) => all.map((b) => (b.id === id ? { ...b, title } : b)));
    clearTimeout(renames.current.get(id));
    renames.current.set(
      id,
      setTimeout(() => {
        renames.current.delete(id);
        emit(onRename, id, title);
      }, 500),
    );
  };
  /** A new booking id that a host's own ids can't clash with. */
  const freshId = () => {
    while (list.some((b) => b.id === `n${counter.current}`)) counter.current++;
    return `n${counter.current++}`;
  };
  /** Puts back an undo snapshot and tells the host everything that moved back. */
  const restore = ([before, beforeSkips]: [CalendarBooking[], Record<string, string>]) => {
    const now = new Map(list.map((b) => [b.id, b]));
    const then = new Set(before.map((b) => b.id));
    for (const b of list) if (!then.has(b.id)) emit(onCreateUndo, b.id);
    for (const b of before) {
      const cur = now.get(b.id);
      if (!cur) continue;
      if (cur.cancelled && !b.cancelled) emit(onCancelUndo, b.id);
      if (!sameDates(cur, b)) emit(onMove, b.id, { end: b.end, repeat: b.repeat, start: b.start });
      if (!cur.tentative && b.tentative) emit(onConfirmUndo, b.id);
      if (cur.title !== b.title) {
        // A title still waiting to be sent would otherwise land after the undo.
        clearTimeout(renames.current.get(b.id));
        renames.current.delete(b.id);
        emit(onRename, b.id, b.title);
      }
    }
    for (const key of new Set([...Object.keys(skips), ...Object.keys(beforeSkips)])) {
      if (skips[key] === beforeSkips[key]) continue;
      const [id = "", date = ""] = key.split("@");
      emit(onOccurrenceChange, id, date, beforeSkips[key] ?? null);
    }
    setList(before);
    setSkips(beforeSkips);
  };

  // Every occurrence that touches the visible weeks.
  const occs: Occ[] = [];
  for (const b of list) {
    if (b.cancelled || !kinds.includes(b.kind) || (places.length && !places.includes(b.location))) continue;
    const len = b.end ? diff(b.start, b.end) : 0;
    const starts: string[] = [];
    if (b.repeat) for (let d = b.start; d <= b.repeat.until; d = add(d, 7)) starts.push(d);
    else starts.push(b.start);
    for (const s0 of starts) {
      const key = `${b.id}@${s0}`;
      const moved = skips[key];
      if (moved === "skip") continue;
      let s = moved ?? s0;
      if (drag?.key === key && drag.moved) s = add(s, diff(drag.from, drag.over));
      const e = add(s, len);
      if (e < first || s > last) continue;
      occs.push({ booking: b, end: e, id: b.id, key, start: s });
    }
  }
  occs.sort((a, b) => (a.start === b.start ? diff(a.start, a.end) > diff(b.start, b.end) ? -1 : 1 : a.start < b.start ? -1 : 1));
  const onDay = (d: string) => occs.filter((o) => o.start <= d && o.end >= d);

  const layout = (week: string[]) => {
    const grid: boolean[][] = [];
    const segs: { occ: Occ; col: number; span: number; lane: number }[] = [];
    for (const o of occs) {
      if (o.end < week[0] || o.start > week[6]) continue;
      const s = o.start < week[0] ? week[0] : o.start;
      const e = o.end > week[6] ? week[6] : o.end;
      const col = diff(week[0], s);
      const span = diff(s, e) + 1;
      let lane = 0;
      while (grid[lane]?.slice(col, col + span).some(Boolean)) lane++;
      grid[lane] ??= Array(7).fill(false);
      for (let c = col; c < col + span; c++) grid[lane][c] = true;
      segs.push({ col, lane, occ: o, span });
    }
    return segs;
  };

  const shift = (n: number) => {
    const t = month.m + n;
    setMonth({ m: (t + 12) % 12, y: month.y + Math.floor(t / 12) });
  };
  const focusDate = sel.type === "event" ? occs.find((o) => o.key === sel.key)?.start ?? today : sel.date;
  const goTo = (d: string) => {
    setSel({ date: d, type: "day" });
    const y = Number(d.slice(0, 4));
    const m = Number(d.slice(5, 7)) - 1;
    setMonth({ m, y });
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) return;
    const step: Record<string, number> = { ArrowDown: 7, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7 };
    if (e.key in step) {
      e.preventDefault();
      goTo(add(focusDate, step[e.key] ?? 0));
    } else if (e.key === "[" || e.key === "]") shift(e.key === "[" ? -1 : 1);
    else if (e.key === "t") goTo(today);
    else if (e.key === "n" || (e.key === "Enter" && sel.type === "day")) {
      e.preventDefault();
      setSel({ date: focusDate, type: "new" });
    } else if (e.key === "Escape") setSel({ date: focusDate, type: "day" });
    else if ((e.key === "Delete" || e.key === "Backspace") && sel.type === "event") cancelOcc(sel.key);
  };

  function cancelOcc(key: string, series = false) {
    const o = occs.find((x) => x.key === key);
    if (!o) return;
    say(`Cancelled ${o.booking.title}${series ? " and its repeats" : ""}`);
    if (o.booking.repeat && !series) {
      setSkips((s) => ({ ...s, [key]: "skip" }));
      emit(onOccurrenceChange, o.id, key.split("@")[1] ?? o.start, "skip");
    } else {
      setList((all) => all.map((b) => (b.id === o.id ? { ...b, cancelled: true } : b)));
      emit(onCancel, o.id);
    }
    setSel({ date: o.start, type: "day" });
  }
  const moveBooking = (id: string, delta: number) => {
    const b = list.find((x) => x.id === id);
    if (!b) return;
    const dates = { end: b.end && add(b.end, delta), repeat: b.repeat && { until: add(b.repeat.until, delta) }, start: add(b.start, delta) };
    setList((all) => all.map((x) => (x.id === id ? { ...x, ...dates } : x)));
    emit(onMove, id, dates);
    // A day that left the series moves with it, so it stays moved or skipped.
    const own = Object.entries(skips).filter(([key]) => key.startsWith(`${id}@`));
    if (!b.repeat || !own.length) return;
    const next = { ...skips };
    for (const [key] of own) delete next[key];
    for (const [key, to] of own) next[`${id}@${add(key.slice(id.length + 1), delta)}`] = to === "skip" ? to : add(to, delta);
    for (const [key] of own) if (!(key in next)) emit(onOccurrenceChange, id, key.slice(id.length + 1), null);
    for (const [key, to] of own) emit(onOccurrenceChange, id, add(key.slice(id.length + 1), delta), to === "skip" ? to : add(to, delta));
    setSkips(next);
  };

  const down = (e: React.PointerEvent, o: Occ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ from: o.start, id: o.id, key: o.key, moved: false, over: o.start, x: e.clientX, y: e.clientY });
  };
  const move = (e: React.PointerEvent) => {
    if (!drag) return;
    const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4;
    const cell = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.day) as HTMLElement | undefined;
    const over = cell?.dataset.day ?? drag.over;
    if (far !== drag.moved || over !== drag.over) setDrag({ ...drag, moved: drag.moved || far, over });
  };
  const up = () => {
    if (!drag) return;
    const delta = diff(drag.from, drag.over);
    const b = list.find((x) => x.id === drag.id);
    if (!drag.moved) setSel({ key: drag.key, type: "event" });
    else if (delta !== 0 && b) {
      if (b.repeat) setPending({ delta, id: b.id, occ: drag.key });
      else {
        say(`Moved ${b.title} to ${fmt(add(drag.from, delta), { day: "numeric", month: "short", weekday: "short" })}`);
        moveBooking(b.id, delta);
        setSel({ key: `${b.id}@${add(b.start, delta)}`, type: "event" });
      }
    }
    setDrag(null);
  };

  const selected = sel.type === "event" ? occs.find((o) => o.key === sel.key) : undefined;
  const count = (p: string) => list.filter((b) => !b.cancelled && b.location === p && kinds.includes(b.kind)).length;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative grid min-h-0 grid-rows-[minmax(0,1fr)_auto] overflow-hidden rounded-2xl border bg-background outline-none lg:grid-cols-[1fr_20rem] lg:grid-rows-1", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <section className="flex min-h-0 min-w-0 flex-col">
        <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
          <h1 className="w-44 font-semibold text-lg tracking-tight tabular-nums">{fmt(`${month.y}-${String(month.m + 1).padStart(2, "0")}-01`, { month: "long", year: "numeric" })}</h1>
          <div className="flex items-center">
            <Button aria-label="Previous month" onClick={() => shift(-1)} size="icon-sm" variant="ghost">
              <ChevronLeftIcon className="size-4" />
            </Button>
            <Button onClick={() => goTo(today)} size="sm" variant="outline">
              Today
            </Button>
            <Button aria-label="Next month" onClick={() => shift(1)} size="icon-sm" variant="ghost">
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <FilterChips all="Everywhere" aria-label="Locations" multiple onValueChange={setPlaces} options={locations.map((l) => ({ count: count(l), label: l, value: l }))} value={places} />
          </div>
        </header>
        <div className="flex items-center gap-1 border-b px-4 py-1.5">
          {KINDS.map((k) => {
            const on = kinds.includes(k.value);
            return (
              <button
                aria-pressed={on}
                className={cn("focus-ring flex items-center gap-1.5 rounded-md px-2 py-1 text-xs transition-colors", statusTone[k.tone], on ? "text-foreground" : "text-muted-foreground/60 line-through")}
                key={k.value}
                onClick={() => setKinds((all) => (on ? all.filter((x) => x !== k.value) : [...all, k.value]))}
                type="button"
              >
                <span className={cn("size-2 rounded-full bg-(--tone) transition-opacity", !on && "opacity-30")} />
                {k.label}
              </button>
            );
          })}
          <span className="ml-auto hidden items-center gap-1 text-muted-foreground text-xs sm:flex">
            <Kbd>N</Kbd> add <Kbd>[</Kbd>
            <Kbd>]</Kbd> month
          </span>
        </div>

        <div className="grid grid-cols-7 border-b text-muted-foreground text-xs">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <span className="px-2 py-1.5" key={d}>
              {d}
            </span>
          ))}
        </div>

        <ContentSwap className="grid min-h-0 flex-1 auto-rows-[minmax(6.25rem,1fr)] overflow-y-auto max-sm:auto-rows-[minmax(7rem,1fr)]" id={`${month.y}-${month.m}`}>
          {weeks.map((week) => {
            const segs = layout(week);
            return (
              <div className="relative grid grid-cols-7 border-b last:border-b-0" key={week[0]}>
                {week.map((d, i) => {
                  const out = Number(d.slice(5, 7)) - 1 !== month.m;
                  const hidden = segs.filter((s) => s.lane >= LANES && s.col <= i && s.col + s.span > i).length;
                  const picked = (sel.type !== "event" && sel.date === d) || (drag?.moved && drag.over === d);
                  return (
                    <div
                      className={cn("group relative border-r p-1.5 transition-colors duration-(--duration-fast) last:border-r-0", i >= 5 && "bg-muted/30", out && "text-muted-foreground/50", picked && "bg-accent", drag?.moved && drag.over === d && "ring-2 ring-primary/40 ring-inset")}
                      data-day={d}
                      key={d}
                    >
                      <button
                        aria-current={d === today ? "date" : undefined}
                        aria-label={fmt(d, { day: "numeric", month: "long", weekday: "long" })}
                        className={cn("focus-ring grid size-6 place-items-center rounded-full text-xs tabular-nums transition-colors hover:bg-accent", d === today && "bg-primary font-medium text-primary-foreground hover:bg-primary")}
                        onClick={() => setSel({ date: d, type: "day" })}
                        type="button"
                      >
                        {Number(d.slice(8))}
                      </button>
                      <button
                        aria-label={`Add a booking on ${fmt(d, { day: "numeric", month: "long" })}`}
                        className="focus-ring absolute top-1.5 right-1.5 grid size-5 place-items-center rounded text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                        onClick={() => setSel({ date: d, type: "new" })}
                        type="button"
                      >
                        <PlusIcon className="size-3" variant="stroke" />
                      </button>
                      {hidden > 0 && (
                        <button aria-label={`${hidden} more`} className="focus-ring absolute bottom-1 left-1.5 rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setSel({ date: d, type: "day" })} type="button">
                          +{hidden}
                          <span className="max-sm:hidden"> more</span>
                        </button>
                      )}
                    </div>
                  );
                })}
                {segs
                  .filter((s) => s.lane < LANES)
                  // A steady order, so a bar being dragged is never moved in the page and keeps the pointer.
                  .toSorted((a, b) => (a.occ.key < b.occ.key ? -1 : 1))
                  .map((s) => {
                    const o = s.occ;
                    const isSel = selected?.key === o.key;
                    const starts = o.start >= week[0];
                    const ends = o.end <= week[6];
                    return (
                      <motion.button
                        animate={{ opacity: 1, scale: 1 }}
                        aria-label={o.booking.title}
                        className={cn(
                          "absolute flex h-5 touch-none select-none items-center gap-1 overflow-hidden px-1.5 text-left text-xs max-sm:px-1",
                          toneOf(o.booking.kind),
                          "bg-(--tone)/14 text-foreground hover:bg-(--tone)/22 dark:bg-(--tone)/20",
                          o.booking.tentative && "border border-(--tone)/50 border-dashed bg-transparent",
                          starts ? "rounded-l-md" : "rounded-l-none",
                          ends ? "rounded-r-md" : "rounded-r-none",
                          isSel && "ring-2 ring-ring",
                          drag?.key === o.key && drag.moved ? "z-10 cursor-grabbing opacity-90 shadow-md" : "cursor-grab",
                        )}
                        initial={reduce || created !== o.id ? false : { opacity: 0, scale: 0.9 }}
                        key={o.key}
                        layout={reduce || drag ? false : "position"}
                        onPointerDown={(e) => down(e, o)}
                        onPointerMove={move}
                        onPointerUp={up}
                        style={{ left: `calc(${(s.col / 7) * 100}% + 4px)`, top: 30 + s.lane * 22, width: `calc(${(s.span / 7) * 100}% - 8px)` }}
                        transition={{ duration: duration.base, ease: ease.out }}
                        type="button"
                      >
                        <span className="size-1.5 shrink-0 rounded-full bg-(--tone)" />
                        {o.booking.repeat && <Repeat2Icon className="size-3 shrink-0 text-muted-foreground max-sm:hidden" />}
                        {/* Under 640px a bar keeps its title only when it spans enough days to show it. */}
                        <span className={cn("truncate", s.span < 3 && "max-sm:hidden")}>{o.booking.title}</span>
                      </motion.button>
                    );
                  })}
              </div>
            );
          })}
        </ContentSwap>
      </section>

      <aside className="flex max-h-64 min-h-0 flex-col overflow-y-auto border-t bg-card/40 lg:max-h-none lg:border-t-0 lg:border-l">
        <ContentSwap className="flex flex-col gap-4 p-4" id={sel.type === "event" ? sel.key : `${sel.type}-${sel.date}`}>
          {sel.type === "event" && selected ? (
            <EventPanel
              occ={selected}
              onCancel={(series) => cancelOcc(selected.key, series)}
              onClose={() => setSel({ date: selected.start, type: "day" })}
              onConfirm={() => {
                say(`${selected.booking.title} confirmed`);
                setList((all) => all.map((b) => (b.id === selected.id ? { ...b, tentative: false } : b)));
                emit(onConfirm, selected.id);
              }}
              onDuplicate={() => {
                const id = freshId();
                const at = add(selected.start, 7);
                say(`Copied to ${fmt(at, { day: "numeric", month: "short" })}`);
                const copy = { ...selected.booking, end: selected.booking.end && add(at, diff(selected.start, selected.end)), id, repeat: undefined, start: at };
                setList((all) => [...all, copy]);
                emit(onDuplicate, copy, selected.id);
                setCreated(id);
                goTo(at);
              }}
              onRename={(title) => rename(selected.id, title)}
            />
          ) : sel.type === "new" ? (
            <NewBooking
              bookings={list}
              date={sel.date}
              locations={locations}
              onCancel={() => {
                setSel({ date: sel.date, type: "day" });
                refocus();
              }}
              onSave={(b) => {
                const id = freshId();
                say(`Added ${b.title}`);
                const booking = { ...b, id };
                setList((all) => [...all, booking]);
                emit(onCreate, booking);
                setCreated(id);
                setSel({ key: `${id}@${b.start}`, type: "event" });
                refocus();
              }}
            />
          ) : (
            <DayPanel date={sel.type === "day" ? sel.date : today} occs={onDay(sel.type === "day" ? sel.date : today)} onAdd={() => setSel({ date: focusDate, type: "new" })} onPick={(key) => setSel({ key, type: "event" })} today={today} />
          )}
        </ContentSwap>
      </aside>

      {/* This day or the series */}
      <AnimatePresence>
        {pending && (
          <motion.div animate={{ opacity: 1 }} className="absolute inset-0 z-30 grid place-items-center bg-background/50 backdrop-blur-[2px]" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }}>
            <motion.div animate={{ opacity: 1, scale: 1 }} aria-label="Move a repeating booking" className="flex w-72 flex-col gap-3 rounded-xl border bg-popover p-4 shadow-lg" initial={reduce ? false : { opacity: 0, scale: 0.96 }} role="dialog" transition={spring.snappy}>
              <p className="font-medium text-sm">Move a repeating booking</p>
              <div className="flex flex-col gap-1.5">
                <Button
                  onClick={() => {
                    const o = pending.occ;
                    const from = skips[o] ?? o.split("@")[1] ?? "";
                    const to = add(from, pending.delta);
                    say(`Moved one ${list.find((b) => b.id === pending.id)?.title} to ${fmt(to, { day: "numeric", month: "short" })}`);
                    setSkips((s) => ({ ...s, [o]: to }));
                    emit(onOccurrenceChange, pending.id, o.split("@")[1] ?? from, to);
                    setSel({ key: o, type: "event" });
                    setPending(null);
                    refocus();
                  }}
                  size="sm"
                  variant="outline"
                >
                  Only this one
                </Button>
                <Button
                  onClick={() => {
                    say(`Moved every ${list.find((b) => b.id === pending.id)?.title}`);
                    moveBooking(pending.id, pending.delta);
                    setPending(null);
                    refocus();
                  }}
                  size="sm"
                  variant="outline"
                >
                  The whole series
                </Button>
                <Button
                  onClick={() => {
                    setPending(null);
                    refocus();
                  }}
                  size="sm"
                  variant="ghost"
                >
                  Leave it
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            {toast.undo && (
              <button
                className="focus-ring rounded font-medium text-primary hover:underline"
                onClick={() => {
                  if (toast.undo) restore(toast.undo);
                  setToast(null);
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

function DayPanel({ date, occs, today, onPick, onAdd }: { date: string; occs: Occ[]; today: string; onPick: (key: string) => void; onAdd: () => void }) {
  return (
    <>
      <div>
        <p className="text-muted-foreground text-xs">{date === today ? "Today" : fmt(date, { weekday: "long" })}</p>
        <p className="font-semibold text-lg tracking-tight">{fmt(date, { day: "numeric", month: "long" })}</p>
      </div>
      {occs.length === 0 ? (
        <p className="text-muted-foreground text-sm">Nothing booked.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {occs.map((o) => (
            <li key={o.key}>
              <button className={cn("focus-ring flex w-full items-start gap-2.5 rounded-lg p-2 text-left transition-colors hover:bg-accent", toneOf(o.booking.kind))} onClick={() => onPick(o.key)} type="button">
                <span className="mt-1.5 size-2 shrink-0 rounded-full bg-(--tone)" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-sm">{o.booking.title}</span>
                  <span className="block truncate text-muted-foreground text-xs">
                    {o.booking.time ?? "All day"} · {o.booking.location}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button className="self-start" onClick={onAdd} size="sm">
        <PlusIcon className="size-3.5" variant="stroke" /> Add booking
      </Button>
    </>
  );
}

interface EventPanelProps {
  occ: Occ;
  onClose: () => void;
  onCancel: (series: boolean) => void;
  onConfirm: () => void;
  onDuplicate: () => void;
  onRename: (title: string) => void;
}

function EventPanel({ occ, onClose, onCancel, onConfirm, onDuplicate, onRename }: EventPanelProps) {
  const b = occ.booking;
  const kind = KINDS.find((k) => k.value === b.kind);
  const span = occ.start === occ.end ? fmt(occ.start, { day: "numeric", month: "long", weekday: "long" }) : `${fmt(occ.start, { day: "numeric", month: "short", weekday: "short" })} – ${fmt(occ.end, { day: "numeric", month: "short", weekday: "short" })}`;
  return (
    <>
      <div className="flex items-center gap-2">
        <span className={cn("flex items-center gap-1.5 text-muted-foreground text-xs", toneOf(b.kind))}>
          <span className="size-2 rounded-full bg-(--tone)" /> {kind?.label.replace(/s$/, "")}
          {b.tentative && " · not confirmed"}
        </span>
        <button aria-label="Close" className="focus-ring ml-auto rounded p-1 text-muted-foreground hover:text-foreground" onClick={onClose} type="button">
          <XIcon className="size-3.5" variant="stroke" />
        </button>
      </div>
      <input aria-label="Title" className="-mx-1 rounded-md bg-transparent px-1 font-semibold text-lg tracking-tight outline-none hover:bg-accent focus-visible:bg-accent" maxLength={60} onChange={(e) => onRename(e.target.value)} value={b.title} />
      <dl className="flex flex-col gap-2.5 text-sm">
        <Line label="When">
          {span}
          {b.time && <span className="block text-muted-foreground">{b.time}</span>}
        </Line>
        <Line label="Where">{b.location}</Line>
        {b.member && <Line label="For">{b.member}</Line>}
        {b.repeat && (
          <Line label="Repeats">
            Every {fmt(b.start, { weekday: "long" })} until {fmt(b.repeat.until, { day: "numeric", month: "short" })}
          </Line>
        )}
      </dl>
      <div className="flex flex-wrap gap-2">
        {b.tentative && (
          <Button onClick={onConfirm} size="sm">
            Confirm
          </Button>
        )}
        <Button onClick={onDuplicate} size="sm" variant="outline">
          <CopyIcon className="size-3.5" /> Copy to next week
        </Button>
      </div>
      <div className="flex flex-col gap-1 border-t pt-3">
        <Button className="justify-start text-destructive" onClick={() => onCancel(false)} size="sm" variant="ghost">
          {b.repeat ? "Cancel this one" : "Cancel booking"}
        </Button>
        {b.repeat && (
          <Button className="justify-start text-destructive" onClick={() => onCancel(true)} size="sm" variant="ghost">
            Cancel the series
          </Button>
        )}
      </div>
    </>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[4.5rem_1fr] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

interface NewBookingProps {
  date: string;
  locations: string[];
  bookings: CalendarBooking[];
  onSave: (b: Omit<CalendarBooking, "id">) => void;
  onCancel: () => void;
}

function NewBooking({ date, locations, bookings, onSave, onCancel }: NewBookingProps) {
  const [title, setTitle] = React.useState("");
  const [place, setPlace] = React.useState(locations[0] ?? "");
  const [kind, setKind] = React.useState<BookingKind>("room");
  const [time, setTime] = React.useState(TIMES[0]?.value ?? "");
  const [days, setDays] = React.useState(1);
  const [weekly, setWeekly] = React.useState(false);
  const end = add(date, days - 1);
  const clash = bookings.find((b) => !b.cancelled && b.location === place && (b.kind === "maintenance" || b.kind === "event") && b.start <= end && (b.end ?? b.start) >= date);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ end: days > 1 ? end : undefined, kind, location: place, repeat: weekly ? { until: add(date, 28) } : undefined, start: date, time, title: title.trim() || "New booking" });
      }}
    >
      <div className="flex items-center">
        <div>
          <p className="text-muted-foreground text-xs">New booking</p>
          <p className="font-semibold text-lg tracking-tight">{fmt(date, { day: "numeric", month: "long", weekday: "short" })}</p>
        </div>
        <button aria-label="Close" className="focus-ring ml-auto self-start rounded p-1 text-muted-foreground hover:text-foreground" onClick={onCancel} type="button">
          <XIcon className="size-3.5" variant="stroke" />
        </button>
      </div>
      <Input aria-label="What is it" maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="What is it?" ref={focusOnMount} value={title} />
      <SegmentedControl aria-label="Location" onValueChange={(v) => v && setPlace(v)} value={place}>
        {locations.map((l) => (
          <SegmentedControlItem key={l} size="sm" value={l}>
            {l.split(" ")[0]}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <SegmentedControl aria-label="Kind" onValueChange={(v) => v && setKind(v as BookingKind)} value={kind}>
        {KINDS.slice(0, 3).map((k) => (
          <SegmentedControlItem key={k.value} size="sm" value={k.value}>
            {k.label.replace(/s$/, "")}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Time">
        {TIMES.map((t) => (
          <button
            aria-checked={time === t.value}
            className={cn("focus-ring rounded-md border px-2 py-1 text-xs transition-colors", time === t.value ? "border-ring/50 bg-accent text-foreground" : "text-muted-foreground hover:bg-accent")}
            key={t.value}
            onClick={() => setTime(t.value)}
            role="radio"
            type="button"
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>Days</span>
        <span className="flex items-center gap-1">
          <Button aria-label="Fewer days" disabled={days <= 1} onClick={() => setDays((d) => d - 1)} size="icon-xs" variant="ghost">
            <MinusIcon variant="stroke" />
          </Button>
          <span className="w-5 text-center tabular-nums">{days}</span>
          <Button aria-label="More days" disabled={days >= 5 || weekly} onClick={() => setDays((d) => d + 1)} size="icon-xs" variant="ghost">
            <PlusIcon variant="stroke" />
          </Button>
        </span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span>Every week for a month</span>
        <Switch aria-label="Repeat every week" checked={weekly} disabled={days > 1} onCheckedChange={setWeekly} />
      </div>
      <AnimatePresence initial={false}>
        {clash && (
          <motion.p animate={{ height: "auto", opacity: 1 }} className="flex items-start gap-2 overflow-hidden text-warning-foreground text-xs" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} key={clash.id}>
            <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-warning" />
            {clash.title} is on at {place} then.
          </motion.p>
        )}
      </AnimatePresence>
      <Button type="submit">Add booking</Button>
    </form>
  );
}

function focusOnMount(el: HTMLInputElement | null) {
  el?.focus({ preventScroll: true });
}
