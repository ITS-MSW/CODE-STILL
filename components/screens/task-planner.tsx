"use client";

import { AnimatePresence, Reorder, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { ArrowRightIcon, CalendarIcon, CircleCheckIcon, GripVerticalIcon, PauseIcon, PlayIcon, PlusIcon, SearchIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Priority = "high" | "medium" | "low";

export interface PlannerTask {
  id: string;
  title: string;
  location: string;
  /** Minutes it takes. */
  estimate: number;
  due: string;
  priority: Priority;
  /** Index into `days`, or null when it isn't planned yet. */
  day: number | null;
  done?: boolean;
  /** Minutes it actually took, once timed. */
  actual?: number;
}

export interface TaskPlannerProps {
  person: string;
  tasks: PlannerTask[];
  /** The days you can plan into; the first is today. */
  days: string[];
  locations: string[];
  /** Fixed events that tasks flow around. Minutes from midnight. */
  meetings: { day: number; start: number; end: number; title: string }[];
  /** Working hours, minutes from midnight. */
  starts: number;
  ends: number;
  /** Minutes from midnight, today. */
  now: number;
  className?: string;
}

type Group = "location" | "priority" | "due";
type Slot = { task: PlannerTask; from: number; to: number; filled?: boolean };

const RANK: Record<Priority, number> = { high: 0, low: 2, medium: 1 };
const DOT: Record<Priority, string> = { high: "bg-destructive", low: "bg-muted-foreground/50", medium: "bg-warning" };
const ESTIMATES = [15, 30, 45, 60, 90, 120];
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hours = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}` : `${m} min`);
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const isTyping = (el: EventTarget) => el instanceof HTMLElement && ["INPUT", "TEXTAREA"].includes(el.tagName);

/** Reads "Fix leak 30m tomorrow !high @riverside" into the parts of a task. */
function parse(text: string, days: string[], locations: string[]) {
  let rest = ` ${text} `;
  let estimate: number | undefined;
  let day: number | undefined;
  let priority: Priority | undefined;
  let location: string | undefined;
  rest = rest.replace(/\s(\d+(?:\.\d+)?)\s?(h|hr|m|min)\b/i, (_, n: string, u: string) => {
    estimate = Math.round(Number(n) * (u.toLowerCase().startsWith("h") ? 60 : 1));
    return " ";
  });
  rest = rest.replace(/\s!(high|h|medium|med|m|low|l)\b/i, (_, p: string) => {
    priority = p.startsWith("h") ? "high" : p.startsWith("l") ? "low" : "medium";
    return " ";
  });
  rest = rest.replace(/\s@(\w+)/, (whole, w: string) => {
    const hit = locations.find((l) => l.toLowerCase().startsWith(w.toLowerCase()));
    if (!hit) return whole;
    location = hit;
    return " ";
  });
  rest = rest.replace(/\s(today|tomorrow|mon|tue|wed|thu|fri)\b/i, (whole, w: string) => {
    const word = w.toLowerCase();
    const at = word === "today" ? 0 : word === "tomorrow" ? 1 : days.findIndex((d) => d.toLowerCase().startsWith(word));
    if (at < 0 || at >= days.length) return whole;
    day = at;
    return " ";
  });
  return { day, estimate, location, priority, title: rest.replace(/\s+/g, " ").trim() };
}

/**
 * A to-do list that plans itself around your calendar. Type a task with
 * its length, day, priority and place ("Fix leak 30m tomorrow !high
 * @riverside"). Plan tasks into a day and they flow around the day's
 * meetings with start times; drag to reorder; what doesn't fit is called
 * out with a task to move. Start a timer on a task and it records how
 * long it really took. From the keyboard: N adds, / searches, and on a
 * task T plans it today, M moves it to the next day, E changes its
 * length and X marks it done.
 */
export function TaskPlanner({ person, tasks: initial, days, locations, meetings, starts, ends, now, className }: TaskPlannerProps) {
  const reduce = useReducedMotion();
  const [tasks, setTasks] = React.useState(initial);
  const [order, setOrder] = React.useState<Record<number, string[]>>(() => Object.fromEntries(days.map((_, d) => [d, initial.filter((t) => t.day === d).map((t) => t.id)])));
  const [day, setDay] = React.useState(0);
  const [group, setGroup] = React.useState<Group>("location");
  const [query, setQuery] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const [running, setRunning] = React.useState<{ id: string; since: number; spent: number } | null>(null);
  // The wall clock, read once a second while a timer runs.
  const [wall, setWall] = React.useState(0);
  const [showDone, setShowDone] = React.useState(false);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const addRef = React.useRef<HTMLInputElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const counter = React.useRef(0);

  React.useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setWall(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);

  const byId = new Map(tasks.map((t) => [t.id, t]));
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));

  /** Lays a day's open tasks into the gaps between its meetings. */
  const plan = (d: number) => {
    const from = d === 0 ? Math.max(starts, Math.ceil(now / 15) * 15) : starts;
    const blocks = meetings.filter((m) => m.day === d).toSorted((a, b) => a.start - b.start);
    const slots: Slot[] = [];
    const spill: PlannerTask[] = [];
    let cursor = from;
    for (const id of order[d] ?? []) {
      const task = byId.get(id);
      if (!task || task.done) continue;
      let start = cursor;
      for (const m of blocks) if (start < m.end && start + task.estimate > m.start) start = Math.max(start, m.end);
      if (start + task.estimate > ends) {
        // Past the end of the day: look for an earlier gap it fits in.
        const busy = [...blocks.map((m) => [m.start, m.end]), ...slots.map((x) => [x.from, x.to])].toSorted((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
        let gap = from;
        let found: number | null = null;
        for (const [a = 0, b = 0] of busy) {
          if (a - gap >= task.estimate) {
            found = gap;
            break;
          }
          gap = Math.max(gap, b);
        }
        if (found === null && ends - gap >= task.estimate) found = gap;
        if (found === null) spill.push(task);
        else slots.push({ filled: true, from: found, task, to: found + task.estimate });
        continue;
      }
      slots.push({ from: start, task, to: start + task.estimate });
      cursor = start + task.estimate;
    }
    const free = ends - from - blocks.filter((m) => m.end > from).reduce((s, m) => s + m.end - Math.max(m.start, from), 0);
    const load = slots.reduce((s, x) => s + x.to - x.from, 0) + spill.reduce((s, t) => s + t.estimate, 0);
    return { blocks, free, from, load, slots, spill };
  };
  const today = plan(day);
  const doneHere = tasks.filter((t) => t.day === day && t.done);
  const push = today.spill.length ? today.spill.toSorted((a, b) => RANK[b.priority] - RANK[a.priority])[0] : undefined;

  const setTask = (id: string, p: Partial<PlannerTask>) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const planInto = (id: string, d: number | null) => {
    const was = byId.get(id)?.day ?? null;
    setTask(id, { day: d });
    setOrder((o) => {
      const next = { ...o };
      for (const k of Object.keys(next)) next[Number(k)] = (next[Number(k)] ?? []).filter((x) => x !== id);
      if (d !== null) next[d] = [...(next[d] ?? []), id];
      return next;
    });
    return was;
  };
  const move = (id: string, d: number | null) => {
    const t = byId.get(id);
    if (!t) return;
    const was = planInto(id, d);
    say(d === null ? `${t.title} taken off the plan` : `${t.title} planned for ${days[d]}`, () => planInto(id, was));
  };
  const finish = (id: string) => {
    const t = byId.get(id);
    if (!t) return;
    const spent = running?.id === id ? Math.max(1, Math.round((running.spent + (Date.now() - running.since) / 1000) / 60)) : undefined;
    if (running?.id === id) setRunning(null);
    setTask(id, { actual: spent ?? t.actual, done: !t.done });
    if (!t.done) say(`Done: ${t.title}`, () => setTask(id, { done: false }));
  };
  const cycle = (t: PlannerTask) => setTask(t.id, { estimate: ESTIMATES[(ESTIMATES.indexOf(t.estimate) + 1) % ESTIMATES.length] ?? 30 });
  const add = () => {
    const p = parse(draft, days, locations);
    if (!p.title) return;
    const id = `new-${counter.current++}`;
    const task: PlannerTask = { day: p.day ?? null, due: p.day !== undefined ? (days[p.day] ?? "") : "No date", estimate: p.estimate ?? 30, id, location: p.location ?? locations[0] ?? "", priority: p.priority ?? "medium", title: p.title };
    setTasks((all) => [...all, task]);
    if (task.day !== null) setOrder((o) => ({ ...o, [task.day as number]: [...(o[task.day as number] ?? []), id] }));
    setDraft("");
    say(`Added ${task.title}${task.day !== null ? ` to ${days[task.day]}` : ""}`);
  };

  const parsed = draft ? parse(draft, days, locations) : undefined;
  const shown = tasks.filter((t) => !query || t.title.toLowerCase().includes(query.toLowerCase()));
  const groups =
    group === "location"
      ? locations.map((l) => ({ label: l, list: shown.filter((t) => t.location === l) }))
      : group === "priority"
        ? (["high", "medium", "low"] as Priority[]).map((p) => ({ label: `${p[0]?.toUpperCase()}${p.slice(1)} priority`, list: shown.filter((t) => t.priority === p) }))
        : ["Today", ...days.slice(1).map((d) => d.split(" ")[0] ?? d), "Later"].map((d) => ({
            label: d,
            list: shown.filter((t) => (d === "Later" ? !["Today", ...days.map((x) => x.split(" ")[0])].includes(t.due) : t.due === d)),
          }));
  const run = running ? byId.get(running.id) : undefined;
  const elapsed = running ? running.spent + (running.since && wall ? Math.max(0, (wall - running.since) / 1000) : 0) : 0;
  const pct = (m: number) => `${((m - starts) / (ends - starts)) * 100}%`;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- N and / work anywhere on the planner
    <div
      className={cn("relative grid gap-4 rounded-2xl border bg-background p-5 outline-none lg:grid-cols-[1fr_24rem]", className)}
      onKeyDown={(event) => {
        if (isTyping(event.target)) return;
        if (event.key === "n") {
          event.preventDefault();
          addRef.current?.focus();
        } else if (event.key === "/") {
          event.preventDefault();
          searchRef.current?.focus();
        }
      }}
      tabIndex={-1}
    >
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto">
            <h1 className="font-semibold text-lg tracking-tight">{person.split(" ")[0]}'s tasks</h1>
            <p className="text-muted-foreground text-sm">{tasks.filter((t) => !t.done).length} open, {tasks.filter((t) => t.day === null && !t.done).length} not planned</p>
          </div>
          <div className="relative w-48">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search tasks" className="pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search" ref={searchRef} size="sm" value={query} />
            <Kbd className="absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>
          </div>
        </header>

        {/* Quick add */}
        <form
          className="flex flex-col gap-1.5 rounded-xl border bg-card p-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div className="flex items-center gap-2">
            <PlusIcon className="ml-1 size-4 text-muted-foreground" variant="stroke" />
            <input
              aria-label="Add a task"
              className="h-8 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setDraft("");
                  e.currentTarget.blur();
                }
              }}
              placeholder="Add a task: Fix leak 30m tomorrow !high @riverside"
              ref={addRef}
              value={draft}
            />
            <Kbd>N</Kbd>
          </div>
          <AnimatePresence initial={false}>
            {parsed?.title && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="flex flex-wrap items-center gap-1.5 overflow-hidden px-1 text-xs"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <span className="truncate font-medium">{parsed.title}</span>
                <span className="rounded-full border px-1.5 tabular-nums">{hours(parsed.estimate ?? 30)}</span>
                <span className={cn("rounded-full border px-1.5", parsed.day === undefined && "text-muted-foreground")}>{parsed.day !== undefined ? days[parsed.day] : "Not planned"}</span>
                <span className="flex items-center gap-1 rounded-full border px-1.5">
                  <span className={cn("size-1.5 rounded-full", DOT[parsed.priority ?? "medium"])} /> {parsed.priority ?? "medium"}
                </span>
                <span className="rounded-full border px-1.5">{parsed.location ?? locations[0]}</span>
                <span className="ml-auto text-muted-foreground">Enter to add</span>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        <SegmentedControl aria-label="Group by" onValueChange={(v) => v && setGroup(v as Group)} value={group}>
          <SegmentedControlItem size="sm" value="location">
            By place
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="priority">
            By priority
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="due">
            By due date
          </SegmentedControlItem>
        </SegmentedControl>

        <ContentSwap className="flex flex-col gap-3" id={group}>
          {groups
            .filter((g) => g.list.length)
            .map((g) => (
              <div className="flex flex-col gap-1" key={g.label}>
                <p className="px-1 font-medium text-muted-foreground text-xs">{g.label}</p>
                <ul className="flex flex-col rounded-xl border bg-card">
                  <AnimatePresence initial={false}>
                    {g.list
                      .toSorted((a, b) => Number(!!a.done) - Number(!!b.done) || RANK[a.priority] - RANK[b.priority])
                      .map((t) => (
                        <motion.li
                          animate={{ height: "auto", opacity: 1 }}
                          className="border-b last:border-b-0"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          key={t.id}
                          layout={!reduce ? "position" : false}
                          transition={spring.snappy}
                        >
                          <div className={cn("flex items-center gap-3 px-3 py-2", t.done && "opacity-50")}>
                            <Checkbox aria-label={`Mark ${t.title} as done`} checked={!!t.done} onCheckedChange={() => finish(t.id)} />
                            <button
                              className="focus-ring flex min-w-0 flex-1 items-center gap-2 rounded text-left text-sm"
                              onClick={() => t.day !== null && setDay(t.day)}
                              onKeyDown={(e) => {
                                const k = e.key.toLowerCase();
                                if (k === "t") move(t.id, 0);
                                else if (k === "m") move(t.id, Math.min(days.length - 1, (t.day ?? -1) + 1));
                                else if (k === "x") finish(t.id);
                                else if (k === "e") cycle(t);
                                else if (e.key === "Backspace") move(t.id, null);
                                else return;
                                e.preventDefault();
                                e.stopPropagation();
                              }}
                              type="button"
                            >
                              <span className={cn("size-1.5 shrink-0 rounded-full", DOT[t.priority])} />
                              <span className={cn("truncate", t.done && "line-through")}>{t.title}</span>
                            </button>
                            <span className={cn("shrink-0 text-xs", t.due === "Today" && !t.done ? "text-destructive" : "text-muted-foreground")}>{t.due}</span>
                            <button
                              aria-label={`Length of ${t.title}: ${hours(t.estimate)}. Change it.`}
                              className="focus-ring w-14 shrink-0 rounded text-right font-mono text-muted-foreground text-xs tabular-nums hover:text-foreground"
                              onClick={() => cycle(t)}
                              type="button"
                            >
                              {t.done && t.actual ? <span className={cn(t.actual > t.estimate ? "text-warning" : "text-success")}>{hours(t.actual)}</span> : hours(t.estimate)}
                            </button>
                            <Menu>
                              <MenuTrigger
                                render={
                                  <button
                                    aria-label={`Plan ${t.title}`}
                                    className={cn(
                                      "focus-ring flex h-6 w-16 shrink-0 items-center justify-center gap-1 rounded-md border text-xs transition-colors",
                                      t.day === null ? "border-dashed text-muted-foreground hover:text-foreground" : "border-primary/30 bg-primary/8",
                                    )}
                                    type="button"
                                  />
                                }
                              >
                                {t.day === null ? <CalendarIcon className="size-3" /> : (days[t.day]?.split(" ")[0] ?? "")}
                              </MenuTrigger>
                              <MenuContent className="w-40">
                                {days.map((d, i) => (
                                  <MenuItem key={d} onSelect={() => move(t.id, i)}>
                                    {i === 0 ? `Today, ${d}` : d}
                                  </MenuItem>
                                ))}
                                <MenuItem disabled={t.day === null} onSelect={() => move(t.id, null)}>
                                  Not planned
                                </MenuItem>
                              </MenuContent>
                            </Menu>
                          </div>
                        </motion.li>
                      ))}
                  </AnimatePresence>
                </ul>
              </div>
            ))}
          {groups.every((g) => !g.list.length) && <p className="py-8 text-center text-muted-foreground text-sm">No task matches “{query}”.</p>}
        </ContentSwap>
        <p className="flex flex-wrap items-center gap-1.5 text-muted-foreground text-xs max-sm:hidden">
          On a task: <Kbd>T</Kbd> today <Kbd>M</Kbd> next day <Kbd>E</Kbd> length <Kbd>X</Kbd> done
        </p>
      </section>

      <aside aria-label="Plan" className="flex flex-col gap-3 self-start rounded-xl border bg-card p-4">
        <AnimatePresence initial={false}>
          {run && running && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <div className="flex items-center gap-3 rounded-lg bg-primary/8 p-2.5">
                <span className="relative flex size-8 shrink-0 items-center justify-center">
                  <svg aria-hidden className="absolute inset-0 -rotate-90" viewBox="0 0 32 32">
                    <circle className="fill-none stroke-primary/15" cx="16" cy="16" r="14" strokeWidth="3" />
                    <circle
                      className={cn("fill-none transition-[stroke-dashoffset] duration-1000 ease-linear", elapsed / 60 > run.estimate ? "stroke-warning" : "stroke-primary")}
                      cx="16"
                      cy="16"
                      r="14"
                      strokeDasharray={88}
                      strokeDashoffset={88 - 88 * Math.min(1, elapsed / 60 / run.estimate)}
                      strokeLinecap="round"
                      strokeWidth="3"
                    />
                  </svg>
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-sm">{run.title}</p>
                  <p className="font-mono text-muted-foreground text-xs tabular-nums">
                    {mmss(elapsed)} of {hours(run.estimate)}
                  </p>
                </div>
                <Button
                  aria-label={running.since ? "Pause" : "Resume"}
                  onClick={() => setRunning((r) => (r ? (r.since ? { ...r, since: 0, spent: r.spent + (Date.now() - r.since) / 1000 } : { ...r, since: Date.now() }) : r))}
                  size="icon-sm"
                  variant="ghost"
                >
                  {running.since ? <PauseIcon className="size-4" variant="stroke" /> : <PlayIcon className="size-4" variant="stroke" />}
                </Button>
                <Button onClick={() => finish(run.id)} size="sm">
                  Done
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <SegmentedControl aria-label="Day" onValueChange={(v) => v !== null && setDay(Number(v))} value={String(day)}>
          {days.map((d, i) => {
            const p = plan(i);
            return (
              <SegmentedControlItem className="flex-col gap-0" key={d} size="sm" value={String(i)}>
                <span>{i === 0 ? "Today" : d.split(" ")[0]}</span>
                <span className={cn("block h-0.5 w-6 rounded-full", p.spill.length ? "bg-warning" : p.load > 0 ? "bg-primary/60" : "bg-muted")} />
              </SegmentedControlItem>
            );
          })}
        </SegmentedControl>

        <ContentSwap className="flex flex-col gap-3" id={String(day)}>
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{days[day]}</span>
            <span aria-live="polite" className={cn("font-mono tabular-nums", today.spill.length ? "text-warning-foreground" : "text-muted-foreground")}>
              {hours(today.load)} planned, {hours(Math.max(0, today.free))} free
            </span>
          </div>

          {/* The day as a strip: meetings fixed, tasks in the gaps. */}
          <div aria-hidden className="relative h-9 rounded-md bg-muted/60">
            {day === 0 && <span className="absolute inset-y-0 left-0 rounded-l-md bg-foreground/5" style={{ width: pct(Math.min(ends, now)) }} />}
            {today.blocks.map((m) => (
              <span className="absolute inset-y-1 rounded bg-[repeating-linear-gradient(135deg,var(--border)_0_4px,transparent_4px_8px)] ring-1 ring-border" key={m.title} style={{ left: pct(m.start), width: `calc(${pct(m.end)} - ${pct(m.start)})` }} title={m.title} />
            ))}
            {today.slots.map((s) => (
              <motion.span
                animate={{ left: pct(s.from), width: `calc(${pct(s.to)} - ${pct(s.from)} - 2px)` }}
                className={cn("absolute inset-y-1 rounded", running?.id === s.task.id ? "bg-primary" : s.task.priority === "high" ? "bg-primary/70" : "bg-primary/40")}
                initial={false}
                key={s.task.id}
                transition={reduce ? { duration: 0 } : spring.snappy}
              />
            ))}
            {day === 0 && now > starts && now < ends && <span className="absolute -inset-y-1 w-0.5 rounded-full bg-primary" style={{ left: pct(now) }} />}
          </div>
          <div className="flex justify-between font-mono text-2xs text-muted-foreground tabular-nums">
            {[starts, (starts + ends) / 2, ends].map((m) => (
              <span key={m}>{clock(Math.round(m))}</span>
            ))}
          </div>

          {today.spill.length > 0 && push && (
            <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/8 px-3 py-2 text-xs">
              <span className="flex-1">
                {today.spill.length === 1 ? "1 task doesn't" : `${today.spill.length} tasks don't`} fit. Move <span className="font-medium">{push.title.toLowerCase()}</span> to {days[day + 1] ?? "later"}?
              </span>
              <Button onClick={() => move(push.id, day + 1 < days.length ? day + 1 : null)} size="sm" variant="outline">
                Move <ArrowRightIcon variant="stroke" />
              </Button>
            </div>
          )}

          <Reorder.Group axis="y" className="flex flex-col gap-1.5" onReorder={(ids) => setOrder((o) => ({ ...o, [day]: [...ids, ...(o[day] ?? []).filter((id) => byId.get(id)?.done)] }))} values={(order[day] ?? []).filter((id) => !byId.get(id)?.done)}>
            {(order[day] ?? [])
              .filter((id) => !byId.get(id)?.done)
              .map((id) => {
                const t = byId.get(id);
                if (!t) return null;
                const slot = today.slots.find((s) => s.task.id === id);
                const meetingBefore = slot ? today.blocks.find((m) => m.end <= slot.from && m.end > slot.from - 1 - t.estimate && m.end > today.from) : undefined;
                return (
                  <Reorder.Item
                    className={cn(
                      "group flex cursor-grab touch-none flex-col gap-1 rounded-lg border bg-background px-2.5 py-2 active:cursor-grabbing",
                      !slot && "border-warning/50 bg-warning/5",
                      running?.id === id && "border-primary/50",
                    )}
                    key={id}
                    layout={reduce ? undefined : true}
                    transition={{ duration: duration.base, ease: ease.out }}
                    value={id}
                  >
                    {meetingBefore && <span className="-mt-0.5 mb-0.5 text-2xs text-muted-foreground">After {meetingBefore.title}</span>}
                    <div className="flex items-start gap-2">
                      <GripVerticalIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50 group-hover:text-muted-foreground" variant="stroke" />
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-sm leading-snug">{t.title}</span>
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {slot ? `${clock(slot.from)} to ${clock(slot.to)}${slot.filled ? ", fits in a gap" : ""}` : "Doesn't fit"} · {t.location}
                        </span>
                      </div>
                      {day === 0 && (
                        <button
                          aria-label={running?.id === id ? `Timing ${t.title}` : `Start ${t.title}`}
                          className={cn("rounded-full p-0.5 transition-colors", running?.id === id ? "text-primary" : "text-muted-foreground/50 hover:text-primary")}
                          onClick={() => setRunning(running?.id === id ? running : { id, since: Date.now(), spent: 0 })}
                          onPointerDown={(e) => e.stopPropagation()}
                          type="button"
                        >
                          <PlayIcon className="size-4" variant={running?.id === id ? "fill" : "duotone"} />
                        </button>
                      )}
                      <button
                        aria-label={`Mark ${t.title} as done`}
                        className="rounded-full p-0.5 text-muted-foreground/50 transition-colors hover:text-success"
                        onClick={() => finish(id)}
                        onPointerDown={(e) => e.stopPropagation()}
                        type="button"
                      >
                        <CircleCheckIcon className="size-4" />
                      </button>
                    </div>
                  </Reorder.Item>
                );
              })}
          </Reorder.Group>
          {(order[day] ?? []).filter((id) => !byId.get(id)?.done).length === 0 && <p className="py-4 text-center text-muted-foreground text-sm">Nothing planned. Use the day button on a task.</p>}

          {doneHere.length > 0 && (
            <div className="flex flex-col gap-1">
              <button aria-expanded={showDone} className="focus-ring self-start rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setShowDone((s) => !s)} type="button">
                {doneHere.length} done{showDone ? "" : ", show"}
              </button>
              <AnimatePresence initial={false}>
                {showDone && (
                  <motion.ul animate={{ height: "auto", opacity: 1 }} className="flex flex-col gap-1 overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }}>
                    {doneHere.map((t) => (
                      <li className="flex items-center gap-2 text-muted-foreground text-xs" key={t.id}>
                        <CircleCheckIcon className="size-3.5 text-success" />
                        <span className="flex-1 truncate line-through">{t.title}</span>
                        {t.actual && <span className="font-mono tabular-nums">{hours(t.actual)}</span>}
                      </li>
                    ))}
                  </motion.ul>
                )}
              </AnimatePresence>
            </div>
          )}
          <p className="text-muted-foreground text-xs">{today.slots.length ? `Done by ${clock(Math.max(...today.slots.map((x) => x.to)))}` : ""}</p>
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
            {toast.undo && (
              <button
                className="font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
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
