"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { FileIcon } from "@/components/base/file-icon";
import { FilterChips } from "@/components/base/filter-chips";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import { Highlight } from "@/components/base/highlight";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  Building2Icon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  InboxIcon,
  MailIcon,
  MailOpenIcon,
  PaperclipIcon,
  PencilIcon,
  ScrollTextIcon,
  SearchIcon,
  SendIcon,
  StarIcon,
  TagIcon,
  TelescopeIcon,
  Trash2Icon,
  Undo2Icon,
  UserIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { StatusDot, type StatusTone } from "@/components/base/status-pill";
import { Tag } from "@/components/base/tag";
import { useControllableState } from "@/hooks/use-controllable-state";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type MailFolder = "inbox" | "sent" | "drafts" | "scheduled" | "archive" | "trash";

export interface MailPerson {
  name: string;
  email: string;
}

export interface MailAttachment {
  id: string;
  name: string;
  /** Size in bytes. */
  size: number;
}

export interface MailMessage {
  id: string;
  from: MailPerson;
  to: MailPerson[];
  cc?: MailPerson[];
  /** Local date and time, "2026-12-29T09:12". */
  at: string;
  /** Plain text. */
  body: string;
  attachments?: MailAttachment[];
  /** Who on the team wrote it, when it went out from the shared mailbox. */
  by?: string;
}

export type MailRecordKind = "client" | "lead" | "contract";

/** The record a conversation belongs to: shown as a chip in the list and the thread. */
export interface MailRecord {
  kind: MailRecordKind;
  id: string;
  label: string;
}

export interface MailLabel {
  id: string;
  name: string;
  tone: StatusTone;
}

export type MailDraftMode = "new" | "reply" | "replyAll" | "forward";

export interface MailDraft {
  mode: MailDraftMode;
  to: MailPerson[];
  cc: MailPerson[];
  subject: string;
  body: string;
  attachments: MailAttachment[];
}

export interface MailThread {
  id: string;
  subject: string;
  folder: MailFolder;
  /** Oldest first. A new message being written has none yet. */
  messages: MailMessage[];
  unread?: boolean;
  starred?: boolean;
  /** Label ids. */
  labels?: string[];
  /** Team member who owns the answer. */
  assignee?: string;
  record?: MailRecord;
  /** A reply or new message being written. Shows the thread under Drafts too. */
  draft?: MailDraft;
  /** When the draft goes out by itself. Shows the thread under Scheduled. */
  scheduledFor?: string;
}

/** A ready-made message. `{first}` becomes the first name of whoever it goes to. */
export interface MailSnippet {
  id: string;
  name: string;
  body: string;
}

export interface MailClientProps {
  threads: MailThread[];
  labels: MailLabel[];
  snippets?: MailSnippet[];
  team: string[];
  /** The team member using the mailbox. */
  me: string;
  /** The shared address mail goes out from. */
  mailbox: MailPerson;
  /** The current local date and time, "2026-12-29T10:24". Drives relative times. */
  now: string;
  /** Folder showing, controlled. */
  folder?: MailFolder;
  /** Folder showing on first render. Defaults to the inbox. */
  initialFolder?: MailFolder;
  onFolderChange?: (folder: MailFolder) => void;
  /** Conversation open, controlled. */
  openThreadId?: string | null;
  /** Conversation open on first render. */
  initialThreadId?: string | null;
  onOpenThread?: (threadId: string | null) => void;
  /** Conversations moved to Archive. */
  onArchive?: (threadIds: string[]) => void;
  /** Conversations moved to Trash. */
  onDelete?: (threadIds: string[]) => void;
  /** Conversations moved back, by Undo or out of Archive and Trash. */
  onMove?: (threadIds: string[], folder: MailFolder) => void;
  onStar?: (threadId: string, starred: boolean) => void;
  /** The conversation's label ids, all of them. */
  onLabel?: (threadId: string, labels: string[]) => void;
  /** `null` when it no longer has an owner. */
  onAssign?: (threadId: string, assignee: string | null) => void;
  onRead?: (threadId: string, read: boolean) => void;
  /** Opens the linked record in the host. When set, record chips become links. */
  onOpenRecord?: (record: MailRecord) => void;
  /** Mail that arrives after the mailbox opened. Pass a new array to push more: ids it doesn't have yet slide in at the top. */
  incoming?: MailThread[];
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const FOLDERS: { id: MailFolder; label: string; icon: typeof InboxIcon }[] = [
  { icon: InboxIcon, id: "inbox", label: "Inbox" },
  { icon: SendIcon, id: "sent", label: "Sent" },
  { icon: PencilIcon, id: "drafts", label: "Drafts" },
  { icon: ClockIcon, id: "scheduled", label: "Scheduled" },
  { icon: ArchiveIcon, id: "archive", label: "Archive" },
  { icon: Trash2Icon, id: "trash", label: "Trash" },
];
const FOLDER_LABEL = Object.fromEntries(FOLDERS.map((f) => [f.id, f.label])) as Record<MailFolder, string>;

const RECORD_ICON: Record<MailRecordKind, typeof InboxIcon> = { client: Building2Icon, contract: ScrollTextIcon, lead: TelescopeIcon };

type Quick = "unread" | "mine" | "open";
const QUICK: { label: string; value: Quick }[] = [
  { label: "Unread", value: "unread" },
  { label: "Mine", value: "mine" },
  { label: "No owner", value: "open" },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function parts(at: string) {
  const [date = "", time = "00:00"] = at.split("T");
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  return { d, day: Date.UTC(y, m - 1, d) / 86_400_000, m, time: time.slice(0, 5), y };
}

/** "09:12" today, "Mon" this week, "Dec 14" this year, "Dec 14, 2025" before. */
export function mailTime(at: string, now: string) {
  const a = parts(at);
  const n = parts(now);
  if (a.day === n.day) return a.time;
  if (a.day > n.day) return `${MONTHS[a.m - 1]} ${a.d}`;
  if (n.day - a.day < 6) return WEEKDAYS[new Date(a.day * 86_400_000).getUTCDay()];
  return a.y === n.y ? `${MONTHS[a.m - 1]} ${a.d}` : `${MONTHS[a.m - 1]} ${a.d}, ${a.y}`;
}

/** "Tue, Dec 29, 09:12". */
export function mailDateTime(at: string) {
  const a = parts(at);
  return `${WEEKDAYS[new Date(a.day * 86_400_000).getUTCDay()]}, ${MONTHS[a.m - 1]} ${a.d}, ${a.time}`;
}

const fileSize = (bytes: number) => (bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));
const firstName = (name: string) => name.split(" ")[0] ?? name;
const lastAt = (t: MailThread) => t.messages.at(-1)?.at ?? t.scheduledFor ?? "9999";

/** Whether a conversation shows in a folder. Drafts and Scheduled gather from everywhere but Trash. */
export function inMailFolder(t: Pick<MailThread, "folder" | "draft" | "scheduledFor">, folder: MailFolder) {
  if (folder === "drafts") return t.folder !== "trash" && Boolean(t.draft) && !t.scheduledFor;
  if (folder === "scheduled") return t.folder !== "trash" && Boolean(t.scheduledFor);
  return t.folder === folder;
}

/** A short piece of the latest message, or around the search match when it sits further in. */
function excerpt(text: string, q: string) {
  const flat = text.replace(/\s+/g, " ").trim();
  if (!q) return flat;
  const at = flat.toLowerCase().indexOf(q);
  return at > 48 ? `…${flat.slice(at - 32)}` : flat;
}

type Toast = { id: number; text: string; undo?: () => void };

/* ------------------------------------------------------------------ */
/* Mail client                                                         */
/* ------------------------------------------------------------------ */

/**
 * The team's shared mailbox. Folders, labels and owners on the left;
 * conversations in the middle with search that marks what it found; the
 * open conversation folded to its latest message on the right. J and K
 * move, E archives, # deletes, S stars, U marks unread, / searches, and
 * Z undoes the last move.
 */
export function MailClient({
  threads,
  labels,
  team,
  me,
  mailbox,
  now,
  folder: folderProp,
  initialFolder,
  onFolderChange,
  openThreadId,
  initialThreadId,
  onOpenThread,
  onArchive,
  onDelete,
  onMove,
  onStar,
  onLabel,
  onAssign,
  onRead,
  onOpenRecord,
  incoming,
  className,
}: MailClientProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const listRef = React.useRef<HTMLUListElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);

  const [items, setItems] = React.useState(() => [...(incoming ?? []).filter((t) => !threads.some((x) => x.id === t.id)), ...threads]);
  // Mail pushed in after mount joins at the top and glows for a moment.
  const [seenIncoming, setSeenIncoming] = React.useState(incoming);
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(() => new Set());
  if (incoming !== seenIncoming) {
    setSeenIncoming(incoming);
    const added = (incoming ?? []).filter((t) => !items.some((x) => x.id === t.id));
    if (added.length) {
      setItems((all) => [...added, ...all]);
      setFresh(new Set(added.map((t) => t.id)));
    }
  }
  React.useEffect(() => {
    if (!fresh.size) return;
    const t = setTimeout(() => setFresh(new Set()), 2400);
    return () => clearTimeout(t);
  }, [fresh]);

  const [folder, setFolderValue] = useControllableState<MailFolder>({ defaultValue: initialFolder ?? "inbox", onChange: onFolderChange, value: folderProp });
  const [openId, setOpenValue] = useControllableState<string | null>({ defaultValue: initialThreadId ?? null, onChange: onOpenThread, value: openThreadId });
  const [query, setQuery] = React.useState("");
  const [quick, setQuick] = React.useState<Quick | null>(null);
  const [label, setLabel] = React.useState<string | null>(null);
  // Phones show the list or the conversation, never both.
  const [reading, setReading] = React.useState(Boolean(initialThreadId));
  const [expanded, setExpanded] = React.useState<ReadonlySet<string>>(() => new Set());
  const [toast, setToast] = React.useState<Toast | null>(null);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const q = query.trim().toLowerCase();
  const labelById = React.useMemo(() => new Map(labels.map((l) => [l.id, l])), [labels]);
  const inFolder = items.filter((t) => inMailFolder(t, folder));
  const shown = inFolder
    .filter((t) => {
      if (quick === "unread" && !t.unread) return false;
      if (quick === "mine" && t.assignee !== me) return false;
      if (quick === "open" && t.assignee) return false;
      if (label && !t.labels?.includes(label)) return false;
      if (!q) return true;
      const people = t.messages.flatMap((m) => [m.from.name, m.from.email, ...m.to.map((p) => p.name)]).join(" ");
      return `${t.subject} ${people} ${t.record?.label ?? ""} ${t.messages.map((m) => m.body).join(" ")} ${t.draft?.body ?? ""}`.toLowerCase().includes(q);
    })
    .toSorted((a, b) => lastAt(b).localeCompare(lastAt(a)));
  const open = shown.find((t) => t.id === openId) ?? items.find((t) => t.id === openId && inMailFolder(t, folder)) ?? null;
  const index = shown.findIndex((t) => t.id === open?.id);

  const counts: Partial<Record<MailFolder, number>> = {
    drafts: items.filter((t) => inMailFolder(t, "drafts")).length,
    inbox: items.filter((t) => t.folder === "inbox" && t.unread).length,
    scheduled: items.filter((t) => inMailFolder(t, "scheduled")).length,
  };

  const focusRoot = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  const update = (id: string, patch: Partial<MailThread>) => setItems((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const select = (id: string | undefined, { focus = true, read = true } = {}) => {
    if (!id) return;
    if (id !== openId) {
      setOpenValue(id);
      setExpanded(new Set());
    }
    const t = items.find((x) => x.id === id);
    if (read && t?.unread) {
      update(id, { unread: false });
      onRead?.(id, true);
    }
    if (focus) requestAnimationFrame(() => listRef.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus({ preventScroll: false }));
  };

  const setFolder = (next: MailFolder) => {
    if (next === folder) return;
    setFolderValue(next);
    setOpenValue(null);
    setReading(false);
    setLabel(null);
  };

  const star = (t: MailThread) => {
    update(t.id, { starred: !t.starred });
    onStar?.(t.id, !t.starred);
  };
  const toggleRead = (t: MailThread) => {
    update(t.id, { unread: !t.unread });
    onRead?.(t.id, Boolean(t.unread));
  };
  const assign = (t: MailThread, who: string | null) => {
    update(t.id, { assignee: who ?? undefined });
    onAssign?.(t.id, who);
  };
  const relabel = (t: MailThread, id: string, on: boolean) => {
    const next = on ? [...(t.labels ?? []), id] : (t.labels ?? []).filter((x) => x !== id);
    update(t.id, { labels: next });
    onLabel?.(t.id, next);
  };

  /** Moves conversations to another folder, picks the next one, and offers Undo. */
  const move = (ids: string[], to: MailFolder) => {
    const before = items.filter((t) => ids.includes(t.id));
    if (!before.length) return;
    const rest = shown.filter((t) => !ids.includes(t.id));
    const next = rest[Math.min(Math.max(index, 0), rest.length - 1)];
    setItems((all) => all.map((t) => (ids.includes(t.id) ? { ...t, folder: to } : t)));
    if (to === "archive") onArchive?.(ids);
    else if (to === "trash") onDelete?.(ids);
    else onMove?.(ids, to);
    if (open && ids.includes(open.id)) {
      if (next) select(next.id, { read: false });
      else {
        setOpenValue(null);
        setReading(false);
        focusRoot();
      }
    }
    const what = ids.length === 1 ? `“${before[0]?.subject}”` : `${ids.length} conversations`;
    setToast({
      id: Date.now(),
      text: to === "archive" ? `Archived ${what}` : to === "trash" ? `Deleted ${what}` : `Moved ${what} to ${FOLDER_LABEL[to]}`,
      undo: () => {
        setItems((all) => all.map((t) => before.find((b) => b.id === t.id) ?? t));
        for (const f of new Set(before.map((b) => b.folder))) onMove?.(before.filter((b) => b.folder === f).map((b) => b.id), f);
        if (before[0]) {
          setOpenValue(before[0].id);
          focusRoot();
        }
      },
    });
  };
  const archive = (t: MailThread) => move([t.id], t.folder === "archive" ? "inbox" : "archive");
  const remove = (t: MailThread) => move([t.id], t.folder === "trash" ? "inbox" : "trash");

  const undo = () => {
    if (!toast?.undo) return false;
    toast.undo();
    setToast(null);
    return true;
  };

  const onKey = (event: React.KeyboardEvent) => {
    if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    const k = event.key;
    if (k === "/") searchRef.current?.focus();
    else if (k === "j" || k === "ArrowDown") select(shown[Math.min(shown.length - 1, index + 1)]?.id);
    else if (k === "k" || k === "ArrowUp") select(shown[Math.max(0, index - 1)]?.id);
    else if (k === "z") {
      if (!undo()) return;
    } else if (k === "Escape" && reading) {
      setReading(false);
      if (open) select(open.id, { read: false });
    } else if (!open) return;
    else if (k === "Enter" || k === "o") setReading(true);
    else if (k === "e") archive(open);
    else if (k === "#") remove(open);
    else if (k === "s") star(open);
    else if (k === "u") toggleRead(open);
    else return;
    event.preventDefault();
  };

  const clearFilters = () => {
    setQuery("");
    setQuick(null);
    setLabel(null);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the mailbox's shortcuts work anywhere inside it
    <div className={cn("relative flex h-[40rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <div className="grid min-h-0 flex-1 md:grid-cols-[21rem_minmax(0,1fr)] lg:grid-cols-[13rem_21rem_minmax(0,1fr)]">
        {/* Folders and labels */}
        <nav aria-label="Mailbox" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-r bg-sunken/50 p-2 max-lg:hidden">
          <div className="flex h-10 items-center gap-2 px-2">
            <h1 className="font-semibold text-base tracking-tight">Mail</h1>
          </div>
          <ul className="flex flex-col gap-0.5">
            {FOLDERS.map((f) => (
              <li key={f.id}>
                <button
                  aria-current={folder === f.id ? "page" : undefined}
                  className={cn(
                    "focus-ring flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-sm transition-colors duration-75",
                    folder === f.id ? "bg-selected/60 font-medium" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                  onClick={() => setFolder(f.id)}
                  type="button"
                >
                  <f.icon className="size-4 shrink-0" />
                  {f.label}
                  {Boolean(counts[f.id]) && <span className="ml-auto font-mono text-2xs tabular-nums">{counts[f.id]}</span>}
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-col gap-0.5">
            <h2 className="px-2 pb-1 font-medium text-2xs text-muted-foreground uppercase">Labels</h2>
            {labels.map((l) => {
              const n = inFolder.filter((t) => t.labels?.includes(l.id)).length;
              return (
                <button
                  aria-pressed={label === l.id}
                  className={cn(
                    "focus-ring flex h-7 w-full items-center gap-2.5 rounded-md px-2 text-sm transition-colors duration-75",
                    label === l.id ? "bg-selected/60 font-medium" : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                  )}
                  key={l.id}
                  onClick={() => setLabel((v) => (v === l.id ? null : l.id))}
                  type="button"
                >
                  <StatusDot className="mx-[5px]" tone={l.tone} />
                  <span className="truncate">{l.name}</span>
                  {n > 0 && <span className="ml-auto font-mono text-2xs tabular-nums">{n}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Conversations */}
        <section aria-label={FOLDER_LABEL[folder]} className={cn("flex min-h-0 flex-col border-r max-md:border-r-0", reading && "max-md:hidden")}>
          <div className="flex flex-col gap-2 border-b p-2">
            <div className="flex h-8 items-center gap-1">
              <Menu>
                <MenuTrigger render={<Button className="lg:hidden" size="sm" variant="ghost" />}>
                  {FOLDER_LABEL[folder]}
                  <ChevronDownIcon className="size-3.5 text-muted-foreground" variant="stroke" />
                </MenuTrigger>
                <MenuContent className="w-48">
                  {FOLDERS.map((f) => (
                    <MenuItem key={f.id} onSelect={() => setFolder(f.id)} value={f.id}>
                      <MenuItemIcon>
                        <f.icon />
                      </MenuItemIcon>
                      {f.label}
                      {Boolean(counts[f.id]) && <span className="ml-auto font-mono text-2xs text-muted-foreground tabular-nums">{counts[f.id]}</span>}
                    </MenuItem>
                  ))}
                </MenuContent>
              </Menu>
              <h2 className="px-1 font-semibold text-sm max-lg:hidden">{FOLDER_LABEL[folder]}</h2>
              {label && (
                <button className="focus-ring ml-1 rounded-md" onClick={() => setLabel(null)} title="Clear label" type="button">
                  <Tag tone={labelById.get(label)?.tone} variant="dot">
                    {labelById.get(label)?.name}
                    <XIcon className="ml-0.5 size-3" variant="stroke" />
                  </Tag>
                </button>
              )}
            </div>
            <label className="flex h-8 items-center gap-2 rounded-md border bg-sunken px-2.5 text-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
              <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
              <input
                aria-label="Search mail"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    if (query) setQuery("");
                    else focusRoot();
                    event.preventDefault();
                  } else if (event.key === "ArrowDown" || event.key === "Enter") {
                    event.preventDefault();
                    select(shown[0]?.id);
                  }
                }}
                placeholder="Search"
                ref={searchRef}
                value={query}
              />
              {query ? (
                <button aria-label="Clear search" className="text-muted-foreground hover:text-foreground" onClick={() => setQuery("")} type="button">
                  <XIcon className="size-3.5" variant="stroke" />
                </button>
              ) : (
                <Kbd>/</Kbd>
              )}
            </label>
            <FilterChips
              aria-label="Show"
              className="flex-nowrap scrollbar-none overflow-x-auto overflow-y-hidden"
              onValueChange={setQuick}
              options={QUICK.map((o) => ({
                count: inFolder.filter((t) => (o.value === "unread" ? t.unread : o.value === "mine" ? t.assignee === me : !t.assignee)).length,
                label: o.label,
                value: o.value,
              }))}
              value={quick}
            />
          </div>

          <ul aria-label="Conversations" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2" ref={listRef}>
            <AnimatePresence initial={false}>
              {shown.map((t) => (
                <motion.li
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 16 }}
                  initial={reduce ? false : { opacity: 0, y: fresh.has(t.id) ? -8 : 0 }}
                  key={t.id}
                  layout={reduce ? false : "position"}
                  transition={{ duration: duration.base, ease: ease.out }}
                >
                  <ThreadRow
                    active={open?.id === t.id}
                    folder={folder}
                    fresh={fresh.has(t.id)}
                    labelById={labelById}
                    mailbox={mailbox}
                    me={me}
                    now={now}
                    onSelect={() => {
                      select(t.id, { focus: false });
                      setReading(true);
                    }}
                    q={q}
                    query={query}
                    thread={t}
                  />
                </motion.li>
              ))}
            </AnimatePresence>
            {shown.length === 0 && (
              <li className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
                {q || quick || label ? (
                  <>
                    <p className="text-muted-foreground text-sm">Nothing matches</p>
                    <Button onClick={clearFilters} size="sm" variant="outline">
                      Clear filters
                    </Button>
                  </>
                ) : folder === "inbox" ? (
                  <>
                    <CheckIcon className="size-6 text-success" variant="stroke" />
                    <p className="font-medium text-sm">Inbox clear</p>
                  </>
                ) : (
                  <p className="text-muted-foreground text-sm">Empty</p>
                )}
              </li>
            )}
          </ul>
        </section>

        {/* The open conversation */}
        <section aria-label="Conversation" className={cn("flex min-h-0 min-w-0 flex-col", !reading && "max-md:hidden")}>
          {open ? (
            <ContentSwap className="flex min-h-0 flex-1 flex-col" id={open.id}>
              <ThreadView
                expanded={expanded}
                labelById={labelById}
                labels={labels}
                mailbox={mailbox}
                me={me}
                onArchive={() => archive(open)}
                onAssign={(who) => assign(open, who)}
                onBack={() => {
                  setReading(false);
                  select(open.id, { read: false });
                }}
                onDelete={() => remove(open)}
                onExpand={(ids) => setExpanded((s) => new Set([...s, ...ids]))}
                onLabel={(id, on) => relabel(open, id, on)}
                onOpenRecord={onOpenRecord}
                onStar={() => star(open)}
                onToggleRead={() => toggleRead(open)}
                query={query}
                team={team}
                thread={open}
              />
            </ContentSwap>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-muted-foreground">
              <MailIcon className="size-8 opacity-40" />
              <p className="flex items-center gap-1.5 text-xs">
                <Kbd>J</Kbd>
                <Kbd>K</Kbd>
              </p>
            </div>
          )}
        </section>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-3 z-40 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="max-w-72 truncate">{toast.text}</span>
            {toast.undo && (
              <button className="focus-ring flex shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline" onClick={undo} type="button">
                Undo <Kbd className="max-sm:hidden">Z</Kbd>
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

/* ------------------------------------------------------------------ */
/* A row in the list                                                   */
/* ------------------------------------------------------------------ */

/** Who a conversation is with, as the list names them: "Karin, Noah (4)". */
function participants(t: MailThread, mailbox: MailPerson, me: string, folder: MailFolder) {
  if (folder === "sent" || folder === "drafts" || folder === "scheduled" || t.messages.every((m) => m.from.email === mailbox.email)) {
    const to = t.draft?.to ?? t.messages.at(-1)?.to ?? [];
    return to.length ? `To ${to.map((p) => p.name).join(", ")}` : "No recipients";
  }
  const names: string[] = [];
  for (const m of t.messages) {
    const name = m.from.email === mailbox.email ? (m.by === me ? "You" : firstName(m.by ?? mailbox.name)) : t.messages.length > 1 ? firstName(m.from.name) : m.from.name;
    if (!names.includes(name)) names.push(name);
  }
  return names.join(", ");
}

function RecordChip({ record, onOpen, className }: { record: MailRecord; onOpen?: (record: MailRecord) => void; className?: string }) {
  const Icon = RECORD_ICON[record.kind];
  const inner = (
    <>
      <Icon className="size-3 shrink-0 text-muted-foreground" />
      <span className="truncate">{record.label}</span>
    </>
  );
  const base = "inline-flex h-5 max-w-full min-w-0 items-center gap-1 rounded-md border bg-card px-1.5 text-subtle-foreground text-xs";
  return onOpen ? (
    <button className={cn(base, "focus-ring transition-colors hover:border-border-strong hover:text-foreground", className)} onClick={() => onOpen(record)} title={record.label} type="button">
      {inner}
    </button>
  ) : (
    <span className={cn(base, className)} title={record.label}>
      {inner}
    </span>
  );
}

interface ThreadRowProps {
  thread: MailThread;
  active: boolean;
  fresh: boolean;
  folder: MailFolder;
  labelById: Map<string, MailLabel>;
  mailbox: MailPerson;
  me: string;
  now: string;
  q: string;
  query: string;
  onSelect: () => void;
}

function ThreadRow({ thread: t, active, fresh, folder, labelById, mailbox, me, now, q, query, onSelect }: ThreadRowProps) {
  const last = t.messages.at(-1);
  const preview = folder === "drafts" || folder === "scheduled" || !last ? (t.draft?.body ?? "") : last.body;
  const files = t.messages.reduce((n, m) => n + (m.attachments?.length ?? 0), 0);
  const tags = (t.labels ?? []).map((id) => labelById.get(id)).filter((l): l is MailLabel => Boolean(l));
  return (
    <button
      aria-current={active}
      className={cn(
        "focus-ring group flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors duration-75",
        active ? "bg-selected/60" : fresh ? "bg-primary/8 duration-(--duration-slow)" : "hover:bg-accent/50",
      )}
      data-id={t.id}
      onClick={onSelect}
      type="button"
    >
      <span className="flex items-center gap-2 text-sm">
        <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", t.unread ? "bg-primary" : "bg-transparent")} />
        <span className={cn("truncate", t.unread ? "font-semibold" : "font-medium")}>
          <Highlight query={query} text={participants(t, mailbox, me, folder)} />
        </span>
        {t.messages.length > 1 && <span className="shrink-0 font-mono text-2xs text-muted-foreground tabular-nums">{t.messages.length}</span>}
        {t.starred && <StarIcon aria-label="Starred" className="size-3 shrink-0 text-status-amber" variant="fill" />}
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {files > 0 && <PaperclipIcon aria-label={`${files} attachments`} className="size-3 text-muted-foreground" />}
          {t.assignee && <GradientAvatar name={t.assignee} size="xs" title={t.assignee} />}
          <span className={cn("font-mono text-2xs tabular-nums", t.scheduledFor ? "text-primary" : "text-muted-foreground")}>
            {t.scheduledFor ? mailTime(t.scheduledFor, now) : last ? mailTime(last.at, now) : ""}
          </span>
        </span>
      </span>
      <span className={cn("flex items-center gap-1.5 pl-3.5 text-sm", t.unread ? "text-foreground" : "text-subtle-foreground")}>
        {t.draft && folder !== "drafts" && folder !== "scheduled" && <span className="shrink-0 font-medium text-destructive-foreground text-xs">Draft</span>}
        <span className="truncate">
          <Highlight query={query} text={t.subject || "No subject"} />
        </span>
      </span>
      <span className="line-clamp-1 pl-3.5 text-muted-foreground text-xs">
        <Highlight query={query} text={excerpt(preview, q) || "Empty"} />
      </span>
      {(t.record || tags.length > 0) && (
        <span className="mt-1 flex min-w-0 items-center gap-1 pl-3.5">
          {t.record && <RecordChip className="max-w-40" record={t.record} />}
          {tags.slice(0, 2).map((l) => (
            <Tag key={l.id} tone={l.tone} variant="dot">
              {l.name}
            </Tag>
          ))}
          {tags.length > 2 && <span className="text-2xs text-muted-foreground">+{tags.length - 2}</span>}
        </span>
      )}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* The open conversation                                               */
/* ------------------------------------------------------------------ */

interface ThreadViewProps {
  thread: MailThread;
  expanded: ReadonlySet<string>;
  labels: MailLabel[];
  labelById: Map<string, MailLabel>;
  mailbox: MailPerson;
  me: string;
  team: string[];
  query: string;
  onBack: () => void;
  onArchive: () => void;
  onDelete: () => void;
  onStar: () => void;
  onToggleRead: () => void;
  onAssign: (who: string | null) => void;
  onLabel: (id: string, on: boolean) => void;
  onExpand: (ids: string[]) => void;
  onOpenRecord?: (record: MailRecord) => void;
}

function ThreadView({ thread: t, expanded, labels, labelById, mailbox, me, team, query, onBack, onArchive, onDelete, onStar, onToggleRead, onAssign, onLabel, onExpand, onOpenRecord }: ThreadViewProps) {
  const sender = (m: MailMessage) => (m.from.email === mailbox.email ? (m.by === me ? "You" : (m.by ?? mailbox.name)) : m.from.name);
  const everyone = [...new Set(t.messages.flatMap((m) => [m.from, ...m.to, ...(m.cc ?? [])]).map((p) => (p.email === mailbox.email ? mailbox.name : p.name)))];
  const tags = (t.labels ?? []).map((id) => labelById.get(id)).filter((l): l is MailLabel => Boolean(l));
  const latest = t.messages.length - 1;
  // The latest message opens; earlier ones fold to a line each, and a long middle folds into one count.
  const hidden = t.messages.length > 4 ? t.messages.slice(1, -2).filter((m) => !expanded.has(m.id)) : [];
  return (
    <>
      <header className="flex shrink-0 flex-col gap-2 border-b px-5 py-3">
        <div className="flex items-start gap-2">
          <Button aria-label="Back to list" className="-ml-2 md:hidden" onClick={onBack} size="icon" variant="ghost">
            <ArrowLeftIcon />
          </Button>
          <h2 className="min-w-0 flex-1 text-balance font-semibold text-base leading-7 tracking-tight">
            <Highlight query={query} text={t.subject || "No subject"} />
          </h2>
          <div className="flex shrink-0 items-center">
            <Button aria-label={t.folder === "archive" ? "Move to Inbox" : "Archive"} onClick={onArchive} size="icon" title={t.folder === "archive" ? "Move to Inbox (E)" : "Archive (E)"} variant="ghost">
              {t.folder === "archive" ? <InboxIcon /> : <ArchiveIcon />}
            </Button>
            <Button aria-label={t.folder === "trash" ? "Restore" : "Delete"} onClick={onDelete} size="icon" title={t.folder === "trash" ? "Restore (#)" : "Delete (#)"} variant="ghost">
              {t.folder === "trash" ? <Undo2Icon /> : <Trash2Icon />}
            </Button>
            <Button aria-label={t.unread ? "Mark read" : "Mark unread"} onClick={onToggleRead} size="icon" title="Mark unread (U)" variant="ghost">
              {t.unread ? <MailOpenIcon /> : <MailIcon />}
            </Button>
            <Button aria-label={t.starred ? "Unstar" : "Star"} aria-pressed={Boolean(t.starred)} onClick={onStar} size="icon" title="Star (S)" variant="ghost">
              <StarIcon className={cn(t.starred && "text-status-amber")} variant={t.starred ? "fill" : "duotone"} />
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {everyone.length > 0 && (
            <span className="flex min-w-0 items-center gap-2 text-muted-foreground text-xs">
              <AvatarStack max={3} names={everyone} size="sm" />
              <span className="truncate">{everyone.join(", ")}</span>
            </span>
          )}
          <span className="ml-auto flex flex-wrap items-center gap-1.5">
            {t.record && <RecordChip onOpen={onOpenRecord} record={t.record} />}
            <Menu>
              <MenuTrigger render={<button className="focus-ring flex h-6 items-center gap-1 rounded-md px-1 text-muted-foreground text-xs transition-colors hover:bg-accent hover:text-foreground" type="button" />}>
                {tags.length ? (
                  tags.map((l) => (
                    <Tag key={l.id} tone={l.tone} variant="dot">
                      {l.name}
                    </Tag>
                  ))
                ) : (
                  <>
                    <TagIcon className="size-3.5" /> Label
                  </>
                )}
              </MenuTrigger>
              <MenuContent align="end" className="w-48">
                {labels.map((l) => (
                  <MenuCheckboxItem checked={t.labels?.includes(l.id) ?? false} key={l.id} onCheckedChange={(on) => onLabel(l.id, on)} value={l.id}>
                    <StatusDot tone={l.tone} /> {l.name}
                  </MenuCheckboxItem>
                ))}
              </MenuContent>
            </Menu>
            <Menu>
              <MenuTrigger render={<Button size="xs" variant="outline" />}>
                {t.assignee ? <GradientAvatar name={t.assignee} size="xs" /> : <UserIcon className="text-muted-foreground" />}
                {t.assignee ? (t.assignee === me ? "You" : firstName(t.assignee)) : "Owner"}
              </MenuTrigger>
              <MenuContent align="end" className="w-48">
                {team.map((p) => (
                  <MenuItem key={p} onSelect={() => onAssign(p)} value={p}>
                    <MenuItemIcon>
                      <GradientAvatar name={p} size="xs" />
                    </MenuItemIcon>
                    {p === me ? `${p} (you)` : p}
                    {t.assignee === p && <CheckIcon className="ml-auto size-3.5" variant="stroke" />}
                  </MenuItem>
                ))}
                {t.assignee && (
                  <>
                    <MenuSeparator />
                    <MenuItem onSelect={() => onAssign(null)} value="none">
                      <MenuItemIcon>
                        <XIcon variant="stroke" />
                      </MenuItemIcon>
                      No owner
                    </MenuItem>
                  </>
                )}
              </MenuContent>
            </Menu>
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        {t.messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-muted-foreground">
            <FileTextIcon className="size-8 opacity-40" />
          </div>
        ) : (
          <ol className="overflow-hidden rounded-xl border bg-card">
            {t.messages.map((m, i) => {
              if (hidden.some((h) => h.id === m.id)) {
                if (m.id !== hidden[0]?.id) return null;
                return (
                  <li className="relative border-b py-1" key="more">
                    <button
                      className="focus-ring relative mx-auto flex h-6 items-center rounded-full border bg-background px-2.5 text-muted-foreground text-xs tabular-nums transition-colors hover:text-foreground"
                      onClick={() => onExpand(hidden.map((h) => h.id))}
                      type="button"
                    >
                      {hidden.length} more
                    </button>
                  </li>
                );
              }
              const isOpen = i === latest || expanded.has(m.id);
              return (
                <li className={cn(i < latest && "border-b")} key={m.id}>
                  {isOpen ? (
                    <article className="flex gap-3 px-4 py-4">
                      <GradientAvatar className="mt-0.5" name={sender(m) === "You" ? me : sender(m)} size="lg" />
                      <div className="flex min-w-0 flex-1 flex-col gap-3">
                        <header className="flex flex-wrap items-baseline gap-x-2">
                          <span className="font-medium text-sm">{sender(m)}</span>
                          <span className="truncate text-muted-foreground text-xs">{m.from.email}</span>
                          <span className="ml-auto shrink-0 text-muted-foreground text-xs tabular-nums">{mailDateTime(m.at)}</span>
                          <span className="basis-full truncate text-muted-foreground text-xs">
                            to {m.to.map((p) => (p.email === mailbox.email ? "us" : p.name)).join(", ")}
                            {m.cc?.length ? `, cc ${m.cc.map((p) => p.name).join(", ")}` : ""}
                          </span>
                        </header>
                        <p className="whitespace-pre-line text-pretty break-words text-sm leading-relaxed">
                          <Highlight query={query} text={m.body} />
                        </p>
                        {m.attachments?.length ? (
                          <ul aria-label="Attachments" className="flex flex-wrap gap-2">
                            {m.attachments.map((a) => (
                              <li className="flex h-9 max-w-64 items-center gap-2 rounded-lg border bg-background px-2.5" key={a.id}>
                                <FileIcon name={a.name} />
                                <span className="min-w-0 truncate text-xs" title={a.name}>
                                  {a.name}
                                </span>
                                <span className="shrink-0 text-2xs text-muted-foreground tabular-nums">{fileSize(a.size)}</span>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </div>
                    </article>
                  ) : (
                    <button
                      className="focus-ring flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/40"
                      onClick={() => onExpand([m.id])}
                      type="button"
                    >
                      <GradientAvatar name={sender(m) === "You" ? me : sender(m)} size="md" />
                      <span className="w-28 shrink-0 truncate font-medium text-sm">{sender(m)}</span>
                      <span className="min-w-0 flex-1 truncate text-muted-foreground text-sm">{m.body.replace(/\s+/g, " ")}</span>
                      {m.attachments?.length ? <PaperclipIcon className="size-3 shrink-0 text-muted-foreground" /> : null}
                      <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{mailDateTime(m.at).split(", ").slice(0, 2).join(", ")}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </>
  );
}
