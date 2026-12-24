"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import { CircleAlertIcon } from "@/components/base/icons";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { spring } from "@/lib/motion";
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
  team: string[];
  events: WeekEvent[];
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

const overlaps = (a: Pick<WeekEvent, "day" | "start" | "end">, b: Pick<WeekEvent, "day" | "start" | "end">) => a.day === b.day && a.start < b.end && a.end > b.start;

/**
 * The location team's week. Drag an event, or move it with the arrow keys,
 * and anything it would clash with for the same people lights up. Pick
 * people and a length to find a time: the stretches where all of them are
 * free show in the grid, and a click books it there.
 */
export function TeamWeek({ week, days, opens, closes, today, team, events: initial, className }: TeamWeekProps) {
  const [events, setEvents] = React.useState(initial);
  const [moving, setMoving] = React.useState<{ id: string; day: number; start: number } | null>(null);
  const [finding, setFinding] = React.useState<string[]>([]);
  const [length, setLength] = React.useState(60);
  const grid = React.useRef<HTMLDivElement>(null);
  const drag = React.useRef<{ x: number; y: number; day: number; start: number } | null>(null);
  const reduce = useReducedMotion();
  const top = (m: number) => ((m - opens) / 60) * HOUR;
  const hours = Array.from({ length: (closes - opens) / 60 }, (_, i) => opens + i * 60);

  const placed = events.map((e) => (moving?.id === e.id ? { ...e, day: moving.day, end: moving.start + (e.end - e.start), start: moving.start } : e));
  const clashesOf = (e: WeekEvent) => placed.filter((o) => o.id !== e.id && overlaps(o, e) && o.people.some((p) => e.people.includes(p)));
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
      if (!mine) continue;
      mine.of = Math.max(...list.filter((o) => o.start < e.end && o.end > e.start).map((o) => (lanes.get(o.id)?.lane ?? 0) + 1));
    }
  }
  const live = moving ? placed.find((e) => e.id === moving.id) : undefined;
  const hot = new Set(live ? clashesOf(live).map((e) => e.id) : []);

  const free = finding.length
    ? days.flatMap((_, day) => {
        const ranges: { day: number; from: number; to: number }[] = [];
        for (let t = opens; t + length <= closes; t += SNAP) {
          const ok = !placed.some((e) => e.people.some((p) => finding.includes(p)) && overlaps(e, { day, end: t + length, start: t }));
          const last = ranges.at(-1);
          if (ok && last && last.day === day && last.to === t + length - SNAP) last.to = t + length;
          else if (ok) ranges.push({ day, from: t, to: t + length });
        }
        return ranges;
      })
    : [];

  const shift = (e: WeekEvent, dDay: number, dMin: number) => {
    const span = e.end - e.start;
    const day = Math.min(days.length - 1, Math.max(0, e.day + dDay));
    const start = Math.min(closes - span, Math.max(opens, e.start + dMin));
    return { day, start };
  };
  const commit = (id: string, to: { day: number; start: number }) =>
    setEvents((all) => all.map((e) => (e.id === id ? { ...e, day: to.day, end: to.start + (e.end - e.start), start: to.start } : e)));

  return (
    <div className={cn("grid gap-4 rounded-2xl border bg-background p-5 lg:grid-cols-[1fr_15rem]", className)}>
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-semibold text-lg tracking-tight">Riverside team</h1>
            <p className="text-muted-foreground text-sm">{week} · drag an event, or focus it and use the arrow keys</p>
          </div>
        </header>

        <div className="overflow-x-auto rounded-xl border bg-card">
          <div className="min-w-[40rem]">
            <div className="grid grid-cols-[3rem_repeat(5,1fr)] border-b">
              <span />
              {days.map((d, i) => (
                <span className={cn("px-2 py-2 text-center text-xs", i === today ? "font-semibold text-primary" : "text-muted-foreground")} key={d}>
                  {d}
                </span>
              ))}
            </div>
            <div className="relative grid grid-cols-[3rem_repeat(5,1fr)]" ref={grid} style={{ height: top(closes) }}>
              <div className="relative">
                {hours.map((h) => (
                  <span className="absolute right-2 -translate-y-1/2 font-mono text-2xs text-muted-foreground tabular-nums" key={h} style={{ top: top(h) }}>
                    {h === opens ? "" : clock(h)}
                  </span>
                ))}
              </div>
              {days.map((d, day) => (
                <div className={cn("relative border-l", day === today && "bg-primary/3")} key={d}>
                  {hours.map((h) => (
                    <span aria-hidden className="absolute inset-x-0 border-t border-border/50" key={h} style={{ top: top(h) }} />
                  ))}
                  {free
                    .filter((r) => r.day === day)
                    .map((r) => (
                      <button
                        aria-label={`Book ${length} minutes on ${d} from ${clock(r.from)}`}
                        className="absolute inset-x-1 rounded-md border border-success/40 border-dashed bg-success/5 text-left text-2xs text-success transition-colors hover:bg-success/15"
                        key={`${r.from}`}
                        onClick={() => {
                          setEvents((all) => [...all, { day, end: r.from + length, id: `new-${all.length}`, kind: "meeting", people: finding, start: r.from, title: "New meeting" }]);
                          setFinding([]);
                        }}
                        style={{ height: top(r.to) - top(r.from), top: top(r.from) }}
                        type="button"
                      >
                        <span className="px-1.5">{clock(r.from)}</span>
                      </button>
                    ))}
                </div>
              ))}

              {placed.map((e) => {
                const clash = clashesOf(e).length > 0;
                const { lane, of } = lanes.get(e.id) ?? { lane: 0, of: 1 };
                const col = `((100% - 3rem) / ${days.length})`;
                return (
                  <motion.button
                    animate={{ height: top(e.end) - top(e.start) - 2, left: `calc(3rem + ${col} * ${e.day} + (${col} - 8px) * ${lane / of} + 4px)`, top: top(e.start) + 1 }}
                    aria-label={`${e.title}, ${days[e.day]} ${clock(e.start)} to ${clock(e.end)}, with ${e.people.join(", ")}`}
                    className={cn(
                      "absolute z-10 flex cursor-grab touch-none flex-col items-start overflow-hidden rounded-md border px-1.5 py-0.5 text-left text-xs active:cursor-grabbing",
                      KIND[e.kind],
                      (clash || hot.has(e.id)) && "ring-2 ring-destructive/60",
                      moving?.id === e.id && "z-20 shadow-lg",
                    )}
                    initial={false}
                    key={e.id}
                    onKeyDown={(event) => {
                      const step = { ArrowDown: [0, SNAP], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -SNAP] }[event.key];
                      if (!step) return;
                      event.preventDefault();
                      commit(e.id, shift(e, step[0] ?? 0, step[1] ?? 0));
                    }}
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId);
                      drag.current = { day: e.day, start: e.start, x: event.clientX, y: event.clientY };
                    }}
                    onPointerMove={(event) => {
                      const d = drag.current;
                      const box = grid.current?.getBoundingClientRect();
                      if (!d || !box) return;
                      const columnWidth = (box.width - 48) / days.length;
                      const dDay = Math.round((event.clientX - d.x) / columnWidth);
                      const dMin = Math.round(((event.clientY - d.y) / HOUR) * (60 / SNAP)) * SNAP;
                      if (dDay !== 0 || dMin !== 0 || moving) setMoving({ id: e.id, ...shift({ ...e, day: d.day, start: d.start }, dDay, dMin) });
                    }}
                    onPointerUp={() => {
                      if (moving?.id === e.id) commit(e.id, moving);
                      setMoving(null);
                      drag.current = null;
                    }}
                    style={{ width: `calc((${col} - 8px) / ${of} - ${of > 1 ? 2 : 0}px)` }}
                    transition={moving?.id === e.id || reduce ? { duration: 0 } : spring.snappy}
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
                        {e.end - e.start >= 90 && <AvatarStack className="mt-auto" max={3} names={e.people} size="xs" />}
                      </>
                    )}
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
        <p aria-live="polite" className="flex min-h-5 items-center gap-1.5 text-xs">
          {live && hot.size > 0 ? (
            <>
              <CircleAlertIcon className="size-3.5 text-destructive" />
              Clashes with {placed.filter((e) => hot.has(e.id)).map((e) => e.title).join(" and ")} for {live.people.filter((p) => placed.some((o) => hot.has(o.id) && o.people.includes(p))).join(", ")}
            </>
          ) : (
            <span className="text-muted-foreground">Red outlines mark events that share people and overlap.</span>
          )}
        </p>
      </section>

      <aside aria-label="Find a time" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <p className="font-medium text-sm">Find a time</p>
        <p className="text-muted-foreground text-xs">Pick who needs to be there. Times when all of them are free show in green.</p>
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
            {free.length} free {free.length === 1 ? "stretch" : "stretches"} this week. Click one to book it.
          </p>
        )}
      </aside>
    </div>
  );
}
