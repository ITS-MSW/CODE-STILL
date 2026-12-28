"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  Building2Icon,
  CalendarIcon,
  LayoutGridIcon,
  LinkIcon,
  ListIcon,
  LockIcon,
  PinIcon,
  ScrollTextIcon,
  SearchIcon,
  SmartphoneIcon,
  TelescopeIcon,
  UserIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { daysBetween, formatDate } from "@ui-sdk/react/date";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type NoteKind = "meeting" | "call" | "discovery" | "internal";
export type NoteRecordKind = "client" | "lead" | "contract" | "booking";

/** The client, lead, contract or booking a note is about. */
export interface NoteRecord {
  kind: NoteRecordKind;
  id: string;
  name: string;
}

export interface HubNote {
  id: string;
  title: string;
  /** Plain text. Lines that start with "- " are bullets; "@Name" mentions a record or a person. */
  body: string;
  kind: NoteKind;
  /** Staff name. */
  author: string;
  record?: NoteRecord | null;
  pinned?: boolean;
  /** Last change, ISO date and time like 2026-12-28T09:40. */
  updated: string;
}

export type NotesHubView = "table" | "cards";
export type NotesHubTab = "all" | "mine" | "pinned";
export interface NotesHubFilters {
  kinds: NoteKind[];
  /** Staff names. */
  authors: string[];
  /** Record ids. */
  records: string[];
}
/** The fields that changed on a note, with their new values. */
export type NotePatch = Partial<Omit<HubNote, "id">>;

export interface NotesHubProps {
  notes: HubNote[];
  /** Who is signed in, for Mine and new notes. */
  you: string;
  /** Now, ISO date and time like 2026-12-28T10:30: the base for "2 h ago". */
  now: string;
  /** Records a note can be linked to or mention. */
  records?: NoteRecord[];
  initialView?: NotesHubView;
  initialTab?: NotesHubTab;
  initialFilters?: Partial<NotesHubFilters>;
  onViewChange?: (view: NotesHubView) => void;
  onTabChange?: (tab: NotesHubTab) => void;
  /** Kind, author or record filters changed. */
  onFiltersChange?: (filters: NotesHubFilters) => void;
  /** A note changed: pinned, or (in the editor) its title, body, kind or record. */
  onUpdate?: (id: string, patch: NotePatch) => void | Promise<void>;
  /** A record chip was pressed. */
  onOpenRecord?: (record: NoteRecord) => void;
  className?: string;
}

export const NOTE_KINDS: { id: NoteKind; label: string; icon: typeof UserIcon; tone: StatusTone }[] = [
  { icon: UsersIcon, id: "meeting", label: "Meeting notes", tone: "violet" },
  { icon: SmartphoneIcon, id: "call", label: "Call", tone: "blue" },
  { icon: TelescopeIcon, id: "discovery", label: "Discovery", tone: "teal" },
  { icon: LockIcon, id: "internal", label: "Internal", tone: "gray" },
];
export const NOTE_RECORD_ICON: Record<NoteRecordKind, typeof UserIcon> = { booking: CalendarIcon, client: Building2Icon, contract: ScrollTextIcon, lead: UserIcon };
const TABS: { id: NotesHubTab; label: string }[] = [
  { id: "all", label: "All notes" },
  { id: "mine", label: "Mine" },
  { id: "pinned", label: "Pinned" },
];
const NO_FILTERS: NotesHubFilters = { authors: [], kinds: [], records: [] };

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

const isTyping = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || !!el.closest("input, textarea, [role=combobox]"));

/** "10:05" today, "Yesterday", "Mon" this week, "12 Dec" before. */
export function noteTime(at: string, now: string) {
  const d = daysBetween(at.slice(0, 10), now.slice(0, 10));
  if (d <= 0) {
    const mins = Math.round((Date.parse(`${now.slice(0, 16)}:00Z`) - Date.parse(`${at.slice(0, 16)}:00Z`)) / 60_000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min ago`;
    return at.slice(11, 16);
  }
  if (d === 1) return "Yesterday";
  if (d < 7) return formatDate(at.slice(0, 10), "en-GB", { weekday: "short" });
  return formatDate(at.slice(0, 10), "en-GB", { day: "numeric", month: "short", ...(at.slice(0, 4) !== now.slice(0, 4) && { year: "numeric" }) });
}

/** The words around the first match in the body, so a hit deep in a note still shows. */
const snippet = (body: string, q: string) => {
  const flat = body.replace(/\s*\n\s*(- )?/g, " · ").replace(/^- /, "");
  const i = q ? flat.toLowerCase().indexOf(q) : -1;
  if (i < 0) return null;
  const from = Math.max(0, flat.lastIndexOf(" ", Math.max(0, i - 40)));
  return `${from > 0 ? "…" : ""}${flat.slice(from, i + q.length + 80).trim()}`;
};

/**
 * Notes the team keeps about clients and leads: meeting notes, calls,
 * discovery and internal notes, as a table or as cards. Filter by kind,
 * by who wrote them and by record; search finds words in the body too
 * and shows them in context. Pinned notes stay on top. J and K move,
 * P pins, V switches the view, / searches.
 */
export function NotesHub({
  notes: start,
  you,
  now,
  initialView = "table",
  initialTab = "all",
  initialFilters,
  onViewChange,
  onTabChange,
  onFiltersChange,
  onUpdate,
  onOpenRecord,
  className,
}: NotesHubProps) {
  const reduce = useReducedMotion();
  const [notes, setNotes] = React.useState(start);
  const [view, setView] = React.useState(initialView);
  const [tab, setTab] = React.useState(initialTab);
  const [filters, setFilters] = React.useState<NotesHubFilters>(() => ({ ...NO_FILTERS, ...initialFilters }));
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<{ by: "updated" | "title"; dir: 1 | -1 }>({ by: "updated", dir: -1 });
  const [cursor, setCursor] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (!cursor) return;
    root.current?.querySelector(`[data-note="${CSS.escape(cursor)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const patch = (id: string, change: NotePatch) => {
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...change } : n)));
    emit(onUpdate, id, change);
  };
  const pin = (n: HubNote) => patch(n.id, { pinned: !n.pinned });

  const filter = (next: NotesHubFilters) => {
    setFilters(next);
    onFiltersChange?.(next);
  };
  const pickView = (next: NotesHubView) => {
    if (next === view) return;
    setView(next);
    onViewChange?.(next);
  };
  const pickTab = (next: NotesHubTab) => {
    if (next === tab) return;
    setTab(next);
    onTabChange?.(next);
  };

  const q = query.trim().toLowerCase();
  const inTab = (n: HubNote, t: NotesHubTab) => t === "all" || (t === "mine" ? n.author === you : !!n.pinned);
  const passes = (n: HubNote, skip?: keyof NotesHubFilters) =>
    inTab(n, tab) &&
    (skip === "kinds" || !filters.kinds.length || filters.kinds.includes(n.kind)) &&
    (skip === "authors" || !filters.authors.length || filters.authors.includes(n.author)) &&
    (skip === "records" || !filters.records.length || filters.records.includes(n.record?.id ?? "")) &&
    (!q || `${n.title} ${n.body} ${n.record?.name ?? ""}`.toLowerCase().includes(q));
  const shown = notes
    .filter((n) => passes(n))
    .toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || (sort.by === "title" ? a.title.localeCompare(b.title) : a.updated < b.updated ? -1 : a.updated > b.updated ? 1 : 0) * sort.dir);
  const pinnedCount = shown.filter((n) => n.pinned).length;

  const authors = [...new Set(notes.map((n) => n.author))].toSorted((a, b) => (a === you ? -1 : b === you ? 1 : a.localeCompare(b)));
  const linked = [...new Map(notes.filter((n) => n.record).map((n) => [n.record?.id ?? "", n.record as NoteRecord])).values()].toSorted((a, b) => a.name.localeCompare(b.name));
  const anyFilter = filters.kinds.length + filters.authors.length + filters.records.length > 0;
  const cursorNote = notes.find((n) => n.id === cursor);

  const onKey = (e: React.KeyboardEvent) => {
    if (!(e.target instanceof Node) || !root.current?.contains(e.target)) return;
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
      if (!shown.length) return;
      const i = cursor ? shown.findIndex((n) => n.id === cursor) : -1;
      const down = k === "j" || k === "ArrowDown";
      setCursor(shown[i < 0 ? 0 : down ? Math.min(shown.length - 1, i + 1) : Math.max(0, i - 1)]?.id ?? null);
    } else if (k === "p" && cursorNote) {
      pin(cursorNote);
    } else if (k === "v") {
      pickView(view === "table" ? "cards" : "table");
    }
  };

  const sortBy = (by: "updated" | "title") => setSort((s) => (s.by === by ? { by, dir: s.dir === 1 ? -1 : 1 } : { by, dir: by === "title" ? 1 : -1 }));
  const recordChip = (n: HubNote) => {
    if (!n.record) return <span className="text-muted-foreground">—</span>;
    const r = n.record;
    return (
      <button
        className="focus-ring flex min-w-0 items-center gap-1.5 rounded hover:text-foreground"
        onClick={(e) => {
          e.stopPropagation();
          onOpenRecord?.(r);
        }}
        title={r.name}
        type="button"
      >
        <GradientAvatar name={r.name} shape="square" size="xs" />
        <span className="truncate">
          <Highlight q={q} text={r.name} />
        </span>
      </button>
    );
  };
  const pinButton = (n: HubNote, always?: boolean) => (
    <Button
      aria-label={n.pinned ? `Unpin ${n.title}` : `Pin ${n.title}`}
      aria-pressed={!!n.pinned}
      className={cn(
        "transition-opacity duration-(--duration-fast)",
        n.pinned ? "text-primary" : "text-muted-foreground",
        !n.pinned && !always && "opacity-0 group-hover/note:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100",
      )}
      onClick={(e) => {
        e.stopPropagation();
        pin(n);
      }}
      size="icon-xs"
      variant="ghost"
    >
      <PinIcon />
    </Button>
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      {/* Tabs */}
      <div className="scrollbar-none flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-4 pt-3">
        {TABS.map((t) => {
          const count = notes.filter((n) => inTab(n, t.id)).length;
          return (
            <button
              aria-pressed={t.id === tab}
              className={cn("focus-ring relative rounded-t-md px-3 pt-1 pb-2.5 text-sm whitespace-nowrap transition-colors", t.id === tab ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
              key={t.id}
              onClick={() => pickTab(t.id)}
              type="button"
            >
              {t.label}
              <span className="ml-1.5 text-muted-foreground text-xs tabular-nums">{count}</span>
              {t.id === tab && <motion.span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-foreground" layoutId="notes-tab" transition={reduce ? { duration: 0 } : spring.snappy} />}
            </button>
          );
        })}
      </div>

      {/* Tools */}
      <div className="flex flex-wrap items-center gap-1.5 border-b px-4 py-2">
        <div className="relative max-sm:w-full">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input aria-label="Search notes" className="w-52 pl-7 max-sm:w-full" onChange={(e) => setQuery(e.target.value)} placeholder="Search notes" ref={search} size="sm" value={query} />
          {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
        </div>
        <FilterChips
          aria-label="Kind"
          className="scrollbar-none max-w-full overflow-x-auto overflow-y-hidden"
          multiple
          onValueChange={(kinds) => filter({ ...filters, kinds })}
          options={NOTE_KINDS.map((k) => ({ count: notes.filter((n) => n.kind === k.id && passes(n, "kinds")).length, label: k.label, value: k.id }))}
          value={filters.kinds}
        />
        <div className="ml-auto flex items-center gap-1.5">
          <FacetMenu
            icon={<UserIcon className="size-3.5" />}
            label="Written by"
            onChange={(authorsPicked) => filter({ ...filters, authors: authorsPicked })}
            options={authors.map((a) => ({ count: notes.filter((n) => n.author === a && passes(n, "authors")).length, label: a === you ? `${a} (you)` : a, lead: <GradientAvatar name={a} size="xs" />, value: a }))}
            value={filters.authors}
          />
          <FacetMenu
            icon={<LinkIcon className="size-3.5" />}
            label="Linked to"
            onChange={(ids) => filter({ ...filters, records: ids })}
            options={linked.map((r) => ({ count: notes.filter((n) => n.record?.id === r.id && passes(n, "records")).length, label: r.name, lead: <GradientAvatar name={r.name} shape="square" size="xs" />, value: r.id }))}
            value={filters.records}
          />
          <AnimatePresence initial={false}>
            {anyFilter && (
              <motion.span animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} initial={reduce ? false : { opacity: 0, scale: 0.95 }} transition={{ duration: duration.fast, ease: ease.out }}>
                <Button aria-label="Clear filters" className="text-muted-foreground" onClick={() => filter(NO_FILTERS)} size="icon-sm" variant="ghost">
                  <XIcon variant="stroke" />
                </Button>
              </motion.span>
            )}
          </AnimatePresence>
          <SegmentedControl aria-label="View" onValueChange={(v) => v && pickView(v as NotesHubView)} value={view}>
            <SegmentedControlItem aria-label="Table" size="sm" value="table">
              <ListIcon className="size-3.5" />
            </SegmentedControlItem>
            <SegmentedControlItem aria-label="Cards" size="sm" value="cards">
              <LayoutGridIcon className="size-3.5" />
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
      </div>

      {/* Notes */}
      <ContentSwap className="min-h-0 flex-1 overflow-y-auto" id={`${view}-${tab}`}>
        {shown.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-20 text-muted-foreground text-sm">
            {q || anyFilter ? "No notes match." : tab === "pinned" ? "Nothing pinned." : "No notes yet."}
            {(q || anyFilter || tab !== "all") && (
              <Button
                onClick={() => {
                  setQuery("");
                  filter(NO_FILTERS);
                  pickTab("all");
                }}
                size="sm"
                variant="outline"
              >
                Show all notes
              </Button>
            )}
          </div>
        ) : view === "table" ? (
          <table className="w-full table-fixed text-sm">
            <thead className="sticky top-0 z-10 bg-background/95 text-left text-muted-foreground text-xs backdrop-blur">
              <tr className="border-b">
                <SortHead active={sort.by === "title"} className="pl-4" dir={sort.dir} onSort={() => sortBy("title")}>
                  Note
                </SortHead>
                <th className="hidden w-48 py-2 pr-4 font-normal md:table-cell">Linked to</th>
                <th className="hidden w-36 py-2 pr-4 font-normal lg:table-cell">Kind</th>
                <th className="hidden w-36 py-2 pr-4 font-normal sm:table-cell">Written by</th>
                <SortHead active={sort.by === "updated"} align="right" className="w-28 pr-4" dir={sort.dir} onSort={() => sortBy("updated")}>
                  Updated
                </SortHead>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence initial={false}>
                {shown.map((n, i) => {
                  const kind = NOTE_KINDS.find((k) => k.id === n.kind);
                  const hit = q && !n.title.toLowerCase().includes(q) ? snippet(n.body, q) : null;
                  const KindIcon = kind?.icon ?? UsersIcon;
                  return (
                    <motion.tr
                      animate={{ opacity: 1 }}
                      className={cn(
                        "group/note cursor-pointer border-b transition-colors duration-(--duration-fast)",
                        cursor === n.id ? "bg-accent" : "hover:bg-accent/50",
                        n.pinned && i === pinnedCount - 1 && pinnedCount < shown.length && "border-b-border-strong",
                      )}
                      data-note={n.id}
                      exit={{ opacity: 0 }}
                      initial={reduce ? false : { opacity: 0 }}
                      key={n.id}
                      layout={reduce ? false : "position"}
                      onClick={() => setCursor(n.id)}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <td className="py-2 pl-4 pr-4">
                        <span className="flex min-w-0 items-center gap-2">
                          <KindIcon className="size-4 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">
                              <Highlight q={q} text={n.title} />
                            </span>
                            {hit && (
                              <span className="block truncate text-muted-foreground text-xs">
                                <Highlight q={q} text={hit} />
                              </span>
                            )}
                          </span>
                          {pinButton(n)}
                        </span>
                      </td>
                      <td className="hidden py-2 pr-4 text-muted-foreground md:table-cell">{recordChip(n)}</td>
                      <td className="hidden py-2 pr-4 lg:table-cell">{kind && <StatusPill tone={kind.tone}>{kind.label}</StatusPill>}</td>
                      <td className="hidden py-2 pr-4 sm:table-cell">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <GradientAvatar name={n.author} size="xs" />
                          <span className="truncate text-muted-foreground">{n.author === you ? "You" : n.author.split(" ")[0]}</span>
                        </span>
                      </td>
                      <td className="py-2 pr-4 text-right text-muted-foreground text-xs tabular-nums whitespace-nowrap">{noteTime(n.updated, now)}</td>
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-3 p-4">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((n) => {
                const kind = NOTE_KINDS.find((k) => k.id === n.kind);
                const KindIcon = kind?.icon ?? UsersIcon;
                const hit = q ? snippet(n.body, q) : null;
                return (
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the screen's keys drive the cursor
                  <motion.article
                    animate={{ opacity: 1, scale: 1 }}
                    className={cn(
                      "group/note flex h-56 cursor-pointer flex-col gap-2 rounded-xl border bg-card p-3.5 shadow-xs transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-border-strong",
                      cursor === n.id && "border-border-strong shadow-sm",
                    )}
                    data-note={n.id}
                    exit={{ opacity: 0, scale: 0.98, transition: { duration: duration.fast } }}
                    initial={reduce ? false : { opacity: 0, scale: 0.98 }}
                    key={n.id}
                    layout={reduce ? false : "position"}
                    onClick={() => setCursor(n.id)}
                    transition={reduce ? { duration: 0 } : spring.snappy}
                  >
                    <header className="flex items-center gap-1.5 text-muted-foreground text-xs">
                      <KindIcon className="size-3.5" />
                      <span className="truncate">{kind?.label}</span>
                      <span className="ml-auto">{pinButton(n, true)}</span>
                    </header>
                    <h3 className="line-clamp-2 text-balance font-semibold text-sm leading-snug">
                      <Highlight q={q} text={n.title} />
                    </h3>
                    <div className="min-h-0 flex-1 overflow-hidden text-muted-foreground text-xs leading-relaxed mask-b-from-70%">
                      {hit ? (
                        <p className="line-clamp-5">
                          <Highlight q={q} text={hit} />
                        </p>
                      ) : (
                        <NoteBody body={n.body} />
                      )}
                    </div>
                    <footer className="flex items-center gap-2 text-xs">
                      <span className="min-w-0 flex-1 text-muted-foreground">{n.record ? recordChip(n) : null}</span>
                      <GradientAvatar name={n.author} size="sm" title={n.author} />
                      <span className="shrink-0 text-muted-foreground tabular-nums">{noteTime(n.updated, now)}</span>
                    </footer>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </ContentSwap>

      <footer className="flex items-center gap-2 border-t px-4 py-2 text-muted-foreground text-xs">
        <span className="tabular-nums">
          {shown.length} of {notes.length} {notes.length === 1 ? "note" : "notes"}
        </span>
        <span className="ml-auto hidden items-center gap-1 sm:flex">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd> move <Kbd>P</Kbd> pin <Kbd>V</Kbd> view
        </span>
      </footer>
    </div>
  );
}

/** A note's body as it reads: paragraphs and bullets. */
export function NoteBody({ body, className }: { body: string; className?: string }) {
  const blocks: { bullets?: string[]; text?: string; key: string }[] = [];
  body.split("\n").forEach((line, i) => {
    const t = line.trim();
    if (!t) return;
    const bullet = t.match(/^[-•*] (.*)$/);
    const last = blocks.at(-1);
    if (bullet) {
      if (last?.bullets) last.bullets.push(bullet[1]);
      else blocks.push({ bullets: [bullet[1]], key: `b${i}` });
    } else blocks.push({ key: `p${i}`, text: t });
  });
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {blocks.map((b) =>
        b.bullets ? (
          <ul className="flex list-disc flex-col gap-0.5 pl-4 marker:text-muted-foreground/60" key={b.key}>
            {b.bullets.map((x, j) => (
              // oxlint-disable-next-line react/no-array-index-key -- two bullets can read the same
              <li key={j}>{x}</li>
            ))}
          </ul>
        ) : (
          <p className="text-pretty" key={b.key}>
            {b.text}
          </p>
        ),
      )}
    </div>
  );
}

function FacetMenu({
  label,
  icon,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: React.ReactNode;
  options: { value: string; label: string; lead: React.ReactNode; count: number }[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <Menu>
      <MenuTrigger render={<Button size="sm" variant={value.length ? "secondary" : "ghost"} />}>
        {icon} {label}
        {value.length > 0 && <span className="rounded-full bg-primary px-1.5 text-2xs text-primary-foreground tabular-nums">{value.length}</span>}
      </MenuTrigger>
      <MenuContent align="end" className="max-w-72">
        {options.map((o) => (
          <MenuCheckboxItem checked={value.includes(o.value)} closeOnSelect={false} key={o.value} onCheckedChange={(on) => onChange(on ? [...value, o.value] : value.filter((v) => v !== o.value))} value={o.value}>
            {o.lead}
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
            <span className={cn("text-muted-foreground text-xs tabular-nums", o.count === 0 && "opacity-50")}>{o.count}</span>
          </MenuCheckboxItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

function SortHead({ children, active, dir, onSort, align, className }: { children: React.ReactNode; active: boolean; dir: 1 | -1; onSort: () => void; align?: "right"; className?: string }) {
  const Arrow = dir === 1 ? ArrowUpIcon : ArrowDownIcon;
  return (
    <th aria-sort={active ? (dir === 1 ? "ascending" : "descending") : "none"} className={cn("py-2 font-normal", align === "right" && "text-right", className)}>
      <button className={cn("focus-ring inline-flex items-center gap-1 rounded hover:text-foreground", active && "text-foreground")} onClick={onSort} type="button">
        {children}
        <Arrow className={cn("size-3 transition-opacity", active ? "opacity-100" : "opacity-0")} />
      </button>
    </th>
  );
}

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const parts: React.ReactNode[] = [];
  const lower = text.toLowerCase();
  let from = 0;
  for (let i = lower.indexOf(q); i >= 0; i = lower.indexOf(q, i + q.length)) {
    parts.push(text.slice(from, i), <mark className="rounded-sm bg-primary/20 text-foreground" key={i}>{text.slice(i, i + q.length)}</mark>);
    from = i + q.length;
  }
  parts.push(text.slice(from));
  return <>{parts}</>;
}
