"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/base/combobox";
import { ContentSwap } from "@/components/base/content-swap";
import { DatePicker, parseRelativeDate } from "@/components/base/date-picker";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowRightIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarIcon,
  EllipsisIcon,
  FlagIcon,
  GripVerticalIcon,
  KanbanIcon,
  LayersIcon,
  ListChecksIcon,
  ListIcon,
  MessageSquareIcon,
  MoonIcon,
  PlusIcon,
  ScrollTextIcon,
  SearchIcon,
  SendIcon,
  Trash2Icon,
  UserIcon,
  XIcon,
} from "@/components/base/icons";
import { Input, InputGroup, InputGroupText } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { addDays, daysBetween, endOfWeek, formatDate, startOfWeek } from "@ui-sdk/react/date";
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
  /** A task was added with the quick add. */
  onCreate?: (task: BoardTask) => void | Promise<void>;
  /** A task was removed, or an added one was taken back with Undo. */
  onDelete?: (id: string) => void | Promise<void>;
  /** A removed task came back with Undo, as it was. */
  onRestore?: (task: BoardTask) => void | Promise<void>;
  /** A comment was posted on a task. */
  onComment?: (id: string, comment: TaskComment) => void | Promise<void>;
  /** The task open in the side panel at first. */
  initialTaskId?: string;
  /** The side panel opened on a task, moved to another, or closed (null). */
  onOpenTask?: (id: string | null) => void;
  /** The record chip on a task was pressed. */
  onOpenRecord?: (record: TaskRecord) => void;
  /** Lets a host's own New button open the quick add. */
  ref?: React.Ref<TaskBoardHandle>;
  className?: string;
}

/** What a host can do on the board from outside it. */
export interface TaskBoardHandle {
  /** Focuses the quick add, as N does, optionally filled with `text` (e.g. "Call Halcyon #halcyon"). */
  newTask: (text?: string) => void;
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

const NO_RECORDS: TaskRecord[] = [];
const PRIORITY_WORDS: Record<string, TaskPriority> = { h: "high", high: "high", l: "low", low: "low", n: "normal", normal: "normal", u: "urgent", urgent: "urgent" };
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Reads a quick add like "Call Halcyon about the quote fri !high @noah
 * #halcyon": the due words at the end (anything the Date Picker reads,
 * like "tomorrow", "fri", "next week", "in 3 days"), !priority, @owner
 * and #record anywhere.
 */
export function parseTaskText(text: string, { today, staff, records }: { today: string; staff: string[]; records: TaskRecord[] }) {
  let priority: TaskPriority | undefined;
  let owner: string | undefined;
  let record: TaskRecord | undefined;
  let due: string | undefined;
  let words = text.trim().split(/\s+/).filter(Boolean);
  words = words.filter((w) => {
    const bang = w.match(/^!(\w+)$/);
    if (bang && PRIORITY_WORDS[bang[1].toLowerCase()]) {
      priority = PRIORITY_WORDS[bang[1].toLowerCase()];
      return false;
    }
    const at = w.match(/^@(\S+)$/);
    const who = at && staff.find((s) => squash(s).startsWith(squash(at[1])));
    if (who) {
      owner = who;
      return false;
    }
    const hash = w.match(/^#(\S+)$/);
    const hit = hash && records.find((r) => squash(r.name).startsWith(squash(hash[1])) || squash(r.name).includes(squash(hash[1])));
    if (hit) {
      record = hit;
      return false;
    }
    return true;
  });
  for (let n = Math.min(3, words.length - 1); n >= 1; n--) {
    const phrase = words.slice(-n).join(" ");
    // A bare number reads as a day of the month, but in a title it's usually a count: "Order 12 chairs".
    if (/^\d+$/.test(phrase)) continue;
    const day = parseRelativeDate(phrase, today, 1);
    if (day) {
      due = day;
      words = words.slice(0, -n);
      break;
    }
  }
  return { due, owner, priority, record, title: words.join(" ") };
}

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || !!el.closest("input, textarea, [role=combobox]"));

/**
 * The team's to-dos about members and deals: follow up a lead, renew a
 * contract, fix a door. Grouped by when they're due (late, today, this
 * week, later, done) as columns or as a list, by owner, record or
 * priority. Drag a card to change its due day, owner, priority or record;
 * quick add reads "Call Halcyon fri !high @noah #halcyon". A side panel
 * edits everything, with steps and comments. From the keyboard: J and K
 * move, H and L change column, [ and ] move the task, Enter opens it, X
 * marks done, S snoozes (Shift: next week), Backspace deletes, N adds,
 * V switches layout, M toggles Mine, / searches.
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
  records = NO_RECORDS,
  onUpdate,
  onCreate,
  onDelete,
  onRestore,
  onComment,
  initialTaskId,
  onOpenTask,
  onOpenRecord,
  ref,
  className,
}: TaskBoardProps) {
  const reduce = useReducedMotion();
  const [tasks, setTasks] = React.useState(start);
  const [layout, setLayout] = React.useState(initialLayout);
  const [group, setGroup] = React.useState(initialGroup);
  const [scope, setScope] = React.useState(initialScope);
  const [query, setQuery] = React.useState("");
  const [cursor, setCursor] = React.useState<string | null>(() => (start.some((t) => t.id === initialTaskId) ? (initialTaskId as string) : null));
  const [open, setOpen] = React.useState(() => start.some((t) => t.id === initialTaskId));
  const [folded, setFolded] = React.useState<string[]>(["done"]);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const [draft, setDraft] = React.useState("");
  const [drag, setDrag] = React.useState<{ id: string; from: string; x: number; y: number; w: number; over: string | null } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const body = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const adder = React.useRef<HTMLInputElement>(null);
  const grab = React.useRef<{ id: string; from: string; x: number; y: number; ox: number; oy: number; w: number; moved: boolean; over: string | null } | null>(null);
  const dragged = React.useRef(false);

  React.useImperativeHandle(
    ref,
    () => ({
      newTask: (text?: string) => {
        if (text !== undefined) setDraft(text);
        // After the host's click settles, so its button doesn't take focus back.
        requestAnimationFrame(() => adder.current?.focus());
      },
    }),
    [],
  );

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

  /** Points the cursor, and the panel when it's open, at a task. */
  const point = (id: string | null, show = open) => {
    if (id !== cursor || show !== open) {
      const was = open ? cursor : null;
      const now = show ? id : null;
      if (was !== now) onOpenTask?.(now);
    }
    setCursor(id);
    setOpen(show && id !== null);
  };
  const closePanel = () => {
    point(cursor, false);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };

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

  /** Changes a task and offers to put it back. */
  const change = (t: BoardTask, next: TaskPatch, text: string) => {
    const old = patch(t.id, next);
    say(text, () => patch(t.id, old));
  };

  const remove = (t: BoardTask) => {
    const at = tasks.findIndex((x) => x.id === t.id);
    setTasks((all) => all.filter((x) => x.id !== t.id));
    emit(onDelete, t.id);
    if (cursor === t.id) {
      if (open) onOpenTask?.(null);
      setOpen(false);
      setCursor(null);
      requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
    }
    say("Deleted", () => {
      setTasks((all) => [...all.slice(0, at), t, ...all.slice(at)]);
      emit(onRestore, t);
    });
  };
  const comment = (t: BoardTask, text: string) => {
    const now = new Date();
    const c: TaskComment = { at: `${today}T${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`, author: you, id: `cm-${crypto.randomUUID().slice(0, 8)}`, text };
    setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, comments: [...(x.comments ?? []), c] } : x)));
    emit(onComment, t.id, c);
  };

  const nextWeek = addDays(startOfWeek(today, 1), 7);
  const snooze = (t: BoardTask, to: string) => change(t, { done: false, due: to }, `Snoozed to ${dueLabel(to, today)}`);

  /** What dropping a task on a lane changes, or null when it can't go there. */
  const dropPatch = (t: BoardTask, key: string): TaskPatch | null => {
    if (group === "due") {
      if (key === "done") return t.done ? null : { done: true };
      const reopen = t.done ? { done: false } : {};
      if (key === "today") return { ...reopen, due: today };
      if (key === "week") return addDays(today, 1) <= endOfWeek(today, 1) ? { ...reopen, due: addDays(today, 1) } : null;
      if (key === "later") return { ...reopen, due: nextWeek };
      return null;
    }
    if (group === "owner") return t.owner === key ? null : { owner: key };
    if (group === "priority") return t.priority === key ? null : { priority: key as TaskPriority };
    if ((t.record?.id ?? "") === key) return null;
    return { record: key ? (records.find((r) => r.id === key) ?? tasks.find((x) => x.record?.id === key)?.record ?? null) : null };
  };
  const moveTo = (t: BoardTask, lane: Lane) => {
    const next = dropPatch(t, lane.key);
    if (!next) return;
    change(t, next, next.done ? "Done" : `Moved to ${lane.label}`);
  };

  const parsed = parseTaskText(draft, { records, staff, today });
  const add = () => {
    if (!parsed.title) return;
    const task: BoardTask = { due: parsed.due ?? null, id: `t-${crypto.randomUUID().slice(0, 8)}`, owner: parsed.owner ?? you, priority: parsed.priority ?? "normal", record: parsed.record ?? null, title: parsed.title };
    setTasks((all) => [...all, task]);
    emit(onCreate, task);
    setDraft("");
    point(task.id);
    if (scope === "mine" && task.owner !== you) pickScope("everyone");
    say(task.due ? `Added · ${dueLabel(task.due, today)}` : "Added", () => {
      setTasks((all) => all.filter((x) => x.id !== task.id));
      emit(onDelete, task.id);
    });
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
    const pending = visible.filter((t) => !t.done).toSorted(byUrgency);
    if (group === "owner") return [you, ...staff.filter((s) => s !== you)].map((s) => ({ key: s, label: s === you ? `${s} (you)` : s, tasks: pending.filter((t) => t.owner === s) }));
    if (group === "priority") return PRIORITIES.map((p) => ({ key: p.id, label: p.label, tasks: pending.filter((t) => t.priority === p.id) }));
    const keys = [...new Map(pending.filter((t) => t.record).map((t) => [t.record?.id ?? "", t.record?.name ?? ""])).entries()].toSorted((a, b) => a[1].localeCompare(b[1]));
    return [...keys.map(([key, label]) => ({ key, label, tasks: pending.filter((t) => t.record?.id === key) })), { key: "", label: "No record", tasks: pending.filter((t) => !t.record) }];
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
    // Menus and pickers open in a portal; their keys are theirs.
    if (!(e.target instanceof Node) || !root.current?.contains(e.target)) return;
    if (e.key === "Escape") {
      if (isTyping(e.target)) {
        const panel = (e.target as HTMLElement).closest<HTMLElement>("[data-panel]");
        return panel ? panel.focus({ preventScroll: true }) : (e.target as HTMLElement).blur();
      }
      if (open) return closePanel();
      if (query) return setQuery("");
      return point(null);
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
      point(order[i < 0 ? 0 : down ? Math.min(order.length - 1, i + 1) : Math.max(0, i - 1)] ?? null);
    } else if ((k === "h" || k === "l" || k === "ArrowLeft" || k === "ArrowRight") && layout === "board") {
      e.preventDefault();
      const from = cursor ? laneOf(cursor) : -1;
      const step = k === "l" || k === "ArrowRight" ? 1 : -1;
      for (let i = from + step; i >= 0 && i < lanes.length; i += step) {
        const first = lanes[i]?.tasks[0];
        if (first) return point(first.id);
      }
    } else if (k === "x" && cursorTask) {
      setDone(cursorTask, !cursorTask.done);
    } else if ((k === "Enter" || k === "o" || k === "e") && cursorTask && !open) {
      e.preventDefault();
      point(cursorTask.id, true);
    } else if ((k === "Backspace" || k === "Delete") && cursorTask) {
      remove(cursorTask);
    } else if (k === "n") {
      e.preventDefault();
      adder.current?.focus();
    } else if ((k === "s" || k === "S") && cursorTask && !cursorTask.done) {
      snooze(cursorTask, k === "S" ? nextWeek : addDays(today, 1));
    } else if ((k === "[" || k === "]") && cursorTask) {
      const from = laneOf(cursorTask.id);
      const step = k === "]" ? 1 : -1;
      for (let i = from + step; i >= 0 && i < lanes.length; i += step) {
        const lane = lanes[i];
        if (lane && dropPatch(cursorTask, lane.key)) return moveTo(cursorTask, lane);
      }
    } else if (k === "v") {
      pickLayout(layout === "board" ? "list" : "board");
    } else if (k === "m") {
      pickScope(scope === "mine" ? "everyone" : "mine");
    }
  };

  const dragTarget = (() => {
    if (!drag?.over || drag.over === drag.from) return null;
    const t = tasks.find((x) => x.id === drag.id);
    return t && dropPatch(t, drag.over) ? drag.over : null;
  })();

  /** Pointer drag: the card stays put while a copy follows the pointer; the lane under it takes the drop. */
  const handlers = (t: BoardTask, lane: string) => {
    const begin = (e: React.PointerEvent<HTMLElement>, el: HTMLElement) => {
      const box = el.getBoundingClientRect();
      grab.current = { from: lane, id: t.id, moved: false, over: null, ox: e.clientX - box.left, oy: e.clientY - box.top, w: box.width, x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    };
    return {
      grip: (e: React.PointerEvent<HTMLElement>) => {
        e.stopPropagation();
        begin(e, e.currentTarget.closest("[data-task]") as HTMLElement);
      },
      onPointerCancel: () => {
        grab.current = null;
        setDrag(null);
      },
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (e.button !== 0 || e.pointerType === "touch" || (e.target as HTMLElement).closest("button, a, [role=checkbox]")) return;
        begin(e, e.currentTarget);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const g = grab.current;
        const box = body.current?.getBoundingClientRect();
        if (!g || g.id !== t.id || !box) return;
        if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
        g.moved = true;
        const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.lane !== undefined) as HTMLElement | undefined;
        g.over = hit ? (hit.dataset.lane as string) : null;
        // Scrolls the board sideways near its edges, and the list near its ends.
        const strip = body.current?.querySelector<HTMLElement>("[data-scroller]");
        if (strip) {
          const s = strip.getBoundingClientRect();
          if (layout === "board") strip.scrollLeft += e.clientX > s.right - 56 ? 14 : e.clientX < s.left + 56 ? -14 : 0;
          else strip.scrollTop += e.clientY > s.bottom - 48 ? 12 : e.clientY < s.top + 48 ? -12 : 0;
        }
        setDrag({ from: g.from, id: g.id, over: g.over, w: g.w, x: e.clientX - box.left - g.ox, y: e.clientY - box.top - g.oy });
      },
      onPointerUp: () => {
        const g = grab.current;
        grab.current = null;
        if (!g?.moved) return;
        dragged.current = true;
        setDrag(null);
        const target = lanes.find((l) => l.key === g.over);
        if (target && g.over !== g.from) moveTo(t, target);
        requestAnimationFrame(() => {
          dragged.current = false;
        });
      },
    };
  };
  const dragging = drag ? tasks.find((t) => t.id === drag.id) : undefined;

  // Cards mount and unmount without exit animations: a card that changes lane is the same layoutId, so it glides there instead.
  const card = (t: BoardTask, lane: string) => (
    <TaskCard
      key={t.id}
      cursor={cursor === t.id}
      drag={handlers(t, lane)}
      layout={layout}
      lifted={drag?.id === t.id}
      nextWeek={nextWeek}
      onChange={(next, text) => change(t, next, text)}
      onCursor={() => {
        if (!dragged.current) point(t.id, true);
      }}
      onDelete={() => remove(t)}
      onSnooze={(to) => snooze(t, to)}
      staff={staff}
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

      {/* Quick add */}
      <form
        className="flex items-center gap-2 border-b px-4 py-2"
        onSubmit={(e) => {
          e.preventDefault();
          add();
        }}
      >
        <InputGroup className="h-8 min-w-0 flex-1">
          <PlusIcon variant="stroke" />
          <Input
            aria-label="Add a task"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && draft) {
                e.stopPropagation();
                setDraft("");
              }
            }}
            placeholder="Add a task — fri, !high, @name, #record"
            ref={adder}
            value={draft}
          />
          {!draft && (
            <InputGroupText>
              <Kbd>N</Kbd>
            </InputGroupText>
          )}
        </InputGroup>
        <span className="flex shrink-0 items-center gap-1.5">
          <AnimatePresence initial={false}>
            {parsed.due && (
              <Token key="due" reduce={!!reduce}>
                <CalendarClockIcon className="size-3" /> {dueLabel(parsed.due, today)}
              </Token>
            )}
            {parsed.priority && (
              <Token key="priority" reduce={!!reduce}>
                <FlagIcon className="size-3" /> {PRIORITIES.find((p) => p.id === parsed.priority)?.label}
              </Token>
            )}
            {parsed.owner && (
              <Token key="owner" reduce={!!reduce}>
                <GradientAvatar name={parsed.owner} size="xs" /> {parsed.owner.split(" ")[0]}
              </Token>
            )}
            {parsed.record && (
              <Token key="record" reduce={!!reduce}>
                {React.createElement(TASK_RECORD_ICON[parsed.record.kind], { className: "size-3" })}
                <span className="max-w-28 truncate">{parsed.record.name}</span>
              </Token>
            )}
          </AnimatePresence>
          {draft.trim() && (
            <Button disabled={!parsed.title} size="sm" type="submit">
              Add
            </Button>
          )}
        </span>
      </form>

      {/* Body */}
      <div className="relative flex min-h-0 flex-1 flex-col" ref={body}>
      <ContentSwap className={cn("relative min-h-0 flex-1", drag && "cursor-grabbing select-none")} id={`${layout}-${group}-${scope}`}>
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
            <div className="scrollbar-none flex h-full gap-3 overflow-x-auto overflow-y-hidden p-3 sm:p-4" data-scroller="">
              {lanes.map((lane) => (
                <section
                  aria-label={lane.label}
                  className={cn(
                    "flex w-72 shrink-0 flex-col rounded-xl border border-transparent bg-muted/50 transition-[background-color,border-color] duration-(--duration-fast) max-sm:w-[82%]",
                    dragTarget === lane.key && "border-primary/40 bg-selected/40",
                  )}
                  data-lane={lane.key}
                  key={lane.key || "none"}
                >
                  <LaneHead group={group} lane={lane} />
                  <motion.div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2" layoutScroll>
                    {lane.tasks.map((t) => card(t, lane.key))}
                    {(lane.tasks.length === 0 || dragTarget === lane.key) && (
                      <div className={cn("h-14 shrink-0 rounded-lg border border-dashed transition-colors duration-(--duration-fast)", dragTarget === lane.key && "border-primary/40")} />
                    )}
                  </motion.div>
                </section>
              ))}
            </div>
          ) : (
            <motion.div className="h-full overflow-y-auto pb-4" data-scroller="" layoutScroll>
              {lanes.map((lane) => {
                const closed = folded.includes(lane.key);
                return (
                  <section
                    aria-label={lane.label}
                    className={cn("transition-colors duration-(--duration-fast)", dragTarget === lane.key && "bg-selected/40")}
                    data-lane={lane.key}
                    key={lane.key || "none"}
                  >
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
                        {lane.tasks.map((t) => card(t, lane.key))}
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
      {drag && dragging && (
        <motion.div
          animate={reduce ? { opacity: 1 } : { opacity: 1, rotate: 1.5, scale: 1.02 }}
          className="pointer-events-none absolute top-0 left-0 z-30 flex items-center gap-2 rounded-lg border bg-card px-2.5 py-2 shadow-lg"
          initial={{ opacity: 0.6, rotate: 0, scale: 1 }}
          style={{ width: Math.min(drag.w, 320), x: drag.x, y: drag.y }}
          transition={{ duration: duration.fast, ease: ease.out }}
        >
          <span className="min-w-0 flex-1 truncate font-medium text-sm">{dragging.title}</span>
          <GradientAvatar name={dragging.owner} size="sm" />
        </motion.div>
      )}
      </div>

      <footer className="flex items-center gap-2 border-t px-4 py-2 text-muted-foreground text-xs">
        <span className="tabular-nums">
          {visible.filter((t) => !t.done).length} open
          {hiddenDone > 0 && ` · ${hiddenDone} done`}
        </span>
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd> move <Kbd>↵</Kbd> open <Kbd>S</Kbd> snooze <Kbd>X</Kbd> done
        </span>
      </footer>

      {/* Side panel */}
      <AnimatePresence>
        {open && cursorTask && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label={cursorTask.title}
            className="absolute inset-y-2 right-2 z-20 flex w-96 flex-col overflow-hidden rounded-xl border bg-popover shadow-lg outline-none max-sm:left-2 max-sm:w-auto"
            data-panel=""
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: 16 }}
            initial={reduce ? false : { opacity: 0, x: 16 }}
            ref={focusPanel}
            tabIndex={-1}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <TaskPanel
              onChange={(next) => patch(cursorTask.id, next)}
              onClose={closePanel}
              onComment={(text) => comment(cursorTask, text)}
              onDelete={() => remove(cursorTask)}
              onDone={(done) => setDone(cursorTask, done)}
              onOpenRecord={onOpenRecord}
              records={records}
              reduce={!!reduce}
              staff={staff}
              task={cursorTask}
              today={today}
              you={you}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={cn(
              "absolute bottom-12 z-40 flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md transition-[right] duration-(--duration-slow) ease-out",
              open && cursorTask ? "right-[25rem] max-sm:right-auto max-sm:left-1/2 max-sm:-translate-x-1/2" : "right-3",
            )}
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

interface CardDrag {
  grip: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerCancel: () => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLElement>) => void;
  onPointerUp: () => void;
}

function TaskCard({
  task: t,
  today,
  nextWeek,
  staff,
  layout,
  cursor,
  lifted,
  q,
  reduce,
  drag,
  onCursor,
  onDone,
  onChange,
  onSnooze,
  onDelete,
  onOpenRecord,
}: {
  task: BoardTask;
  today: string;
  nextWeek: string;
  staff: string[];
  layout: TaskBoardLayout;
  cursor: boolean;
  lifted: boolean;
  q: string;
  reduce: boolean;
  drag: CardDrag;
  onCursor: () => void;
  onDone: (done: boolean) => void;
  onChange: (patch: TaskPatch, text: string) => void;
  onSnooze: (to: string) => void;
  onDelete: () => void;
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
  const menu = (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- only keeps the card from taking the click
    <span className="flex" onClick={(e) => e.stopPropagation()}>
      <Menu>
        <MenuTrigger
          render={
            <Button
              aria-label={`More for ${t.title}`}
              className="text-muted-foreground opacity-0 transition-opacity duration-(--duration-fast) group-hover/card:opacity-100 focus-visible:opacity-100 data-open:opacity-100 pointer-coarse:opacity-100"
              size="icon-xs"
              variant="ghost"
            />
          }
        >
          <EllipsisIcon />
        </MenuTrigger>
        <MenuContent align="end">
          {!t.done && (
            <MenuGroup>
              <MenuGroupLabel>Snooze</MenuGroupLabel>
              <MenuItem onSelect={() => onSnooze(addDays(today, 1))} shortcut="s">
                <MoonIcon /> Tomorrow
              </MenuItem>
              <MenuItem onSelect={() => onSnooze(nextWeek)} shortcut="shift+s">
                <CalendarIcon /> Next week
              </MenuItem>
            </MenuGroup>
          )}
          {!t.done && <MenuSeparator />}
          <MenuSub>
            <MenuSubTrigger>
              <FlagIcon /> Priority
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuRadioGroup onValueChange={(v) => onChange({ priority: v as TaskPriority }, `Priority ${PRIORITIES.find((p) => p.id === v)?.label.toLowerCase()}`)} value={t.priority}>
                {PRIORITIES.map((p) => (
                  <MenuRadioItem key={p.id} value={p.id}>
                    {p.label}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuSubContent>
          </MenuSub>
          <MenuSub>
            <MenuSubTrigger>
              <UserIcon /> Owner
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuRadioGroup onValueChange={(v) => onChange({ owner: String(v) }, `Moved to ${String(v).split(" ")[0]}`)} value={t.owner}>
                {staff.map((s) => (
                  <MenuRadioItem key={s} value={s}>
                    <GradientAvatar name={s} size="xs" /> {s}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuSubContent>
          </MenuSub>
          <MenuSeparator />
          <MenuItem destructive onSelect={onDelete} shortcut="backspace">
            <Trash2Icon /> Delete
          </MenuItem>
        </MenuContent>
      </Menu>
    </span>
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
        board && "cursor-grab active:cursor-grabbing",
        lifted && "border-dashed opacity-40 shadow-none",
      )}
      data-task={t.id}
      initial={reduce ? false : { opacity: 0, scale: 0.98 }}
      layout={reduce ? false : "position"}
      layoutId={reduce ? undefined : `task-${t.id}`}
      onClick={onCursor}
      onPointerCancel={drag.onPointerCancel}
      onPointerDown={drag.onPointerDown}
      onPointerMove={drag.onPointerMove}
      onPointerUp={drag.onPointerUp}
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
            <span className="-my-0.5 -mr-1">{menu}</span>
          </div>
          {recordChip && <div className="flex min-w-0 pl-6">{recordChip}</div>}
          <div className="flex items-center gap-3 pl-6">
            {dueChip}
            {counts}
            <GradientAvatar className="ml-auto" name={t.owner} size="sm" title={t.owner} />
          </div>
          <span aria-hidden className="absolute bottom-1 left-1 hidden size-6 touch-none place-items-center rounded text-muted-foreground pointer-coarse:grid" onPointerDown={drag.grip}>
            <GripVerticalIcon className="size-3.5" variant="stroke" />
          </span>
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
          {menu}
        </>
      )}
    </motion.div>
  );
}

function focusPanel(el: HTMLElement | null) {
  el?.focus({ preventScroll: true });
}

/** "Today, 14:05" or "27 Dec, 14:05". */
const stamp = (at: string, today: string) => `${at.slice(0, 10) === today ? "Today" : formatDate(at.slice(0, 10), "en-GB", { day: "numeric", month: "short" })}, ${at.slice(11, 16)}`;

/** Text that commits when it loses focus or on Enter, not on every key. */
function useDraft(value: string, commit: (next: string) => void) {
  const [text, setText] = React.useState(value);
  const [was, setWas] = React.useState(value);
  if (value !== was) {
    setWas(value);
    setText(value);
  }
  const done = () => {
    if (text !== value) commit(text);
  };
  return { done, setText, text };
}

/**
 * Everything about one task: title, owner, due day, priority, record,
 * notes, steps and comments. Each change reaches the host on its own.
 */
function TaskPanel({
  task: t,
  today,
  staff,
  records,
  you,
  reduce,
  onChange,
  onDone,
  onDelete,
  onComment,
  onClose,
  onOpenRecord,
}: {
  task: BoardTask;
  today: string;
  staff: string[];
  records: TaskRecord[];
  you: string;
  reduce: boolean;
  onChange: (patch: TaskPatch) => void;
  onDone: (done: boolean) => void;
  onDelete: () => void;
  onComment: (text: string) => void;
  onClose: () => void;
  onOpenRecord?: (record: TaskRecord) => void;
}) {
  const title = useDraft(t.title, (next) => next.trim() && onChange({ title: next.trim() }));
  const notes = useDraft(t.notes ?? "", (next) => onChange({ notes: next }));
  const [step, setStep] = React.useState("");
  const [reply, setReply] = React.useState("");
  const steps = t.subtasks ?? [];
  const ticked = steps.filter((s) => s.done).length;
  const options = records.some((r) => r.id === t.record?.id) || !t.record ? records : [t.record, ...records];
  const RecordIcon = t.record ? TASK_RECORD_ICON[t.record.kind] : null;
  const comments = t.comments ?? [];

  const addStep = () => {
    const text = step.trim();
    if (!text) return;
    onChange({ subtasks: [...steps, { done: false, id: `s-${crypto.randomUUID().slice(0, 8)}`, title: text }] });
    setStep("");
  };

  return (
    <>
      <header className="flex items-center gap-2 border-b px-3 py-2">
        <label className="flex cursor-pointer items-center gap-2 text-sm" htmlFor={`done-${t.id}`}>
          <Checkbox checked={!!t.done} className="rounded-full" id={`done-${t.id}`} onCheckedChange={(on) => onDone(on === true)} />
          <span className={cn(t.done ? "text-success" : "text-muted-foreground")}>{t.done ? "Done" : "Mark done"}</span>
        </label>
        <span className="ml-auto flex items-center gap-1 text-muted-foreground text-xs max-sm:hidden">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd>
        </span>
        <Button aria-label="Delete task" className="text-muted-foreground" onClick={onDelete} size="icon-xs" variant="ghost">
          <Trash2Icon />
        </Button>
        <Button aria-label="Close" className="text-muted-foreground" onClick={onClose} size="icon-xs" variant="ghost">
          <XIcon variant="stroke" />
        </Button>
      </header>

      <ContentSwap className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4" id={t.id}>
        <textarea
          aria-label="Title"
          className="field-sizing-content -mx-1 shrink-0 resize-none rounded-md bg-transparent px-1 font-semibold text-base leading-snug outline-none transition-colors duration-(--duration-fast) hover:bg-accent/40 focus:bg-accent/40"
          onBlur={title.done}
          onChange={(e) => title.setText(e.target.value.replace(/\n/g, " "))}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              e.currentTarget.blur();
            }
          }}
          rows={1}
          value={title.text}
        />

        <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-sm">
          <dt className="text-muted-foreground text-xs">Owner</dt>
          <dd>
            <Combobox onValueChange={(v) => typeof v === "string" && v !== t.owner && onChange({ owner: v })} value={t.owner}>
              <ComboboxInput aria-label="Owner" />
              <ComboboxContent>
                <ComboboxEmpty>No one matches.</ComboboxEmpty>
                <ComboboxList>
                  {staff.map((s) => (
                    <ComboboxItem key={s} label={s} value={s}>
                      <GradientAvatar name={s} size="xs" />
                      <span className="truncate">{s === you ? `${s} (you)` : s}</span>
                    </ComboboxItem>
                  ))}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </dd>
          <dt className="text-muted-foreground text-xs">Due</dt>
          <dd>
            <DatePicker aria-label="Due" onValueChange={(v) => v !== t.due && onChange({ due: v })} placeholder="No date" today={today} value={t.due} weekStartsOn={1} />
          </dd>
          <dt className="text-muted-foreground text-xs">Priority</dt>
          <dd>
            <SegmentedControl aria-label="Priority" className="w-full" onValueChange={(v) => v && v !== t.priority && onChange({ priority: v as TaskPriority })} value={t.priority}>
              {PRIORITIES.map((p) => (
                <SegmentedControlItem className="flex-1" key={p.id} size="sm" value={p.id}>
                  {p.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </dd>
          <dt className="text-muted-foreground text-xs">Record</dt>
          <dd className="flex items-center gap-1">
            <Combobox onValueChange={(v) => onChange({ record: typeof v === "string" ? (options.find((r) => r.id === v) ?? null) : null })} value={t.record?.id ?? null}>
              <ComboboxInput aria-label="Record" className="min-w-0 flex-1" placeholder="None" showClear />
              <ComboboxContent>
                <ComboboxEmpty>No record matches.</ComboboxEmpty>
                <ComboboxList>
                  {options.map((r) => {
                    const Icon = TASK_RECORD_ICON[r.kind];
                    return (
                      <ComboboxItem key={r.id} label={r.name} value={r.id}>
                        <Icon className="size-3.5 text-muted-foreground" />
                        <span className="truncate">{r.name}</span>
                      </ComboboxItem>
                    );
                  })}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
            {t.record && RecordIcon && onOpenRecord && (
              <Button aria-label={`Open ${t.record.name}`} className="text-muted-foreground" onClick={() => t.record && onOpenRecord(t.record)} size="icon-sm" variant="ghost">
                <ArrowRightIcon />
              </Button>
            )}
          </dd>
        </dl>

        <Textarea aria-label="Notes" onBlur={notes.done} onChange={(e) => notes.setText(e.target.value)} placeholder="Notes" value={notes.text} />

        <section aria-label="Steps" className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-xs">
            <span className="font-medium">Steps</span>
            {steps.length > 0 && (
              <>
                <span className="text-muted-foreground tabular-nums">
                  {ticked}/{steps.length}
                </span>
                <span className="relative h-1 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className={cn("absolute inset-y-0 left-0 w-full origin-left rounded-full transition-transform duration-(--duration-slow) ease-out", ticked === steps.length ? "bg-success" : "bg-foreground/60")} style={{ transform: `scaleX(${ticked / steps.length})` }} />
                </span>
              </>
            )}
          </div>
          <ul className="flex flex-col">
            <AnimatePresence initial={false}>
              {steps.map((s) => (
                <motion.li
                  animate={{ height: "auto", opacity: 1 }}
                  className="group/step overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  key={s.id}
                  transition={{ duration: duration.base, ease: ease.out }}
                >
                  <div className="flex items-center gap-2 rounded-md px-1 py-1 hover:bg-accent/50">
                    <Checkbox aria-label={s.title} checked={s.done} onCheckedChange={(on) => onChange({ subtasks: steps.map((x) => (x.id === s.id ? { ...x, done: on === true } : x)) })} />
                    <span className={cn("min-w-0 flex-1 truncate text-sm", s.done && "text-muted-foreground line-through decoration-muted-foreground/50")} title={s.title}>
                      {s.title}
                    </span>
                    <Button
                      aria-label={`Remove ${s.title}`}
                      className="text-muted-foreground opacity-0 group-hover/step:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                      onClick={() => onChange({ subtasks: steps.filter((x) => x.id !== s.id) })}
                      size="icon-xs"
                      variant="ghost"
                    >
                      <XIcon variant="stroke" />
                    </Button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <InputGroup>
            <PlusIcon variant="stroke" />
            <Input
              aria-label="Add a step"
              onChange={(e) => setStep(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addStep();
                }
              }}
              placeholder="Add a step"
              value={step}
            />
          </InputGroup>
        </section>

        <section aria-label="Comments" className="flex flex-col gap-2">
          <span className="font-medium text-xs">
            Comments {comments.length > 0 && <span className="font-normal text-muted-foreground tabular-nums">{comments.length}</span>}
          </span>
          <ul className="flex flex-col gap-3">
            {comments.map((c) => (
              <li className="flex gap-2" key={c.id}>
                <GradientAvatar className="mt-0.5" name={c.author} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-baseline gap-2 text-xs">
                    <span className="truncate font-medium">{c.author}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{stamp(c.at, today)}</span>
                  </p>
                  <p className="text-pretty break-words text-sm">{c.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!reply.trim()) return;
              onComment(reply.trim());
              setReply("");
            }}
          >
            <GradientAvatar name={you} size="sm" />
            <InputGroup className="flex-1">
              <Input aria-label="Comment" onChange={(e) => setReply(e.target.value)} placeholder="Comment" value={reply} />
              <Button aria-label="Post comment" className="-me-1.5" disabled={!reply.trim()} size="icon-xs" type="submit" variant="ghost">
                <SendIcon />
              </Button>
            </InputGroup>
          </form>
        </section>
      </ContentSwap>
    </>
  );
}

function Token({ children, reduce }: { children: React.ReactNode; reduce: boolean }) {
  return (
    <motion.span
      animate={{ opacity: 1, scale: 1 }}
      className="flex h-6 items-center gap-1 rounded-full bg-muted px-2 text-xs tabular-nums"
      exit={{ opacity: 0, scale: 0.95, transition: { duration: duration.instant } }}
      initial={reduce ? false : { opacity: 0, scale: 0.95 }}
      layout={reduce ? false : "position"}
      transition={{ duration: duration.fast, ease: ease.out }}
    >
      {children}
    </motion.span>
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

