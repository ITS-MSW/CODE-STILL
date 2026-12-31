"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import { CircleAlertIcon, CopyIcon, MinusIcon, PlusIcon, Trash2Icon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type WeekEventKind = "tour" | "meeting" | "event" | "focus";

export interface WeekEvent {
  id: string;
  /** 0 is the first day shown. */
  day: number;
  /** Minutes from midnight. */
  start: number;
  end: number;
  title: string;
  people: string[];
  kind: WeekEventKind;
}

export interface TeamWeekProps {
  week: string;
  days: string[];
  /** Minutes from midnight. */
  opens: number;
  closes: number;
  today: number;
  /** Minutes from midnight, today. */
  now?: number;
  team: string[];
  events: WeekEvent[];
  /** Whole days someone is away. */
  away?: { person: string; day: number; note: string }[];
  /** Who new events are for by default. */
  you?: string;
  /** An event was added: dragged out, booked from a free time, copied, or New. */
  onCreate?: (event: WeekEvent) => void;
  /** An event moved to another day or time (drag, arrow keys, undo). */
  onMove?: (id: string, to: Pick<WeekEvent, "day" | "start" | "end">) => void;
  /** An event's length changed (bottom edge, − and +, undo). */
  onResize?: (id: string, to: Pick<WeekEvent, "start" | "end">) => void;
  /** An event's title, kind or people changed; only the changed fields. Titles settle after typing stops. */
  onUpdate?: (id: string, fields: Partial<Pick<WeekEvent, "title" | "kind" | "people">>) => void;
  /** An event was deleted, or an undo took back an added one. */
  onDelete?: (id: string) => void;
  /** An undo brought back a deleted event. */
  onRestore?: (event: WeekEvent) => void;
  /** Replaces what New and N do (add a 30-minute event in the next free slot). */
  onNew?: () => void;
  className?: string;
}

const HOUR = 52;
const SNAP = 15;
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const KIND: Record<WeekEventKind, string> = {
  event: "border-chart-4/50 bg-chart-4/12",
  focus: "border-border bg-muted/60",
  meeting: "border-chart-1/40 bg-chart-1/12",
  tour: "border-chart-2/50 bg-chart-2/12",
};
const KIND_LABEL: Record<WeekEventKind, string> = { event: "Event", focus: "Focus", meeting: "Meeting", tour: "Tour" };
const NO_AWAY: NonNullable<TeamWeekProps["away"]> = [];
const overlaps = (a: Pick<WeekEvent, "day" | "start" | "end">, b: Pick<WeekEvent, "day" | "start" | "end">) => a.day === b.day && a.start < b.end && a.end > b.start;
const hoursOf = (m: number) => `${Math.round((m / 60) * 10) / 10} h`;
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
type Report = Pick<TeamWeekProps, "onCreate" | "onMove" | "onResize" | "onUpdate" | "onDelete" | "onRestore">;

/** Tells a host what changed between two versions of the week. */
function reportChanges(before: WeekEvent[], after: WeekEvent[], cb: Report, restoring: boolean) {
  const was = new Map(before.map((e) => [e.id, e]));
  const now = new Map(after.map((e) => [e.id, e]));
  for (const e of before) if (!now.has(e.id)) cb.onDelete?.(e.id);
  for (const e of after) {
    const old = was.get(e.id);
    if (!old) {
      (restoring ? cb.onRestore : cb.onCreate)?.(e);
      continue;
    }
    if (old.day !== e.day || (old.start !== e.start && old.end - old.start === e.end - e.start)) cb.onMove?.(e.id, { day: e.day, end: e.end, start: e.start });
    else if (old.start !== e.start || old.end !== e.end) cb.onResize?.(e.id, { end: e.end, start: e.start });
    const fields: Partial<Pick<WeekEvent, "title" | "kind" | "people">> = {};
    if (old.title !== e.title) fields.title = e.title;
    if (old.kind !== e.kind) fields.kind = e.kind;
    if (!same(old.people, e.people)) fields.people = e.people;
    if (Object.keys(fields).length) cb.onUpdate?.(e.id, fields);
  }
}

/**
 * The location team's week. Drag on empty space to add an event, drag an
 * event to move it, pull its bottom edge to change its length, or use the
 * arrow keys; anything it clashes with for the same people lights up.
 * Click an event to rename it, change its kind, people and length, copy
 * or delete it. Pick people to see only their week, or to find a time
 * when all of them are free, away days included. Changes can be undone.
 */
export function TeamWeek({ week, days, opens, closes, today, now, team, events: initial, away = NO_AWAY, you, onCreate, onMove, onResize, onUpdate, onDelete, onRestore, onNew, className }: TeamWeekProps) {
  const reduce = useReducedMotion();
  const [events, setEvents] = React.useState(initial);
  // What the host was last told, so every change can be reported as a diff.
  const latest = React.useRef(initial);
  const titling = React.useRef<{ id: string; title: string; timer: number } | null>(null);
  const updateRef = React.useRef(onUpdate);
  React.useEffect(() => {
    updateRef.current = onUpdate;
  });
  React.useEffect(
    () => () => {
      const t = titling.current;
      if (t) {
        window.clearTimeout(t.timer);
        updateRef.current?.(t.id, { title: t.title });
      }
    },
    [],
  );
  const [moving, setMoving] = React.useState<{ id: string; day: number; start: number; end: number } | null>(null);
  const [making, setMaking] = React.useState<{ day: number; from: number; to: number } | null>(null);
  const [picked, setPicked] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState("find");
  const [finding, setFinding] = React.useState<string[]>([]);
  const [focus, setFocus] = React.useState<string | null>(null);
  const [length, setLength] = React.useState(60);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo: WeekEvent[] } | null>(null);
  const grid = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ id: string; mode: "move" | "end"; x: number; y: number; day: number; start: number; end: number; moved: boolean } | null>(null);
  const counter = React.useRef(0);
  const top = (m: number) => ((m - opens) / 60) * HOUR;
  const hours = Array.from({ length: (closes - opens) / 60 }, (_, i) => opens + i * 60);
  const col = `((100% - 3rem) / ${days.length})`;

  const placed = events.map((e) => (moving?.id === e.id ? { ...e, day: moving.day, end: moving.end, start: moving.start } : e));
  const clashesOf = (e: WeekEvent) => placed.filter((o) => o.id !== e.id && overlaps(o, e) && o.people.some((p) => e.people.includes(p)));
  const awayOn = (person: string, day: number) => away.find((a) => a.person === person && a.day === day);
  // Events that overlap on a day sit side by side in lanes.
  const lanes = new Map<string, { lane: number; of: number }>();
  for (let day = 0; day < days.length; day++) {
    const list = placed.filter((e) => e.day === day).toSorted((a, b) => a.start - b.start);
    const ends: number[] = [];
    for (const e of list) {
      const lane = ends.findIndex((end) => end <= e.start);
      const at = lane === -1 ? ends.length : lane;
      ends[at] = e.end;
      lanes.set(e.id, { lane: at, of: 1 });
    }
    for (const e of list) {
      const mine = lanes.get(e.id);
      if (mine) mine.of = Math.max(...list.filter((o) => o.start < e.end && o.end > e.start).map((o) => (lanes.get(o.id)?.lane ?? 0) + 1));
    }
  }
  const live = moving ? placed.find((e) => e.id === moving.id) : undefined;
  const hot = new Set(live ? clashesOf(live).map((e) => e.id) : []);
  const chosen = placed.find((e) => e.id === picked);

  const free = finding.length
    ? days.flatMap((_, day) => {
        if (finding.some((p) => awayOn(p, day))) return [];
        const ranges: { day: number; from: number; to: number }[] = [];
        for (let t = opens; t + length <= closes; t += SNAP) {
          if (day === today && now && t < now) continue;
          const ok = !placed.some((e) => e.people.some((p) => finding.includes(p)) && overlaps(e, { day, end: t + length, start: t }));
          const last = ranges.at(-1);
          if (ok && last && last.day === day && last.to === t + length - SNAP) last.to = t + length;
          else if (ok) ranges.push({ day, from: t, to: t + length });
        }
        return ranges;
      })
    : [];

  const report: Report = { onCreate, onDelete, onMove, onResize, onRestore, onUpdate };
  const flushTitle = () => {
    const t = titling.current;
    if (!t) return;
    window.clearTimeout(t.timer);
    titling.current = null;
    onUpdate?.(t.id, { title: t.title });
  };
  const commit = (next: WeekEvent[], restoring = false) => {
    flushTitle();
    reportChanges(latest.current, next, report, restoring);
    latest.current = next;
    setEvents(next);
  };
  const change = (fn: (all: WeekEvent[]) => WeekEvent[], text: string) => {
    const before = latest.current;
    commit(fn(before));
    setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo: before }));
  };
  const patch = (id: string, p: Partial<WeekEvent>) => commit(latest.current.map((e) => (e.id === id ? { ...e, ...p } : e)));
  // Titles are reported once typing settles, not on every key.
  const retitle = (id: string, title: string) => {
    const next = latest.current.map((e) => (e.id === id ? { ...e, title } : e));
    latest.current = next;
    setEvents(next);
    if (titling.current?.id === id) window.clearTimeout(titling.current.timer);
    else flushTitle();
    titling.current = {
      id,
      timer: window.setTimeout(() => {
        titling.current = null;
        updateRef.current?.(id, { title });
      }, 500),
      title,
    };
  };
  // A week without today adds to its first day.
  const home = today >= 0 && today < days.length ? today : 0;
  const create = (day: number, from: number, to: number, people = you ? [you] : [], title = "New event") => {
    const id = `new-${counter.current++}`;
    change((all) => [...all, { day, end: to, id, kind: "meeting", people, start: from, title }], `Added ${title} on ${days[day]} at ${clock(from)}`);
    setPicked(id);
    setTab("event");
  };
  const at = (clientY: number, box: DOMRect) => Math.min(closes, Math.max(opens, opens + Math.round(((clientY - box.top) / HOUR) * (60 / SNAP)) * SNAP));
  const dayAt = (clientX: number, box: DOMRect) => Math.min(days.length - 1, Math.max(0, Math.floor((clientX - box.left - 48) / ((box.width - 48) / days.length))));
  const move = (e: WeekEvent, dDay: number, dMin: number) => {
    const span = e.end - e.start;
    const day = Math.min(days.length - 1, Math.max(0, e.day + dDay));
    const start = Math.min(closes - span, Math.max(opens, e.start + dMin));
    return { day, end: start + span, start };
  };
  const nextSlot = () => {
    const from = home === today ? (now ?? opens) : opens;
    for (let t = Math.max(opens, Math.ceil(from / 30) * 30); t + 30 <= closes; t += 30) {
      if (!placed.some((e) => (you ? e.people.includes(you) : true) && overlaps(e, { day: home, end: t + 30, start: t }))) return t;
    }
    return null;
  };
  const addNext = () => {
    if (onNew) return onNew();
    const t = nextSlot();
    if (t !== null) create(home, t, t + 30);
  };
  const cols = { gridTemplateColumns: `3rem repeat(${days.length}, minmax(0, 1fr))` };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- N and Delete work anywhere on the week; both have buttons too
    <div
      className={cn("relative grid gap-4 rounded-2xl border bg-background p-5 outline-none lg:grid-cols-[1fr_17rem]", className)}
      onKeyDown={(e) => {
        const el = e.target as HTMLElement;
        if (["INPUT", "TEXTAREA"].includes(el.tagName)) return;
        if (e.key.toLowerCase() === "n" && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          addNext();
        } else if ((e.key === "Delete" || e.key === "Backspace") && chosen) {
          change((all) => all.filter((x) => x.id !== chosen.id), `Deleted ${chosen.title}`);
          setPicked(null);
        } else if (e.key === "Escape") setPicked(null);
      }}
      tabIndex={-1}
    >
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h1 className="font-semibold text-lg tracking-tight">Riverside team</h1>
            <p className="text-muted-foreground text-sm">{week}</p>
          </div>
          <div aria-label="Show one person's week" className="flex items-center gap-1" role="group">
            {team.map((name) => (
              <button
                aria-label={`Show ${name}'s week`}
                aria-pressed={focus === name}
                className={cn("focus-ring rounded-full transition-[opacity,box-shadow] duration-(--duration-fast)", focus && focus !== name && "opacity-40", focus === name && "ring-2 ring-primary ring-offset-2 ring-offset-background")}
                key={name}
                onClick={() => setFocus((f) => (f === name ? null : name))}
                title={name}
                type="button"
              >
                <GradientAvatar name={name} size="sm" />
              </button>
            ))}
          </div>
          <Button onClick={addNext} size="sm">
            <PlusIcon className="size-3.5" variant="stroke" /> New <Kbd>N</Kbd>
          </Button>
        </header>

        <div className="overflow-x-auto rounded-xl border bg-card">
          <div className="min-w-[42rem]">
            <div className="grid border-b" style={cols}>
              <span />
              {days.map((d, i) => (
                <span className={cn("px-2 py-2 text-center text-xs", i === today ? "font-semibold text-primary" : "text-muted-foreground")} key={d}>
                  {d}
                </span>
              ))}
            </div>
            {/* Away days */}
            <div className="grid border-b" style={cols}>
              <span className="py-1 pr-2 text-right text-2xs text-muted-foreground">Away</span>
              {days.map((d, day) => (
                <div className="flex min-h-7 flex-col gap-0.5 border-l p-1" key={d}>
                  {away
                    .filter((a) => a.day === day && (!focus || a.person === focus))
                    .map((a) => (
                      <span className="flex items-center gap-1 truncate rounded bg-muted px-1 text-2xs" key={a.person} title={`${a.person}: ${a.note}`}>
                        <GradientAvatar className="size-3" name={a.person} size="xs" /> {a.person.split(" ")[0]}
                      </span>
                    ))}
                </div>
              ))}
            </div>
            <div
              className="relative grid cursor-crosshair touch-none select-none"
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest("[data-event],[data-free]")) return;
                const box = e.currentTarget.getBoundingClientRect();
                if (e.clientX - box.left < 48) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                const t = at(e.clientY, box);
                setMaking({ day: dayAt(e.clientX, box), from: t, to: t });
              }}
              onPointerMove={(e) => {
                if (!making) return;
                setMaking({ ...making, to: at(e.clientY, e.currentTarget.getBoundingClientRect()) });
              }}
              onPointerUp={() => {
                if (!making) return;
                const from = Math.min(making.from, making.to);
                const to = Math.max(making.from, making.to);
                setMaking(null);
                if (to - from >= SNAP) create(making.day, from, to);
              }}
              ref={grid}
              style={{ ...cols, height: top(closes) }}
            >
              <div className="relative">
                {hours.map((h) => (
                  <span className="absolute right-2 -translate-y-1/2 font-mono text-2xs text-muted-foreground tabular-nums" key={h} style={{ top: top(h) }}>
                    {h === opens ? "" : clock(h)}
                  </span>
                ))}
              </div>
              {days.map((d, day) => (
                <div className={cn("relative border-l", day === today && "bg-primary/3", focus && awayOn(focus, day) && "bg-muted/50")} key={d}>
                  {hours.map((h) => (
                    <span aria-hidden className="absolute inset-x-0 border-t border-border/50" key={h} style={{ top: top(h) }} />
                  ))}
                  {day === today && now && now > opens && now < closes && (
                    <span aria-hidden className="absolute inset-x-0 z-20 h-0.5 bg-primary" style={{ top: top(now) }}>
                      <span className="absolute -top-1 -left-1 size-2.5 rounded-full bg-primary" />
                    </span>
                  )}
                  {free
                    .filter((r) => r.day === day)
                    .map((r) => (
                      <button
                        aria-label={`Book ${length} minutes on ${d} from ${clock(r.from)}`}
                        className="absolute inset-x-1 rounded-md border border-success/40 border-dashed bg-success/5 text-left text-2xs text-success transition-colors hover:bg-success/15"
                        data-free
                        key={`${r.from}`}
                        onClick={() => create(day, r.from, r.from + length, finding, "New meeting")}
                        style={{ height: top(r.to) - top(r.from), top: top(r.from) }}
                        type="button"
                      >
                        <span className="px-1.5">{clock(r.from)}</span>
                      </button>
                    ))}
                  {making && making.day === day && making.to !== making.from && (
                    <span
                      className="pointer-events-none absolute inset-x-1 z-30 rounded-md border-2 border-primary/60 border-dashed bg-primary/8 px-1.5 font-mono text-2xs text-primary"
                      style={{ height: Math.abs(top(making.to) - top(making.from)), top: top(Math.min(making.from, making.to)) }}
                    >
                      {clock(Math.min(making.from, making.to))}–{clock(Math.max(making.from, making.to))}
                    </span>
                  )}
                </div>
              ))}

              {placed.map((e) => {
                const clash = clashesOf(e).length > 0;
                const { lane, of } = lanes.get(e.id) ?? { lane: 0, of: 1 };
                const dim = focus && !e.people.includes(focus);
                const isMoving = moving?.id === e.id;
                return (
                  <motion.div
                    animate={{ height: top(e.end) - top(e.start) - 2, left: `calc(3rem + ${col} * ${e.day} + (${col} - 8px) * ${lane / of} + 4px)`, top: top(e.start) + 1 }}
                    className={cn(
                      "absolute z-10 overflow-hidden rounded-md border transition-[opacity,box-shadow] duration-(--duration-fast)",
                      KIND[e.kind],
                      (clash || hot.has(e.id)) && "ring-2 ring-destructive/60",
                      picked === e.id && "ring-2 ring-primary",
                      isMoving && "z-20 shadow-lg",
                      dim && "opacity-25",
                    )}
                    data-event
                    initial={false}
                    key={e.id}
                    style={{ width: `calc((${col} - 8px) / ${of} - ${of > 1 ? 2 : 0}px)` }}
                    transition={isMoving || reduce ? { duration: 0 } : spring.snappy}
                  >
                    <button
                      aria-label={`${e.title}, ${days[e.day]} ${clock(e.start)} to ${clock(e.end)}, with ${e.people.join(", ")}`}
                      className="focus-ring flex size-full cursor-grab flex-col items-start rounded-md px-1.5 py-0.5 text-left text-xs active:cursor-grabbing"
                      onClick={() => {
                        if (drag.current?.moved) return;
                        setPicked(e.id);
                        setTab("event");
                      }}
                      onKeyDown={(event) => {
                        const step = { ArrowDown: [0, SNAP], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -SNAP] }[event.key];
                        if (!step) return;
                        event.preventDefault();
                        event.stopPropagation();
                        const to = move(e, step[0] ?? 0, step[1] ?? 0);
                        patch(e.id, to);
                      }}
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        event.currentTarget.setPointerCapture(event.pointerId);
                        drag.current = { day: e.day, end: e.end, id: e.id, mode: "move", moved: false, start: e.start, x: event.clientX, y: event.clientY };
                      }}
                      onPointerMove={(event) => grabMove(e, event)}
                      onPointerUp={() => drop(e)}
                      type="button"
                    >
                      {e.end - e.start < 60 ? (
                        <span className="w-full truncate leading-tight">
                          <span className="font-medium">{e.title}</span> <span className="text-muted-foreground">{clock(e.start)}</span>
                        </span>
                      ) : (
                        <>
                          <span className="w-full truncate font-medium leading-tight">{e.title}</span>
                          <span className="w-full truncate text-muted-foreground leading-tight">
                            {clock(e.start)}–{clock(e.end)}
                          </span>
                          {e.end - e.start >= 90 && <AvatarStack className="mt-auto mb-1" max={3} names={e.people} size="xs" />}
                        </>
                      )}
                    </button>
                    <span
                      aria-hidden
                      className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
                      onPointerDown={(event) => {
                        event.stopPropagation();
                        event.currentTarget.setPointerCapture(event.pointerId);
                        drag.current = { day: e.day, end: e.end, id: e.id, mode: "end", moved: false, start: e.start, x: event.clientX, y: event.clientY };
                      }}
                      onPointerMove={(event) => grabMove(e, event)}
                      onPointerUp={() => drop(e)}
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
        <p aria-live="polite" className="flex min-h-5 flex-wrap items-center gap-1.5 text-xs">
          {live && hot.size > 0 ? (
            <>
              <CircleAlertIcon className="size-3.5 text-destructive" />
              Clashes with {placed.filter((e) => hot.has(e.id)).map((e) => e.title).join(" and ")} for {live.people.filter((p) => placed.some((o) => hot.has(o.id) && o.people.includes(p))).join(", ")}
            </>
          ) : (
            <span className="text-muted-foreground">Drag on empty space to add, drag to move, pull the bottom edge to resize. Red outlines share people and overlap.</span>
          )}
        </p>
      </section>

      <aside aria-label="Details" className="flex flex-col gap-3 self-start rounded-xl border bg-card p-4">
        <SegmentedControl aria-label="Panel" onValueChange={(v) => v && setTab(v)} value={tab}>
          <SegmentedControlItem size="sm" value="event">
            Event
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="find">
            Find a time
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="load">
            Load
          </SegmentedControlItem>
        </SegmentedControl>
        <ContentSwap className="flex flex-col gap-3" id={tab === "event" ? `event-${picked}` : tab}>
          {tab === "event" &&
            (chosen ? (
              <>
                <div className="flex items-center gap-2">
                  <Input aria-label="Title" className="flex-1 font-medium" onChange={(x) => retitle(chosen.id, x.target.value)} value={chosen.title} />
                  <Button aria-label="Close" onClick={() => setPicked(null)} size="icon-xs" variant="ghost">
                    <XIcon className="size-3" variant="stroke" />
                  </Button>
                </div>
                <SegmentedControl aria-label="Kind" onValueChange={(v) => v && patch(chosen.id, { kind: v as WeekEventKind })} value={chosen.kind}>
                  {(Object.keys(KIND_LABEL) as WeekEventKind[]).map((k) => (
                    <SegmentedControlItem key={k} size="sm" value={k}>
                      {KIND_LABEL[k]}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
                <div className="flex items-center justify-between gap-2 text-sm tabular-nums">
                  <span>
                    {days[chosen.day]}, {clock(chosen.start)}–{clock(chosen.end)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Button aria-label="Shorter" disabled={chosen.end - chosen.start <= SNAP} onClick={() => patch(chosen.id, { end: chosen.end - SNAP })} size="icon-xs" variant="outline">
                      <MinusIcon className="size-3" variant="stroke" />
                    </Button>
                    <Button aria-label="Longer" disabled={chosen.end + SNAP > closes} onClick={() => patch(chosen.id, { end: chosen.end + SNAP })} size="icon-xs" variant="outline">
                      <PlusIcon className="size-3" variant="stroke" />
                    </Button>
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <p className="text-muted-foreground text-xs">Who's in it</p>
                  {team.map((name) => {
                    const on = chosen.people.includes(name);
                    const off = awayOn(name, chosen.day);
                    return (
                      <button
                        aria-pressed={on}
                        className={cn("focus-ring flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent/60", on && "bg-selected/50")}
                        key={name}
                        onClick={() => patch(chosen.id, { people: on ? chosen.people.filter((p) => p !== name) : [...chosen.people, name] })}
                        type="button"
                      >
                        <GradientAvatar name={name} size="xs" />
                        <span className="flex-1 truncate">{name}</span>
                        {off && <span className="text-2xs text-warning-foreground">Away</span>}
                        {on && <span className="size-1.5 rounded-full bg-primary" />}
                      </button>
                    );
                  })}
                </div>
                {clashesOf(chosen).length > 0 && (
                  <p className="flex items-start gap-2 rounded-lg bg-destructive/8 p-2 text-xs">
                    <CircleAlertIcon className="mt-0.5 size-3.5 shrink-0 text-destructive" />
                    Clashes with {clashesOf(chosen).map((c) => c.title).join(" and ")}.
                  </p>
                )}
                <div className="flex gap-1.5">
                  <Button
                    disabled={chosen.day >= days.length - 1}
                    onClick={() => create(chosen.day + 1, chosen.start, chosen.end, chosen.people, chosen.title)}
                    size="sm"
                    variant="outline"
                  >
                    <CopyIcon className="size-3.5" /> Copy to next day
                  </Button>
                  <Button
                    className="ml-auto text-destructive"
                    onClick={() => {
                      change((all) => all.filter((x) => x.id !== chosen.id), `Deleted ${chosen.title}`);
                      setPicked(null);
                    }}
                    size="sm"
                    variant="ghost"
                  >
                    <Trash2Icon className="size-3.5" /> Delete
                  </Button>
                </div>
              </>
            ) : (
              <p className="py-8 text-center text-muted-foreground text-sm">Click an event, or drag on empty space to add one.</p>
            ))}

          {tab === "find" && (
            <>
              <p className="text-muted-foreground text-xs">Pick who needs to be there. Times when all of them are free show in green; away days are left out.</p>
              <ul className="flex flex-col gap-1">
                {team.map((name) => {
                  const on = finding.includes(name);
                  return (
                    <li key={name}>
                      <button
                        aria-pressed={on}
                        className={cn("focus-ring flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors", on ? "bg-selected/60" : "hover:bg-accent/60")}
                        onClick={() => setFinding((f) => (on ? f.filter((n) => n !== name) : [...f, name]))}
                        type="button"
                      >
                        <GradientAvatar name={name} size="sm" />
                        <span className="flex-1 truncate">{name}</span>
                        <span className={cn("size-2 rounded-full transition-colors", on ? "bg-primary" : "bg-transparent")} />
                      </button>
                    </li>
                  );
                })}
              </ul>
              <SegmentedControl aria-label="Length" onValueChange={(v) => v && setLength(Number(v))} value={String(length)}>
                {[30, 60, 90].map((m) => (
                  <SegmentedControlItem key={m} size="sm" value={String(m)}>
                    {m < 60 ? `${m} min` : `${m / 60} h`}
                  </SegmentedControlItem>
                ))}
              </SegmentedControl>
              {finding.length > 0 && (
                <p className="text-muted-foreground text-xs">
                  {free.length} free {free.length === 1 ? "stretch" : "stretches"} left this week. Click one to book it.
                </p>
              )}
            </>
          )}

          {tab === "load" && (
            <ul className="flex flex-col gap-3">
              {team.map((name) => {
                const mine = placed.filter((e) => e.people.includes(name));
                const booked = mine.reduce((s, e) => s + e.end - e.start, 0);
                const capacity = days.filter((_, d) => !awayOn(name, d)).length * (closes - opens);
                const share = capacity ? booked / capacity : 0;
                return (
                  <li key={name}>
                    <button className="focus-ring flex w-full flex-col gap-1 rounded-lg p-1 text-left hover:bg-accent/40" onClick={() => setFocus((f) => (f === name ? null : name))} type="button">
                      <span className="flex items-center gap-2 text-sm">
                        <GradientAvatar name={name} size="xs" />
                        <span className="flex-1 truncate">{name}</span>
                        <span className="font-mono text-muted-foreground text-xs tabular-nums">{hoursOf(booked)}</span>
                      </span>
                      <span className="h-1.5 overflow-hidden rounded-full bg-muted">
                        <motion.span animate={{ x: `${(Math.min(1, Math.max(0, share * 3)) - 1) * 100}%` }} className={cn("block h-full rounded-full", share > 0.25 ? "bg-warning" : "bg-primary/60")} initial={false} transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }} />
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {mine.length} events{away.some((a) => a.person === name) ? `, away ${away.filter((a) => a.person === name).map((a) => days[a.day]).join(", ")}` : ""}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </ContentSwap>
      </aside>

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
            <button
              className="font-medium text-primary hover:underline"
              onClick={() => {
                commit(toast.undo, true);
                setToast(null);
              }}
              type="button"
            >
              Undo
            </button>
            <button aria-label="Dismiss" className="text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  function grabMove(e: WeekEvent, event: React.PointerEvent) {
    const d = drag.current;
    const box = grid.current?.getBoundingClientRect();
    if (!d || d.id !== e.id || !box) return;
    const dMin = Math.round(((event.clientY - d.y) / HOUR) * (60 / SNAP)) * SNAP;
    if (d.mode === "end") {
      d.moved = d.moved || dMin !== 0;
      setMoving({ day: d.day, end: Math.min(closes, Math.max(d.start + SNAP, d.end + dMin)), id: e.id, start: d.start });
      return;
    }
    const dDay = Math.round((event.clientX - d.x) / ((box.width - 48) / days.length));
    if (dDay === 0 && dMin === 0 && !d.moved) return;
    d.moved = true;
    setMoving({ id: e.id, ...move({ ...e, day: d.day, end: d.end, start: d.start }, dDay, dMin) });
  }

  function drop(e: WeekEvent) {
    if (moving?.id === e.id) {
      const to = moving;
      change((all) => all.map((x) => (x.id === e.id ? { ...x, day: to.day, end: to.end, start: to.start } : x)), `${e.title}: ${days[to.day]}, ${clock(to.start)}–${clock(to.end)}`);
    }
    setMoving(null);
    requestAnimationFrame(() => {
      drag.current = null;
    });
  }
}
