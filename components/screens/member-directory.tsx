"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { FacetList } from "@/components/base/facet-list";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { Highlight } from "@/components/base/highlight";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  BookmarkIcon,
  DownloadIcon,
  LayersIcon,
  ListFilterIcon,
  PanelRightIcon,
  SearchIcon,
  TagIcon,
  UserIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { PeekPanel, PeekPanelBody, PeekPanelExpand, type PeekPanelSize } from "@/components/base/peek-panel";
import { Menu, MenuCheckboxItem, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { TagInput } from "@/components/base/tag-input";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface DirectoryMember {
  id: string;
  name: string;
  location: string;
  plan: string;
  status: "Active" | "Trial" | "Ending" | "Paused";
  owner: string;
  /** Seats in use, seats paid for. */
  seats: [number, number];
  /** Monthly revenue. */
  mrr: number;
  /** Renewal date, YYYY-MM-DD. */
  renews: string;
  /** Member since, YYYY-MM. */
  since: string;
  tags: string[];
}

export interface MemberDirectoryProps {
  /** ISO 4217 code, like EUR. */
  currency: string;
  members: DirectoryMember[];
  staff: string[];
  /** Who is signed in, for "My members". */
  you: string;
  /** Today, YYYY-MM-DD. */
  today: string;
  /** Views saved earlier, shown after the built-in ones. */
  savedViews?: DirectorySavedView[];
  /** The view open at first: a built-in id (all, mine, soon, ending) or a saved view's id; unknown ids open All members. */
  initialViewId?: string;
  /** The open view changed (picked, saved or its view removed), with the id initialViewId takes back. */
  onViewChange?: (viewId: string) => void;
  /** Owner changed for one row or a selection; undo fires it again per restored owner. */
  onOwnerChange?: (memberIds: string[], owner: string) => void | Promise<void>;
  /** Tags changed (peek, bulk tag or undo): each member's full new tag list. */
  onTagsChange?: (changes: { id: string; tags: string[] }[]) => void | Promise<void>;
  /** The current filters were saved as a view. */
  onSaveView?: (view: DirectorySavedView) => void | Promise<void>;
  /** A saved view was removed. */
  onRemoveView?: (viewId: string) => void | Promise<void>;
  /** The peek's size at first: side, half or full. */
  initialPeekSize?: PeekPanelSize;
  /** The peek was expanded, collapsed or dragged to a new size, for a host that remembers it. */
  onPeekSizeChange?: (size: PeekPanelSize) => void;
  /** Open profile was pressed in the peek. Without it the button does nothing. */
  onOpen?: (memberId: string) => void;
  className?: string;
}

type Facet = "location" | "plan" | "status" | "owner" | "tags";
type Filters = Record<Facet, string[]>;
export type DirectoryFilters = Filters;
export interface DirectorySavedView {
  id: string;
  name: string;
  filters: DirectoryFilters;
  /** Only members renewing in the next 30 days. */
  soon?: boolean;
}
type Column = "location" | "plan" | "seats" | "mrr" | "renews" | "owner" | "status" | "tags";
type Sort = { by: "name" | "mrr" | "seats" | "renews"; dir: 1 | -1 };
type View = { id: string; name: string; filters: Filters; soon?: boolean; custom?: boolean };

const EMPTY: Filters = { location: [], owner: [], plan: [], status: [], tags: [] };
const FACETS: { id: Facet; label: string }[] = [
  { id: "location", label: "Location" },
  { id: "plan", label: "Plan" },
  { id: "status", label: "Status" },
  { id: "owner", label: "Owner" },
  { id: "tags", label: "Tags" },
];
const COLUMNS: { id: Column; label: string }[] = [
  { id: "location", label: "Location" },
  { id: "plan", label: "Plan" },
  { id: "seats", label: "Seats" },
  { id: "mrr", label: "Monthly" },
  { id: "renews", label: "Renews" },
  { id: "owner", label: "Owner" },
  { id: "status", label: "Status" },
  { id: "tags", label: "Tags" },
];
const TONE: Record<DirectoryMember["status"], StatusTone> = { Active: "green", Ending: "orange", Paused: "gray", Trial: "blue" };
const same = (a: Filters, b: Filters) => FACETS.every((f) => a[f.id].length === b[f.id].length && a[f.id].every((v) => b[f.id].includes(v)));
const valuesOf = (m: DirectoryMember, f: Facet) => (f === "tags" ? m.tags : [m[f]]);
const NO_VIEWS: DirectorySavedView[] = [];
const countMembers = (n: number) => `${n} ${n === 1 ? "member" : "members"}`;
const countDays = (n: number) => `${n} ${Math.abs(n) === 1 ? "day" : "days"}`;
const inDays = (n: number) => (n === 0 ? "today" : n < 0 ? `${countDays(-n)} ago` : `in ${countDays(n)}`);

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

/**
 * Every member company in one table. Narrow it with facets that count
 * what each choice would leave, save the result as a view, group, sort,
 * pick columns and density, and reassign or tag in bulk with undo.
 * Clicking a row opens a peek with the key facts and tags to edit.
 */
export function MemberDirectory({
  currency,
  members: start,
  staff,
  you,
  today,
  savedViews = NO_VIEWS,
  initialViewId,
  onViewChange,
  onOwnerChange,
  onTagsChange,
  onSaveView,
  onRemoveView,
  onOpen,
  initialPeekSize,
  onPeekSizeChange,
  className,
}: MemberDirectoryProps) {
  const reduce = useReducedMotion();
  const [list, setList] = React.useState(start);
  const builtIn = React.useMemo<View[]>(
    () => [
      { filters: EMPTY, id: "all", name: "All members" },
      { filters: { ...EMPTY, owner: [you] }, id: "mine", name: "My members" },
      { filters: EMPTY, id: "soon", name: "Renewing in 30 days", soon: true },
      { filters: { ...EMPTY, status: ["Ending"] }, id: "ending", name: "Ending" },
    ],
    [you],
  );
  const [saved, setSaved] = React.useState<View[]>(() => savedViews.map((v) => ({ ...v, custom: true })));
  const views = [...builtIn, ...saved];
  const [viewId, setViewId] = React.useState(() => (views.some((v) => v.id === initialViewId) ? (initialViewId as string) : "all"));
  const view = views.find((v) => v.id === viewId) ?? builtIn[0];
  const [filters, setFilters] = React.useState<Filters>(() => view.filters);
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<Sort>({ by: "name", dir: 1 });
  const [group, setGroup] = React.useState<"none" | "location" | "plan" | "owner">("none");
  const [folded, setFolded] = React.useState<string[]>([]);
  const [columns, setColumns] = React.useState<Column[]>(["location", "plan", "seats", "mrr", "renews", "owner", "status"]);
  const [dense, setDense] = React.useState(false);
  const [rail, setRail] = React.useState(true);
  const [chosen, setChosen] = React.useState<Set<string>>(new Set());
  const [peek, setPeek] = React.useState<string | null>(null);
  const [naming, setNaming] = React.useState(false);
  const [viewName, setViewName] = React.useState("");
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: DirectoryMember[] } | null>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const counter = React.useRef(1);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const money = (n: number) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: 0, style: "currency" }).format(n);
  const daysTo = (d: string) => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
  const say = (text: string, undo?: DirectoryMember[]) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));

  const q = query.trim().toLowerCase();
  const passes = (m: DirectoryMember, skip?: Facet) =>
    FACETS.every((f) => f.id === skip || !filters[f.id].length || valuesOf(m, f.id).some((v) => filters[f.id].includes(v))) &&
    (!view.soon || (daysTo(m.renews) >= 0 && daysTo(m.renews) <= 30)) &&
    (!q || `${m.name} ${m.tags.join(" ")} ${m.owner}`.toLowerCase().includes(q));
  const shown = list
    .filter((m) => passes(m))
    .toSorted((a, b) => {
      const k = sort.by;
      const av = k === "name" ? a.name : k === "seats" ? a.seats[0] / a.seats[1] : k === "renews" ? a.renews : a.mrr;
      const bv = k === "name" ? b.name : k === "seats" ? b.seats[0] / b.seats[1] : k === "renews" ? b.renews : b.mrr;
      return (av < bv ? -1 : av > bv ? 1 : 0) * sort.dir;
    });

  const options = (f: Facet) => {
    const all = [...new Set(list.flatMap((m) => valuesOf(m, f)))].toSorted();
    const base = list.filter((m) => passes(m, f));
    return all
      .map((v) => ({
        count: base.filter((m) => valuesOf(m, f).includes(v)).length,
        icon: f === "owner" ? <GradientAvatar name={v} size="xs" /> : undefined,
        label: f === "owner" && v === you ? `${v} (you)` : v,
        text: v,
        value: v,
      }))
      .toSorted((a, b) => (f === "tags" ? b.count - a.count : 0));
  };

  const openView = (id: string) => {
    setViewId(id);
    if (id !== viewId) onViewChange?.(id);
  };
  const pickView = (v: View) => {
    openView(v.id);
    setFilters(v.filters);
    setChosen(new Set());
  };
  const dirty = !same(filters, view.filters);
  const anyFilter = FACETS.some((f) => filters[f.id].length > 0);

  const groups: { key: string; rows: DirectoryMember[] }[] =
    group === "none" ? [{ key: "", rows: shown }] : [...new Set(shown.map((m) => m[group]))].toSorted().map((k) => ({ key: k, rows: shown.filter((m) => m[group] === k) }));

  /** Tells the host what changed between two versions of the list. */
  const report = (from: DirectoryMember[], to: DirectoryMember[]) => {
    const old = new Map(from.map((m) => [m.id, m]));
    const owners = new Map<string, string[]>();
    const tags: { id: string; tags: string[] }[] = [];
    for (const m of to) {
      const was = old.get(m.id);
      if (!was) continue;
      if (was.owner !== m.owner) owners.set(m.owner, [...(owners.get(m.owner) ?? []), m.id]);
      if (JSON.stringify(was.tags) !== JSON.stringify(m.tags)) tags.push({ id: m.id, tags: m.tags });
    }
    for (const [owner, ids] of owners) emit(onOwnerChange, ids, owner);
    if (tags.length) emit(onTagsChange, tags);
  };
  const commit = (next: DirectoryMember[]) => {
    report(list, next);
    setList(next);
  };
  const bulk = (fn: (m: DirectoryMember) => DirectoryMember, text: string, ids = chosen) => {
    const before = list;
    commit(list.map((m) => (ids.has(m.id) ? fn(m) : m)));
    say(text, before);
  };
  const toggle = (id: string, on: boolean) =>
    setChosen((s) => {
      const next = new Set(s);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  const sortBy = (by: Sort["by"]) => setSort((s) => (s.by === by ? { by, dir: s.dir === 1 ? -1 : 1 } : { by, dir: by === "name" || by === "renews" ? 1 : -1 }));
  const exportCsv = (rows: DirectoryMember[]) => {
    const lines = rows.map((m) => [`"${m.name}"`, m.location, m.plan, m.status, m.owner, `${m.seats[0]}/${m.seats[1]}`, m.mrr, m.renews, `"${m.tags.join("; ")}"`].join(","));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([["Member,Location,Plan,Status,Owner,Seats,Monthly,Renews,Tags", ...lines].join("\n")], { type: "text/csv" }));
    a.download = "members.csv";
    a.click();
    URL.revokeObjectURL(a.href);
    say(`Exported ${countMembers(rows.length)}`);
  };

  const peeked = list.find((m) => m.id === peek);
  /** Closes the peek and gives the keys back to the directory. */
  const closePeek = () => {
    setPeek(null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea");
    if (e.key === "Escape") {
      if (typing) return (e.target as HTMLElement).blur();
      if (peek) return closePeek();
      if (chosen.size) return setChosen(new Set());
    }
    if (typing || e.metaKey || e.ctrlKey) return;
    if (e.key === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if (peek && (e.key === "j" || e.key === "k")) {
      const i = shown.findIndex((m) => m.id === peek);
      const next = shown[e.key === "j" ? Math.min(shown.length - 1, i + 1) : Math.max(0, i - 1)];
      if (next) setPeek(next.id);
    } else if (e.key === "f") {
      setRail((r) => !r);
    }
  };

  const pad = dense ? "py-1.5" : "py-2.5";
  const allTags = [...new Set(list.flatMap((m) => m.tags))].toSorted();

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      {/* Facets */}
      <AnimatePresence initial={false}>
        {rail && (
          <motion.aside
            animate={{ opacity: 1, width: 232 }}
            aria-label="Filters"
            className="hidden shrink-0 overflow-hidden border-r md:block"
            exit={{ opacity: 0, width: 0 }}
            initial={reduce ? false : { opacity: 0, width: 0 }}
            transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
          >
            <div className="flex h-full w-[232px] flex-col gap-3 overflow-y-auto p-4">
              <div className="flex h-7 items-center justify-between">
                <span className="font-semibold text-sm">Filters</span>
                {anyFilter && (
                  <button className="focus-ring rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setFilters(EMPTY)} type="button">
                    Clear all
                  </button>
                )}
              </div>
              {FACETS.map((f) => (
                <FacetList key={f.id} label={f.label} limit={f.id === "tags" ? 6 : 5} onValueChange={(v) => setFilters((all) => ({ ...all, [f.id]: v }))} options={options(f.id)} value={filters[f.id]} />
              ))}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <section className="flex min-h-0 min-w-0 flex-1 flex-col">
        {/* Views */}
        <div className="scrollbar-none flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-4 pt-3">
          {views.map((v) => (
            <div className="group relative" key={v.id}>
              <button
                aria-pressed={v.id === viewId}
                className={cn("focus-ring relative rounded-t-md px-3 pt-1 pb-2.5 text-sm whitespace-nowrap transition-colors", v.id === viewId ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                onClick={() => pickView(v)}
                type="button"
              >
                {v.custom && <BookmarkIcon className="mr-1 inline size-3 -translate-y-px" />}
                {v.name}
                {v.id === viewId && <motion.span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-foreground" layoutId="directory-view" transition={reduce ? { duration: 0 } : spring.snappy} />}
              </button>
              {v.custom && (
                <button
                  aria-label={`Remove ${v.name}`}
                  className="focus-ring absolute top-0 -right-1 rounded-full bg-background p-0.5 text-muted-foreground opacity-0 hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                  onClick={() => {
                    setSaved((all) => all.filter((x) => x.id !== v.id));
                    emit(onRemoveView, v.id);
                    if (viewId === v.id) pickView(builtIn[0]);
                  }}
                  type="button"
                >
                  <XIcon className="size-2.5" variant="stroke" />
                </button>
              )}
            </div>
          ))}
          <div className="ml-1 pb-1.5">
            <AnimatePresence initial={false} mode="popLayout">
              {naming ? (
                <motion.form
                  animate={{ opacity: 1, width: "auto" }}
                  className="flex items-center gap-1"
                  exit={{ opacity: 0 }}
                  initial={reduce ? false : { opacity: 0, width: 0 }}
                  key="naming"
                  onSubmit={(e) => {
                    e.preventDefault();
                    while (views.some((x) => x.id === `v${counter.current}`)) counter.current++;
                    const id = `v${counter.current++}`;
                    const made: DirectorySavedView = { filters, id, name: viewName.trim() || `View ${counter.current - 1}`, ...(view.soon && { soon: true }) };
                    setSaved((all) => [...all, { ...made, custom: true }]);
                    emit(onSaveView, made);
                    openView(id);
                    setNaming(false);
                    setViewName("");
                  }}
                >
                  <Input aria-label="View name" className="w-36" onBlur={() => !viewName && setNaming(false)} onChange={(e) => setViewName(e.target.value)} placeholder="Name this view" ref={focusOnMount} size="sm" value={viewName} />
                  <Button size="xs" type="submit">
                    Save
                  </Button>
                </motion.form>
              ) : (
                dirty && (
                  <motion.span animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} initial={reduce ? false : { opacity: 0, scale: 0.95 }} key="save">
                    <Button onClick={() => setNaming(true)} size="xs" variant="ghost">
                      <BookmarkIcon className="size-3" /> Save view
                    </Button>
                  </motion.span>
                )
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Tools */}
        <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2">
          <Button aria-pressed={rail} className="hidden md:inline-flex" onClick={() => setRail((r) => !r)} size="sm" variant={rail ? "secondary" : "ghost"}>
            <ListFilterIcon className="size-3.5" /> Filters
            {anyFilter && <span className="rounded-full bg-primary px-1.5 text-2xs text-primary-foreground tabular-nums">{FACETS.reduce((n, f) => n + filters[f.id].length, 0)}</span>}
          </Button>
          <div className="relative max-sm:w-full">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search members" className="w-48 pl-7 max-sm:w-full" onChange={(e) => setQuery(e.target.value)} placeholder="Search" ref={search} size="sm" value={query} />
            {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <Menu>
              <MenuTrigger render={<Button size="sm" variant={group === "none" ? "ghost" : "secondary"} />}>
                <LayersIcon className="size-3.5" /> {group === "none" ? "Group" : `By ${group}`}
              </MenuTrigger>
              <MenuContent align="end">
                <MenuRadioGroup onValueChange={(v) => setGroup(v as typeof group)} value={group}>
                  <MenuRadioItem value="none">No grouping</MenuRadioItem>
                  <MenuRadioItem value="location">Location</MenuRadioItem>
                  <MenuRadioItem value="plan">Plan</MenuRadioItem>
                  <MenuRadioItem value="owner">Owner</MenuRadioItem>
                </MenuRadioGroup>
              </MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger render={<Button size="sm" variant="ghost" />}>Columns</MenuTrigger>
              <MenuContent align="end">
                {COLUMNS.map((c) => (
                  <MenuCheckboxItem checked={columns.includes(c.id)} key={c.id} onCheckedChange={(on) => setColumns((all) => (on ? COLUMNS.map((x) => x.id).filter((x) => x === c.id || all.includes(x)) : all.filter((x) => x !== c.id)))} value={c.id}>
                    {c.label}
                  </MenuCheckboxItem>
                ))}
              </MenuContent>
            </Menu>
            <SegmentedControl aria-label="Density" onValueChange={(v) => v && setDense(v === "dense")} value={dense ? "dense" : "roomy"}>
              <SegmentedControlItem size="sm" value="roomy">
                Roomy
              </SegmentedControlItem>
              <SegmentedControlItem size="sm" value="dense">
                Dense
              </SegmentedControlItem>
            </SegmentedControl>
            <Button aria-label="Export" onClick={() => exportCsv(shown)} size="icon-sm" variant="ghost">
              <DownloadIcon className="size-3.5" />
            </Button>
          </div>
        </div>

        {/* Table */}
        <ContentSwap className="min-h-0 flex-1 overflow-auto" id={viewId}>
          <table className="w-full text-sm">
            <thead className="sticky top-0 z-10 bg-background/95 text-left text-muted-foreground text-xs backdrop-blur">
              <tr className="border-b">
                <th className="w-10 py-2 pl-4 font-normal">
                  <Checkbox aria-label="Choose all shown" checked={shown.length > 0 && shown.every((m) => chosen.has(m.id))} onCheckedChange={(on) => setChosen(on === true ? new Set(shown.map((m) => m.id)) : new Set())} />
                </th>
                <Th active={sort.by === "name"} dir={sort.dir} onSort={() => sortBy("name")}>
                  Member
                </Th>
                {columns.map((c) =>
                  c === "mrr" || c === "seats" || c === "renews" ? (
                    <Th active={sort.by === c} align={c === "mrr" ? "right" : undefined} dir={sort.dir} key={c} onSort={() => sortBy(c)} tight>
                      {COLUMNS.find((x) => x.id === c)?.label}
                    </Th>
                  ) : (
                    <th className="w-px whitespace-nowrap py-2 pr-5 font-normal" key={c}>
                      {COLUMNS.find((x) => x.id === c)?.label}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            {groups.map((g) => {
              const closed = folded.includes(g.key);
              return (
                <tbody key={g.key || "all"}>
                  {g.key && (
                    <tr className="border-b bg-muted/40">
                      <td className="py-1.5 pl-4" colSpan={columns.length + 2}>
                        <button
                          aria-expanded={!closed}
                          className="focus-ring flex items-center gap-2 rounded font-medium text-xs"
                          onClick={() => setFolded((all) => (closed ? all.filter((k) => k !== g.key) : [...all, g.key]))}
                          type="button"
                        >
                          <ArrowRightIcon className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-fast)", !closed && "rotate-90")} />
                          {group === "owner" && <GradientAvatar name={g.key} size="xs" />}
                          {g.key}
                          <span className="font-normal text-muted-foreground">
                            {g.rows.length} · {money(g.rows.reduce((n, m) => n + m.mrr, 0))}
                          </span>
                        </button>
                      </td>
                    </tr>
                  )}
                  {!closed &&
                    g.rows.map((m) => {
                      const d = daysTo(m.renews);
                      return (
                        <motion.tr
                          animate={{ opacity: 1 }}
                          className={cn("group cursor-pointer border-b transition-colors duration-(--duration-fast)", peek === m.id ? "bg-accent" : chosen.has(m.id) ? "bg-primary/5" : "hover:bg-accent/50")}
                          initial={false}
                          key={m.id}
                          layout={reduce ? false : "position"}
                          onClick={() => setPeek(m.id)}
                          transition={{ duration: duration.base, ease: ease.out }}
                        >
                          <td className={cn("pl-4", pad)}>
                            {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
                            <span onClick={(e) => e.stopPropagation()}>
                              <Checkbox aria-label={`Choose ${m.name}`} checked={chosen.has(m.id)} onCheckedChange={(on) => toggle(m.id, on === true)} />
                            </span>
                          </td>
                          <td className={cn("min-w-40 max-w-0 pr-5", pad)}>
                            <span className="flex items-center gap-2">
                              {!dense && <span className="grid size-7 shrink-0 place-items-center rounded-md bg-muted font-medium text-xs">{m.name[0]}</span>}
                              <span className="truncate font-medium">
                                <Highlight query={q} text={m.name} />
                              </span>
                            </span>
                          </td>
                          {columns.map((c) => (
                            <td className={cn("whitespace-nowrap pr-5", pad, c === "mrr" && "text-right tabular-nums")} key={c}>
                              {c === "location" && <span className="text-muted-foreground">{m.location}</span>}
                              {c === "plan" && m.plan}
                              {c === "seats" && <Seats seats={m.seats} />}
                              {c === "mrr" && (m.mrr ? money(m.mrr) : <span className="text-muted-foreground">Trial</span>)}
                              {c === "renews" && <span className={cn("tabular-nums", d <= 10 ? "text-destructive" : d <= 30 ? "text-warning-foreground" : "text-muted-foreground")}>{d <= 60 ? inDays(d) : new Date(`${m.renews}T12:00:00Z`).toLocaleDateString("en-GB", { month: "short", timeZone: "UTC", year: "numeric" })}</span>}
                              {c === "owner" && (
                                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
                                <span onClick={(e) => e.stopPropagation()}>
                                  <Menu>
                                    <MenuTrigger render={<button aria-label={`Owner of ${m.name}: ${m.owner}`} className="focus-ring flex items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-accent" type="button" />}>
                                      <GradientAvatar name={m.owner} size="xs" />
                                      <span className="text-muted-foreground">{m.owner.split(" ")[0]}</span>
                                    </MenuTrigger>
                                    <MenuContent>
                                      <MenuRadioGroup onValueChange={(v) => bulk((x) => ({ ...x, owner: String(v) }), `${m.name} moved to ${String(v).split(" ")[0]}`, new Set([m.id]))} value={m.owner}>
                                        {staff.map((s) => (
                                          <MenuRadioItem key={s} value={s}>
                                            {s}
                                          </MenuRadioItem>
                                        ))}
                                      </MenuRadioGroup>
                                    </MenuContent>
                                  </Menu>
                                </span>
                              )}
                              {c === "status" && <StatusPill tone={TONE[m.status]}>{m.status}</StatusPill>}
                              {c === "tags" && <span className="text-muted-foreground text-xs">{m.tags.join(", ")}</span>}
                            </td>
                          ))}
                        </motion.tr>
                      );
                    })}
                </tbody>
              );
            })}
          </table>
          {shown.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-muted-foreground text-sm">
              No members match.
              <Button
                onClick={() => {
                  setFilters(EMPTY);
                  setQuery("");
                  pickView(builtIn[0]);
                }}
                size="sm"
                variant="outline"
              >
                Show everyone
              </Button>
            </div>
          )}
        </ContentSwap>
        <footer className="flex items-center gap-2 border-t px-4 py-2 text-muted-foreground text-xs">
          <span className="tabular-nums">
            {shown.length} of {countMembers(list.length)} · {money(shown.reduce((n, m) => n + m.mrr, 0))} a month
          </span>
          <span className="ml-auto hidden items-center gap-1 sm:flex">
            <Kbd>F</Kbd> filters <Kbd>/</Kbd> search
          </span>
        </footer>
      </section>

      {/* Peek */}
      <PeekPanel aria-label={peeked ? `${peeked.name} at a glance` : undefined} focusOnOpen defaultSize={initialPeekSize} draggable onClose={closePeek} onSizeChange={onPeekSizeChange} open={!!peeked}>
        {peeked && (
          <PeekPanelBody className="p-4">
            <ContentSwap className="flex min-h-full flex-col gap-4" id={peeked.id}>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-muted font-semibold">{peeked.name[0]}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{peeked.name}</p>
                  <p className="text-muted-foreground text-xs">
                    {peeked.plan} · {peeked.location}
                  </p>
                </div>
                <PeekPanelExpand />
                <Button aria-label="Close" onClick={closePeek} size="icon-xs" variant="ghost">
                  <XIcon className="size-3.5" variant="stroke" />
                </Button>
              </div>
              <dl className="grid grid-cols-2 gap-3 text-sm @xl:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground text-xs">Monthly</dt>
                  <dd className="font-semibold text-lg tabular-nums">{money(peeked.mrr)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Renews</dt>
                  <dd className="font-semibold text-lg tabular-nums">{daysTo(peeked.renews) <= 60 ? countDays(daysTo(peeked.renews)) : peeked.renews.slice(0, 7)}</dd>
                </div>
                <div className="col-span-2 flex flex-col gap-1.5">
                  <dt className="text-muted-foreground text-xs">Seats</dt>
                  <dd>
                    <Seats big seats={peeked.seats} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Owner</dt>
                  <dd className="flex items-center gap-1.5">
                    <GradientAvatar name={peeked.owner} size="xs" /> {peeked.owner}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Member since</dt>
                  <dd>{new Date(`${peeked.since}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", timeZone: "UTC", year: "numeric" })}</dd>
                </div>
              </dl>
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Tags</span>
                <TagInput onValueChange={(tags) => commit(list.map((x) => (x.id === peeked.id ? { ...x, tags } : x)))} placeholder="Add a tag" value={peeked.tags} />
              </div>
              <div className="mt-auto flex items-center gap-2">
                <Button className="flex-1 @xl:flex-none" onClick={() => onOpen?.(peeked.id)} size="sm" variant="outline">
                  <PanelRightIcon className="size-3.5" /> Open profile
                </Button>
                <span className="flex items-center gap-1 text-muted-foreground text-xs @xl:ml-auto">
                  <Kbd>J</Kbd>
                  <Kbd>K</Kbd>
                  <Kbd>E</Kbd>
                </span>
              </div>
            </ContentSwap>
          </PeekPanelBody>
        )}
      </PeekPanel>

      <SelectionBar className="absolute inset-x-0 bottom-3 mx-auto w-[min(40rem,calc(100%-2rem))]" count={chosen.size} noun="member" onClear={() => setChosen(new Set())} summary={`${money(list.filter((m) => chosen.has(m.id)).reduce((n, m) => n + m.mrr, 0))} a month`}>
        <Menu>
          <MenuTrigger render={<Button size="sm" variant="secondary" />}>
            <UserIcon className="size-3.5" /> Owner
          </MenuTrigger>
          <MenuContent>
            {staff.map((s) => (
              <MenuItem key={s} onSelect={() => bulk((m) => ({ ...m, owner: s }), `${countMembers(chosen.size)} moved to ${s.split(" ")[0]}`)}>
                <GradientAvatar name={s} size="xs" /> {s}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger render={<Button size="sm" variant="secondary" />}>
            <TagIcon className="size-3.5" /> Tag
          </MenuTrigger>
          <MenuContent>
            <MenuGroup>
              <MenuGroupLabel>Add to {chosen.size}</MenuGroupLabel>
              {allTags.map((t) => (
                <MenuItem key={t} onSelect={() => bulk((m) => (m.tags.includes(t) ? m : { ...m, tags: [...m.tags, t] }), `Tagged ${countMembers(chosen.size)} as ${t}`)}>
                  {t}
                </MenuItem>
              ))}
            </MenuGroup>
          </MenuContent>
        </Menu>
        <Button onClick={() => exportCsv(list.filter((m) => chosen.has(m.id)))} size="sm" variant="secondary">
          <DownloadIcon className="size-3.5" /> Export
        </Button>
      </SelectionBar>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className={cn("absolute top-2 z-40 flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md transition-[right] duration-(--duration-slow) ease-out", peek ? "right-[21.5rem] max-sm:top-auto max-sm:right-auto max-sm:bottom-16 max-sm:left-1/2 max-sm:-translate-x-1/2" : "right-3")} 
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: -6 }}
            initial={reduce ? false : { opacity: 0, y: -6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            {toast.undo && (
              <button
                className="focus-ring rounded font-medium text-primary hover:underline"
                onClick={() => {
                  if (toast.undo) commit(toast.undo);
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

function Th({ children, active, dir, onSort, align, tight }: { children: React.ReactNode; active: boolean; dir: 1 | -1; onSort: () => void; align?: "right"; tight?: boolean }) {
  const Arrow = dir === 1 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <th aria-sort={active ? (dir === 1 ? "ascending" : "descending") : "none"} className={cn("py-2 pr-5 font-normal", tight && "w-px whitespace-nowrap", align === "right" && "text-right")}>
      <button className={cn("focus-ring inline-flex items-center gap-1 rounded hover:text-foreground", active && "text-foreground")} onClick={onSort} type="button">
        {children}
        <Arrow className={cn("size-3 transition-opacity", active ? "opacity-100" : "opacity-0")} />
      </button>
    </th>
  );
}

function Seats({ seats: [used, paid], big }: { seats: [number, number]; big?: boolean }) {
  const full = used >= paid;
  return (
    <span className={cn("flex items-center gap-2", big ? "w-full" : "w-24")}>
      <span className={cn("relative flex-1 overflow-hidden rounded-full bg-muted", big ? "h-2" : "h-1.5")}>
        <span className={cn("absolute inset-y-0 left-0 rounded-full", full ? "bg-warning" : "bg-foreground/60")} style={{ width: `${(used / paid) * 100}%` }} />
      </span>
      <span className="text-muted-foreground text-xs tabular-nums">
        {used}/{paid}
      </span>
    </span>
  );
}


function focusOnMount(el: HTMLInputElement | null) {
  el?.focus();
}
