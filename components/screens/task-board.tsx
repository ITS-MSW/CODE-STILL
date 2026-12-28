"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowRightIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarIcon,
  FlagIcon,
  KanbanIcon,
  LayersIcon,
  ListChecksIcon,
  ListIcon,
  MessageSquareIcon,
  ScrollTextIcon,
  SearchIcon,
  UserIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { daysBetween, endOfWeek, formatDate } from "@ui-sdk/react/date";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type TaskPriority = "urgent" | "high" | "normal" | "low";
export type TaskRecordKind = "client" | "lead" | "contract" | "booking";

/** A record a task is about: the client, lead, contract or booking it moves forward. */
export interface TaskRecord {
  kind: TaskRecordKind;
  id: string;
  name: string;
}

export interface TaskSubtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskComment {
  id: string;
  author: string;
  text: string;
  /** ISO date and time, like 2026-12-27T14:05. */
  at: string;
}

export interface BoardTask {
  id: string;
  title: string;
  notes?: string;
  /** Staff name, one of `staff`. */
  owner: string;
  /** YYYY-MM-DD, or null for no date. */
  due: string | null;
  priority: TaskPriority;
  record?: TaskRecord | null;
  subtasks?: TaskSubtask[];
  comments?: TaskComment[];
  done?: boolean;
}

export type TaskBoardLayout = "board" | "list";
export type TaskBoardGroup = "due" | "owner" | "record" | "priority";
export type TaskBoardScope = "everyone" | "mine";
/** The fields that changed on a task, with their new values. */
export type TaskPatch = Partial<Omit<BoardTask, "id">>;

export interface TaskBoardProps {
  tasks: BoardTask[];
  /** Staff who can own tasks. */
  staff: string[];
  /** Who is signed in, for Mine. */
  you: string;
  /** Today, YYYY-MM-DD. Weeks start on Monday. */
  today: string;
  /** Records a task can be linked to. */
  records?: TaskRecord[];
  /** Columns or rows at first. */
  initialLayout?: TaskBoardLayout;
  /** What tasks are grouped by at first. */
  initialGroup?: TaskBoardGroup;
  /** Everyone's tasks or only yours, at first. */
  initialScope?: TaskBoardScope;
  onLayoutChange?: (layout: TaskBoardLayout) => void;
  onGroupChange?: (group: TaskBoardGroup) => void;
  onScopeChange?: (scope: TaskBoardScope) => void;
  /** A task changed: done, due, owner, priority, record, title, notes or subtasks. Undo fires it again with the old values. */
  onUpdate?: (id: string, patch: TaskPatch) => void | Promise<void>;
  /** The record chip on a task was pressed. */
  onOpenRecord?: (record: TaskRecord) => void;
  className?: string;
}

type Bucket = "late" | "today" | "week" | "later" | "done";
interface Lane {
  key: string;
  label: string;
  tone?: "late" | "today";
  tasks: BoardTask[];
}

const PRIORITIES: { id: TaskPriority; label: string; tone: StatusTone }[] = [
  { id: "urgent", label: "Urgent", tone: "red" },
  { id: "high", label: "High", tone: "orange" },
  { id: "normal", label: "Normal", tone: "gray" },
  { id: "low", label: "Low", tone: "gray" },
];
const RANK: Record<TaskPriority, number> = { high: 1, low: 3, normal: 2, urgent: 0 };
const BUCKETS: { key: Bucket; label: string }[] = [
  { key: "late", label: "Late" },
  { key: "today", label: "Today" },
  { key: "week", label: "This week" },
  { key: "later", label: "Later" },
  { key: "done", label: "Done" },
];
const GROUPS: { id: TaskBoardGroup; label: string }[] = [
  { id: "due", label: "Due" },
  { id: "owner", label: "Owner" },
  { id: "record", label: "Record" },
  { id: "priority", label: "Priority" },
];
export const TASK_RECORD_ICON: Record<TaskRecordKind, typeof UserIcon> = {
  booking: CalendarIcon,
  client: Building2Icon,
  contract: ScrollTextIcon,
  lead: UserIcon,
};

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

const bucketOf = (t: BoardTask, today: string): Bucket => {
  if (t.done) return "done";
  if (!t.due) return "later";
  if (t.due < today) return "late";
  if (t.due === today) return "today";
  return t.due <= endOfWeek(today, 1) ? "week" : "later";
};

/** "3 days late", "Today", "Tomorrow", "Thu", "Jan 12". */
const dueLabel = (due: string, today: string) => {
  const d = daysBetween(today, due);
  if (d === -1) return "Yesterday";
  if (d < 0) return `${-d} days late`;
  if (d === 0) return "Today";
  if (d === 1) return "Tomorrow";
  if (due <= endOfWeek(today, 1)) return formatDate(due, "en-GB", { weekday: "short" });
  return formatDate(due, "en-GB", { day: "numeric", month: "short" });
};

/** Late first, then by due date, priority and title. */
const byUrgency = (a: BoardTask, b: BoardTask) =>
  (a.due ?? "9999") < (b.due ?? "9999") ? -1 : (a.due ?? "9999") > (b.due ?? "9999") ? 1 : RANK[a.priority] - RANK[b.priority] || a.title.localeCompare(b.title);

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || !!el.closest("input, textarea, [role=combobox]"));

/**
 * The team's to-dos about members and deals: follow up a lead, renew a
 * contract, fix a door. Grouped by when they're due (late, today, this
 * week, later, done) as columns or as a list, by owner, record or
 * priority. Tick one off and it lands in Done with an undo. From the
 * keyboard: J and K move, H and L change column, X marks done, V
 * switches layout, M toggles Mine, / searches.
 */
export function TaskBoard({
  tasks: start,
  staff,
  you,
  today,
  initialLayout = "board",
  initialGroup = "due",
  initialScope = "everyone",
  onLayoutChange,
  onGroupChange,
  onScopeChange,
  onUpdate,
  onOpenRecord,
  className,
}: TaskBoardProps) {
  const reduce = useReducedMotion();
  const [tasks, setTasks] = React.useState(start);
  const [layout, setLayout] = React.useState(initialLayout);
  const [group, setGroup] = React.useState(initialGroup);
  const [scope, setScope] = React.useState(initialScope);
  const [query, setQuery] = React.useState("");
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [folded, setFolded] = React.useState<string[]>(["done"]);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  // Keeps the cursor's card in view as J and K move it.
  React.useEffect(() => {
    if (!cursor) return;
    root.current?.querySelector(`[data-task="${CSS.escape(cursor)}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [cursor]);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));

  /** Applies a change to tasks and tells the host; returns the old values for undo. */
  const patch = (id: string, change: TaskPatch) => {
    const was = tasks.find((t) => t.id === id);
    if (!was) return {};
    const old = Object.fromEntries(Object.keys(change).map((k) => [k, was[k as keyof BoardTask] ?? null])) as TaskPatch;
    setTasks((all) => all.map((t) => (t.id === id ? { ...t, ...change } : t)));
    emit(onUpdate, id, change);
    return old;
  };

  const setDone = (t: BoardTask, done: boolean) => {
    patch(t.id, { done });
    if (done) say("Done", () => patch(t.id, { done: false }));
  };

  const q = query.trim().toLowerCase();
  const visible = tasks.filter((t) => (scope === "everyone" || t.owner === you) && (!q || `${t.title} ${t.record?.name ?? ""} ${t.owner}`.toLowerCase().includes(q)));

  const lanes: Lane[] = (() => {
    if (group === "due") {
      return BUCKETS.map((b) => ({
        key: b.key,
        label: b.label,
        tasks: visible.filter((t) => bucketOf(t, today) === b.key).toSorted(byUrgency),
        tone: b.key === "late" ? ("late" as const) : b.key === "today" ? ("today" as const) : undefined,
      })).filter((l) => l.key !== "late" || l.tasks.length > 0);
    }
    const open = visible.filter((t) => !t.done).toSorted(byUrgency);
    if (group === "owner") return [you, ...staff.filter((s) => s !== you)].map((s) => ({ key: s, label: s === you ? `${s} (you)` : s, tasks: open.filter((t) => t.owner === s) }));
    if (group === "priority") return PRIORITIES.map((p) => ({ key: p.id, label: p.label, tasks: open.filter((t) => t.priority === p.id) }));
    const keys = [...new Map(open.filter((t) => t.record).map((t) => [t.record?.id ?? "", t.record?.name ?? ""])).entries()].toSorted((a, b) => a[1].localeCompare(b[1]));
    return [...keys.map(([key, label]) => ({ key, label, tasks: open.filter((t) => t.record?.id === key) })), { key: "", label: "No record", tasks: open.filter((t) => !t.record) }];
  })();

  const order = lanes.flatMap((l) => (layout === "list" && folded.includes(l.key) ? [] : l.tasks.map((t) => t.id)));
  const laneOf = (id: string) => lanes.findIndex((l) => l.tasks.some((t) => t.id === id));
  const cursorTask = tasks.find((t) => t.id === cursor);
  const hiddenDone = group !== "due" ? visible.filter((t) => t.done).length : 0;

  const pickLayout = (next: TaskBoardLayout) => {
    if (next === layout) return;
    setLayout(next);
    onLayoutChange?.(next);
  };
  const pickGroup = (next: TaskBoardGroup) => {
    if (next === group) return;
    setGroup(next);
    onGroupChange?.(next);
  };
  const pickScope = (next: TaskBoardScope) => {
    if (next === scope) return;
    setScope(next);
    onScopeChange?.(next);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (isTyping(e.target)) return (e.target as HTMLElement).blur();
      if (query) return setQuery("");
      return setCursor(null);
    }
    if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if (k === "j" || k === "k" || k === "ArrowDown" || k === "ArrowUp") {
      e.preventDefault();
      if (!order.length) return;
      const i = cursor ? order.indexOf(cursor) : -1;
      const down = k === "j" || k === "ArrowDown";
      setCursor(order[i < 0 ? 0 : down ? Math.min(order.length - 1, i + 1) : Math.max(0, i - 1)] ?? null);
    } else if ((k === "h" || k === "l" || k === "ArrowLeft" || k === "ArrowRight") && layout === "board") {
      e.preventDefault();
      const from = cursor ? laneOf(cursor) : -1;
      const step = k === "l" || k === "ArrowRight" ? 1 : -1;
      for (let i = from + step; i >= 0 && i < lanes.length; i += step) {
        const first = lanes[i]?.tasks[0];
        if (first) return setCursor(first.id);
      }
    } else if (k === "x" && cursorTask) {
      setDone(cursorTask, !cursorTask.done);
    } else if (k === "v") {
      pickLayout(layout === "board" ? "list" : "board");
    } else if (k === "m") {
      pickScope(scope === "mine" ? "everyone" : "mine");
    }
  };

  // Cards mount and unmount without exit animations: a card that changes lane is the same layoutId, so it glides there instead.
  const card = (t: BoardTask) => (
    <TaskCard
      key={t.id}
      cursor={cursor === t.id}
      layout={layout}
      onCursor={() => setCursor(t.id)}
      onDone={(done) => setDone(t, done)}
      onOpenRecord={onOpenRecord}
      q={q}
      reduce={!!reduce}
      task={t}
      today={today}
    />
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      {/* Tools */}
      <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2.5">
        <SegmentedControl aria-label="Whose tasks" onValueChange={(v) => v && pickScope(v as TaskBoardScope)} value={scope}>
          <SegmentedControlItem size="sm" value="everyone">
            Everyone
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="mine">
            Mine
          </SegmentedControlItem>
        </SegmentedControl>
        <div className="relative max-sm:order-last max-sm:w-full">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search tasks" className="w-48 pl-7 max-sm:w-full" onChange={(e) => setQuery(e.target.value)} placeholder="Search" ref={search} size="sm" value={query} />
          {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Menu>
            <MenuTrigger render={<Button size="sm" variant="ghost" />}>
              <LayersIcon className="size-3.5" /> {GROUPS.find((g) => g.id === group)?.label}
            </MenuTrigger>
            <MenuContent align="end">
              <MenuRadioGroup onValueChange={(v) => pickGroup(v as TaskBoardGroup)} value={group}>
                {GROUPS.map((g) => (
                  <MenuRadioItem key={g.id} value={g.id}>
                    {g.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
          <SegmentedControl aria-label="Layout" onValueChange={(v) => v && pickLayout(v as TaskBoardLayout)} value={layout}>
            <SegmentedControlItem aria-label="Columns" size="sm" value="board">
              <KanbanIcon className="size-3.5" />
            </SegmentedControlItem>
            <SegmentedControlItem aria-label="List" size="sm" value="list">
              <ListIcon className="size-3.5" />
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
      </div>

      {/* Body */}
      <ContentSwap className="min-h-0 flex-1" id={`${layout}-${group}-${scope}`}>
        <LayoutGroup id={`${layout}-${group}`}>
          {visible.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 py-16 text-muted-foreground text-sm">
              {q ? "No tasks match." : "Nothing to do."}
              {(q || scope === "mine") && (
                <Button
                  onClick={() => {
                    setQuery("");
                    pickScope("everyone");
                  }}
                  size="sm"
                  variant="outline"
                >
                  Show everyone's
                </Button>
              )}
            </div>
          ) : layout === "board" ? (
            <div className="scrollbar-none flex h-full gap-3 overflow-x-auto overflow-y-hidden p-3 sm:p-4">
              {lanes.map((lane) => (
                <section aria-label={lane.label} className="flex w-72 shrink-0 flex-col rounded-xl bg-muted/50 max-sm:w-[82%]" data-lane={lane.key} key={lane.key || "none"}>
                  <LaneHead group={group} lane={lane} />
                  <motion.div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2" layoutScroll>
                    {lane.tasks.map((t) => card(t))}
                    {lane.tasks.length === 0 && <div className="h-14 shrink-0 rounded-lg border border-dashed" />}
                  </motion.div>
                </section>
              ))}
            </div>
          ) : (
            <motion.div className="h-full overflow-y-auto pb-4" layoutScroll>
              {lanes.map((lane) => {
                const closed = folded.includes(lane.key);
                return (
                  <section aria-label={lane.label} data-lane={lane.key} key={lane.key || "none"}>
                    <button
                      aria-expanded={!closed}
                      className="focus-ring sticky top-0 z-10 flex w-full items-center gap-2 border-b bg-background/95 px-4 py-2 text-left text-xs backdrop-blur"
                      onClick={() => setFolded((all) => (closed ? all.filter((k) => k !== lane.key) : [...all, lane.key]))}
                      type="button"
                    >
                      <ArrowRightIcon className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-fast)", !closed && "rotate-90")} />
                      <LaneTitle group={group} lane={lane} />
                    </button>
                    {!closed && (
                      <div className="flex flex-col">
                        {lane.tasks.map((t) => card(t))}
                        {lane.tasks.length === 0 && <p className="border-b px-4 py-3 text-muted-foreground text-xs">None</p>}
                      </div>
                    )}
                  </section>
                );
              })}
            </motion.div>
          )}
        </LayoutGroup>
      </ContentSwap>

      <footer className="flex items-center gap-2 border-t px-4 py-2 text-muted-foreground text-xs">
        <span className="tabular-nums">
          {visible.filter((t) => !t.done).length} open
          {hiddenDone > 0 && ` · ${hiddenDone} done`}
        </span>
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd> move <Kbd>X</Kbd> done <Kbd>V</Kbd> layout
        </span>
      </footer>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute right-3 bottom-12 z-40 flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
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

function LaneTitle({ lane, group }: { lane: Lane; group: TaskBoardGroup }) {
  const priority = group === "priority" ? PRIORITIES.find((p) => p.id === lane.key) : undefined;
  return (
    <span className="flex min-w-0 items-center gap-2">
      {group === "owner" && <GradientAvatar name={lane.key} size="xs" />}
      {priority && <FlagIcon className={cn("size-3.5", priority.id === "urgent" ? "text-destructive" : priority.id === "high" ? "text-warning-foreground" : "text-muted-foreground")} />}
      <span className={cn("truncate font-medium", lane.tone === "late" && "text-destructive")}>{lane.label}</span>
      <span className="text-muted-foreground tabular-nums">{lane.tasks.length}</span>
    </span>
  );
}

function LaneHead({ lane, group }: { lane: Lane; group: TaskBoardGroup }) {
  return (
    <header className="flex h-9 items-center gap-2 px-3 text-xs">
      <LaneTitle group={group} lane={lane} />
    </header>
  );
}

function TaskCard({
  task: t,
  today,
  layout,
  cursor,
  q,
  reduce,
  onCursor,
  onDone,
  onOpenRecord,
}: {
  task: BoardTask;
  today: string;
  layout: TaskBoardLayout;
  cursor: boolean;
  q: string;
  reduce: boolean;
  onCursor: () => void;
  onDone: (done: boolean) => void;
  onOpenRecord?: (record: TaskRecord) => void;
}) {
  const late = !t.done && !!t.due && t.due < today;
  const subtasks = t.subtasks ?? [];
  const ticked = subtasks.filter((s) => s.done).length;
  const priority = PRIORITIES.find((p) => p.id === t.priority);
  const RecordIcon = t.record ? TASK_RECORD_ICON[t.record.kind] : null;
  const board = layout === "board";

  const check = (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- only keeps the card from taking the click
    <span className="flex pt-px" onClick={(e) => e.stopPropagation()}>
      <Checkbox aria-label={`${t.done ? "Reopen" : "Done"}: ${t.title}`} checked={!!t.done} className="rounded-full" onCheckedChange={(on) => onDone(on === true)} />
    </span>
  );
  const recordChip = t.record && RecordIcon && (
    <button
      className="focus-ring flex min-w-0 items-center gap-1 rounded text-muted-foreground text-xs hover:text-foreground"
      onClick={(e) => {
        e.stopPropagation();
        if (t.record) onOpenRecord?.(t.record);
      }}
      type="button"
    >
      <RecordIcon className="size-3.5 shrink-0" />
      <span className="truncate" title={t.record.name}>
        <Highlight q={q} text={t.record.name} />
      </span>
    </button>
  );
  const dueChip = t.due && !t.done && (
    <span className={cn("flex shrink-0 items-center gap-1 text-xs tabular-nums", late ? "text-destructive" : t.due === today ? "text-warning-foreground" : "text-muted-foreground")}>
      <CalendarClockIcon className="size-3.5" />
      {dueLabel(t.due, today)}
    </span>
  );
  const counts = (
    <>
      {subtasks.length > 0 && (
        <span className={cn("flex shrink-0 items-center gap-1 text-xs tabular-nums", ticked === subtasks.length ? "text-success" : "text-muted-foreground")}>
          <ListChecksIcon className="size-3.5" />
          {ticked}/{subtasks.length}
        </span>
      )}
      {(t.comments?.length ?? 0) > 0 && (
        <span className="flex shrink-0 items-center gap-1 text-muted-foreground text-xs tabular-nums">
          <MessageSquareIcon className="size-3.5" />
          {t.comments?.length}
        </span>
      )}
    </>
  );
  const pill = priority && (t.priority === "urgent" || t.priority === "high") && !t.done && (
    <StatusPill tone={priority.tone}>{priority.label}</StatusPill>
  );

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the screen's keys drive the cursor
    <motion.div
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "group/card relative bg-card transition-[border-color,box-shadow,background-color] duration-(--duration-fast)",
        board ? "flex flex-col gap-2 rounded-lg border p-2.5 shadow-xs hover:border-border-strong" : "flex items-center gap-3 border-b px-4 py-2 hover:bg-accent/50",
        cursor && (board ? "border-border-strong shadow-sm" : "bg-accent/60"),
        t.done && "bg-card/60",
      )}
      data-task={t.id}
      initial={reduce ? false : { opacity: 0, scale: 0.98 }}
      layout={reduce ? false : "position"}
      layoutId={reduce ? undefined : `task-${t.id}`}
      onClick={onCursor}
      transition={reduce ? { duration: 0 } : spring.snappy}
    >
      {cursor && <span aria-hidden className={cn("absolute w-0.5 rounded-full bg-primary", board ? "inset-y-2 -left-px" : "inset-y-1.5 left-0")} />}
      {board ? (
        <>
          <div className="flex items-start gap-2">
            {check}
            <p className={cn("min-w-0 flex-1 text-pretty font-medium text-sm leading-snug", t.done && "text-muted-foreground line-through decoration-muted-foreground/50")}>
              <Highlight q={q} text={t.title} />
            </p>
            {pill}
          </div>
          {recordChip && <div className="flex min-w-0 pl-6">{recordChip}</div>}
          <div className="flex items-center gap-3 pl-6">
            {dueChip}
            {counts}
            <GradientAvatar className="ml-auto" name={t.owner} size="sm" title={t.owner} />
          </div>
        </>
      ) : (
        <>
          {check}
          <p className={cn("min-w-0 flex-1 truncate text-sm", t.done && "text-muted-foreground line-through decoration-muted-foreground/50")}>
            <Highlight q={q} text={t.title} />
          </p>
          <span className="hidden max-w-44 min-w-0 md:flex">{recordChip}</span>
          <span className="hidden items-center gap-3 lg:flex">{counts}</span>
          {pill}
          <span className="flex w-24 justify-end">{dueChip}</span>
          <GradientAvatar name={t.owner} size="sm" title={t.owner} />
        </>
      )}
    </motion.div>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1;
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-primary/20 text-foreground">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

