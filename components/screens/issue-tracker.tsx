"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  CircleDashedIcon,
  CircleDotIcon,
  CirclePauseIcon,
  LayersIcon,
  MessageCircleIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import {
  Menu,
  MenuContent,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuItemIcon,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "@/components/base/menu";
import { SignalBars } from "@/components/base/signal-bars";
import { Textarea } from "@/components/base/textarea";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type IssueStatus = "backlog" | "todo" | "doing" | "done";
export type IssuePriority = 1 | 2 | 3 | 4;

export interface IssueComment {
  id: string;
  who: string;
  text: string;
  at: string;
}

export interface Issue {
  id: string;
  key: string;
  title: string;
  status: IssueStatus;
  /** 1 is urgent, 4 is low. */
  priority: IssuePriority;
  assignee: string;
  location: string;
  /** How long ago it was opened, like "3d". */
  opened: string;
  description?: string;
  comments?: IssueComment[];
}

export type IssueGroupBy = "status" | "priority" | "assignee";
/** The fields a person can change on an issue. */
export type IssuePatch = Partial<Pick<Issue, "title" | "status" | "priority" | "assignee" | "location" | "description">>;
export interface IssueFilters {
  query: string;
  /** Location filter, null for everywhere. */
  location: string | null;
  /** Only these assignees; empty for everyone. */
  people: string[];
}

export interface IssueTrackerProps {
  project: string;
  prefix: string;
  issues: Issue[];
  people: string[];
  me: string;
  /** Issue whose details are open on first render. */
  initialIssueId?: string;
  /** Grouping on first render. */
  initialGroupBy?: IssueGroupBy;
  /** Filters on first render. */
  initialFilters?: Partial<IssueFilters>;
  /** Fires when a new issue is added. */
  onCreate?: (issue: Issue) => void;
  /** Fires when one or many issues change, with the fields that changed. Bulk edits pass every picked id. */
  onUpdate?: (issueIds: string[], patch: IssuePatch) => void;
  /** Fires when a comment is added. */
  onComment?: (issueId: string, comment: IssueComment) => void;
  /** Fires when issues are deleted. */
  onDelete?: (issueIds: string[]) => void;
  /** Fires when Undo takes the last change back: `restored` are issues put back as they were, `removed` the ids of issues the undo took away. */
  onUndo?: (restored: Issue[], removed: string[]) => void;
  /** Fires when the details panel opens another issue or closes (null). */
  onOpenChange?: (issueId: string | null) => void;
  /** Fires when the grouping changes. */
  onGroupByChange?: (groupBy: IssueGroupBy) => void;
  /** Fires when the search, location or people filter changes. */
  onFiltersChange?: (filters: IssueFilters) => void;
  /** The new-issue row, controlled: true opens it, false closes it and drops its draft. Leave it out and C and New open it as before. */
  creating?: boolean;
  /** The new-issue row opened or closed, from C, New, Escape, leaving it or an issue added. */
  onCreatingChange?: (open: boolean) => void;
  /** Issues that arrive after the tracker opened. Pass a new array to push more: ids it doesn't have yet join their group and glow for a moment; ones it has are left as they are. */
  incoming?: Issue[];
  className?: string;
}

type GroupBy = IssueGroupBy;

const STATUS: { id: IssueStatus; name: string; Icon: typeof CircleDotIcon; tone: string }[] = [
  { Icon: CircleDotIcon, id: "doing", name: "In progress", tone: "text-status-amber" },
  { Icon: CirclePauseIcon, id: "todo", name: "To do", tone: "text-foreground/70" },
  { Icon: CircleDashedIcon, id: "backlog", name: "Backlog", tone: "text-muted-foreground" },
  { Icon: CircleCheckIcon, id: "done", name: "Done", tone: "text-success" },
];
const CYCLE: IssueStatus[] = ["backlog", "todo", "doing", "done"];
const PRIORITY: { id: IssuePriority; name: string }[] = [
  { id: 1, name: "Urgent" },
  { id: 2, name: "High" },
  { id: 3, name: "Medium" },
  { id: 4, name: "Low" },
];
const statusOf = (id: IssueStatus) => STATUS.find((s) => s.id === id) ?? STATUS[0];
const priorityName = (id: IssuePriority) => PRIORITY.find((p) => p.id === id)?.name ?? "";
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

function PriorityMark({ value }: { value: IssuePriority }) {
  if (value === 1)
    return (
      <span aria-label="Urgent" className="flex size-3.5 items-center justify-center rounded-[3px] bg-status-red font-bold text-[9px] text-white" role="img">
        !
      </span>
    );
  return <SignalBars label={priorityName(value)} level={5 - value} />;
}

/**
 * Building issues, built for the keyboard. J and K move, X picks, Enter
 * opens the details, 1 to 4 set priority, S moves to the next status, A
 * takes it, C adds one and ⌘Z takes back the last change. Group by status,
 * priority or person, filter by place or people, and change many at once.
 */
export function IssueTracker({
  project,
  prefix,
  issues: initial,
  people,
  me,
  initialIssueId,
  initialGroupBy = "status",
  initialFilters,
  onCreate,
  onUpdate,
  onComment,
  onDelete,
  onUndo,
  onOpenChange,
  onGroupByChange,
  onFiltersChange,
  creating: creatingProp,
  onCreatingChange,
  incoming,
  className,
}: IssueTrackerProps) {
  const [issues, setIssues] = React.useState(() => [...(incoming ?? []).filter((i) => !initial.some((x) => x.id === i.id)), ...initial]);
  const [past, setPast] = React.useState<{ issues: Issue[]; what: string }[]>([]);
  // Issues pushed in after mount join the list and glow for a moment.
  const [seenIncoming, setSeenIncoming] = React.useState(incoming);
  const [arrived, setArrived] = React.useState<ReadonlySet<string>>(() => new Set());
  if (incoming !== seenIncoming) {
    setSeenIncoming(incoming);
    const added = (incoming ?? []).filter((i) => !issues.some((x) => x.id === i.id));
    if (added.length) {
      setIssues((all) => [...added, ...all]);
      // An undo later must not take them away again.
      setPast((p) => p.map((e) => ({ ...e, issues: [...added, ...e.issues] })));
      setArrived(new Set(added.map((i) => i.id)));
    }
  }
  React.useEffect(() => {
    if (!arrived.size) return;
    const t = setTimeout(() => setArrived(new Set()), 2400);
    return () => clearTimeout(t);
  }, [arrived]);
  const [notice, setNotice] = React.useState<{ id: number; text: string; undoable: boolean } | null>(null);
  const [focus, setFocus] = React.useState<string | undefined>(initialIssueId ?? initial[0]?.id);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [anchor, setAnchor] = React.useState<string | null>(null);
  const [open, setOpen] = React.useState<string | null>(initialIssueId ?? null);
  const [query, setQuery] = React.useState(initialFilters?.query ?? "");
  const [place, setPlace] = React.useState<string | null>(initialFilters?.location ?? null);
  const [who, setWho] = React.useState<string[]>(initialFilters?.people ?? []);
  const [groupBy, setGroupBy] = React.useState<GroupBy>(initialGroupBy);
  const [folded, setFolded] = React.useState<string[]>(() => {
    const status = initial.find((i) => i.id === initialIssueId)?.status;
    return initialGroupBy === "status" && status !== "done" ? ["done"] : [];
  });
  /* The new-issue row: the host's when it passes creating, the tracker's own otherwise. */
  const [ownAdding, setOwnAdding] = React.useState(false);
  const adding = creatingProp ?? ownAdding;
  const setAdding = (next: boolean) => {
    if (next === adding) return;
    if (creatingProp === undefined) setOwnAdding(next);
    onCreatingChange?.(next);
  };
  const [draft, setDraft] = React.useState("");
  // The host closing the row drops what was typed, so it opens empty next time.
  const [seenAdding, setSeenAdding] = React.useState(adding);
  if (adding !== seenAdding) {
    setSeenAdding(adding);
    if (!adding) setDraft("");
  }
  const list = React.useRef<HTMLDivElement>(null);
  // When the row closes and its field took the focus away with it, the list gets it back so the keys keep working.
  const wasAdding = React.useRef(adding);
  React.useEffect(() => {
    const at = document.activeElement;
    if (wasAdding.current && !adding && (!at || at === document.body)) {
      const row = list.current?.querySelector<HTMLElement>(`[data-id="${focus}"]`) ?? list.current?.querySelector<HTMLElement>("[data-id]");
      row?.focus({ preventScroll: true });
    }
    wasAdding.current = adding;
  }, [adding, focus]);
  const search = React.useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  const places = [...new Set([...initial, ...issues].map((i) => i.location))];
  const q = query.trim().toLowerCase();
  const shown = issues.filter(
    (i) => (!place || i.location === place) && (who.length === 0 || who.includes(i.assignee)) && (!q || `${i.key} ${i.title}`.toLowerCase().includes(q)),
  );

  const byPriority = (a: Issue, b: Issue) => a.priority - b.priority;
  const groups: { id: string; name: string; head: React.ReactNode; rows: Issue[] }[] = (
    groupBy === "priority"
      ? PRIORITY.map((p) => ({ head: <PriorityMark value={p.id} />, id: `p${p.id}`, name: p.name, rows: shown.filter((i) => i.priority === p.id) }))
      : groupBy === "assignee"
        ? people.map((p) => ({ head: <GradientAvatar name={p} size="xs" />, id: p, name: p === me ? `${p} (you)` : p, rows: shown.filter((i) => i.assignee === p).toSorted(byPriority) }))
        : STATUS.map((s) => ({ head: <s.Icon className={cn("size-3.5", s.tone)} variant="stroke" />, id: s.id, name: s.name, rows: shown.filter((i) => i.status === s.id).toSorted(byPriority) }))
  ).filter((g) => g.rows.length > 0);
  const flat = groups.filter((g) => !folded.includes(g.id)).flatMap((g) => g.rows);
  const current = issues.find((i) => i.id === open);

  // Every change goes through here, so it can be taken back.
  const change = (ids: string[], patch: Partial<Issue> | null, what: string) => {
    if (ids.length === 0) return;
    setPast((p) => [...p.slice(-19), { issues, what }]);
    setIssues((all) => (patch === null ? all.filter((i) => !ids.includes(i.id)) : all.map((i) => (ids.includes(i.id) ? { ...i, ...patch } : i))));
    setNotice({ id: Date.now(), text: what, undoable: true });
    if (patch === null) onDelete?.(ids);
    else if (!("comments" in patch)) onUpdate?.(ids, patch);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setIssues(last.issues);
    // Unchanged issues keep their object, so the difference is what the undo touched.
    onUndo?.(
      last.issues.filter((i) => !issues.includes(i)),
      issues.filter((i) => !last.issues.some((x) => x.id === i.id)).map((i) => i.id),
    );
    setPast((p) => p.slice(0, -1));
    setNotice({ id: Date.now(), text: `Took back: ${last.what}`, undoable: false });
  };

  // The host hears where the panel and filters went, not their first state.
  const shownOpen = React.useRef(open);
  React.useEffect(() => {
    if (shownOpen.current === open) return;
    shownOpen.current = open;
    onOpenChange?.(open);
  }, [open, onOpenChange]);
  const filterKey = JSON.stringify([query, place, who]);
  const shownFilters = React.useRef(filterKey);
  React.useEffect(() => {
    if (shownFilters.current === filterKey) return;
    shownFilters.current = filterKey;
    onFiltersChange?.({ location: place, people: who, query });
  }, [filterKey, onFiltersChange, place, query, who]);

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  const targets = () => (picked.length ? picked : focus ? [focus] : []);
  const name = (ids: string[]) => (ids.length === 1 ? (issues.find((i) => i.id === ids[0])?.key ?? "") : `${ids.length} issues`);
  const setStatus = (ids: string[], s: IssueStatus) => change(ids, { status: s }, `Moved ${name(ids)} to ${statusOf(s).name}`);
  const setPriority = (ids: string[], p: IssuePriority) => change(ids, { priority: p }, `Set ${name(ids)} to ${priorityName(p)}`);
  const assign = (ids: string[], person: string) => change(ids, { assignee: person }, `Gave ${name(ids)} to ${person === me ? "you" : person.split(" ")[0]}`);
  const remove = (ids: string[]) => {
    change(ids, null, `Deleted ${name(ids)}`);
    setPicked([]);
    if (open && ids.includes(open)) setOpen(null);
  };

  const go = (id: string | undefined, extend = false) => {
    if (!id) return;
    setFocus(id);
    if (open) setOpen(id);
    if (extend) {
      const from = flat.findIndex((i) => i.id === (anchor ?? focus));
      const to = flat.findIndex((i) => i.id === id);
      if (from >= 0 && to >= 0) setPicked(flat.slice(Math.min(from, to), Math.max(from, to) + 1).map((i) => i.id));
    } else setAnchor(id);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus());
  };

  const toggle = (id: string) => {
    setAnchor(id);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const clickRow = (event: React.MouseEvent, id: string) => {
    if (event.shiftKey) go(id, true);
    else if (event.metaKey || event.ctrlKey) toggle(id);
    else {
      setFocus(id);
      setAnchor(id);
      setOpen(id);
    }
  };

  const onKey = (event: React.KeyboardEvent) => {
    const k = event.key;
    const mod = event.metaKey || event.ctrlKey;
    if (typing(event.target)) return;
    const at = flat.findIndex((i) => i.id === focus);
    const cur = flat[at];
    if (mod && k.toLowerCase() === "z") undo();
    else if (mod && k.toLowerCase() === "a") setPicked(flat.map((i) => i.id));
    else if (mod) return;
    else if (k === "/") search.current?.focus();
    else if (k === "j" || k === "J" || k === "ArrowDown") go(flat[Math.min(flat.length - 1, at + 1)]?.id, event.shiftKey);
    else if (k === "k" || k === "K" || k === "ArrowUp") go(flat[Math.max(0, at - 1)]?.id, event.shiftKey);
    else if (k === "x" && cur) toggle(cur.id);
    else if (k === "Enter" && cur) setOpen(open === cur.id ? null : cur.id);
    else if (k === "Escape") {
      if (open) setOpen(null);
      else setPicked([]);
    } else if (["1", "2", "3", "4"].includes(k)) setPriority(targets(), Number(k) as IssuePriority);
    else if (k === "s" && cur) setStatus(targets(), CYCLE[(CYCLE.indexOf(cur.status) + 1) % CYCLE.length] ?? "todo");
    else if (k === "a") assign(targets(), me);
    else if (k === "Backspace" || k === "Delete") remove(targets());
    else if (k === "c") setAdding(true);
    else return;
    event.preventDefault();
  };

  const add = () => {
    const title = draft.trim();
    setAdding(false);
    setDraft("");
    if (!title) return;
    const next = Math.max(0, ...issues.map((i) => Number(i.key.split("-")[1]) || 0)) + 1;
    const fresh: Issue = { assignee: me, id: `new-${next}`, key: `${prefix}-${next}`, location: place ?? places[0] ?? "", opened: "now", priority: 3, status: "todo", title };
    setPast((p) => [...p.slice(-19), { issues, what: `Added ${fresh.key}` }]);
    setIssues((all) => [fresh, ...all]);
    onCreate?.(fresh);
    setNotice({ id: Date.now(), text: `Added ${fresh.key}`, undoable: true });
    setFolded((f) => f.filter((x) => x !== "todo"));
    go(fresh.id);
  };

  const clearFilters = () => {
    setQuery("");
    setPlace(null);
    setWho([]);
  };

  const statusItems = (ids: string[]) =>
    STATUS.map((s) => (
      <MenuItem key={s.id} onSelect={() => setStatus(ids, s.id)} value={s.id}>
        <MenuItemIcon>
          <s.Icon className={s.tone} variant="stroke" />
        </MenuItemIcon>
        {s.name}
      </MenuItem>
    ));
  const priorityItems = (ids: string[]) =>
    PRIORITY.map((p) => (
      <MenuItem key={p.id} onSelect={() => setPriority(ids, p.id)} value={`p${p.id}`}>
        <MenuItemIcon>
          <PriorityMark value={p.id} />
        </MenuItemIcon>
        {p.name}
        <Kbd className="ml-auto">{p.id}</Kbd>
      </MenuItem>
    ));
  const peopleItems = (ids: string[]) =>
    people.map((p) => (
      <MenuItem key={p} onSelect={() => assign(ids, p)} value={p}>
        <MenuItemIcon>
          <GradientAvatar name={p} size="xs" />
        </MenuItemIcon>
        {p === me ? `${p} (you)` : p}
      </MenuItem>
    ));
  const these = (id: string) => (picked.includes(id) ? picked : [id]);

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the tracker's shortcuts work anywhere inside it
    <div className={cn("relative flex h-[38rem] flex-col overflow-hidden rounded-2xl border bg-background", className)} onKeyDown={onKey}>
      <header className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
        <h1 className="font-semibold text-base">{project}</h1>
        <span className="font-mono text-muted-foreground text-xs tabular-nums">{shown.filter((i) => i.status !== "done").length} open</span>
        <label className="ml-auto flex h-7 w-52 items-center gap-2 rounded-md border bg-sunken px-2.5 text-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20 max-sm:order-last max-sm:w-full">
          <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
          <input
            aria-label="Search issues"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setQuery("");
                go(focus ?? flat[0]?.id);
              } else if (event.key === "ArrowDown" || event.key === "Enter") {
                event.preventDefault();
                go(flat[0]?.id);
              }
            }}
            placeholder="Search"
            ref={search}
            value={query}
          />
          {query ? (
            <button aria-label="Clear search" className="focus-ring -mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground" onClick={() => setQuery("")} type="button">
              <XIcon className="size-3.5" variant="stroke" />
            </button>
          ) : (
            <Kbd>/</Kbd>
          )}
        </label>
        <Menu>
          <MenuTrigger render={<Button size="sm" variant="outline" />}>
            <LayersIcon className="size-3.5" />
            {groupBy === "status" ? "Status" : groupBy === "priority" ? "Priority" : "People"}
            <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
          </MenuTrigger>
          <MenuContent align="end" className="w-44">
            <MenuGroup>
              <MenuGroupLabel>Group by</MenuGroupLabel>
              <MenuRadioGroup
                onValueChange={(v) => {
                  setGroupBy(v as GroupBy);
                  setFolded(v === "status" ? ["done"] : []);
                  if (v !== groupBy) onGroupByChange?.(v as GroupBy);
                }}
                value={groupBy}
              >
                <MenuRadioItem value="status">Status</MenuRadioItem>
                <MenuRadioItem value="priority">Priority</MenuRadioItem>
                <MenuRadioItem value="assignee">People</MenuRadioItem>
              </MenuRadioGroup>
            </MenuGroup>
          </MenuContent>
        </Menu>
        <Button onClick={() => setAdding(true)} size="sm">
          <PlusIcon variant="stroke" /> New <Kbd className="max-sm:hidden">C</Kbd>
        </Button>
      </header>

      <div className="flex items-center gap-3 border-b px-4 py-2">
        <FilterChips
          all="Everywhere"
          className="min-w-0 flex-nowrap scrollbar-none overflow-x-auto overflow-y-hidden"
          aria-label="Location"
          onValueChange={setPlace}
          options={places.map((p) => ({ count: issues.filter((i) => i.location === p && i.status !== "done").length, label: p, value: p }))}
          value={place}
        />
        <div aria-label="People" className="ml-auto flex shrink-0 items-center -space-x-1" role="group">
          {people.map((p) => {
            const on = who.includes(p);
            return (
              <button
                aria-label={p}
                aria-pressed={on}
                className={cn(
                  "focus-ring relative rounded-full ring-2 ring-background transition-[opacity,translate] duration-150 ease-out hover:z-10 hover:-translate-y-0.5",
                  who.length > 0 && !on && "opacity-35",
                  on && "z-10",
                )}
                key={p}
                onClick={() => setWho((w) => (on ? w.filter((x) => x !== p) : [...w, p]))}
                title={p}
                type="button"
              >
                <GradientAvatar name={p} size="sm" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1">
        <div aria-label="Issues" aria-multiselectable className="min-h-0 flex-1 overflow-y-auto pb-20" ref={list} role="listbox">
          {adding && (
            <form
              className="flex items-center gap-3 border-b bg-card px-4 py-1.5"
              onSubmit={(event) => {
                event.preventDefault();
                add();
              }}
            >
              <PlusIcon className="size-4 text-muted-foreground" variant="stroke" />
              <input
                aria-label="New issue title"
                className="h-7 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                onBlur={add}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    setDraft("");
                    setAdding(false);
                  }
                }}
                placeholder="What needs fixing?"
                // Opened on purpose with C or New, so it takes the focus.
                ref={(el) => el?.focus()}
                value={draft}
              />
              <span className="flex items-center gap-1 text-muted-foreground text-xs max-sm:hidden">
                <Kbd>↵</Kbd> add <Kbd>Esc</Kbd> cancel
              </span>
            </form>
          )}

          {groups.map((g) => {
            const isFolded = folded.includes(g.id);
            return (
              <section key={g.id}>
                <button
                  aria-expanded={!isFolded}
                  className="focus-ring sticky top-0 z-10 flex h-8 w-full items-center gap-2 border-b bg-sunken px-4 text-left font-medium text-xs transition-colors hover:bg-muted"
                  onClick={() => setFolded((f) => (isFolded ? f.filter((x) => x !== g.id) : [...f, g.id]))}
                  type="button"
                >
                  <ChevronRightIcon className={cn("size-3 text-muted-foreground transition-transform duration-150 ease-out", !isFolded && "rotate-90")} variant="stroke" />
                  {g.head}
                  {g.name}
                  <span className="font-mono text-muted-foreground tabular-nums">{g.rows.length}</span>
                </button>
                {!isFolded &&
                  g.rows.map((i) => {
                    const s = statusOf(i.status);
                    const on = picked.includes(i.id);
                    return (
                      <Menu key={i.id}>
                        <MenuContextTrigger
                          render={
                            // oxlint-disable-next-line jsx-a11y/click-events-have-key-events -- the list's keys live on the tracker
                            <div
                              aria-selected={on}
                              className={cn(
                                "group/row relative flex h-10 cursor-default select-none items-center gap-3 border-b pr-4 pl-3 text-sm outline-none transition-colors duration-75",
                                on ? "bg-selected/50" : open === i.id ? "bg-selected/40" : focus === i.id ? "bg-accent/50" : arrived.has(i.id) ? "bg-primary/8 duration-(--duration-slow)" : "hover:bg-accent/30",
                                arrived.has(i.id) && "motion-safe:animate-enter",
                              )}
                              data-id={i.id}
                              onClick={(event) => clickRow(event, i.id)}
                              onFocus={() => setFocus(i.id)}
                              role="option"
                              tabIndex={focus === i.id ? 0 : -1}
                            />
                          }
                        >
                          <span aria-hidden className={cn("absolute inset-y-0 left-0 w-0.5 bg-primary transition-opacity duration-75", focus === i.id ? "opacity-100" : "opacity-0")} />
                          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions jsx-a11y/click-events-have-key-events -- ticking the box should not open the row */}
                          <span
                            className={cn("flex w-4 shrink-0 items-center transition-opacity duration-100", on || picked.length ? "opacity-100" : "opacity-0 group-hover/row:opacity-100")}
                            onClick={(event) => event.stopPropagation()}
                          >
                            <Checkbox aria-label={`Pick ${i.key}`} checked={on} onCheckedChange={() => toggle(i.id)} tabIndex={-1} />
                          </span>
                          <Menu>
                            <MenuTrigger
                              aria-label={`Priority: ${priorityName(i.priority)}`}
                              className="flex size-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent"
                              onClick={(event) => event.stopPropagation()}
                              tabIndex={-1}
                            >
                              <PriorityMark value={i.priority} />
                            </MenuTrigger>
                            <MenuContent className="w-44">{priorityItems(these(i.id))}</MenuContent>
                          </Menu>
                          <span className="w-16 shrink-0 font-mono text-muted-foreground text-xs max-sm:hidden">{i.key}</span>
                          <Menu>
                            <MenuTrigger
                              aria-label={`Status: ${s.name}`}
                              className="flex size-6 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-accent"
                              onClick={(event) => event.stopPropagation()}
                              tabIndex={-1}
                            >
                              <s.Icon className={cn("size-3.5", s.tone)} variant="stroke" />
                            </MenuTrigger>
                            <MenuContent className="w-44">{statusItems(these(i.id))}</MenuContent>
                          </Menu>
                          <span className={cn("min-w-0 flex-1 truncate", i.status === "done" && "text-muted-foreground line-through decoration-muted-foreground/40")} title={i.title}>
                            {i.title}
                          </span>
                          {i.comments?.length ? (
                            <span className="flex shrink-0 items-center gap-1 font-mono text-2xs text-muted-foreground tabular-nums max-sm:hidden">
                              <MessageCircleIcon className="size-3" variant="stroke" />
                              {i.comments.length}
                            </span>
                          ) : null}
                          <span className="hidden shrink-0 rounded-full border px-2 py-0.5 text-muted-foreground text-xs md:inline">{i.location}</span>
                          <span className="w-7 shrink-0 text-right font-mono text-2xs text-muted-foreground tabular-nums">{i.opened}</span>
                          <Menu>
                            <MenuTrigger aria-label={`Assigned to ${i.assignee}`} className="shrink-0 rounded-full" onClick={(event) => event.stopPropagation()} tabIndex={-1}>
                              <GradientAvatar name={i.assignee} size="sm" />
                            </MenuTrigger>
                            <MenuContent align="end" className="w-52">
                              {peopleItems(these(i.id))}
                            </MenuContent>
                          </Menu>
                        </MenuContextTrigger>
                        <MenuContent className="w-52">
                          <MenuItem onSelect={() => setOpen(i.id)} value="open">
                            Open
                            <Kbd className="ml-auto">↵</Kbd>
                          </MenuItem>
                          <MenuSeparator />
                          <MenuSub>
                            <MenuSubTrigger>Status</MenuSubTrigger>
                            <MenuSubContent>{statusItems(these(i.id))}</MenuSubContent>
                          </MenuSub>
                          <MenuSub>
                            <MenuSubTrigger>Priority</MenuSubTrigger>
                            <MenuSubContent>{priorityItems(these(i.id))}</MenuSubContent>
                          </MenuSub>
                          <MenuSub>
                            <MenuSubTrigger>Assign</MenuSubTrigger>
                            <MenuSubContent>{peopleItems(these(i.id))}</MenuSubContent>
                          </MenuSub>
                          <MenuSeparator />
                          <MenuItem destructive onSelect={() => remove(these(i.id))} value="delete">
                            <MenuItemIcon>
                              <Trash2Icon />
                            </MenuItemIcon>
                            Delete
                          </MenuItem>
                        </MenuContent>
                      </Menu>
                    );
                  })}
              </section>
            );
          })}

          {groups.length === 0 && (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-muted-foreground text-sm">{issues.length ? "No issues match these filters" : "No issues. The buildings are behaving."}</p>
              {issues.length > 0 && (
                <Button onClick={clearFilters} size="sm" variant="outline">
                  Clear filters
                </Button>
              )}
            </div>
          )}
        </div>

        <AnimatePresence>
          {current && (
            <motion.aside
              animate={{ opacity: 1, x: 0 }}
              aria-label={`${current.key} details`}
              className="absolute inset-y-0 right-0 z-20 flex w-full max-w-[24rem] flex-col border-l bg-popover shadow-xl"
              exit={{ opacity: 0, x: 24 }}
              initial={reduce ? false : { opacity: 0, x: 24 }}
              key="panel"
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <Details
                issue={current}
                me={me}
                onAssign={(p) => assign([current.id], p)}
                onClose={() => {
                  setOpen(null);
                  go(current.id);
                }}
                onComment={(text) => {
                  const entry: IssueComment = { at: "now", id: `c${Date.now()}`, text, who: me };
                  change([current.id], { comments: [...(current.comments ?? []), entry] }, `Commented on ${current.key}`);
                  onComment?.(current.id, entry);
                }}
                onEdit={(patch, what) => change([current.id], patch, what)}
                onNext={() => go(flat[Math.min(flat.length - 1, flat.findIndex((i) => i.id === current.id) + 1)]?.id)}
                onPrev={() => go(flat[Math.max(0, flat.findIndex((i) => i.id === current.id) - 1)]?.id)}
                onPriority={(p) => setPriority([current.id], p)}
                onStatus={(s) => setStatus([current.id], s)}
                people={people}
                places={places}
              />
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <div className={cn("pointer-events-none absolute inset-x-3 bottom-3 z-30 flex flex-col gap-2", current && "sm:right-[calc(24rem+0.75rem)]")}>
        <AnimatePresence>
          {notice && picked.length === 0 && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="pointer-events-auto flex items-center gap-3 self-start rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
              exit={{ opacity: 0, y: 6 }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key={notice.id}
              role="status"
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              <span className="max-w-72 truncate">{notice.text}</span>
              {notice.undoable && (
                <button className="focus-ring flex items-center gap-1.5 rounded-sm font-medium text-primary hover:underline" onClick={undo} type="button">
                  Undo <Kbd>⌘Z</Kbd>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <div className="pointer-events-auto">
          <SelectionBar className="static" count={picked.length} noun="issue" onClear={() => setPicked([])}>
            <Menu>
              <MenuTrigger render={<Button size="sm" variant="outline" />}>Status</MenuTrigger>
              <MenuContent className="w-44">{statusItems(picked)}</MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger render={<Button size="sm" variant="outline" />}>Priority</MenuTrigger>
              <MenuContent className="w-44">{priorityItems(picked)}</MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger render={<Button size="sm" variant="outline" />}>Assign</MenuTrigger>
              <MenuContent className="w-52">{peopleItems(picked)}</MenuContent>
            </Menu>
            <Button aria-label="Delete picked issues" onClick={() => remove(picked)} size="icon" variant="ghost">
              <Trash2Icon />
            </Button>
          </SelectionBar>
        </div>
      </div>
    </div>
  );
}

/** One row of the details list: a label and a menu that changes it. */
const field = (label: string, trigger: React.ReactNode, items: React.ReactNode) => (
  <>
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="min-w-0">
      <Menu>
        <MenuTrigger render={<Button className="-ml-2 max-w-full justify-start" size="sm" variant="ghost" />}>{trigger}</MenuTrigger>
        <MenuContent className="w-52">{items}</MenuContent>
      </Menu>
    </dd>
  </>
);

function Details({
  issue,
  people,
  places,
  me,
  onClose,
  onPrev,
  onNext,
  onStatus,
  onPriority,
  onAssign,
  onEdit,
  onComment,
}: {
  issue: Issue;
  people: string[];
  places: string[];
  me: string;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStatus: (s: IssueStatus) => void;
  onPriority: (p: IssuePriority) => void;
  onAssign: (p: string) => void;
  onEdit: (patch: IssuePatch, what: string) => void;
  onComment: (text: string) => void;
}) {
  const [title, setTitle] = React.useState(issue.title);
  const [description, setDescription] = React.useState(issue.description ?? "");
  const [comment, setComment] = React.useState("");
  const [shownId, setShownId] = React.useState(issue.id);
  // Moving to another issue swaps the drafts to that issue.
  if (shownId !== issue.id) {
    setShownId(issue.id);
    setTitle(issue.title);
    setDescription(issue.description ?? "");
    setComment("");
  }
  const s = statusOf(issue.status);

  const saveTitle = () => {
    const t = title.trim();
    if (t && t !== issue.title) onEdit({ title: t }, `Renamed ${issue.key}`);
    else setTitle(issue.title);
  };


  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape closes the panel from any field in it
    <div
      className="flex min-h-0 flex-1 flex-col"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <header className="flex h-11 shrink-0 items-center gap-1 border-b pr-2 pl-4">
        <span className="font-mono text-muted-foreground text-xs">{issue.key}</span>
        <span className="ml-auto flex items-center">
          <Button aria-label="Previous issue" onClick={onPrev} size="icon-sm" variant="ghost">
            <ChevronLeftIcon variant="stroke" />
          </Button>
          <Button aria-label="Next issue" onClick={onNext} size="icon-sm" variant="ghost">
            <ChevronRightIcon variant="stroke" />
          </Button>
          <Button aria-label="Close details" onClick={onClose} size="icon-sm" variant="ghost">
            <XIcon variant="stroke" />
          </Button>
        </span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        <textarea
          aria-label="Title"
          className="field-sizing-content -mx-1 resize-none rounded-md bg-transparent px-1 font-semibold text-lg leading-snug outline-none transition-colors hover:bg-accent/40 focus:bg-accent/40"
          onBlur={saveTitle}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              event.currentTarget.blur();
            }
          }}
          rows={1}
          value={title}
        />
        <dl className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 text-sm">
          {field(
            "Status",
            <>
              <s.Icon className={cn("size-3.5", s.tone)} variant="stroke" /> {s.name}
            </>,
            STATUS.map((x) => (
              <MenuItem key={x.id} onSelect={() => onStatus(x.id)} value={x.id}>
                <MenuItemIcon>
                  <x.Icon className={x.tone} variant="stroke" />
                </MenuItemIcon>
                {x.name}
              </MenuItem>
            )),
          )}
          {field(
            "Priority",
            <>
              <PriorityMark value={issue.priority} /> {priorityName(issue.priority)}
            </>,
            PRIORITY.map((p) => (
              <MenuItem key={p.id} onSelect={() => onPriority(p.id)} value={`p${p.id}`}>
                <MenuItemIcon>
                  <PriorityMark value={p.id} />
                </MenuItemIcon>
                {p.name}
              </MenuItem>
            )),
          )}
          {field(
            "Assignee",
            <>
              <GradientAvatar name={issue.assignee} size="xs" /> <span className="truncate">{issue.assignee === me ? "You" : issue.assignee}</span>
            </>,
            people.map((p) => (
              <MenuItem key={p} onSelect={() => onAssign(p)} value={p}>
                <MenuItemIcon>
                  <GradientAvatar name={p} size="xs" />
                </MenuItemIcon>
                {p}
              </MenuItem>
            )),
          )}
          {field(
            "Location",
            issue.location,
            places.map((p) => (
              <MenuItem key={p} onSelect={() => onEdit({ location: p }, `Moved ${issue.key} to ${p}`)} value={p}>
                {p}
              </MenuItem>
            )),
          )}
          <dt className="text-muted-foreground">Opened</dt>
          <dd className="py-1.5 text-muted-foreground text-xs">{issue.opened === "now" ? "Just now" : `${issue.opened} ago`}</dd>
        </dl>
        <Textarea
          aria-label="Notes"
          onBlur={() => description !== (issue.description ?? "") && onEdit({ description }, `Edited the notes on ${issue.key}`)}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add notes for whoever picks this up"
          rows={3}
          value={description}
        />
        <section className="flex flex-col gap-3">
          <h3 className="font-medium text-xs">Comments</h3>
          {(issue.comments ?? []).map((c) => (
            <div className="flex gap-2.5" key={c.id}>
              <GradientAvatar name={c.who} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="text-xs">
                  <span className="font-medium">{c.who === me ? "You" : c.who}</span> <span className="text-muted-foreground">{c.at === "now" ? "just now" : `${c.at} ago`}</span>
                </p>
                <p className="text-pretty text-sm">{c.text}</p>
              </div>
            </div>
          ))}
          {(issue.comments ?? []).length === 0 && <p className="text-muted-foreground text-xs">No comments yet</p>}
          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (comment.trim()) onComment(comment.trim());
              setComment("");
            }}
          >
            <Textarea
              aria-label="Write a comment"
              className="field-sizing-content min-h-8"
              onChange={(event) => setComment(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) event.currentTarget.form?.requestSubmit();
              }}
              placeholder="Comment, ⌘↵ to send"
              rows={1}
              value={comment}
            />
            <Button disabled={!comment.trim()} size="sm" type="submit" variant="secondary">
              Send
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
