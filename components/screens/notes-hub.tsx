"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/base/combobox";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  AtSignIcon,
  Building2Icon,
  CalendarIcon,
  CheckIcon,
  FileTextIcon,
  LayoutGridIcon,
  LinkIcon,
  ListIcon,
  LockIcon,
  MaximizeIcon,
  MinimizeIcon,
  PinIcon,
  PlusIcon,
  ScrollTextIcon,
  SearchIcon,
  SmartphoneIcon,
  TelescopeIcon,
  Trash2Icon,
  UserIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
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

/** A starting point for a new note. In `title`, "{record}" becomes the linked record's name. */
export interface NoteTemplate {
  id: string;
  name: string;
  kind: NoteKind;
  title: string;
  body: string;
}

export interface NotesHubProps {
  notes: HubNote[];
  /** Who is signed in, for Mine and new notes. */
  you: string;
  /** Now, ISO date and time like 2026-12-28T10:30: the base for "2 h ago". */
  now: string;
  /** Records a note can be linked to or mention. */
  records?: NoteRecord[];
  /** Staff who can be mentioned with @. */
  staff?: string[];
  /** Templates in the editor. Defaults to meeting notes, discovery call and renewal check-in. */
  templates?: NoteTemplate[];
  /** The note open in the editor at first. */
  initialNoteId?: string;
  /** The editor opened on a note, moved to another, or closed (null). A new note reports its id once it's saved. */
  onOpenNote?: (id: string | null) => void;
  /** A new note was saved for the first time. */
  onCreate?: (note: HubNote) => void | Promise<void>;
  /** A note was deleted. */
  onDelete?: (id: string) => void | Promise<void>;
  /** A deleted note came back with Undo. */
  onRestore?: (note: HubNote) => void | Promise<void>;
  initialView?: NotesHubView;
  initialTab?: NotesHubTab;
  initialFilters?: Partial<NotesHubFilters>;
  onViewChange?: (view: NotesHubView) => void;
  onTabChange?: (tab: NotesHubTab) => void;
  /** Kind, author or record filters changed. */
  onFiltersChange?: (filters: NotesHubFilters) => void;
  /** A note changed: pinned, or in the editor its title, body, kind or record (saved a moment after typing stops, stamped with `now`). */
  onUpdate?: (id: string, patch: NotePatch) => void | Promise<void>;
  /** A record chip was pressed. */
  onOpenRecord?: (record: NoteRecord) => void;
  /** Lets a host's own New button start a note. */
  ref?: React.Ref<NotesHubHandle>;
  className?: string;
}

/** What a host can do in the hub from outside it. */
export interface NotesHubHandle {
  /** Opens a new note in the editor, as N does. Without options it follows the filters, like N. */
  newNote: (options?: { recordId?: string; kind?: NoteKind; title?: string }) => void;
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
const NO_RECORDS: NoteRecord[] = [];
const NO_STAFF: string[] = [];
export const DEFAULT_NOTE_TEMPLATES: NoteTemplate[] = [
  { body: "Who was there\n- \n\nDecided\n- \n\nNext steps\n- ", id: "meeting", kind: "meeting", name: "Meeting notes", title: "Meeting with {record}" },
  { body: "Team and growth\n- \n\nWhat they need\n- \n\nBudget and timing\n- \n\nNext step\n- ", id: "discovery", kind: "discovery", name: "Discovery call", title: "Discovery call with {record}" },
  { body: "Happy with\n- \n\nWant to change\n- \n\nTerm and price\n- \n\nNext step\n- ", id: "renewal", kind: "meeting", name: "Renewal check-in", title: "Renewal check-in: {record}" },
];
const SAVE_AFTER = 700;

interface Draft {
  id: string;
  title: string;
  body: string;
  kind: NoteKind;
  record: NoteRecord | null;
  pinned: boolean;
}
type Mention = { start: number; query: string; active: number };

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
 * and shows them in context. Pinned notes stay on top. A floating
 * editor writes and edits notes with bullets, @ mentions and templates,
 * and saves as you go; deleting has an undo. J and K move, Enter opens,
 * N writes a new note, P pins, Backspace deletes, V switches the view,
 * / searches.
 */
export function NotesHub({
  notes: start,
  you,
  now,
  records = NO_RECORDS,
  staff = NO_STAFF,
  templates = DEFAULT_NOTE_TEMPLATES,
  initialNoteId,
  onOpenNote,
  onCreate,
  onDelete,
  onRestore,
  initialView = "table",
  initialTab = "all",
  initialFilters,
  onViewChange,
  onTabChange,
  onFiltersChange,
  onUpdate,
  onOpenRecord,
  ref,
  className,
}: NotesHubProps) {
  const reduce = useReducedMotion();
  const [notes, setNotes] = React.useState(start);
  const [view, setView] = React.useState(initialView);
  const [tab, setTab] = React.useState(initialTab);
  const [filters, setFilters] = React.useState<NotesHubFilters>(() => ({ ...NO_FILTERS, ...initialFilters }));
  const [query, setQuery] = React.useState("");
  const [sort, setSort] = React.useState<{ by: "updated" | "title"; dir: 1 | -1 }>({ by: "updated", dir: -1 });
  const [cursor, setCursor] = React.useState<string | null>(() => (start.some((n) => n.id === initialNoteId) ? (initialNoteId as string) : null));
  const [draft, setDraft] = React.useState<Draft | null>(() => {
    const n = start.find((x) => x.id === initialNoteId);
    return n ? toDraft(n) : null;
  });
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved">("idle");
  const [big, setBig] = React.useState(false);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  // The latest notes and draft, for saves that run after typing stops.
  const live = React.useRef({ draft, notes });
  React.useEffect(() => {
    live.current = { draft, notes };
  });
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  React.useEffect(() => {
    if (!cursor) return;
    root.current?.querySelector(`[data-note="${CSS.escape(cursor)}"]`)?.scrollIntoView({ block: "nearest" });
  }, [cursor]);

  const patch = (id: string, change: NotePatch) => {
    setNotes((all) => all.map((n) => (n.id === id ? { ...n, ...change } : n)));
    emit(onUpdate, id, change);
  };
  const pin = (n: HubNote) => {
    patch(n.id, { pinned: !n.pinned });
    if (draft?.id === n.id) setDraft({ ...draft, pinned: !n.pinned });
  };
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));

  /** Writes a draft into the list: the first save creates the note, later ones send what changed. */
  const commit = (d: Draft) => {
    timer.current = null;
    const was = live.current.notes.find((n) => n.id === d.id);
    const title = d.title.trim();
    if (!was) {
      if (!title && !d.body.trim()) return setStatus("idle");
      const note: HubNote = { author: you, body: d.body, id: d.id, kind: d.kind, pinned: d.pinned, record: d.record, title: title || "Untitled", updated: now };
      setNotes((all) => [note, ...all]);
      emit(onCreate, note);
      onOpenNote?.(note.id);
    } else {
      const change: NotePatch = {};
      if ((title || "Untitled") !== was.title) change.title = title || "Untitled";
      if (d.body !== was.body) change.body = d.body;
      if (d.kind !== was.kind) change.kind = d.kind;
      if ((d.record?.id ?? null) !== (was.record?.id ?? null)) change.record = d.record;
      if (Object.keys(change).length) patch(d.id, { ...change, updated: now });
    }
    setStatus("saved");
  };
  /** Saves now whatever is waiting to be saved. */
  const flush = () => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    const d = live.current.draft;
    if (d) commit(d);
  };
  const edit = (change: Partial<Draft>) => {
    // The latest draft, not this render's: an undo can run after more typing.
    const base = live.current.draft;
    if (!base) return;
    const next = { ...base, ...change };
    live.current.draft = next;
    setDraft(next);
    setStatus("saving");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => commit(next), SAVE_AFTER);
  };

  const openNote = (n: HubNote) => {
    flush();
    setCursor(n.id);
    if (draft?.id !== n.id) {
      setDraft(toDraft(n));
      setStatus("idle");
      onOpenNote?.(n.id);
    }
  };
  const newNote = (options: { recordId?: string; kind?: NoteKind; title?: string } = {}) => {
    flush();
    const one = options.recordId ? linkedById(options.recordId) : filters.records.length === 1 ? linkedById(filters.records[0]) : null;
    const kind = options.kind ?? (filters.kinds.length === 1 ? (filters.kinds[0] as NoteKind) : "meeting");
    setDraft({ body: "", id: `n-${crypto.randomUUID().slice(0, 8)}`, kind, pinned: false, record: one, title: options.title ?? "" });
    setStatus("idle");
    if (draft) onOpenNote?.(null);
  };
  const closeEditor = () => {
    flush();
    const saved = draft && live.current.notes.some((n) => n.id === draft.id);
    setDraft(null);
    setBig(false);
    if (saved) onOpenNote?.(null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  const remove = (n: HubNote) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const at = notes.findIndex((x) => x.id === n.id);
    setNotes((all) => all.filter((x) => x.id !== n.id));
    emit(onDelete, n.id);
    if (draft?.id === n.id) {
      setDraft(null);
      onOpenNote?.(null);
      requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
    }
    if (cursor === n.id) setCursor(null);
    say("Note deleted", () => {
      setNotes((all) => [...all.slice(0, at), n, ...all.slice(at)]);
      emit(onRestore, n);
    });
  };
  /** Deletes what the editor holds: the note, or a new one that was never saved. */
  const discard = () => {
    if (!draft) return;
    const n = notes.find((x) => x.id === draft.id);
    if (n) return remove({ ...n, body: draft.body, kind: draft.kind, record: draft.record, title: draft.title.trim() || n.title });
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setDraft(null);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  const applyTemplate = (t: NoteTemplate) => {
    if (!draft) return;
    const before = { body: draft.body, kind: draft.kind, title: draft.title };
    const title = draft.title.trim() ? draft.title : t.title.replace("{record}", draft.record?.name ?? "").replace(/[:\s]+$|\s+with\s*$/, "").trim();
    edit({ body: t.body, kind: t.kind, title });
    const id = draft.id;
    if (before.body.trim()) say(`${t.name} applied`, () => live.current.draft?.id === id && edit(before));
  };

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
  const linkedById = (id: string | undefined) => records.find((r) => r.id === id) ?? notes.find((n) => n.record?.id === id)?.record ?? null;

  // The handle reads the latest newNote, which depends on filters and the open draft.
  const starter = React.useRef(newNote);
  React.useLayoutEffect(() => {
    starter.current = newNote;
  });
  React.useImperativeHandle(ref, () => ({ newNote: (options) => starter.current(options) }), []);

  const onKey = (e: React.KeyboardEvent) => {
    if (!(e.target instanceof Node) || !root.current?.contains(e.target)) return;
    if (e.key === "Escape") {
      if (isTyping(e.target)) return (e.target as HTMLElement).blur();
      if (draft) return closeEditor();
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
      const next = shown[i < 0 ? 0 : down ? Math.min(shown.length - 1, i + 1) : Math.max(0, i - 1)];
      // With the editor open, it follows the cursor.
      if (next && draft) openNote(next);
      else setCursor(next?.id ?? null);
    } else if (k === "p" && cursorNote) {
      pin(cursorNote);
    } else if ((k === "Enter" || k === "o" || k === "e") && cursorNote) {
      e.preventDefault();
      openNote(cursorNote);
    } else if (k === "n") {
      e.preventDefault();
      newNote();
    } else if ((k === "Backspace" || k === "Delete") && cursorNote) {
      remove(cursorNote);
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
          <Button onClick={() => newNote()} size="sm">
            <PlusIcon variant="stroke" /> New note
          </Button>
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
                      onClick={() => openNote(n)}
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
                    onClick={() => openNote(n)}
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
          <Kbd>K</Kbd> move <Kbd>↵</Kbd> open <Kbd>P</Kbd> pin <Kbd>V</Kbd> view
        </span>
      </footer>

      <AnimatePresence>
        {draft && (
          <NoteEditor
            big={big}
            draft={draft}
            onClose={closeEditor}
            onDelete={discard}
            onEdit={edit}
            onPin={() => {
              const n = notes.find((x) => x.id === draft.id);
              if (n) pin(n);
              else setDraft({ ...draft, pinned: !draft.pinned });
            }}
            onTemplate={applyTemplate}
            onToggleSize={() => setBig((b) => !b)}
            people={staff}
            records={records}
            reduce={!!reduce}
            saved={notes.some((n) => n.id === draft.id)}
            status={status}
            templates={templates}
            updated={notes.find((n) => n.id === draft.id)?.updated}
            now={now}
            you={you}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-12 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm whitespace-nowrap shadow-md"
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

function toDraft(n: HubNote): Draft {
  return { body: n.body, id: n.id, kind: n.kind, pinned: !!n.pinned, record: n.record ?? null, title: n.title };
}

/** The "@word" being typed just before the caret, if any. */
function mentionAt(text: string, caret: number) {
  const m = text.slice(0, caret).match(/(^|\s)@([^\s@]{0,24})$/);
  return m ? { query: m[2], start: caret - m[2].length - 1 } : null;
}

/**
 * The floating editor: title, kind, record, a body where "- " starts a
 * bullet that Enter carries on, and @ mentions records and people.
 * Templates fill in the outline. Saves itself a moment after typing
 * stops, and says so.
 */
function NoteEditor({
  draft,
  big,
  status,
  saved,
  updated,
  now,
  you,
  records,
  people,
  templates,
  reduce,
  onEdit,
  onPin,
  onTemplate,
  onDelete,
  onToggleSize,
  onClose,
}: {
  draft: Draft;
  big: boolean;
  status: "idle" | "saving" | "saved";
  saved: boolean;
  updated?: string;
  now: string;
  you: string;
  records: NoteRecord[];
  people: string[];
  templates: NoteTemplate[];
  reduce: boolean;
  onEdit: (change: Partial<Draft>) => void;
  onPin: () => void;
  onTemplate: (t: NoteTemplate) => void;
  onDelete: () => void;
  onToggleSize: () => void;
  onClose: () => void;
}) {
  const body = React.useRef<HTMLTextAreaElement>(null);
  const [mention, setMention] = React.useState<Mention | null>(null);
  const kind = NOTE_KINDS.find((k) => k.id === draft.kind) ?? NOTE_KINDS[0];
  const KindIcon = kind.icon;
  const options = draft.record && !records.some((r) => r.id === draft.record?.id) ? [draft.record, ...records] : records;

  const suggestions = mention
    ? [
        ...records.map((r) => ({ id: r.id, name: r.name, record: r as NoteRecord | null })),
        ...people.map((p) => ({ id: `p-${p}`, name: p, record: null as NoteRecord | null })),
      ]
        .filter((x) => x.name.toLowerCase().includes(mention.query.toLowerCase()))
        .slice(0, 6)
    : [];

  /** Replaces the text and puts the caret where it belongs once React has drawn it. */
  const write = (text: string, caret: number, change: Partial<Draft> = {}) => {
    onEdit({ body: text, ...change });
    requestAnimationFrame(() => {
      body.current?.setSelectionRange(caret, caret);
    });
  };
  const pick = (s: { name: string; record: NoteRecord | null }) => {
    if (!mention || !body.current) return;
    const caret = body.current.selectionStart;
    const text = `${draft.body.slice(0, mention.start)}@${s.name} ${draft.body.slice(caret)}`;
    write(text, mention.start + s.name.length + 2, s.record && !draft.record ? { record: s.record } : {});
    setMention(null);
  };
  const track = (el: HTMLTextAreaElement) => {
    const m = mentionAt(el.value, el.selectionStart);
    setMention(m ? { ...m, active: 0 } : null);
  };
  /** Starts or ends a bullet on the line the caret is on. */
  const toggleBullet = () => {
    const el = body.current;
    if (!el) return;
    const caret = el.selectionStart;
    const lineStart = draft.body.lastIndexOf("\n", caret - 1) + 1;
    const on = /^[-•*] /.test(draft.body.slice(lineStart));
    const text = on ? draft.body.slice(0, lineStart) + draft.body.slice(lineStart + 2) : `${draft.body.slice(0, lineStart)}- ${draft.body.slice(lineStart)}`;
    write(text, Math.max(lineStart, caret + (on ? -2 : 2)));
    el.focus();
  };
  const insertAt = () => {
    const el = body.current;
    if (!el) return;
    const caret = el.selectionStart;
    const before = draft.body.slice(0, caret);
    const lead = before && !/\s$/.test(before) ? " @" : "@";
    write(before + lead + draft.body.slice(caret), caret + lead.length);
    setMention({ active: 0, query: "", start: caret + lead.length - 1 });
    el.focus();
  };

  const onBodyKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mention && suggestions.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const step = e.key === "ArrowDown" ? 1 : -1;
        return setMention({ ...mention, active: (mention.active + step + suggestions.length) % suggestions.length });
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        const s = suggestions[mention.active];
        return s && pick(s);
      }
    }
    if (e.key === "Escape" && mention) {
      e.stopPropagation();
      return setMention(null);
    }
    if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey) {
      const el = e.currentTarget;
      const caret = el.selectionStart;
      if (caret !== el.selectionEnd) return;
      const lineStart = draft.body.lastIndexOf("\n", caret - 1) + 1;
      const line = draft.body.slice(lineStart, caret);
      const marker = line.match(/^([-•*]) /);
      if (!marker) return;
      e.preventDefault();
      // Enter on an empty bullet ends the list; on a filled one it starts the next bullet.
      if (line.trim() === marker[1]) write(draft.body.slice(0, lineStart) + draft.body.slice(caret), lineStart);
      else write(`${draft.body.slice(0, caret)}\n${marker[1]} ${draft.body.slice(caret)}`, caret + 3);
    }
  };

  return (
    <motion.section
      animate={{ opacity: 1, scale: 1, y: 0 }}
      aria-label={draft.title || "New note"}
      className={cn(
        "absolute z-30 flex origin-bottom-right flex-col overflow-hidden rounded-xl border bg-popover shadow-lg",
        big ? "inset-3" : "right-3 bottom-3 h-[min(34rem,calc(100%-1.5rem))] w-[min(30rem,calc(100%-1.5rem))]",
      )}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: duration.fast }, y: 8 }}
      initial={reduce ? false : { opacity: 0, scale: 0.98, y: 8 }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose();
        }
      }}
      transition={{ duration: duration.base, ease: ease.out }}
    >
      <header className="flex items-center gap-1 border-b px-2 py-1.5">
        <Menu>
          <MenuTrigger render={<Button size="sm" variant="ghost" />}>
            <KindIcon className="size-3.5" /> {kind.label}
          </MenuTrigger>
          <MenuContent>
            <MenuRadioGroup onValueChange={(v) => onEdit({ kind: v as NoteKind })} value={draft.kind}>
              {NOTE_KINDS.map((k) => (
                <MenuRadioItem key={k.id} value={k.id}>
                  <k.icon className="size-3.5" /> {k.label}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
        <Combobox onValueChange={(v) => onEdit({ record: typeof v === "string" ? (options.find((r) => r.id === v) ?? null) : null })} value={draft.record?.id ?? null}>
          <ComboboxInput aria-label="Linked to" className="h-7 w-44 max-sm:w-32" placeholder="Link a record" showClear />
          <ComboboxContent>
            <ComboboxEmpty>No record matches.</ComboboxEmpty>
            <ComboboxList>
              {options.map((r) => {
                const Icon = NOTE_RECORD_ICON[r.kind];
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
        <span aria-live="polite" className="ml-auto flex items-center gap-1 px-1 text-muted-foreground text-xs tabular-nums">
          <ContentSwap id={status}>
            {status === "saving" ? (
              "Saving…"
            ) : status === "saved" || saved ? (
              <span className="flex items-center gap-1">
                <CheckIcon className="size-3" variant="stroke" /> {status === "saved" ? "Saved" : updated ? noteTime(updated, now) : ""}
              </span>
            ) : null}
          </ContentSwap>
        </span>
        <Button aria-label={draft.pinned ? "Unpin" : "Pin"} aria-pressed={draft.pinned} className={draft.pinned ? "text-primary" : "text-muted-foreground"} onClick={onPin} size="icon-xs" variant="ghost">
          <PinIcon />
        </Button>
        <Button aria-label={big ? "Make smaller" : "Make bigger"} className="text-muted-foreground max-sm:hidden" onClick={onToggleSize} size="icon-xs" variant="ghost">
          {big ? <MinimizeIcon /> : <MaximizeIcon />}
        </Button>
        <Button aria-label="Delete note" className="text-muted-foreground" onClick={onDelete} size="icon-xs" variant="ghost">
          <Trash2Icon />
        </Button>
        <Button aria-label="Close" className="text-muted-foreground" onClick={onClose} size="icon-xs" variant="ghost">
          <XIcon variant="stroke" />
        </Button>
      </header>

      <ContentSwap className="flex min-h-0 flex-1 flex-col" id={draft.id}>
        <div className={cn("flex min-h-0 flex-1 flex-col gap-1 px-4 pt-4", big && "mx-auto w-full max-w-2xl")}>
          <input
            aria-label="Title"
            className="bg-transparent font-semibold text-lg tracking-tight outline-none placeholder:text-muted-foreground/60"
            onChange={(e) => onEdit({ title: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || (e.key === "ArrowDown" && e.currentTarget.selectionStart === e.currentTarget.value.length)) {
                e.preventDefault();
                body.current?.focus();
              }
            }}
            placeholder="Title"
            ref={draft.title ? undefined : focusOnMount}
            value={draft.title}
          />
          <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
            <GradientAvatar name={you} size="xs" />
            {draft.record && (
              <>
                <span aria-hidden>·</span>
                <GradientAvatar name={draft.record.name} shape="square" size="xs" />
                <span className="truncate">{draft.record.name}</span>
              </>
            )}
          </p>
          <textarea
            aria-label="Note"
            className="min-h-0 flex-1 resize-none bg-transparent py-3 text-sm leading-relaxed outline-none placeholder:text-muted-foreground/60"
            onBlur={() => setMention(null)}
            onChange={(e) => {
              onEdit({ body: e.target.value });
              track(e.currentTarget);
            }}
            onClick={(e) => track(e.currentTarget)}
            onKeyDown={onBodyKey}
            placeholder="Write, or pick a template"
            ref={body}
            value={draft.body}
          />
        </div>
      </ContentSwap>

      <AnimatePresence>
        {mention && suggestions.length > 0 && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            aria-label="Mention"
            className="surface-popup absolute inset-x-3 bottom-13 z-10 flex max-h-56 flex-col overflow-y-auto p-1"
            exit={{ opacity: 0, transition: { duration: duration.instant } }}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            role="listbox"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            {suggestions.map((x, i) => (
              <div
                aria-selected={i === mention.active}
                className={cn("item-row w-full cursor-pointer", i === mention.active && "bg-accent")}
                key={x.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(x);
                }}
                role="option"
                tabIndex={-1}
              >
                <GradientAvatar name={x.name} shape={x.record ? "square" : "circle"} size="xs" />
                <span className="min-w-0 flex-1 truncate">{x.name}</span>
                {x.record && React.createElement(NOTE_RECORD_ICON[x.record.kind], { className: "size-3.5 text-muted-foreground" })}
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <footer className="flex items-center gap-1 border-t px-2 py-1.5">
        <Menu>
          <MenuTrigger render={<Button size="sm" variant="ghost" />}>
            <FileTextIcon className="size-3.5" /> Template
          </MenuTrigger>
          <MenuContent>
            {templates.map((t) => {
              const Icon = NOTE_KINDS.find((k) => k.id === t.kind)?.icon ?? FileTextIcon;
              return (
                <MenuItem key={t.id} onSelect={() => onTemplate(t)}>
                  <Icon /> {t.name}
                </MenuItem>
              );
            })}
          </MenuContent>
        </Menu>
        <Button aria-label="Bullet" className="text-muted-foreground" onClick={toggleBullet} onMouseDown={(e) => e.preventDefault()} size="icon-sm" variant="ghost">
          <ListIcon />
        </Button>
        <Button aria-label="Mention" className="text-muted-foreground" onClick={insertAt} onMouseDown={(e) => e.preventDefault()} size="icon-sm" variant="ghost">
          <AtSignIcon />
        </Button>
        <span className="ml-auto flex items-center gap-1 pr-1 text-muted-foreground text-xs max-sm:hidden">
          <Kbd>Esc</Kbd> close
        </span>
      </footer>
    </motion.section>
  );
}

function focusOnMount(el: HTMLInputElement | null) {
  el?.focus({ preventScroll: true });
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
