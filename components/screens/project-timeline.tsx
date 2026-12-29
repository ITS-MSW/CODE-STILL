"use client";

import { addDays, startOfMonth, startOfWeek, weekday } from "@ui-sdk/react/date";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { DatePicker } from "@/components/base/date-picker";
import { DateRangePicker } from "@/components/base/date-range-picker";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ChevronRightIcon, CircleCheckIcon, CircleDashedIcon, CircleDotIcon, FlameIcon, OctagonAlertIcon, PlusIcon, Trash2Icon, TriangleAlertIcon, UsersIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import { Slider, SliderValue } from "@/components/base/slider";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type TimelineZoom = "day" | "week" | "month";

export type TimelineStatus = "planned" | "active" | "blocked" | "done";

export interface TimelineProject {
  id: string;
  name: string;
  /** Where the work happens, like a building. */
  location?: string;
}

export interface TimelineTask {
  id: string;
  /** The project's id. */
  project: string;
  title: string;
  owner: string;
  /** First day, YYYY-MM-DD. */
  start: string;
  /** Last day, included. The same as start for a milestone. */
  end: string;
  status: TimelineStatus;
  /** Done so far, 0 to 100. */
  progress: number;
  /** Ids of tasks that must finish before this one starts. */
  dependsOn?: string[];
  /** A single day that marks a moment, drawn as a diamond. */
  milestone?: boolean;
}

export interface ProjectTimelineProps {
  /** In the order they are listed. */
  projects: readonly TimelineProject[];
  /** Listed under their project in this order. */
  tasks: readonly TimelineTask[];
  /** Everyone a task can be given to. */
  people: readonly string[];
  /** YYYY-MM-DD. */
  today: string;
  /** Day, week or month columns at first. */
  initialZoom?: TimelineZoom;
  /** Project ids folded at first. */
  initialCollapsed?: readonly string[];
  /** The task selected at first. */
  initialTaskId?: string | null;
  /** The selected task, controlled; null selects none. One picked from outside is unfolded and scrolled to; an unknown id is reported as null. */
  selectedId?: string | null;
  /** A task was selected (click, arrows, drag, made here) or the selection cleared. */
  onSelect?: (taskId: string | null) => void;
  /** The new-task form, controlled: true opens it (in the selected task's project, from today), false closes it. Leave it out and N, New task and drawing open it as before. */
  creating?: boolean;
  /** The new-task form opened or closed from inside: N, New task, a drawn span, Escape, its close button, a task made or another task picked. */
  onCreatingChange?: (open: boolean) => void;
  /** Makes the id of a task made here. Without it they get `new-1` and the like. */
  createId?: () => string;
  /** The zoom changed, by its control or by 1, 2 and 3. */
  onZoomChange?: (zoom: TimelineZoom) => void;
  /** A project was folded or opened: every folded project's id. */
  onCollapsedChange?: (projectIds: string[]) => void;
  /** A task changed: moved, resized, edited, or put back by undo. The whole task as it now stands. */
  onTaskChange?: (task: TimelineTask) => void | Promise<void>;
  /** A task was made, or undo brought a deleted one back. */
  onTaskCreate?: (task: TimelineTask) => void | Promise<void>;
  /** A task was deleted, or undo took away one just made. */
  onTaskDelete?: (taskId: string) => void | Promise<void>;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Values                                                              */
/* ------------------------------------------------------------------ */

/** Pixels for one day at each zoom. */
const DAY_PX: Record<TimelineZoom, number> = { day: 40, month: 5, week: 18 };
const ZOOMS: { id: TimelineZoom; label: string; key: string }[] = [
  { id: "day", key: "1", label: "Day" },
  { id: "week", key: "2", label: "Week" },
  { id: "month", key: "3", label: "Month" },
];
const ROW = 36;
const LEFT = 264;
const HEAD = 52;
/** Bars narrower than this put their name beside them. */
const LABEL_MIN = 104;

export const TIMELINE_STATUSES: Record<TimelineStatus, { label: string; Icon: typeof CircleDotIcon; tone: string }> = {
  active: { Icon: CircleDotIcon, label: "In progress", tone: "text-foreground" },
  blocked: { Icon: OctagonAlertIcon, label: "Blocked", tone: "text-destructive" },
  done: { Icon: CircleCheckIcon, label: "Done", tone: "text-muted-foreground" },
  planned: { Icon: CircleDashedIcon, label: "Planned", tone: "text-muted-foreground" },
};

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const monthFmt = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC", year: "numeric" });
const monthShort = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const short = (iso: string) => dayFmt.format(utc(iso));
const between = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 86_400_000);
const plural = (n: number, one: string, other = `${one}s`) => `${n} ${n === 1 ? one : other}`;
const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest("input, textarea, [contenteditable=true], [role=dialog], [role=menu], [role=listbox]"));

/** Where the drawn span starts for work from a day: the Monday on or before the first of the month three weeks earlier. */
const originFor = (iso: string) => startOfWeek(startOfMonth(addDays(iso, -21)), 1);

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

type Ghost = { id: string; start: string; end: string };
type Drag = { id: string; mode: "move" | "start" | "end"; grabDay: number; start: string; end: string; moved: boolean; next?: { start: string; end: string } };
/** Pointer handlers a bar spreads on its body and its two edges. */
type Grab = (mode: Drag["mode"]) => Pick<React.DOMAttributes<HTMLElement>, "onPointerDown" | "onPointerMove" | "onPointerUp" | "onPointerCancel">;

/** A new task taking shape: where it goes and its days. */
type Draft = { project: string; start: string; end: string };
/** A stretch being drawn across a row's empty lane, in days from the origin. */
type Draw = { project: string; row: number; from: number; to: number };

type Row = { kind: "group"; project: TimelineProject; tasks: TimelineTask[] } | { kind: "task"; task: TimelineTask };
type Toast = { id: number; text: string; undo?: TimelineTask[] };

/**
 * Fit-outs and openings on one timeline. Tasks sit under their project
 * as bars, milestones as diamonds, with a line on today. Fold a project
 * to see it in one row. Zoom between days, weeks and months with 1, 2
 * and 3, and T brings today back. Arrows walk the tasks, Shift+arrows
 * move one a day, Alt+arrows change its length, and every change can be
 * undone.
 */
export function ProjectTimeline({
  projects,
  tasks: initialTasks,
  people,
  today,
  initialZoom = "week",
  initialCollapsed,
  initialTaskId = null,
  selectedId,
  onSelect,
  creating,
  onCreatingChange,
  createId,
  onZoomChange,
  onCollapsedChange,
  onTaskChange,
  onTaskCreate,
  onTaskDelete,
  className,
}: ProjectTimelineProps) {
  const reduce = useReducedMotion();
  const [tasks, setTasks] = React.useState<TimelineTask[]>(() => [...initialTasks]);
  const [zoom, setZoom] = React.useState<TimelineZoom>(initialZoom);
  /** The task opened on: the host's selection, or initialTaskId. Its project starts unfolded. */
  const [first] = React.useState(() => initialTasks.find((t) => t.id === (selectedId !== undefined ? selectedId : initialTaskId)));
  const [collapsed, setCollapsed] = React.useState<string[]>(() => (initialCollapsed ?? []).filter((id) => id !== first?.project));
  /* The selection: the host's when it passes selectedId, the screen's own otherwise. */
  const [ownSelected, setOwnSelected] = React.useState<string | null>(() => first?.id ?? null);
  const asked = selectedId !== undefined ? selectedId : ownSelected;
  const selected = asked !== null && tasks.some((t) => t.id === asked) ? asked : null;
  const latestSelected = React.useRef(selected);
  const selectListener = React.useRef(onSelect);
  React.useEffect(() => {
    latestSelected.current = selected;
    selectListener.current = onSelect;
  });
  /** The last task the screen picked itself; any other selection came from the host. */
  const pickedHere = React.useRef<string | null>(null);
  const setSelected = (id: string | null) => {
    if (id === latestSelected.current) return;
    latestSelected.current = id;
    pickedHere.current = id;
    if (selectedId === undefined) setOwnSelected(id);
    onSelect?.(id);
  };
  // A host's id that names no task is handed back as no selection.
  const unknown = selectedId !== undefined && selectedId !== null && selected === null;
  React.useEffect(() => {
    if (unknown) selectListener.current?.(null);
  }, [unknown]);
  // A task selected from outside shows: its project unfolds, and it scrolls into view below.
  const [seenSelected, setSeenSelected] = React.useState(selected);
  if (seenSelected !== selected) {
    setSeenSelected(selected);
    const project = tasks.find((t) => t.id === selected)?.project;
    if (project && collapsed.includes(project)) setCollapsed(collapsed.filter((id) => id !== project));
  }
  const [owners, setOwners] = React.useState<string[]>([]);
  const [hover, setHover] = React.useState<number | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);
  /** Keyboard nudges land at once; undo, folding and knock-on moves glide. */
  const [instant, setInstant] = React.useState(false);
  const [ghost, setGhost] = React.useState<Ghost | null>(null);
  const [showCritical, setShowCritical] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [draw, setDraw] = React.useState<Draw | null>(null);
  const counter = React.useRef(0);
  const drag = React.useRef<Drag | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const scroller = React.useRef<HTMLDivElement>(null);
  const keepCenter = React.useRef<number | null>(null);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  /*
   * The span drawn: from a few weeks before the earliest work to well past
   * the latest. Work moved or made before it pulls its start earlier (the
   * view scrolls by as much, so nothing on screen jumps); it never moves
   * later, so positions stay put while you edit.
   */
  const [origin, setOrigin] = React.useState(() => originFor([...initialTasks.map((t) => t.start), today].toSorted()[0] ?? today));
  const earliest = [...tasks.map((t) => t.start), ghost?.start ?? today, draft?.start ?? today, today].toSorted()[0] ?? today;
  if (originFor(earliest) < origin) {
    setOrigin(originFor(earliest));
    // Every bar's offset changes with it, so they land at once rather than glide across.
    setInstant(true);
  }
  /** How far back the date pickers reach: a year before the span, which grows to meet them. */
  const floor = addDays(origin, -365);
  // The end follows the latest work, a bar being dragged included, so there is always room past it.
  const last = [...tasks.map((t) => t.end), ghost?.end ?? today, today].toSorted().at(-1) ?? today;
  const days = Math.max(between(origin, last) + 60, 120);
  const px = DAY_PX[zoom];
  const width = days * px;
  const x = (iso: string) => between(origin, iso) * px;
  const span = (t: TimelineTask) => (between(t.start, t.end) + 1) * px;

  /* Rows: a project header, then its tasks unless it is folded. */
  const shown = (t: TimelineTask) => owners.length === 0 || t.milestone || owners.includes(t.owner);
  const rows: Row[] = projects.flatMap((project) => {
    const mine = tasks.filter((t) => t.project === project.id && shown(t));
    return [{ kind: "group", project, tasks: mine } as Row, ...(collapsed.includes(project.id) ? [] : mine.map((task) => ({ kind: "task", task }) as Row))];
  });
  const rowOf = new Map(rows.flatMap((r, i) => (r.kind === "task" ? [[r.task.id, i] as const] : [])));
  const taskRows = rows.flatMap((r) => (r.kind === "task" ? [r.task] : []));
  const picked = tasks.find((t) => t.id === selected);
  const critical = React.useMemo(() => criticalPath(tasks), [tasks]);
  const byId = new Map(tasks.map((t) => [t.id, t]));
  /** Dependencies it starts before, which is a clash. */
  const clashes = (t: TimelineTask) => (t.dependsOn ?? []).flatMap((id) => {
    const dep = byId.get(id);
    return dep && between(dep.end, t.start) <= 0 ? [dep] : [];
  });

  /* Changes and undo. */
  const say = (text: string, undo?: TimelineTask[]) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  /** Tells the host what changed between two versions of the list. */
  const report = (from: TimelineTask[], to: TimelineTask[]) => {
    const before = new Map(from.map((t) => [t.id, t]));
    const kept = new Set(to.map((t) => t.id));
    for (const t of from) if (!kept.has(t.id)) emit(onTaskDelete, t.id);
    for (const t of to) {
      const was = before.get(t.id);
      if (!was) emit(onTaskCreate, t);
      else if (was !== t) emit(onTaskChange, t);
    }
  };
  const commit = (next: TimelineTask[], text: string, byKey = false) => {
    setInstant(byKey);
    report(tasks, next);
    setTasks(next);
    say(text, tasks);
  };
  const undo = (back: TimelineTask[]) => {
    setInstant(false);
    report(tasks, back);
    setTasks(back);
    setToast(null);
  };

  /** Gives a task new days and pushes whatever waits on it later, so nothing starts before its dependency ends. */
  const reschedule = (t: TimelineTask, start: string, end: string, byKey: boolean) => {
    const { list, pushed } = cascade(
      tasks.map((other) => (other.id === t.id ? { ...other, end, start } : other)),
      t.id,
    );
    const late = (t.dependsOn ?? []).map((id) => list.find((o) => o.id === id)).find((dep) => dep && between(dep.end, start) <= 0);
    const what = start !== t.start && end !== t.end && between(t.start, t.end) === between(start, end) ? `${short(start)}${t.milestone ? "" : ` to ${short(end)}`}` : plural(between(start, end) + 1, "day");
    commit(list, late ? `${t.title} now starts before ${late.title} ends` : pushed ? `${t.title}: ${what}, ${plural(pushed, "task")} after it moved too` : `${t.title}: ${what}`, byKey);
  };
  /** Moves a task by whole days, or stretches its last day; never shorter than a day. */
  const shift = (t: TimelineTask, by: number, edge: "both" | "end") => {
    const start = edge === "both" ? addDays(t.start, by) : t.start;
    const end = t.milestone ? start : addDays(t.end, by);
    if (between(start, end) < 0) return;
    reschedule(t, start, end, true);
  };

  /* Scrolling. */
  const viewport = () => (scroller.current?.clientWidth ?? 0) - LEFT;
  const scrollToDay = React.useCallback(
    (iso: string, smooth: boolean) => {
      const el = scroller.current;
      if (!el) return;
      el.scrollTo({ behavior: smooth && !reduce ? "smooth" : "auto", left: Math.max(0, between(origin, iso) * DAY_PX[zoom] - (el.clientWidth - LEFT) * 0.3) });
    },
    [origin, reduce, zoom],
  );
  /** Brings a task's row and bar into view. */
  /**
   * Scrolls a task by id into view, as the latest render placed it: after
   * a move it reads the new days and, if the span grew, the new start.
   */
  const revealById = React.useRef((_id: string) => {});
  React.useEffect(() => {
    revealById.current = (id) => {
      const el = scroller.current;
      const t = tasks.find((task) => task.id === id);
      if (!el || !t) return;
      el.querySelector(`[data-left="${CSS.escape(t.id)}"]`)?.scrollIntoView({ block: "nearest" });
      const from = x(t.start);
      const to = from + span(t);
      if (from < el.scrollLeft + 24 || to > el.scrollLeft + viewport() - 24) el.scrollTo({ behavior: reduce ? "auto" : "smooth", left: Math.max(0, from - viewport() * 0.25) });
    };
  });
  /** Brings a task's row and bar into view once the change has drawn. */
  const reveal = (t: TimelineTask) => requestAnimationFrame(() => revealById.current(t.id));
  // A new selection from outside scrolls to it; edits to the selected task don't.
  React.useEffect(() => {
    if (!selected || selected === pickedHere.current) return;
    pickedHere.current = selected;
    const frame = requestAnimationFrame(() => revealById.current(selected));
    return () => cancelAnimationFrame(frame);
  }, [selected, revealById, pickedHere]);
  /** Attaches the scroller and, the first time, opens on the selected task or today. */
  const [opening] = React.useState(() => first?.start ?? today);
  const opened = React.useRef(false);
  const attach = React.useCallback(
    (el: HTMLDivElement | null) => {
      scroller.current = el;
      if (!el || opened.current) return;
      opened.current = true;
      el.scrollLeft = Math.max(0, between(origin, opening) * px - (el.clientWidth - LEFT) * 0.3);
    },
    [origin, opening, px],
  );
  /* When the span grows earlier, the view and any drag in progress shift by as much, so the work stays under the eye and the pointer. */
  const lastOrigin = React.useRef(origin);
  React.useLayoutEffect(() => {
    const grew = between(origin, lastOrigin.current);
    lastOrigin.current = origin;
    if (grew <= 0) return;
    const el = scroller.current;
    if (el) el.scrollLeft += grew * px;
    if (drag.current) drag.current.grabDay += grew;
  }, [origin, px]);
  /* Zooming keeps the day in the middle of the view where it was. */
  React.useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || keepCenter.current === null) return;
    el.scrollLeft = keepCenter.current * px - (el.clientWidth - LEFT) / 2;
    keepCenter.current = null;
  }, [px]);
  const zoomTo = (next: TimelineZoom) => {
    if (next === zoom) return;
    const el = scroller.current;
    if (el) keepCenter.current = (el.scrollLeft + (el.clientWidth - LEFT) / 2) / px;
    setZoom(next);
    emit(onZoomChange, next);
  };
  const fold = (id: string) => {
    setInstant(false);
    const next = collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id];
    setCollapsed(next);
    emit(onCollapsedChange, next);
    if (picked?.project === id && !collapsed.includes(id)) setSelected(null);
  };
  const select = (t: TimelineTask | undefined) => {
    if (!t) return;
    setSelected(t.id);
    setDraft(null);
    reveal(t);
  };
  /** Opens a task's panel from a click. */
  const openTask = (t: TimelineTask) => {
    setSelected(t.id);
    setDraft(null);
    setOpen(true);
  };
  const closePanel = () => {
    setOpen(false);
    setDraft(null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  /** Starts a new task: in the selected task's project, or the first one, from today for a week. */
  const startNew = (at?: Draft) => {
    const project = at?.project ?? picked?.project ?? projects[0]?.id;
    if (!project) return;
    setDraft(at ?? { end: addDays(today, 4), project, start: today });
    setOpen(true);
  };
  const latestCreating = React.useRef(creating);
  const creatingListener = React.useRef(onCreatingChange);
  React.useEffect(() => {
    latestCreating.current = creating;
    creatingListener.current = onCreatingChange;
  });
  const reportedCreating = React.useRef(draft !== null);
  const isCreating = draft !== null;
  React.useEffect(() => {
    if (reportedCreating.current === isCreating) return;
    reportedCreating.current = isCreating;
    if (!isCreating && latestCreating.current === false) {
      // Closed by the host: focus left in the panel goes back to the timeline so its keys keep working.
      const focus = document.activeElement;
      if (!focus || focus === document.body || focus.closest("[data-panel]")) root.current?.focus({ preventScroll: true });
    }
    if (latestCreating.current !== isCreating) creatingListener.current?.(isCreating);
  }, [isCreating, reportedCreating, root]);
  // The host opens and closes the form through `creating`; what happens inside is handed back once, never echoed.
  const [seenCreating, setSeenCreating] = React.useState<boolean | undefined>(undefined);
  if (seenCreating !== creating) {
    setSeenCreating(creating);
    if (creating && !draft) startNew();
    else if (creating === false && draft) {
      setDraft(null);
      setOpen(false);
    }
  }
  /** The next `new-n` no task has. */
  const ownId = () => {
    const taken = new Set(tasks.map((t) => t.id));
    while (taken.has(`new-${counter.current}`)) counter.current++;
    return `new-${counter.current++}`;
  };
  const create = (task: Omit<TimelineTask, "id">) => {
    const made = { ...task, id: createId?.() ?? ownId() };
    commit([...tasks, made], `Added ${made.title}`);
    setDraft(null);
    setSelected(made.id);
    if (collapsed.includes(made.project)) fold(made.project);
    reveal(made);
  };
  const remove = (t: TimelineTask) => {
    commit(
      tasks.filter((o) => o.id !== t.id).map((o) => (o.dependsOn?.includes(t.id) ? { ...o, dependsOn: o.dependsOn.filter((id) => id !== t.id) } : o)),
      `Deleted ${t.title}`,
    );
    setSelected(null);
    closePanel();
  };
  const patch = (t: TimelineTask, change: Partial<TimelineTask>, text: string) => commit(tasks.map((o) => (o.id === t.id ? { ...o, ...change } : o)), text);

  /* Dragging: the body moves a task, the edges move its first or last day. Days are read off the lane, so scrolling mid-drag keeps the grip. */
  const dayUnder = (clientX: number, el: Element) => {
    const lane = el.closest("[data-lane]");
    return lane ? (clientX - lane.getBoundingClientRect().left) / px : 0;
  };
  /** Nudges the view when a drag nears either edge. */
  const edgeScroll = (clientX: number) => {
    const el = scroller.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (clientX > box.right - 48) el.scrollLeft += 14;
    else if (clientX < box.left + LEFT + 48) el.scrollLeft -= 14;
  };
  const grab =
    (t: TimelineTask): Grab =>
    (mode) => ({
      onPointerCancel: () => {
        drag.current = null;
        setGhost(null);
      },
      onPointerDown: (event) => {
        if (event.button !== 0) return;
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { end: t.end, grabDay: dayUnder(event.clientX, event.currentTarget), id: t.id, mode, moved: false, start: t.start };
      },
      onPointerMove: (event) => {
        const d = drag.current;
        if (!d || d.id !== t.id) return;
        const by = Math.round(dayUnder(event.clientX, event.currentTarget) - d.grabDay);
        edgeScroll(event.clientX);
        if (!d.moved && by === 0) return;
        let start = d.mode === "end" ? d.start : addDays(d.start, by);
        let end = d.mode === "start" ? d.end : t.milestone ? start : addDays(d.end, by);
        if (between(start, end) < 0) {
          if (d.mode === "start") start = end;
          else end = start;
        }
        d.moved = true;
        d.next = { end, start };
        setGhost({ end, id: t.id, start });
      },
      onPointerUp: () => {
        const d = drag.current;
        if (!d) return;
        const g = d.next;
        setGhost(null);
        if (!d.moved || !g || d.id !== t.id) {
          drag.current = null;
          return;
        }
        // Keep the flag until the click that follows this release has been ignored.
        requestAnimationFrame(() => {
          drag.current = null;
        });
        if (g.start === t.start && g.end === t.end) return;
        setSelected(t.id);
        reschedule(t, g.start, g.end, false);
      },
    });

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isTyping(e.target) || e.defaultPrevented || (e.target instanceof HTMLElement && e.target.closest("[data-panel]"))) return;
    const key = e.key;
    if ((e.metaKey || e.ctrlKey) && key.toLowerCase() === "z") {
      if (!toast?.undo) return;
      e.preventDefault();
      undo(toast.undo);
      return;
    }
    if (e.metaKey || e.ctrlKey) return;
    const at = picked ? taskRows.findIndex((t) => t.id === picked.id) : -1;
    if ((key === "ArrowLeft" || key === "ArrowRight") && picked && (e.shiftKey || e.altKey)) {
      e.preventDefault();
      shift(picked, key === "ArrowLeft" ? -1 : 1, e.altKey && !picked.milestone ? "end" : "both");
      reveal(picked);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      e.preventDefault();
      select(taskRows[at < 0 ? 0 : Math.max(0, Math.min(taskRows.length - 1, at + (key === "ArrowDown" ? 1 : -1)))]);
    } else if (key === "ArrowLeft" || key === "ArrowRight") {
      // Plain arrows step through the work in the order it happens.
      e.preventDefault();
      const order = taskRows.toSorted((a, b) => a.start.localeCompare(b.start) || (rowOf.get(a.id) ?? 0) - (rowOf.get(b.id) ?? 0));
      const i = picked ? order.findIndex((t) => t.id === picked.id) : -1;
      select(order[i < 0 ? 0 : Math.max(0, Math.min(order.length - 1, i + (key === "ArrowRight" ? 1 : -1)))]);
    } else if (key === "Escape" && (open || draft)) {
      closePanel();
    } else if (key === "Escape" && selected) {
      setSelected(null);
    } else if (key === "Enter" && picked && !(e.target instanceof HTMLElement && e.target.closest("button, a"))) {
      e.preventDefault();
      setOpen(true);
    } else if ((key === "Delete" || key === "Backspace") && picked) {
      e.preventDefault();
      remove(picked);
    } else if (key === "n" || key === "N") {
      e.preventDefault();
      startNew();
    } else if (key === "c" || key === "C") {
      setShowCritical((on) => !on);
    } else if (key === "t" || key === "T") {
      scrollToDay(today, true);
    } else if (ZOOMS.some((z) => z.key === key)) {
      zoomTo(ZOOMS.find((z) => z.key === key)?.id ?? zoom);
    } else if (key === "-" || key === "=" || key === "+") {
      const i = ZOOMS.findIndex((z) => z.id === zoom);
      zoomTo(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, i + (key === "-" ? 1 : -1)))].id);
    } else return;
  };

  /* Header ticks for the zoom. */
  const months = monthsIn(origin, days);
  const todayX = x(today);
  const bodyHeight = rows.length * ROW;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
        <h1 className="mr-auto text-balance font-semibold text-lg tracking-tight">Timeline</h1>
        <Menu>
          <MenuTrigger render={<Button size="sm" variant={owners.length ? "secondary" : "ghost"} />}>
            <UsersIcon className="size-3.5" />
            {owners.length === 0 ? "Everyone" : owners.length === 1 ? owners[0] : plural(owners.length, "person", "people")}
          </MenuTrigger>
          <MenuContent className="w-56">
            <MenuGroup>
              <MenuGroupLabel>Owner</MenuGroupLabel>
              {people.map((p) => (
                <MenuCheckboxItem checked={owners.includes(p)} key={p} onCheckedChange={(on) => setOwners((o) => (on ? [...o, p] : o.filter((name) => name !== p)))} value={p}>
                  <GradientAvatar name={p} size="xs" variant="initials" />
                  <span className="flex-1 truncate">{p}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">{tasks.filter((t) => t.owner === p && !t.milestone && t.status !== "done").length}</span>
                </MenuCheckboxItem>
              ))}
            </MenuGroup>
            {owners.length > 0 && (
              <>
                <MenuSeparator />
                <MenuItem onSelect={() => setOwners([])}>Show everyone</MenuItem>
              </>
            )}
          </MenuContent>
        </Menu>
        <SegmentedControl aria-label="Zoom" className="max-sm:hidden" onValueChange={(v) => v && zoomTo(v as TimelineZoom)} value={zoom}>
          {ZOOMS.map((z) => (
            <SegmentedControlItem key={z.id} size="sm" value={z.id}>
              {z.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Button aria-pressed={showCritical} className={cn("max-sm:hidden", showCritical && "border-primary/40 text-primary")} onClick={() => setShowCritical((on) => !on)} size="sm" variant="outline">
          <FlameIcon className="size-3.5" />
          Critical path
          <Kbd className="max-sm:hidden">C</Kbd>
        </Button>
        <Button className="max-sm:hidden" onClick={() => scrollToDay(today, true)} size="sm" variant="outline">
          Today
          <Kbd className="max-sm:hidden">T</Kbd>
        </Button>
        <Button disabled={projects.length === 0} onClick={() => startNew()} size="sm">
          <PlusIcon className="size-3.5" />
          New task
          <Kbd className="max-sm:hidden">N</Kbd>
        </Button>
      </header>

      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- hover only mirrors the row under the pointer across both columns */}
      <PhoneList collapsed={collapsed} onFold={fold} onOpen={openTask} rows={rows} selected={selected} today={today} />

      <div className="relative min-h-0 flex-1 scroll-pt-13 overflow-auto max-sm:hidden" onMouseLeave={() => setHover(null)} ref={attach}>
        <div className="relative" style={{ width: LEFT + width }}>
          {/* Header: months over days, weeks or months. */}
          <div className="sticky top-0 z-30 flex border-b bg-background" style={{ height: HEAD }}>
            <div className="sticky left-0 z-10 flex shrink-0 items-end border-r bg-background px-4 pb-2 text-muted-foreground text-xs" style={{ width: LEFT }}>
              {plural(taskRows.filter((t) => !t.milestone).length, "task")}
            </div>
            <motion.div animate={{ opacity: 1 }} className="relative shrink-0" initial={reduce ? false : { opacity: 0.4 }} key={zoom} style={{ width }} transition={{ duration: duration.fast, ease: ease.out }}>
              {zoom === "month"
                ? yearsIn(months).map((y) => (
                    <span className="absolute top-0 flex h-6 items-center truncate border-l px-2 font-medium text-xs first:border-l-0" key={y.year} style={{ left: x(y.start), width: y.days * px }}>
                      {y.year}
                    </span>
                  ))
                : months.map((m) => (
                    <span className="absolute top-0 flex h-6 items-center border-l px-2 font-medium text-xs" key={m.start} style={{ left: x(m.start), width: m.days * px }}>
                      <span className="sticky left-2 truncate">{monthFmt.format(utc(m.start))}</span>
                    </span>
                  ))}
              {ticks(origin, days, zoom, months).map((tick) => (
                <span
                  className={cn(
                    "absolute bottom-0 flex h-6 items-center font-mono text-2xs tabular-nums",
                    zoom === "day" ? "justify-center" : "border-l pl-1.5",
                    tick.weekend ? "text-muted-foreground/60" : "text-muted-foreground",
                  )}
                  key={tick.day}
                  style={{ left: x(tick.day), width: tick.days * px }}
                >
                  {tick.day === today && zoom === "day" ? <span className="rounded-sm bg-foreground px-1 text-background">{tick.label}</span> : tick.label}
                </span>
              ))}
              {todayX >= 0 && zoom !== "day" && (
                <span aria-hidden className="absolute bottom-0 z-1 h-6 w-px bg-foreground" style={{ left: todayX + px / 2 }}>
                  <span className="absolute top-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-foreground" />
                </span>
              )}
            </motion.div>
          </div>

          <div className="flex">
            {/* Task names. */}
            <div className="sticky left-0 z-20 shrink-0 border-r bg-background" style={{ width: LEFT }}>
              {rows.map((row, i) =>
                row.kind === "group" ? (
                  <GroupCell
                    collapsed={collapsed.includes(row.project.id)}
                    hovered={hover === i}
                    key={`g-${row.project.id}`}
                    onHover={() => setHover(i)}
                    onToggle={() => fold(row.project.id)}
                    project={row.project}
                    tasks={row.tasks}
                  />
                ) : (
                  <TaskCell
                    clash={clashes(row.task)[0]?.title}
                    critical={showCritical && critical.has(row.task.id)}
                    hovered={hover === i}
                    key={row.task.id}
                    onHover={() => setHover(i)}
                    onPick={() => select(row.task)}
                    selected={row.task.id === selected}
                    task={row.task}
                  />
                ),
              )}
            </div>

            {/* Bars. */}
            <motion.div animate={{ opacity: 1 }} className="relative shrink-0" data-lane="" initial={reduce ? false : { opacity: 0.4 }} key={zoom} style={{ height: bodyHeight, width }} transition={{ duration: duration.fast, ease: ease.out }}>
              <Grid days={days} months={months} origin={origin} px={px} zoom={zoom} />
              {rows.map((row, i) => {
                const project = row.kind === "group" ? row.project.id : row.task.project;
                return (
                  // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a drawing surface: drag across it to draft a task; N and New task do the same from the keyboard
                  <div
                    className={cn("absolute inset-x-0 cursor-crosshair touch-none border-b border-border/50", row.kind === "group" && "bg-muted/40", hover === i && "bg-accent/40")}
                    key={row.kind === "group" ? `g-${row.project.id}` : row.task.id}
                    onMouseEnter={() => setHover(i)}
                    onPointerDown={(event) => {
                      if (event.button !== 0) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      const day = Math.max(0, Math.floor(dayUnder(event.clientX, event.currentTarget)));
                      setDraw({ from: day, project, row: i, to: day });
                    }}
                    onPointerMove={(event) => {
                      if (!draw || draw.row !== i) return;
                      edgeScroll(event.clientX);
                      setDraw({ ...draw, to: Math.max(0, Math.floor(dayUnder(event.clientX, event.currentTarget))) });
                    }}
                    onPointerUp={() => {
                      if (!draw || draw.row !== i) return;
                      setDraw(null);
                      if (draw.to === draw.from) {
                        // A plain click on an empty lane lets go of the selection.
                        setSelected(null);
                        if (open || draft) closePanel();
                        return;
                      }
                      startNew({ end: addDays(origin, Math.max(draw.from, draw.to)), project: draw.project, start: addDays(origin, Math.min(draw.from, draw.to)) });
                    }}
                    style={{ height: ROW, top: i * ROW }}
                  />
                );
              })}
              {draw && draw.to !== draw.from && (
                <div
                  className="pointer-events-none absolute z-20 flex items-center justify-center rounded-md border-2 border-primary/60 border-dashed bg-primary/8 font-mono text-2xs text-primary tabular-nums"
                  style={{ height: ROW - 10, left: Math.min(draw.from, draw.to) * px, top: draw.row * ROW + 5, width: (Math.abs(draw.to - draw.from) + 1) * px }}
                >
                  <span className="truncate px-1">{Math.abs(draw.to - draw.from) + 1}d</span>
                </div>
              )}
              {draft && (
                <div
                  className="pointer-events-none absolute z-20 rounded-md border-2 border-primary/60 border-dashed bg-primary/8"
                  style={{ height: ROW - 10, left: x(draft.start), top: rows.findIndex((r) => r.kind === "group" && r.project.id === draft.project) * ROW + 5, width: (between(draft.start, draft.end) + 1) * px }}
                />
              )}
              {todayX >= 0 && <span aria-hidden className="pointer-events-none absolute inset-y-0 z-10 w-px bg-foreground/60" style={{ left: todayX + px / 2 }} />}
              <svg aria-hidden className="pointer-events-none absolute inset-0 overflow-visible" height={bodyHeight} width={width}>
                {tasks.flatMap((t) =>
                  (t.dependsOn ?? []).flatMap((depId) => {
                    const dep = byId.get(depId);
                    if (!dep || !rowOf.has(t.id) || !rowOf.has(dep.id)) return [];
                    const shapeOf = (task: TimelineTask) => (ghost?.id === task.id ? { ...task, end: ghost.end, start: ghost.start } : task);
                    const a = shapeOf(dep);
                    const b = shapeOf(t);
                    const x1 = a.milestone ? x(a.start) + px / 2 + 8 : x(a.end) + px - 1;
                    const x2 = b.milestone ? x(b.start) + px / 2 - 9 : x(b.start) + 1;
                    const y1 = (rowOf.get(dep.id) ?? 0) * ROW + ROW / 2;
                    const y2 = (rowOf.get(t.id) ?? 0) * ROW + ROW / 2;
                    const bad = between(a.end, b.start) <= 0;
                    const hot = showCritical && critical.has(t.id) && critical.has(dep.id);
                    const near = selected === t.id || selected === dep.id;
                    return [
                      <motion.path
                        animate={{ d: link(x1, y1, x2, y2) }}
                        className={cn(
                          "fill-none transition-[stroke] duration-(--duration-fast)",
                          bad ? "stroke-destructive [stroke-dasharray:3_3]" : hot || near ? "stroke-primary" : "stroke-foreground/25",
                          (hot || near) && "stroke-[1.5]",
                        )}
                        initial={false}
                        key={`${dep.id}-${t.id}`}
                        transition={reduce || instant || ghost ? { duration: 0 } : spring.snappy}
                      />,
                    ];
                  }),
                )}
              </svg>
              {rows.map((row, i) =>
                row.kind === "group" ? (
                  <Summary collapsed={collapsed.includes(row.project.id)} key={`s-${row.project.id}`} px={px} tasks={row.tasks} top={i * ROW} x={x} />
                ) : null,
              )}
              {tasks
                .filter((t) => rowOf.has(t.id))
                .toSorted((a, b) => a.id.localeCompare(b.id))
                .map((t) => {
                  const g = ghost?.id === t.id ? ghost : null;
                  const shape = g ? { ...t, end: g.end, start: g.start } : t;
                  return (
                    <Bar
                      critical={showCritical ? critical.has(t.id) : null}
                      dragging={Boolean(g)}
                      grab={grab(t)}
                      instant={Boolean(reduce) || instant || Boolean(g)}
                      key={t.id}
                      left={x(shape.start)}
                      onPick={() => {
                        if (drag.current?.moved) return;
                        openTask(t);
                      }}
                      px={px}
                      selected={t.id === selected}
                      task={shape}
                      top={(rowOf.get(t.id) ?? 0) * ROW}
                      width={span(shape)}
                    />
                  );
                })}
            </motion.div>
          </div>
        </div>
      </div>

      {projects.length === 0 ? (
        <Empty className="absolute inset-x-0 top-1/3">No projects yet</Empty>
      ) : (
        owners.length > 0 &&
        taskRows.every((t) => t.milestone) &&
        collapsed.length < projects.length && (
          <Empty className="absolute inset-x-0 top-1/3">
            Nothing planned for {owners.length === 1 ? owners[0] : "them"}
            <Button onClick={() => setOwners([])} size="sm" variant="outline">
              Show everyone
            </Button>
          </Empty>
        )
      )}

      <footer className="flex items-center gap-3 border-t px-4 py-2 text-muted-foreground text-xs max-sm:hidden">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
        </span>
        <span className="flex items-center gap-1">
          <Kbd>⇧</Kbd>
          <Kbd>←</Kbd>
          <Kbd>→</Kbd> Move
        </span>
        <span className="flex items-center gap-1">
          <Kbd>⌥</Kbd>
          <Kbd>←</Kbd>
          <Kbd>→</Kbd> Length
        </span>
        <span className="flex items-center gap-1">
          <Kbd>1</Kbd>
          <Kbd>2</Kbd>
          <Kbd>3</Kbd> Zoom
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd> Open
        </span>
      </footer>

      <AnimatePresence>
        {(draft || (open && picked)) && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label={draft ? "New task" : picked?.title}
            className="absolute inset-y-2 right-2 z-40 flex w-[22rem] flex-col overflow-hidden rounded-xl border bg-popover shadow-lg max-sm:left-2 max-sm:w-auto"
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 16 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
            data-panel=""
            key="panel"
            onKeyDown={(event) => {
              if (event.key !== "Escape" || event.defaultPrevented || (event.target instanceof HTMLElement && event.target.closest("[role=dialog], [role=listbox], [role=menu]"))) return;
              event.stopPropagation();
              closePanel();
            }}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <ContentSwap className="flex min-h-0 flex-1 flex-col" id={draft ? `new-${draft.project}-${draft.start}-${draft.end}` : (picked?.id ?? "")}>
              {draft ? (
                <NewTask draft={draft} min={floor} onClose={closePanel} onCreate={create} people={people} projects={projects} today={today} />
              ) : (
                picked && (
                  <TaskPanel
                    clash={clashes(picked)[0]}
                    critical={critical.has(picked.id)}
                    min={floor}
                    onClose={closePanel}
                    onDates={(start, end) => reschedule(picked, start, end, false)}
                    onDelete={() => remove(picked)}
                    onPatch={(change, text) => patch(picked, change, text)}
                    onPick={(id) => select(byId.get(id))}
                    people={people}
                    project={projects.find((pr) => pr.id === picked.project)}
                    task={picked}
                    tasks={tasks}
                    today={today}
                  />
                )
              )}
            </ContentSwap>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-12 left-1/2 z-40 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md max-sm:bottom-3"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="max-w-80 truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="focus-ring flex shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  if (toast.undo) undo(toast.undo);
                }}
                type="button"
              >
                Undo <Kbd className="max-sm:hidden">⌘Z</Kbd>
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring shrink-0 rounded text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Empty({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("pointer-events-none z-30 flex flex-col items-center gap-3 text-muted-foreground text-sm [&>*]:pointer-events-auto", className)}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Calendar math                                                       */
/* ------------------------------------------------------------------ */

type Month = { start: string; days: number };

/** Every month the span touches, clipped to it. */
function monthsIn(origin: string, days: number): Month[] {
  const out: Month[] = [];
  const end = addDays(origin, days);
  let at = origin;
  while (between(at, end) > 0) {
    const next = startOfMonth(addDays(startOfMonth(at), 32));
    out.push({ days: Math.min(between(at, next), between(at, end)), start: at });
    at = next;
  }
  return out;
}

/** Months folded into years, for the month zoom's top band. */
function yearsIn(months: Month[]) {
  const out: { year: string; start: string; days: number }[] = [];
  for (const m of months) {
    const year = m.start.slice(0, 4);
    const prev = out.at(-1);
    if (prev?.year === year) prev.days += m.days;
    else out.push({ days: m.days, start: m.start, year });
  }
  return out;
}

/** The second band: every day, every Monday, or every month. */
function ticks(origin: string, days: number, zoom: TimelineZoom, months: Month[]) {
  if (zoom === "month") return months.map((m) => ({ day: m.start, days: m.days, label: monthShort.format(utc(m.start)), weekend: false }));
  if (zoom === "week") {
    const out: { day: string; days: number; label: string; weekend: boolean }[] = [];
    for (let at = startOfWeek(origin, 1); between(at, addDays(origin, days)) > 0; at = addDays(at, 7)) {
      if (between(origin, at) >= 0) out.push({ day: at, days: 7, label: String(Number(at.slice(8))), weekend: false });
    }
    return out;
  }
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(origin, i);
    const wd = weekday(day);
    return { day, days: 1, label: String(Number(day.slice(8))), weekend: wd === 0 || wd === 6 };
  });
}

/* ------------------------------------------------------------------ */
/* Dependencies                                                        */
/* ------------------------------------------------------------------ */

/** A connector from one bar's end to the next one's start, with its arrowhead. The path always has the same shape, so it can glide. */
function link(x1: number, y1: number, x2: number, y2: number) {
  const reach = Math.max(14, Math.min(48, Math.abs(x2 - x1) / 2));
  return `M ${x1} ${y1} C ${x1 + reach} ${y1} ${x2 - reach} ${y2} ${x2} ${y2} M ${x2 - 5} ${y2 - 3.5} L ${x2} ${y2} L ${x2 - 5} ${y2 + 3.5}`;
}

/** Pushes everything that waits on a task later, as far as needed and no further, all the way down the chain. */
function cascade(list: TimelineTask[], fromId: string) {
  const byId = new Map(list.map((t) => [t.id, t]));
  const queue = [fromId];
  const moved = new Set<string>();
  while (queue.length) {
    const from = byId.get(queue.shift() ?? "");
    if (!from) continue;
    for (const next of byId.values()) {
      if (!next.dependsOn?.includes(from.id)) continue;
      const gap = between(from.end, next.start);
      if (gap > 0) continue;
      const by = 1 - gap;
      byId.set(next.id, { ...next, end: addDays(next.end, by), start: addDays(next.start, by) });
      moved.add(next.id);
      queue.push(next.id);
    }
  }
  return { list: list.map((t) => byId.get(t.id) ?? t), pushed: moved.size };
}

/** The chain that sets each project's end: from its last task back through the dependency that finishes latest. */
function criticalPath(list: readonly TimelineTask[]) {
  const byId = new Map(list.map((t) => [t.id, t]));
  const out = new Set<string>();
  const projects = new Set(list.map((t) => t.project));
  for (const project of projects) {
    const mine = list.filter((t) => t.project === project);
    const lastEnd = mine.map((t) => t.end).toSorted().at(-1);
    const stack = mine.filter((t) => t.end === lastEnd);
    while (stack.length) {
      const t = stack.pop();
      if (!t || out.has(t.id)) continue;
      out.add(t.id);
      const deps = (t.dependsOn ?? []).flatMap((id) => byId.get(id) ?? []);
      const latest = deps.map((d) => d.end).toSorted().at(-1);
      stack.push(...deps.filter((d) => d.end === latest));
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Pieces                                                              */
/* ------------------------------------------------------------------ */

/** Weekend shading and column lines under the bars. */
function Grid({ origin, days, px, zoom, months }: { origin: string; days: number; px: number; zoom: TimelineZoom; months: Month[] }) {
  const at = (iso: string) => between(origin, iso) * px;
  if (zoom === "month") return months.map((m) => <span aria-hidden className="absolute inset-y-0 w-px bg-border/60" key={m.start} style={{ left: at(m.start) }} />);
  const out: React.ReactNode[] = [];
  for (let i = 0; i < days; i++) {
    const day = addDays(origin, i);
    const wd = weekday(day);
    if (wd === 6) out.push(<span aria-hidden className="absolute inset-y-0 bg-muted/50" key={`w-${day}`} style={{ left: at(day), width: px * 2 }} />);
    if (zoom === "day" || wd === 1) out.push(<span aria-hidden className={cn("absolute inset-y-0 w-px", wd === 1 ? "bg-border/70" : "bg-border/30")} key={`l-${day}`} style={{ left: at(day) }} />);
  }
  return out;
}

function GroupCell({ project, tasks, collapsed, hovered, onToggle, onHover }: { project: TimelineProject; tasks: TimelineTask[]; collapsed: boolean; hovered: boolean; onToggle: () => void; onHover: () => void }) {
  const work = tasks.filter((t) => !t.milestone);
  const done = work.filter((t) => t.status === "done").length;
  const progress = work.length ? work.reduce((n, t) => n + t.progress, 0) / work.length : 0;
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- hover only mirrors the row across both columns
    <div className={cn("border-b border-border/50 bg-muted/40", hovered && "bg-accent/60")} onMouseEnter={onHover} style={{ height: ROW }}>
      <button aria-expanded={!collapsed} className="focus-ring flex size-full items-center gap-2 px-3 text-left" onClick={onToggle} type="button">
        <ChevronRightIcon className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) ease-out", !collapsed && "rotate-90")} variant="stroke" />
        <span className="min-w-0 flex-1 truncate font-medium text-sm" title={project.location ? `${project.name} · ${project.location}` : project.name}>
          {project.name}
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
          <span aria-hidden className="h-1 w-8 overflow-hidden rounded-full bg-foreground/10">
            <span className="block h-full rounded-full bg-foreground/50" style={{ width: `${progress}%` }} />
          </span>
          {done}/{work.length}
        </span>
      </button>
    </div>
  );
}

interface TaskCellProps {
  task: TimelineTask;
  selected: boolean;
  hovered: boolean;
  /** On the critical path, while it is shown. */
  critical: boolean;
  /** The dependency it starts before, if any. */
  clash?: string;
  onPick: () => void;
  onHover: () => void;
}

function TaskCell({ task, selected, hovered, critical, clash, onPick, onHover }: TaskCellProps) {
  const status = TIMELINE_STATUSES[task.status];
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- hover only mirrors the row across both columns
    <div className={cn("relative border-b border-border/50", hovered && "bg-accent/40", selected && "bg-primary/8")} data-left={task.id} onMouseEnter={onHover} style={{ height: ROW }}>
      {selected && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary" />}
      <button aria-pressed={selected} className="focus-ring flex size-full items-center gap-2 pr-3 pl-8 text-left" onClick={onPick} type="button">
        {task.milestone ? (
          <span aria-label="Milestone" className={cn("mx-0.5 size-2.5 shrink-0 rotate-45 rounded-[2px]", task.status === "done" ? "bg-foreground/60" : "border-[1.5px] border-foreground/60")} role="img" />
        ) : (
          <status.Icon aria-label={status.label} className={cn("size-3.5 shrink-0", status.tone)} />
        )}
        <span className={cn("min-w-0 flex-1 truncate text-sm", task.status === "done" && "text-muted-foreground")} title={task.title}>
          {task.title}
        </span>
        {clash && <TriangleAlertIcon aria-label={`Starts before ${clash} ends`} className="size-3.5 shrink-0 text-destructive" />}
        {critical && <span aria-label="On the critical path" className="size-1.5 shrink-0 rounded-full bg-primary" role="img" />}
        {!task.milestone && <GradientAvatar name={task.owner} size="sm" title={task.owner} variant="initials" />}
      </button>
    </div>
  );
}

/** A project's span on its header row; folded, every task as a thin mark in one line. */
function Summary({ tasks, collapsed, top, x, px }: { tasks: TimelineTask[]; collapsed: boolean; top: number; x: (iso: string) => number; px: number }) {
  if (tasks.length === 0) return null;
  const start = tasks.map((t) => t.start).toSorted()[0];
  const end = tasks.map((t) => t.end).toSorted().at(-1) ?? start;
  const work = tasks.filter((t) => !t.milestone);
  const progress = work.length ? work.reduce((n, t) => n + t.progress, 0) / work.length : 0;
  const left = x(start);
  const width = (between(start, end) + 1) * px;
  return (
    <div aria-hidden className="pointer-events-none absolute" style={{ height: ROW, left, top, width }}>
      {collapsed ? (
        tasks.map((t) =>
          t.milestone ? (
            <span className="absolute top-1/2 size-2 -translate-y-1/2 rotate-45 rounded-[1px] bg-foreground/50" key={t.id} style={{ left: x(t.start) - left + px / 2 - 4 }} />
          ) : (
            <span className={cn("absolute top-1/2 h-2 -translate-y-1/2 rounded-full", t.status === "done" ? "bg-foreground/15" : "bg-foreground/30")} key={t.id} style={{ left: x(t.start) - left, width: Math.max(3, (between(t.start, t.end) + 1) * px - 1) }} />
          ),
        )
      ) : (
        <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/12">
          <span className="block h-full bg-foreground/35" style={{ width: `${progress}%` }} />
        </span>
      )}
    </div>
  );
}

interface BarProps {
  task: TimelineTask;
  left: number;
  width: number;
  top: number;
  px: number;
  selected: boolean;
  /** Land without gliding: keyboard nudges, drags and reduced motion. */
  instant: boolean;
  /** Being dragged: lifts the bar and shows its dates. */
  dragging: boolean;
  /** With the critical path on: true on it, false off it. Null when it is off. */
  critical: boolean | null;
  grab: Grab;
  onPick: () => void;
}

/** One task as a bar, or a milestone as a diamond. */
function Bar({ task, left, width, top, px, selected, instant, dragging, critical, grab, onPick }: BarProps) {
  const label = `${task.title}, ${task.owner}, ${short(task.start)}${task.milestone ? "" : ` to ${short(task.end)}`}, ${TIMELINE_STATUSES[task.status].label}`;
  // Position glides on transform; length always lands at once, so nothing animates layout.
  const move = instant ? { duration: 0 } : { default: spring.snappy, width: { duration: 0 } };
  if (task.milestone) {
    return (
      <motion.div animate={{ x: left + px / 2 - 7, y: top }} className={cn("absolute top-0 left-0 flex items-center gap-2 transition-opacity duration-(--duration-fast)", critical === false && !selected && "opacity-45")} initial={false} style={{ height: ROW }} transition={move}>
        <button
          aria-label={label}
          aria-pressed={selected}
          className={cn(
            "focus-ring size-3.5 cursor-grab touch-none rotate-45 rounded-[3px] transition-[background-color,box-shadow] duration-(--duration-fast) active:cursor-grabbing",
            selected ? "bg-primary ring-4 ring-primary/20" : critical ? "border-2 border-primary bg-primary/20" : task.status === "done" ? "bg-foreground" : "border-2 border-foreground bg-background hover:bg-foreground/20",
          )}
          onClick={onPick}
          type="button"
          {...grab("move")}
        />
        <span className={cn("pointer-events-none whitespace-nowrap text-xs", selected ? "font-medium text-foreground" : "text-muted-foreground")}>{dragging ? short(task.start) : task.title}</span>
      </motion.div>
    );
  }
  const inside = width >= LABEL_MIN;
  return (
    <motion.div animate={{ width: Math.max(width - 2, 4), x: left + 1, y: top + 6 }} className={cn("group absolute top-0 left-0 transition-opacity duration-(--duration-fast)", dragging && "z-20", critical === false && !selected && "opacity-45")} initial={false} style={{ height: ROW - 12 }} transition={move}>
      <button
        aria-label={label}
        aria-pressed={selected}
        className={cn(
          "focus-ring relative flex size-full cursor-grab touch-none items-center gap-1.5 overflow-hidden rounded-md border bg-background px-1.5 text-left text-xs transition-[background-color,border-color,box-shadow] duration-(--duration-fast) active:cursor-grabbing",
          selected ? "border-primary shadow-sm ring-2 ring-primary/25" : critical ? "border-primary/50" : "border-foreground/15 hover:border-foreground/30",
          task.status === "done" && !selected && "border-foreground/10 text-muted-foreground",
          dragging && "shadow-md",
        )}
        onClick={onPick}
        type="button"
        {...grab("move")}
      >
        <span aria-hidden className={cn("absolute inset-0", selected || critical ? "bg-primary/10" : task.status === "done" ? "bg-foreground/[0.03]" : "bg-foreground/[0.06] group-hover:bg-foreground/10")} />
        <span aria-hidden className={cn("absolute inset-y-0 left-0", selected || critical ? "bg-primary/18" : "bg-foreground/[0.07]")} style={{ width: `${task.progress}%` }} />
        {task.status === "blocked" && <span aria-hidden className="relative size-1.5 shrink-0 rounded-full bg-destructive" />}
        {inside && (
          <>
            <GradientAvatar className="relative" name={task.owner} size="xs" variant="initials" />
            <span className="relative min-w-0 truncate">{task.title}</span>
          </>
        )}
      </button>
      {(["start", "end"] as const).map((edge) => (
        <span
          aria-hidden
          className={cn("absolute inset-y-0 z-1 w-2 cursor-ew-resize touch-none opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100", edge === "start" ? "-left-0.5" : "-right-0.5", dragging && "opacity-100")}
          key={edge}
          {...grab(edge)}
        >
          <span className="absolute inset-y-1.5 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-foreground/40" />
        </span>
      ))}
      {dragging ? (
        <span
          className={cn(
            "pointer-events-none absolute left-0 z-1 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 font-mono text-2xs text-background tabular-nums",
            top < ROW * 2 ? "top-full mt-1.5" : "bottom-full mb-1.5",
          )}
        >
          {short(task.start)} – {short(task.end)} · {between(task.start, task.end) + 1}d
        </span>
      ) : (
        !inside && <span className={cn("pointer-events-none absolute top-1/2 left-full ml-2 -translate-y-1/2 whitespace-nowrap text-xs", selected ? "font-medium" : "text-muted-foreground")}>{task.title}</span>
      )}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Phones                                                              */
/* ------------------------------------------------------------------ */

/** Under 640px the bars give way to a list by project, each task with its dates and progress. */
function PhoneList({ rows, collapsed, selected, today, onFold, onOpen }: { rows: Row[]; collapsed: string[]; selected: string | null; today: string; onFold: (projectId: string) => void; onOpen: (task: TimelineTask) => void }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto sm:hidden">
      {rows.map((row) =>
        row.kind === "group" ? (
          <div className="sticky top-0 z-10 border-b bg-background" key={`g-${row.project.id}`}>
            <GroupCell collapsed={collapsed.includes(row.project.id)} hovered={false} onHover={noop} onToggle={() => onFold(row.project.id)} project={row.project} tasks={row.tasks} />
          </div>
        ) : (
          <PhoneTask key={row.task.id} onOpen={() => onOpen(row.task)} selected={row.task.id === selected} task={row.task} today={today} />
        ),
      )}
    </div>
  );
}

function PhoneTask({ task, selected, today, onOpen }: { task: TimelineTask; selected: boolean; today: string; onOpen: () => void }) {
  const status = TIMELINE_STATUSES[task.status];
  const now = between(task.start, today) >= 0 && between(today, task.end) >= 0 && task.status !== "done";
  return (
    <button className={cn("focus-ring flex w-full items-start gap-3 border-b border-border/50 px-4 py-2.5 text-left", selected && "bg-primary/8")} onClick={onOpen} type="button">
      {task.milestone ? (
        <span aria-label="Milestone" className={cn("mt-1 size-2.5 shrink-0 rotate-45 rounded-[2px]", task.status === "done" ? "bg-foreground/60" : "border-[1.5px] border-foreground/60")} role="img" />
      ) : (
        <status.Icon aria-label={status.label} className={cn("mt-0.5 size-3.5 shrink-0", status.tone)} />
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={cn("text-sm [overflow-wrap:anywhere]", task.status === "done" && "text-muted-foreground")}>{task.title}</span>
        <span className="flex items-center gap-2 text-muted-foreground text-xs tabular-nums">
          {now && <span aria-label="Under way today" className="size-1.5 shrink-0 rounded-full bg-foreground" role="img" />}
          {task.milestone ? short(task.start) : `${short(task.start)} – ${short(task.end)}`}
          {!task.milestone && (
            <span aria-hidden className="h-1 w-12 overflow-hidden rounded-full bg-foreground/10">
              <span className="block h-full rounded-full bg-foreground/45" style={{ width: `${task.progress}%` }} />
            </span>
          )}
        </span>
      </span>
      {!task.milestone && <GradientAvatar name={task.owner} size="sm" title={task.owner} variant="initials" />}
    </button>
  );
}

const noop = () => {};

/* ------------------------------------------------------------------ */
/* Side panel                                                          */
/* ------------------------------------------------------------------ */

const STATUS_ORDER: TimelineStatus[] = ["planned", "active", "blocked", "done"];
const SHORT_STATUS: Record<TimelineStatus, string> = { active: "Active", blocked: "Blocked", done: "Done", planned: "Planned" };
const num = (v: number | readonly number[]) => (typeof v === "number" ? v : (v[0] ?? 0));

function PanelHead({ eyebrow, onClose, children }: { eyebrow: React.ReactNode; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 border-b px-4 pt-3 pb-3">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-muted-foreground text-xs">{eyebrow}</span>
        {children}
      </div>
      <Button aria-label="Close" onClick={onClose} size="icon-xs" variant="ghost">
        <XIcon className="size-3.5" variant="stroke" />
      </Button>
    </div>
  );
}

function Prop({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3">
      <span className="text-muted-foreground text-xs">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function OwnerSelect({ value, people, onChange }: { value: string; people: readonly string[]; onChange: (owner: string) => void }) {
  return (
    <Select onValueChange={(v) => typeof v === "string" && onChange(v)} value={value}>
      <SelectTrigger aria-label="Owner" className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {people.map((p) => (
          <SelectItem key={p} value={p}>
            <GradientAvatar name={p} size="xs" variant="initials" />
            {p}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

interface TaskPanelProps {
  task: TimelineTask;
  project?: TimelineProject;
  tasks: readonly TimelineTask[];
  people: readonly string[];
  today: string;
  /** The earliest day the timeline can show. */
  min: string;
  critical: boolean;
  /** A dependency it starts before. */
  clash?: TimelineTask;
  onPatch: (change: Partial<TimelineTask>, text: string) => void;
  onDates: (start: string, end: string) => void;
  onPick: (taskId: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Everything about one task, edited in place. */
function TaskPanel({ task, project, tasks, people, today, min, critical, clash, onPatch, onDates, onPick, onDelete, onClose }: TaskPanelProps) {
  const [title, setTitle] = React.useState(task.title);
  const [progress, setProgress] = React.useState(task.progress);
  const [seen, setSeen] = React.useState(task);
  if (seen !== task) {
    setSeen(task);
    setTitle(task.title);
    setProgress(task.progress);
  }
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const deps = (task.dependsOn ?? []).flatMap((id) => byId.get(id) ?? []);
  const next = tasks.filter((t) => t.dependsOn?.includes(task.id));
  const after = downstream(tasks, task.id);
  const candidates = tasks.filter((t) => t.id !== task.id && !task.dependsOn?.includes(t.id) && !after.has(t.id)).toSorted((a, b) => Number(b.project === task.project) - Number(a.project === task.project) || a.start.localeCompare(b.start));
  const firstNext = next.map((t) => t.start).toSorted()[0];
  const slack = firstNext ? between(task.end, firstNext) - 1 : null;
  const days = between(task.start, task.end) + 1;
  const saveTitle = () => {
    const clean = title.trim();
    if (clean && clean !== task.title) onPatch({ title: clean }, `Renamed to ${clean}`);
    else setTitle(task.title);
  };

  return (
    <>
      <PanelHead eyebrow={project ? `${project.name}${project.location ? ` · ${project.location}` : ""}` : "Task"} onClose={onClose}>
        <input
          aria-label="Title"
          className="-mx-1 rounded-md bg-transparent px-1 font-semibold text-base outline-none hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
          onBlur={saveTitle}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
            if (event.key === "Escape") {
              setTitle(task.title);
              event.stopPropagation();
              event.currentTarget.blur();
            }
          }}
          value={title}
        />
      </PanelHead>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        {clash && (
          <p className="flex items-start gap-2 rounded-lg bg-destructive/8 p-2.5 text-xs">
            <TriangleAlertIcon className="mt-px size-3.5 shrink-0 text-destructive" />
            <span className="min-w-0 flex-1">Starts before {clash.title} ends</span>
            <button className="focus-ring shrink-0 rounded font-medium text-destructive hover:underline" onClick={() => onDates(addDays(clash.end, 1), addDays(task.end, between(task.start, addDays(clash.end, 1))))} type="button">
              Fix
            </button>
          </p>
        )}

        <div className="flex flex-col gap-3">
          {!task.milestone && (
            <SegmentedControl
              aria-label="Status"
              className="w-full"
              onValueChange={(v) => {
                if (!v || v === task.status) return;
                const status = v as TimelineStatus;
                onPatch({ progress: status === "done" ? 100 : task.progress === 100 ? 90 : task.progress, status }, `${task.title}: ${TIMELINE_STATUSES[status].label}`);
              }}
              value={task.status}
            >
              {STATUS_ORDER.map((st) => {
                const Icon = TIMELINE_STATUSES[st].Icon;
                return (
                  <SegmentedControlItem className="flex-1" key={st} size="sm" value={st}>
                    <Icon className={cn("size-3.5", st === "blocked" && "text-destructive")} />
                    {SHORT_STATUS[st]}
                  </SegmentedControlItem>
                );
              })}
            </SegmentedControl>
          )}
          <Prop label="Owner">
            <OwnerSelect onChange={(owner) => onPatch({ owner }, `${task.title}: ${owner}`)} people={people} value={task.owner} />
          </Prop>
          <Prop label={task.milestone ? "Date" : "Dates"}>
            {task.milestone ? (
              <DatePicker aria-label="Date" clearable={false} min={min} onValueChange={(v) => v && v !== task.start && onDates(v, v)} today={today} value={task.start} weekStartsOn={1} />
            ) : (
              <DateRangePicker
                aria-label="Start date"
                clearable={false}
                min={min}
                onValueChange={(v) => v && (v.start !== task.start || v.end !== task.end) && onDates(v.start, v.end)}
                presets={false}
                today={today}
                value={{ end: task.end, start: task.start }}
                weekStartsOn={1}
              />
            )}
          </Prop>
          {!task.milestone && (
            <p className="flex items-center gap-2 text-muted-foreground text-xs tabular-nums">
              {plural(days, "day")}
              <span aria-hidden>·</span>
              {critical ? (
                <span className="flex items-center gap-1 text-primary">
                  <FlameIcon className="size-3" /> Critical
                </span>
              ) : slack === null ? (
                "Nothing waits on it"
              ) : (
                `${plural(Math.max(0, slack), "day")} of slack`
              )}
            </p>
          )}
        </div>

        {!task.milestone && (
          <Slider
            aria-label="Progress"
            format={{ maximumFractionDigits: 0, style: "unit", unit: "percent" }}
            max={100}
            min={0}
            onValueChange={(v) => setProgress(num(v))}
            onValueCommit={(v) => {
              const value = num(v);
              if (value === task.progress) return;
              onPatch({ progress: value, status: value === 100 ? "done" : task.status === "done" ? "active" : value > 0 && task.status === "planned" ? "active" : task.status }, `${task.title}: ${value}% done`);
            }}
            step={5}
            value={progress}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Progress</span>
              <SliderValue />
            </div>
          </Slider>
        )}

        <section aria-label="Depends on" className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <h3 className="text-muted-foreground text-xs">Depends on</h3>
            <Menu>
              <MenuTrigger render={<Button aria-label="Add a dependency" disabled={candidates.length === 0} size="icon-xs" variant="ghost" />}>
                <PlusIcon className="size-3.5" />
              </MenuTrigger>
              <MenuContent className="max-h-72 w-64">
                {candidates.map((t) => (
                  <MenuItem key={t.id} onSelect={() => onPatch({ dependsOn: [...(task.dependsOn ?? []), t.id] }, `${task.title} now waits on ${t.title}`)}>
                    <span className="min-w-0 flex-1 truncate">{t.title}</span>
                    <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{short(t.end)}</span>
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
          </div>
          {deps.length === 0 && <p className="text-muted-foreground/70 text-xs">None</p>}
          {deps.map((d) => (
            <LinkRow key={d.id} onPick={() => onPick(d.id)} onRemove={() => onPatch({ dependsOn: task.dependsOn?.filter((id) => id !== d.id) }, `${task.title} no longer waits on ${d.title}`)} task={d} warn={clash?.id === d.id} />
          ))}
        </section>

        {next.length > 0 && (
          <section aria-label="Waiting on it" className="flex flex-col gap-1.5">
            <h3 className="text-muted-foreground text-xs">Waiting on it</h3>
            {next.map((t) => (
              <LinkRow key={t.id} onPick={() => onPick(t.id)} task={t} />
            ))}
          </section>
        )}
      </div>

      <div className="flex items-center border-t px-4 py-2.5">
        <Button className="text-destructive" onClick={onDelete} size="sm" variant="ghost">
          <Trash2Icon className="size-3.5" />
          Delete
        </Button>
      </div>
    </>
  );
}

/** A linked task: jump to it, or unlink it. */
function LinkRow({ task, warn, onPick, onRemove }: { task: TimelineTask; warn?: boolean; onPick: () => void; onRemove?: () => void }) {
  const status = TIMELINE_STATUSES[task.status];
  return (
    <div className="group/link flex items-center gap-1 rounded-md hover:bg-accent/60">
      <button className="focus-ring flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm" onClick={onPick} type="button">
        {task.milestone ? <span aria-hidden className="mx-0.5 size-2.5 shrink-0 rotate-45 rounded-[2px] border-[1.5px] border-foreground/60" /> : <status.Icon aria-label={status.label} className={cn("size-3.5 shrink-0", status.tone)} />}
        <span className="min-w-0 flex-1 truncate" title={task.title}>
          {task.title}
        </span>
        <span className={cn("shrink-0 text-xs tabular-nums", warn ? "text-destructive" : "text-muted-foreground")}>{short(task.milestone ? task.start : task.end)}</span>
      </button>
      {onRemove && (
        <Button aria-label={`Unlink ${task.title}`} className="opacity-0 group-hover/link:opacity-100 focus-visible:opacity-100" onClick={onRemove} size="icon-xs" variant="ghost">
          <XIcon className="size-3" variant="stroke" />
        </Button>
      )}
    </div>
  );
}

/** Every task that waits on this one, directly or down the chain: linking to any of them would loop. */
function downstream(list: readonly TimelineTask[], id: string) {
  const out = new Set<string>();
  const queue = [id];
  while (queue.length) {
    const at = queue.shift();
    for (const t of list) {
      if (at && t.dependsOn?.includes(at) && !out.has(t.id)) {
        out.add(t.id);
        queue.push(t.id);
      }
    }
  }
  return out;
}

interface NewTaskProps {
  draft: Draft;
  projects: readonly TimelineProject[];
  people: readonly string[];
  today: string;
  min: string;
  onCreate: (task: Omit<TimelineTask, "id">) => void;
  onClose: () => void;
}

/** A new task or milestone, prefilled from the stretch drawn or the selected project. */
function NewTask({ draft, projects, people, today, min, onCreate, onClose }: NewTaskProps) {
  const [title, setTitle] = React.useState("");
  const [kind, setKind] = React.useState<"task" | "milestone">("task");
  const [project, setProject] = React.useState(draft.project);
  const [owner, setOwner] = React.useState(people[0] ?? "");
  const [range, setRange] = React.useState({ end: draft.end, start: draft.start });
  const ready = title.trim().length > 0 && Boolean(owner);
  const focusOnce = React.useCallback((el: HTMLInputElement | null) => el?.focus({ preventScroll: true }), []);
  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        const milestone = kind === "milestone";
        onCreate({ end: milestone ? range.start : range.end, milestone: milestone || undefined, owner, progress: 0, project, start: range.start, status: "planned", title: title.trim() });
      }}
    >
      <PanelHead eyebrow="New" onClose={onClose}>
        <Input aria-label="Title" onChange={(event) => setTitle(event.target.value)} placeholder={kind === "milestone" ? "Milestone" : "Task"} ref={focusOnce} value={title} />
      </PanelHead>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
        <SegmentedControl aria-label="Kind" className="w-full" onValueChange={(v) => v && setKind(v as "task" | "milestone")} value={kind}>
          <SegmentedControlItem className="flex-1" size="sm" value="task">
            Task
          </SegmentedControlItem>
          <SegmentedControlItem className="flex-1" size="sm" value="milestone">
            Milestone
          </SegmentedControlItem>
        </SegmentedControl>
        <Prop label="Project">
          <Select onValueChange={(v) => typeof v === "string" && setProject(v)} value={project}>
            <SelectTrigger aria-label="Project" className="w-full">
              <SelectValue>{projects.find((p) => p.id === project)?.name}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {projects.map((p) => (
                <SelectItem key={p.id} value={p.id}>
                  {p.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Prop>
        <Prop label="Owner">
          <OwnerSelect onChange={setOwner} people={people} value={owner} />
        </Prop>
        <Prop label={kind === "milestone" ? "Date" : "Dates"}>
          {kind === "milestone" ? (
            <DatePicker aria-label="Date" clearable={false} min={min} onValueChange={(v) => v && setRange({ end: v, start: v })} today={today} value={range.start} weekStartsOn={1} />
          ) : (
            <DateRangePicker aria-label="Start date" clearable={false} min={min} onValueChange={(v) => v && setRange(v)} presets={false} today={today} value={range} weekStartsOn={1} />
          )}
        </Prop>
      </div>
      <div className="flex items-center justify-end gap-2 border-t px-4 py-2.5">
        <Button onClick={onClose} size="sm" type="button" variant="ghost">
          Cancel
        </Button>
        <Button disabled={!ready} size="sm" type="submit">
          Add {kind}
        </Button>
      </div>
    </form>
  );
}
