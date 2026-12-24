"use client";

import { Reorder, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { ArrowRightIcon, CircleCheckIcon, GripVerticalIcon, SunIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface PlannerTask {
  id: string;
  title: string;
  location: string;
  /** Minutes it takes. */
  estimate: number;
  due: string;
  priority: "high" | "medium" | "low";
  today: boolean;
  done?: boolean;
}

export interface TaskPlannerProps {
  person: string;
  tasks: PlannerTask[];
  /** Minutes free for planned work today. */
  capacity?: number;
  /** Minute of the day the plan starts. */
  startAt?: number;
  className?: string;
}

const rank = { high: 0, low: 2, medium: 1 };
const dot = { high: "bg-destructive", low: "bg-muted-foreground/50", medium: "bg-warning" };
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hours = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}` : `${m} min`);

/**
 * A to-do list that knows how long a day is. Pick tasks for today (or
 * press T on one) and they stack into the day as blocks the size of their
 * estimate, with start times. Drag to reorder. When the plan runs past the
 * day, the overflow turns amber and the screen offers to move the least
 * urgent task to tomorrow.
 */
export function TaskPlanner({ person, tasks: initial, capacity = 7 * 60, startAt = 9 * 60, className }: TaskPlannerProps) {
  const [tasks, setTasks] = React.useState(initial);
  const [order, setOrder] = React.useState(() => initial.filter((t) => t.today).map((t) => t.id));
  const reduce = useReducedMotion();
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const planned = order.map((id) => byId.get(id)).filter((t): t is PlannerTask => !!t);
  const open = planned.filter((t) => !t.done);
  const load = open.reduce((n, t) => n + t.estimate, 0);
  const over = load - capacity;
  // The least urgent open task that would bring the day back inside, else the least urgent one.
  const push = open.toSorted((a, b) => rank[b.priority] - rank[a.priority] || b.estimate - a.estimate).find((t) => t.estimate >= over) ?? open.at(-1);

  const setToday = (id: string, today: boolean) => {
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, today } : t)));
    setOrder((o) => (today ? (o.includes(id) ? o : [...o, id]) : o.filter((x) => x !== id)));
  };
  const toggleDone = (id: string) => setTasks((all) => all.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));

  const groups = [...new Set(tasks.map((t) => t.location))];
  // Start time of each planned task: open tasks take their estimate in turn.
  const starts = planned.reduce<number[]>((acc, t, i) => [...acc, i === 0 ? startAt : acc[i - 1] + (planned[i - 1].done ? 0 : planned[i - 1].estimate)], []);

  return (
    <div className={cn("grid gap-4 rounded-2xl border bg-background p-5 lg:grid-cols-[1fr_22rem]", className)}>
      <section className="flex flex-col gap-4">
        <header className="flex flex-col">
          <h1 className="font-semibold text-lg tracking-tight">{person.split(" ")[0]}'s tasks</h1>
          <p className="text-muted-foreground text-sm">Tick a task, or focus it and press T, to plan it for today.</p>
        </header>
        {groups.map((g) => (
          <div className="flex flex-col gap-1" key={g}>
            <p className="px-1 font-medium text-muted-foreground text-xs">{g}</p>
            <ul className="flex flex-col rounded-xl border bg-card">
              {tasks
                .filter((t) => t.location === g)
                .toSorted((a, b) => rank[a.priority] - rank[b.priority])
                .map((t) => (
                  <li
                    className={cn("flex items-center gap-3 border-b px-3 py-2 last:border-b-0", t.done && "opacity-50")}
                    key={t.id}
                  >
                    <Checkbox aria-label={`Plan ${t.title} for today`} checked={t.today} onCheckedChange={(c) => setToday(t.id, c === true)} />
                    <button
                      className="flex min-w-0 flex-1 items-center gap-2 rounded text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      onClick={() => setToday(t.id, !t.today)}
                      onKeyDown={(event) => {
                        if (event.key === "t" || event.key === "T") {
                          event.preventDefault();
                          setToday(t.id, !t.today);
                        }
                      }}
                      type="button"
                    >
                      <span className={cn("size-1.5 shrink-0 rounded-full", dot[t.priority])} />
                      <span className={cn("truncate", t.done && "line-through")}>{t.title}</span>
                    </button>
                    <span className={cn("shrink-0 text-xs", t.due === "Today" ? "text-destructive" : "text-muted-foreground")}>{t.due}</span>
                    <span className="w-14 shrink-0 text-right font-mono text-muted-foreground text-xs">{hours(t.estimate)}</span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>

      <aside aria-label="Today" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 font-medium text-sm">
            <SunIcon className="size-4 text-chart-3" /> Today
          </p>
          <p aria-live="polite" className={cn("font-mono text-xs tabular-nums", over > 0 ? "text-warning" : "text-muted-foreground")}>
            {hours(load)} of {hours(capacity)}
          </p>
        </div>
        <div className="relative h-2 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full transition-[width,background-color] duration-(--duration-slow) ease-out", over > 0 ? "bg-warning" : "bg-chart-1")}
            style={{ width: `${Math.min(100, (load / capacity) * 100)}%` }}
          />
        </div>

        {over > 0 && push && (
          <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/8 px-3 py-2 text-xs">
            <span className="flex-1">
              {hours(over)} over. Move <span className="font-medium">{push.title.toLowerCase()}</span> to tomorrow?
            </span>
            <Button onClick={() => setToday(push.id, false)} size="sm" variant="outline">
              Move <ArrowRightIcon variant="stroke" />
            </Button>
          </div>
        )}

        <Reorder.Group axis="y" className="flex flex-col gap-1.5" onReorder={setOrder} values={order}>
          {planned.map((t, i) => {
            const from = starts[i];
            const late = !t.done && from + t.estimate > startAt + capacity;
            return (
              <Reorder.Item
                className={cn(
                  "group flex cursor-grab touch-none items-start gap-2 rounded-lg border bg-background px-2.5 py-2 active:cursor-grabbing",
                  late && "border-warning/50 bg-warning/5",
                  t.done && "opacity-50",
                )}
                key={t.id}
                layout={reduce ? undefined : true}
                style={{ minHeight: t.done ? 40 : Math.max(44, t.estimate * 0.7) }}
                transition={{ duration: duration.base, ease: ease.out }}
                value={t.id}
              >
                <GripVerticalIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground/50 group-hover:text-muted-foreground" variant="stroke" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className={cn("text-sm leading-snug", t.done && "line-through")}>{t.title}</span>
                  <span className="text-muted-foreground text-xs">
                    {t.done ? "Done" : `${clock(from)} to ${clock(from + t.estimate)}`} · {t.location}
                  </span>
                </div>
                <button
                  aria-label={t.done ? `Mark ${t.title} as not done` : `Mark ${t.title} as done`}
                  className={cn("rounded-full transition-colors", t.done ? "text-success" : "text-muted-foreground/40 hover:text-success")}
                  onClick={() => toggleDone(t.id)}
                  onPointerDown={(event) => event.stopPropagation()}
                  type="button"
                >
                  <CircleCheckIcon className="size-4.5" />
                </button>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
        {planned.length === 0 && <p className="py-6 text-center text-muted-foreground text-sm">Nothing planned yet</p>}
        <p className="text-muted-foreground text-xs">Ends {clock(startAt + load)}</p>
      </aside>
    </div>
  );
}
