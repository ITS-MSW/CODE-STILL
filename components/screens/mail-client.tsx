"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { DatePicker } from "@/components/base/date-picker";
import { ContentSwap } from "@/components/base/content-swap";
import { FileIcon } from "@/components/base/file-icon";
import { FileDropZone, FileTrigger } from "@/components/base/file-trigger";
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
  ForwardIcon,
  ReplyAllIcon,
  ReplyIcon,
  StarIcon,
  TagIcon,
  TelescopeIcon,
  Trash2Icon,
  Undo2Icon,
  UserIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuCheckboxItem, MenuContent, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { StatusDot, type StatusTone } from "@/components/base/status-pill";
import { Tag } from "@/components/base/tag";
import { TimePicker } from "@/components/base/time-picker";
import { TagInput } from "@/components/base/tag-input";
import { SelectionBar } from "@/components/blocks/selection-bar";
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
  /** The file itself, for attachments added in the composer, so the host can upload it. */
  file?: File;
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

/** A message that went out: the conversation it joined (or started), the draft it came from, and the message as added. */
export interface MailSend {
  threadId: string;
  draft: MailDraft;
  message: MailMessage;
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
  /** A message went out, once its undo window closed. A new message starts a conversation under Sent. */
  onSend?: (send: MailSend) => void;
  /** A draft was set to go out by itself at `at`, or taken off the schedule (`null`). The host sends it then. */
  onSchedule?: (threadId: string, draft: MailDraft, at: string | null) => void;
  /** A draft was kept (the composer closed with something in it) or thrown away (`null`). */
  onDraftChange?: (threadId: string, draft: MailDraft | null) => void;
  /** Seconds a sent message waits, with Undo, before it goes. 0 sends at once. Defaults to 5. */
  undoSendSeconds?: number;
  /** Mail that arrives after the mailbox opened. Pass a new array to push more: ids it doesn't have yet slide in at the top. */
  incoming?: MailThread[];
  /** The new-message composer, controlled: true opens a blank one, false closes it and keeps what it holds as a draft. Leave it out and C and New message open it as before. */
  composing?: boolean;
  /** The new-message composer opened or closed from inside: C, New message, send, schedule, discard, close, or undo bringing it back. */
  onComposingChange?: (open: boolean) => void;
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

const isoDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

/** Ready times to send later from `now`: later today when there is room, tomorrow morning and afternoon, and next Monday. */
export function mailLaterPicks(now: string) {
  const n = parts(now);
  const weekday = new Date(n.day * 86_400_000).getUTCDay();
  const monday = n.day + ((8 - weekday) % 7 || 7);
  const picks = [
    { at: `${isoDay(n.day + 1)}T09:00`, label: "Tomorrow morning" },
    { at: `${isoDay(n.day + 1)}T14:00`, label: "Tomorrow afternoon" },
    { at: `${isoDay(monday)}T09:00`, label: "Monday morning" },
  ];
  if (n.time < "15:00") picks.unshift({ at: `${isoDay(n.day)}T${String(Number(n.time.slice(0, 2)) + 3).padStart(2, "0")}:00`, label: "Later today" });
  return picks.filter((p, i) => picks.findIndex((x) => x.at === p.at) === i).slice(0, 3);
}

/** "Tue, Dec 29, 09:12". */
export function mailDateTime(at: string) {
  const a = parts(at);
  return `${WEEKDAYS[new Date(a.day * 86_400_000).getUTCDay()]}, ${MONTHS[a.m - 1]} ${a.d}, ${a.time}`;
}

const fileSize = (bytes: number) => (bytes < 1000 ? `${bytes} B` : bytes < 1_000_000 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName) || Boolean(el.closest("[role=menu], [role=dialog], [role=listbox]")));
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
/** The message being written: `fresh` until it is first kept, `floating` for a new message over the mailbox. */
type Compose = { threadId: string; draft: MailDraft; floating: boolean; fresh: boolean };
type Sending = Compose & { message: MailMessage };
const NO_SNIPPETS: MailSnippet[] = [];
const BLANK: MailDraft = { attachments: [], body: "", cc: [], mode: "new", subject: "", to: [] };
const prefixed = (prefix: string, subject: string) => (subject.toLowerCase().startsWith(prefix.toLowerCase()) ? subject : `${prefix} ${subject}`);

/** A reply, reply to all or forward of a conversation's latest message, keeping any text already written. */
export function mailReplyDraft(t: MailThread, mode: Exclude<MailDraftMode, "new">, mailbox: MailPerson, keep?: Pick<MailDraft, "body" | "attachments">): MailDraft {
  const last = t.messages.at(-1);
  const ours = (p: MailPerson) => p.email.toLowerCase() === mailbox.email.toLowerCase();
  const back = !last ? [] : ours(last.from) ? last.to : [last.from];
  const body = keep?.body ?? "";
  if (mode === "forward") {
    const quoted = last ? `\n\n---------- Forwarded message ----------\nFrom: ${last.from.name} <${last.from.email}>\nDate: ${mailDateTime(last.at)}\nSubject: ${t.subject}\n\n${last.body}` : "";
    return { attachments: keep?.attachments ?? last?.attachments ?? [], body: keep ? body : quoted, cc: [], mode, subject: prefixed("Fwd:", t.subject), to: [] };
  }
  const unique = (list: MailPerson[]) => list.filter((p, i) => !ours(p) && list.findIndex((x) => x.email === p.email) === i);
  const to = mode === "replyAll" ? unique([...back, ...(last?.to ?? [])]) : unique(back);
  const cc = mode === "replyAll" ? unique(last?.cc ?? []).filter((p) => !to.some((x) => x.email === p.email)) : [];
  return { attachments: keep?.attachments ?? [], body, cc, mode, subject: prefixed("Re:", t.subject), to };
}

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
  snippets = NO_SNIPPETS,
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
  onSend,
  onSchedule,
  onDraftChange,
  undoSendSeconds = 5,
  incoming,
  composing,
  onComposingChange,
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
  // Conversations picked with X, ⌘-click or Shift-click, for acting on several at once.
  const [picked, setPicked] = React.useState<ReadonlySet<string>>(() => new Set());
  const [toast, setToast] = React.useState<Toast | null>(null);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  const [compose, setCompose] = React.useState<Compose | null>(null);
  // A sent message waits here, with a countdown and Undo, before it joins the conversation.
  const [sending, setSending] = React.useState<Sending | null>(null);
  const [left, setLeft] = React.useState(0);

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
  const open = shown.find((t) => t.id === openId) ?? items.find((t) => t.id === openId && (inMailFolder(t, folder) || compose?.threadId === t.id)) ?? null;
  const index = shown.findIndex((t) => t.id === open?.id);
  const pickedShown = shown.filter((t) => picked.has(t.id));
  const clearPicked = React.useCallback(() => setPicked(new Set()), []);
  const togglePick = (id: string) =>
    setPicked((p) => {
      const next = new Set(p);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  /** Picks every conversation between the open one and `id`. */
  const pickRange = (id: string) => {
    const to = shown.findIndex((t) => t.id === id);
    const from = index === -1 ? to : index;
    const [a, b] = from < to ? [from, to] : [to, from];
    setPicked((p) => new Set([...p, ...shown.slice(a, b + 1).map((t) => t.id)]));
  };
  const readPicked = () => {
    const read = pickedShown.some((t) => t.unread);
    setItems((all) => all.map((t) => (picked.has(t.id) ? { ...t, unread: !read } : t)));
    for (const t of pickedShown) if (Boolean(t.unread) === read) onRead?.(t.id, read);
    clearPicked();
  };

  const counts: Partial<Record<MailFolder, number>> = {
    drafts: items.filter((t) => inMailFolder(t, "drafts")).length,
    inbox: items.filter((t) => t.folder === "inbox" && t.unread).length,
    scheduled: items.filter((t) => inMailFolder(t, "scheduled")).length,
  };

  const contacts = React.useMemo(() => {
    const seen = new Map<string, MailPerson>();
    for (const t of items)
      for (const p of [...t.messages.flatMap((m) => [m.from, ...m.to, ...(m.cc ?? [])]), ...(t.draft?.to ?? [])])
        if (p.email.toLowerCase() !== mailbox.email.toLowerCase() && !seen.has(p.email.toLowerCase())) seen.set(p.email.toLowerCase(), p);
    return [...seen.values()];
  }, [items, mailbox.email]);

  const focusRoot = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  const update = (id: string, patch: Partial<MailThread>) => setItems((all) => all.map((t) => (t.id === id ? { ...t, ...patch } : t)));

  const select = (id: string | undefined, { focus = true, read = true } = {}) => {
    if (!id) return;
    if (id !== openId) {
      setOpenValue(id);
      setExpanded(new Set());
      if (compose && !compose.floating && compose.threadId !== id) keep(compose);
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
    if (compose && !compose.floating) keep(compose);
    setReading(false);
    setLabel(null);
    setPicked(new Set());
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
    setPicked((p) => (p.size ? new Set([...p].filter((id) => !ids.includes(id))) : p));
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

  /* Writing ---------------------------------------------------------- */

  /** Keeps what the composer holds as the conversation's draft, and closes it. */
  function keep(c: Compose) {
    setCompose(null);
    const had = items.find((t) => t.id === c.threadId);
    if (hasContent(c.draft)) {
      if (had) update(c.threadId, { draft: c.draft, subject: had.messages.length ? had.subject : c.draft.subject });
      else setItems((all) => [{ draft: c.draft, folder: "drafts", id: c.threadId, messages: [], subject: c.draft.subject }, ...all]);
      onDraftChange?.(c.threadId, c.draft);
    } else if (had?.draft) {
      if (had.messages.length) update(c.threadId, { draft: undefined });
      else setItems((all) => all.filter((t) => t.id !== c.threadId));
      onDraftChange?.(c.threadId, null);
    }
  }

  const closeCompose = () => {
    if (compose) keep(compose);
    focusRoot();
  };

  const startNew = () => {
    if (compose?.floating) return;
    if (compose) keep(compose);
    setCompose({ draft: BLANK, floating: true, fresh: true, threadId: `draft-${Date.now()}` });
  };

  // The host opens and closes the new-message composer through `composing`; what happens inside is handed back once, never echoed.
  const isComposing = compose?.floating === true;
  const latestComposing = React.useRef(composing);
  const composingListener = React.useRef(onComposingChange);
  React.useEffect(() => {
    latestComposing.current = composing;
    composingListener.current = onComposingChange;
  });
  const followHost = React.useEffectEvent((want: boolean) => {
    if (want && !isComposing) startNew();
    else if (!want && isComposing) closeCompose();
  });
  // A frame later, so closing can hand the kept draft to the host outside its own render.
  React.useEffect(() => {
    if (composing === undefined) return;
    const frame = requestAnimationFrame(() => followHost(composing));
    return () => cancelAnimationFrame(frame);
  }, [composing]);
  const reportedComposing = React.useRef(isComposing);
  React.useEffect(() => {
    if (reportedComposing.current === isComposing) return;
    reportedComposing.current = isComposing;
    if (latestComposing.current !== isComposing) composingListener.current?.(isComposing);
  }, [isComposing, reportedComposing]);

  const startReply = (t: MailThread, mode: Exclude<MailDraftMode, "new">) => {
    if (t.scheduledFor) {
      unschedule(t, true);
      return;
    }
    if (compose?.threadId === t.id) {
      if (compose.draft.mode !== mode) changeMode(mode);
      return;
    }
    if (compose) keep(compose);
    const draft = t.draft ?? mailReplyDraft(t, mode, mailbox);
    setCompose({ draft: t.draft && t.draft.mode !== mode && t.messages.length ? mailReplyDraft(t, mode, mailbox, t.draft) : draft, floating: false, fresh: false, threadId: t.id });
  };

  function changeMode(mode: MailDraftMode) {
    const t = items.find((x) => x.id === compose?.threadId);
    if (!compose || !t || mode === "new") return;
    setCompose({ ...compose, draft: mailReplyDraft(t, mode, mailbox, compose.draft) });
  }

  const discard = () => {
    if (!compose) return;
    const c = compose;
    const before = items.find((t) => t.id === c.threadId);
    setCompose(null);
    if (before?.draft) {
      if (before.messages.length) update(c.threadId, { draft: undefined });
      else setItems((all) => all.filter((t) => t.id !== c.threadId));
      onDraftChange?.(c.threadId, null);
    }
    focusRoot();
    if (!hasContent(c.draft)) return;
    setToast({
      id: Date.now(),
      text: "Draft discarded",
      undo: () => {
        setCompose(c);
        if (before?.draft) {
          setItems((all) => (all.some((t) => t.id === before.id) ? all.map((t) => (t.id === before.id ? before : t)) : [before, ...all]));
          onDraftChange?.(before.id, before.draft);
        }
      },
    });
  };

  /** Adds the message to its conversation, or starts one under Sent, and tells the host. */
  function commit(s: Sending) {
    setSending(null);
    const had = items.find((t) => t.id === s.threadId);
    if (had)
      update(s.threadId, {
        draft: undefined,
        folder: had.folder === "drafts" || had.folder === "scheduled" || had.folder === "trash" ? "sent" : had.folder,
        messages: [...had.messages, s.message],
        scheduledFor: undefined,
        subject: had.messages.length ? had.subject : s.draft.subject,
      });
    else setItems((all) => [{ folder: "sent", id: s.threadId, messages: [s.message], subject: s.draft.subject }, ...all]);
    onSend?.({ draft: s.draft, message: s.message, threadId: s.threadId });
  }

  const send = (c: Compose | null = compose) => {
    if (!c) return;
    if (sending) commit(sending);
    const message: MailMessage = {
      at: now,
      attachments: c.draft.attachments.length ? c.draft.attachments : undefined,
      body: c.draft.body.trim(),
      by: me,
      cc: c.draft.cc.length ? c.draft.cc : undefined,
      from: mailbox,
      id: `${c.threadId}-m${Date.now()}`,
      to: c.draft.to,
    };
    if (compose?.threadId === c.threadId) setCompose(null);
    focusRoot();
    if (undoSendSeconds <= 0) commit({ ...c, message });
    else {
      setSending({ ...c, message });
      setLeft(undoSendSeconds);
    }
  };

  /** Sets the composer's draft to go out by itself, with Undo. */
  const schedule = (at: string) => {
    if (!compose) return;
    const c = compose;
    const had = items.find((t) => t.id === c.threadId);
    setCompose(null);
    if (had) update(c.threadId, { draft: c.draft, scheduledFor: at, subject: had.messages.length ? had.subject : c.draft.subject });
    else setItems((all) => [{ draft: c.draft, folder: "scheduled", id: c.threadId, messages: [], scheduledFor: at, subject: c.draft.subject }, ...all]);
    onSchedule?.(c.threadId, c.draft, at);
    focusRoot();
    setToast({
      id: Date.now(),
      text: `Sends ${mailDateTime(at)}`,
      undo: () => {
        if (had) setItems((all) => all.map((t) => (t.id === had.id ? had : t)));
        else setItems((all) => all.filter((t) => t.id !== c.threadId));
        onSchedule?.(c.threadId, c.draft, null);
        setCompose(c);
      },
    });
  };

  /** Takes a conversation's draft off the schedule, back to Drafts, and opens it when `edit`. */
  const unschedule = (t: MailThread, edit: boolean) => {
    if (!t.draft) return;
    const draft = t.draft;
    update(t.id, { folder: t.folder === "scheduled" ? "drafts" : t.folder, scheduledFor: undefined });
    onSchedule?.(t.id, draft, null);
    if (edit) {
      if (compose) keep(compose);
      setCompose({ draft, floating: false, fresh: false, threadId: t.id });
      return;
    }
    setToast({
      id: Date.now(),
      text: "Moved to Drafts",
      undo: () => {
        update(t.id, { folder: t.folder, scheduledFor: t.scheduledFor });
        onSchedule?.(t.id, draft, t.scheduledFor ?? null);
      },
    });
  };

  const undoSend = () => {
    if (!sending) return false;
    const { message: _sent, ...back } = sending;
    setSending(null);
    if (compose) keep(compose);
    setCompose(back);
    return true;
  };

  // The countdown: one tick a second, and the message goes when it runs out.
  const commitNow = React.useEffectEvent((s: Sending) => commit(s));
  React.useEffect(() => {
    if (!sending) return;
    const tick = setInterval(() => setLeft((n) => n - 1), 1000);
    const go = setTimeout(() => commitNow(sending), undoSendSeconds * 1000);
    return () => {
      clearInterval(tick);
      clearTimeout(go);
    };
  }, [sending, undoSendSeconds]);
  // Leaving the mailbox mid-countdown still sends.
  const pendingRef = React.useRef<Sending | null>(null);
  React.useEffect(() => {
    pendingRef.current = sending;
  }, [sending]);
  const commitOnLeave = React.useEffectEvent(() => {
    if (pendingRef.current) commit(pendingRef.current);
  });
  React.useEffect(() => () => commitOnLeave(), []);

  const onKey = (event: React.KeyboardEvent) => {
    if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey || event.defaultPrevented) return;
    const k = event.key;
    if (k === "/") searchRef.current?.focus();
    else if (k === "j" || k === "ArrowDown") select(shown[Math.min(shown.length - 1, index + 1)]?.id);
    else if (k === "k" || k === "ArrowUp") select(shown[Math.max(0, index - 1)]?.id);
    else if (k === "c") startNew();
    else if (k === "x" && open) togglePick(open.id);
    else if (pickedShown.length && (k === "e" || k === "#" || k === "u")) {
      if (k === "u") readPicked();
      else move(pickedShown.map((t) => t.id), k === "e" ? (folder === "archive" ? "inbox" : "archive") : folder === "trash" ? "inbox" : "trash");
    }
    else if (k === "z") {
      if (!undoSend() && !undo()) return;
    } else if (k === "Escape" && reading) {
      setReading(false);
      if (open) select(open.id, { read: false });
    } else if (!open) return;
    else if (k === "Enter" || k === "o") setReading(true);
    else if (k === "e") archive(open);
    else if (k === "#") remove(open);
    else if (k === "s") star(open);
    else if (k === "u") toggleRead(open);
    else if ((k === "r" || k === "a" || k === "f") && (open.messages.length > 0 || open.draft)) startReply(open, k === "r" ? "reply" : k === "a" ? "replyAll" : "forward");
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
          <div className="flex h-10 items-center gap-2 pl-2">
            <h1 className="mr-auto font-semibold text-base tracking-tight">Mail</h1>
            <Button onClick={startNew} size="sm">
              <PencilIcon /> Compose <Kbd>C</Kbd>
            </Button>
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
        <section aria-label={FOLDER_LABEL[folder]} className={cn("relative flex min-h-0 flex-col border-r max-md:border-r-0", reading && "max-md:hidden")}>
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
              <Button className="ml-auto lg:hidden" onClick={startNew} size="sm">
                <PencilIcon /> Compose
              </Button>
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
                <button aria-label="Clear search" className="focus-ring rounded text-muted-foreground hover:text-foreground" onClick={() => setQuery("")} type="button">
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
                    onSelect={(event) => {
                      if (event.metaKey || event.ctrlKey) togglePick(t.id);
                      else if (event.shiftKey) pickRange(t.id);
                      else {
                        select(t.id, { focus: false });
                        setReading(true);
                      }
                    }}
                    picked={picked.has(t.id)}
                    q={q}
                    query={query}
                    sending={sending?.threadId === t.id}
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
          <SelectionBar className="absolute inset-x-2 bottom-2 gap-2 px-3 py-2" count={pickedShown.length} noun="conversation" onClear={clearPicked}>
            <Button aria-label={folder === "archive" ? "Move to Inbox" : "Archive"} onClick={() => move(pickedShown.map((t) => t.id), folder === "archive" ? "inbox" : "archive")} size="icon" title="Archive (E)" variant="ghost">
              {folder === "archive" ? <InboxIcon /> : <ArchiveIcon />}
            </Button>
            <Button aria-label={folder === "trash" ? "Restore" : "Delete"} onClick={() => move(pickedShown.map((t) => t.id), folder === "trash" ? "inbox" : "trash")} size="icon" title="Delete (#)" variant="ghost">
              {folder === "trash" ? <Undo2Icon /> : <Trash2Icon />}
            </Button>
            <Button aria-label={pickedShown.some((t) => t.unread) ? "Mark read" : "Mark unread"} onClick={readPicked} size="icon" title="Read or unread (U)" variant="ghost">
              {pickedShown.some((t) => t.unread) ? <MailOpenIcon /> : <MailIcon />}
            </Button>
          </SelectionBar>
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
                now={now}
                onReply={(mode) => startReply(open, mode)}
                onSendNow={() => open.draft && send({ draft: open.draft, floating: false, fresh: false, threadId: open.id })}
                onUnschedule={(edit) => unschedule(open, edit)}
                onToggleRead={() => toggleRead(open)}
                pending={sending?.threadId === open.id ? sending.message : undefined}
                query={query}
                team={team}
                thread={open}
                writing={
                  compose && !compose.floating && compose.threadId === open.id ? (
                    <Composer
                      canSwitch={open.messages.length > 0}
                      contacts={contacts}
                      draft={compose.draft}
                      onChange={(draft) => setCompose({ ...compose, draft })}
                      onClose={closeCompose}
                      onDiscard={discard}
                      extra={<SendLater now={now} onSchedule={schedule} ready={canSend(compose.draft)} />}
                      onMode={changeMode}
                      onSend={() => send()}
                      snippets={snippets}
                    />
                  ) : null
                }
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
        {compose?.floating && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute right-3 bottom-3 z-30 flex max-h-[calc(100%-1.5rem)] w-[min(34rem,calc(100%-1.5rem))] flex-col *:min-h-0 max-sm:inset-x-2 max-sm:bottom-2 max-sm:w-auto"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : 8 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <Composer
              canSwitch={false}
              contacts={contacts}
              draft={compose.draft}
              extra={<SendLater now={now} onSchedule={schedule} ready={canSend(compose.draft)} />}
              floating
              onChange={(draft) => setCompose({ ...compose, draft })}
              onClose={closeCompose}
              onDiscard={discard}
              onMode={changeMode}
              onSend={() => send()}
              snippets={snippets}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {sending && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 overflow-hidden rounded-full border bg-popover py-1 pr-1.5 pl-3 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={sending.message.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="flex items-center gap-2 text-muted-foreground">
              Sending
              <span className="w-3 font-mono text-foreground text-xs tabular-nums">{Math.max(left, 0)}</span>
            </span>
            <button className="focus-ring flex h-6 items-center gap-1.5 rounded-full px-2 font-medium text-primary transition-colors hover:bg-primary/10" onClick={undoSend} type="button">
              Undo <Kbd className="max-sm:hidden">Z</Kbd>
            </button>
            {!reduce && (
              <motion.span
                animate={{ scaleX: 0 }}
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-px origin-left bg-primary/50"
                initial={{ scaleX: 1 }}
                transition={{ duration: undoSendSeconds, ease: "linear" }}
              />
            )}
          </motion.div>
        )}
      </AnimatePresence>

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
            <button aria-label="Dismiss" className="focus-ring -m-1 shrink-0 rounded-full p-1 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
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
  sending: boolean;
  picked: boolean;
  onSelect: (event: React.MouseEvent) => void;
}

function ThreadRow({ thread: t, active, fresh, folder, labelById, mailbox, me, now, q, query, sending, picked, onSelect }: ThreadRowProps) {
  const last = t.messages.at(-1);
  const preview = folder === "drafts" || folder === "scheduled" || !last ? (t.draft?.body ?? "") : last.body;
  const files = t.messages.reduce((n, m) => n + (m.attachments?.length ?? 0), 0);
  const tags = (t.labels ?? []).map((id) => labelById.get(id)).filter((l): l is MailLabel => Boolean(l));
  return (
    <button
      aria-current={active}
      aria-pressed={picked}
      className={cn(
        "focus-ring group flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors duration-75",
        picked ? "bg-primary/10 ring-1 ring-primary/30 ring-inset" : active ? "bg-selected/60" : fresh ? "bg-primary/8 duration-(--duration-slow)" : "hover:bg-accent/50",
      )}
      data-id={t.id}
      onClick={onSelect}
      type="button"
    >
      <span className="flex items-center gap-2 text-sm">
        {picked ? (
          <CheckIcon aria-label="Picked" className="-mx-[3px] size-3 shrink-0 text-primary" variant="stroke" />
        ) : (
          <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", t.unread ? "bg-primary" : "bg-transparent")} />
        )}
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
        {sending ? (
          <span className="shrink-0 font-medium text-primary text-xs">Sending</span>
        ) : (
          t.draft &&
          folder !== "drafts" &&
          folder !== "scheduled" &&
          (t.scheduledFor ? <span className="shrink-0 font-medium text-primary text-xs">Scheduled</span> : <span className="shrink-0 font-medium text-destructive-foreground text-xs">Draft</span>)
        )}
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
  onReply: (mode: Exclude<MailDraftMode, "new">) => void;
  onSendNow: () => void;
  onUnschedule: (edit: boolean) => void;
  now: string;
  onOpenRecord?: (record: MailRecord) => void;
  /** The composer, when a reply to this conversation is being written. */
  writing: React.ReactNode;
  /** A message waiting out its undo window. */
  pending?: MailMessage;
}

function ThreadView({ thread: t, expanded, labels, labelById, mailbox, me, team, query, writing, pending, now, onBack, onArchive, onDelete, onStar, onToggleRead, onAssign, onLabel, onExpand, onReply, onSendNow, onUnschedule, onOpenRecord }: ThreadViewProps) {
  const sender = (m: MailMessage) => (m.from.email === mailbox.email ? (m.by === me ? "You" : (m.by ?? mailbox.name)) : m.from.name);
  const everyone = [...new Set(t.messages.flatMap((m) => [m.from, ...m.to, ...(m.cc ?? [])]).map((p) => (p.email === mailbox.email ? mailbox.name : p.name)))];
  const tags = (t.labels ?? []).map((id) => labelById.get(id)).filter((l): l is MailLabel => Boolean(l));
  const latest = t.messages.length - 1;
  const reduce = useReducedMotion();
  // Brings the composer into view once, when it opens.
  const toComposer = React.useCallback(
    (el: HTMLDivElement | null) => {
      const scroller = el?.parentElement;
      scroller?.scrollTo({ behavior: reduce ? "auto" : "smooth", top: scroller.scrollHeight });
    },
    [reduce],
  );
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

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
        {t.messages.length === 0 ? null : (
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

        {pending && (
          <article aria-label="Sending" className="flex gap-3 rounded-xl border border-dashed bg-card/60 px-4 py-3 opacity-70">
            <GradientAvatar className="mt-0.5" name={me} size="lg" />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-2 text-xs">
                <span className="font-medium text-sm">You</span>
                <span className="text-primary">Sending</span>
              </p>
              <p className="mt-1 line-clamp-3 whitespace-pre-line text-pretty break-words text-sm">{pending.body}</p>
            </div>
          </article>
        )}

        {writing ? (
          <div className="scroll-mb-4" ref={toComposer}>
            {writing}
          </div>
        ) : pending ? null : t.draft && t.scheduledFor ? (
          <div className="flex flex-col gap-2 rounded-xl border border-primary/30 border-dashed bg-primary/4 px-4 py-3">
            <span className="flex flex-wrap items-center gap-2 text-xs">
              <ClockIcon className="size-3.5 text-primary" />
              <span className="font-medium text-primary tabular-nums">Sends {mailDateTime(t.scheduledFor)}</span>
              <span className="truncate text-muted-foreground">{t.draft.to.length ? `To ${t.draft.to.map((p) => p.name).join(", ")}` : "No recipients"}</span>
            </span>
            {t.messages.length === 0 && <span className="font-medium text-sm">{t.draft.subject || "No subject"}</span>}
            <p className="line-clamp-4 whitespace-pre-line text-pretty text-muted-foreground text-sm">{t.draft.body}</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <Button onClick={onSendNow} size="sm" variant="outline">
                <SendIcon /> Send now
              </Button>
              <Button onClick={() => onUnschedule(true)} size="sm" variant="ghost">
                <PencilIcon /> Edit
              </Button>
              <Button onClick={() => onUnschedule(false)} size="sm" variant="ghost">
                <XIcon variant="stroke" /> Don't send
              </Button>
              {t.scheduledFor < now && <span className="ml-auto self-center text-warning-foreground text-xs">Past due</span>}
            </div>
          </div>
        ) : t.draft ? (
          <button
            className="focus-ring group flex flex-col gap-1 rounded-xl border border-dashed bg-card px-4 py-3 text-left transition-colors hover:border-border-strong"
            onClick={() => onReply(t.draft?.mode === "new" || !t.draft ? "reply" : t.draft.mode)}
            type="button"
          >
            <span className="flex items-center gap-2 text-xs">
              <span className="font-medium text-destructive-foreground">Draft</span>
              <span className="truncate text-muted-foreground">{t.draft.to.length ? `To ${t.draft.to.map((p) => p.name).join(", ")}` : "No recipients"}</span>
              <span className="ml-auto flex items-center gap-1.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                <PencilIcon className="size-3.5" /> Edit <Kbd>R</Kbd>
              </span>
            </span>
            {t.messages.length === 0 && <span className="font-medium text-sm">{t.draft.subject || "No subject"}</span>}
            <span className="line-clamp-3 whitespace-pre-line text-pretty text-muted-foreground text-sm">{t.draft.body || "Empty"}</span>
          </button>
        ) : t.messages.length > 0 && t.folder !== "trash" ? (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => onReply("reply")} variant="outline">
              <ReplyIcon /> Reply <Kbd className="max-sm:hidden">R</Kbd>
            </Button>
            {t.messages.some((m) => m.to.length + (m.cc?.length ?? 0) > 1) && (
              <Button onClick={() => onReply("replyAll")} variant="outline">
                <ReplyAllIcon /> Reply all <Kbd className="max-sm:hidden">A</Kbd>
              </Button>
            )}
            <Button onClick={() => onReply("forward")} variant="outline">
              <ForwardIcon /> Forward <Kbd className="max-sm:hidden">F</Kbd>
            </Button>
          </div>
        ) : null}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Composer                                                            */
/* ------------------------------------------------------------------ */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MODE_LABEL: Record<MailDraftMode, string> = { forward: "Forward", new: "New message", reply: "Reply", replyAll: "Reply all" };
// Keyline has Reply, Reply all and Forward glyphs; until icons.tsx exports them, the closest ones stand in.
const MODE_ICON: Record<MailDraftMode, typeof InboxIcon> = { forward: ForwardIcon, new: PencilIcon, reply: ReplyIcon, replyAll: ReplyAllIcon };

/** Whether a draft can go: someone to send it to, every address well formed, and something said. */
const canSend = (d: MailDraft) => d.to.length > 0 && [...d.to, ...d.cc].every((p) => EMAIL.test(p.email)) && Boolean(d.body.trim());

/** Whether a draft holds anything worth keeping. */
const hasContent = (d: MailDraft) => Boolean(d.body.trim() || d.attachments.length || (d.mode === "new" && (d.subject.trim() || d.to.length)));

interface ComposerProps {
  draft: MailDraft;
  contacts: MailPerson[];
  snippets: MailSnippet[];
  /** The conversation has messages, so the mode can switch between reply, reply all and forward. */
  canSwitch: boolean;
  floating?: boolean;
  onChange: (draft: MailDraft) => void;
  onMode: (mode: MailDraftMode) => void;
  onSend: () => void;
  onClose: () => void;
  onDiscard: () => void;
  /** Extra controls beside Send, like Send later. */
  extra?: React.ReactNode;
}

function Composer({ draft, contacts, snippets, canSwitch, floating, onChange, onMode, onSend, onClose, onDiscard, extra }: ComposerProps) {
  const body = React.useRef<HTMLTextAreaElement>(null);
  const box = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // A reply starts in the message; a new message or a forward starts at To.
  const focusFirst = React.useEffectEvent(() => {
    if (draft.to.length) {
      body.current?.focus();
      body.current?.setSelectionRange(draft.body.length, draft.body.length);
    } else box.current?.querySelector<HTMLInputElement>("input")?.focus();
  });
  React.useEffect(() => focusFirst(), []);
  const [cc, setCc] = React.useState(draft.cc.length > 0);
  const [picking, setPicking] = React.useState(false);
  const [rejected, setRejected] = React.useState<string | null>(null);

  // Names stand in for addresses the mailbox already knows; unknown ones show as typed.
  const byEmail = new Map(contacts.map((p) => [p.email.toLowerCase(), p]));
  const nameCount = new Map<string, number>();
  for (const p of contacts) nameCount.set(p.name, (nameCount.get(p.name) ?? 0) + 1);
  const toTag = (p: MailPerson) => (byEmail.has(p.email.toLowerCase()) && nameCount.get(p.name) === 1 ? p.name : p.email);
  const fromTag = (tag: string): MailPerson => contacts.find((p) => p.name === tag) ?? byEmail.get(tag.toLowerCase()) ?? { email: tag, name: tag };
  const validate = (tag: string) => (contacts.some((p) => p.name === tag) || EMAIL.test(tag) ? undefined : "Not an email address");
  const bad = [...draft.to, ...draft.cc].some((p) => !EMAIL.test(p.email));
  const ready = canSend(draft);
  const suggestions = contacts.filter((p) => !draft.to.some((x) => x.email === p.email)).slice(0, 4);

  const set = (patch: Partial<MailDraft>) => onChange({ ...draft, ...patch });
  const insert = (text: string) => {
    const el = body.current;
    const first = firstName(draft.to[0]?.name ?? "");
    const filled = text.replaceAll("{first}", first.includes("@") ? "there" : first || "there");
    if (!draft.body.trim() || !el) {
      set({ body: filled });
      requestAnimationFrame(() => body.current?.focus());
      return;
    }
    const at = el.selectionStart ?? draft.body.length;
    set({ body: `${draft.body.slice(0, at)}${filled}${draft.body.slice(at)}` });
    requestAnimationFrame(() => {
      body.current?.focus();
      body.current?.setSelectionRange(at + filled.length, at + filled.length);
    });
  };
  const attach = (files: File[]) => set({ attachments: [...draft.attachments, ...files.map((file, i) => ({ file, id: `f-${Date.now()}-${i}`, name: file.name, size: file.size }))] });

  const ModeIcon = MODE_ICON[draft.mode];
  return (
    <div className="contents" ref={box}>
      <FileTrigger multiple onSelect={attach} onReject={(r) => setRejected(r[0]?.file.name ?? null)}>
        {({ open: pick, dragging }) => (
          <FileDropZone
            className={cn("relative flex min-h-0 flex-col rounded-xl border bg-card transition-[border-color,box-shadow]", floating ? "shadow-lg" : "shadow-xs", dragging && "border-primary/60 ring-3 ring-primary/15")}
            onKeyDown={(event) => {
              if (event.key === "Escape" && !event.defaultPrevented && !(event.target instanceof HTMLElement && event.target.closest("[role=dialog], [role=listbox], [role=menu]"))) {
                event.preventDefault();
                event.stopPropagation();
                onClose();
              } else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                if (ready) onSend();
              } else if (event.key === "/" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                setPicking(true);
              }
            }}
          >
            <div className="flex h-10 shrink-0 items-center gap-1 border-b px-2">
              {canSwitch ? (
                <Menu>
                  <MenuTrigger render={<Button size="sm" variant="ghost" />}>
                    <ModeIcon className="text-muted-foreground" />
                    {MODE_LABEL[draft.mode]}
                    <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
                  </MenuTrigger>
                  <MenuContent className="w-44">
                    {(["reply", "replyAll", "forward"] as const).map((m) => {
                      const Icon = MODE_ICON[m];
                      return (
                        <MenuItem key={m} onSelect={() => onMode(m)} shortcut={m === "reply" ? "R" : m === "replyAll" ? "A" : "F"} value={m}>
                          <MenuItemIcon>
                            <Icon />
                          </MenuItemIcon>
                          {MODE_LABEL[m]}
                        </MenuItem>
                      );
                    })}
                  </MenuContent>
                </Menu>
              ) : (
                <span className="flex items-center gap-1.5 px-2 font-medium text-sm">
                  <ModeIcon className="size-4 text-muted-foreground" />
                  {MODE_LABEL[draft.mode]}
                </span>
              )}
              <Button aria-label="Close and keep draft" className="ml-auto" onClick={onClose} size="icon-sm" title="Close (Esc)" variant="ghost">
                <XIcon variant="stroke" />
              </Button>
            </div>

            <div className="flex flex-col gap-1.5 border-b px-3 py-2">
              <div className="flex items-start gap-2">
                <span className="w-12 shrink-0 pt-1.5 text-muted-foreground text-xs">To</span>
                <TagInput
                  aria-label="To"
                  className="min-w-0 flex-1"
                  onValueChange={(tags) => set({ to: tags.map(fromTag) })}
                  placeholder={draft.to.length ? "" : "Name or email"}
                  validate={validate}
                  value={draft.to.map(toTag)}
                />
                {!cc && (
                  <Button className="mt-0.5 shrink-0" onClick={() => setCc(true)} size="xs" variant="ghost">
                    Cc
                  </Button>
                )}
              </div>
              {draft.to.length === 0 && suggestions.length > 0 && (
                <div className="flex items-center gap-1 scrollbar-none overflow-x-auto overflow-y-hidden pl-14">
                  {suggestions.map((p) => (
                    <button
                      className="focus-ring flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2 text-xs transition-colors hover:bg-accent"
                      key={p.email}
                      onClick={() => set({ to: [...draft.to, p] })}
                      title={p.email}
                      type="button"
                    >
                      <GradientAvatar name={p.name} size="xs" />
                      {p.name}
                    </button>
                  ))}
                </div>
              )}
              {cc && (
                <div className="flex items-start gap-2">
                  <span className="w-12 shrink-0 pt-1.5 text-muted-foreground text-xs">Cc</span>
                  <TagInput
                    aria-label="Cc"
                    className="min-w-0 flex-1"
                    onValueChange={(tags) => set({ cc: tags.map(fromTag) })}
                    placeholder=""
                    validate={validate}
                    value={draft.cc.map(toTag)}
                  />
                </div>
              )}
              {(draft.mode === "new" || draft.mode === "forward") && (
                <div className="flex items-center gap-2">
                  <span className="w-12 shrink-0 text-muted-foreground text-xs">Subject</span>
                  <Input aria-label="Subject" className="flex-1" onChange={(event) => set({ subject: event.target.value })} value={draft.subject} />
                </div>
              )}
            </div>

            <textarea
              aria-label="Message"
              className={cn("field-sizing-content w-full resize-none bg-transparent px-4 py-3 text-sm leading-relaxed outline-none placeholder:text-muted-foreground", floating ? "min-h-40 max-h-[45dvh]" : "min-h-28 max-h-72")}
              onChange={(event) => set({ body: event.target.value })}
              placeholder="Write"
              ref={body}
              value={draft.body}
            />

            {(draft.attachments.length > 0 || rejected) && (
              <ul aria-label="Attachments" className="flex flex-wrap gap-1.5 px-3 pb-2">
                <AnimatePresence initial={false}>
                  {draft.attachments.map((a) => (
                    <motion.li
                      animate={{ opacity: 1, scale: 1 }}
                      className="flex h-7 max-w-56 items-center gap-1.5 rounded-md border bg-background pr-1 pl-2"
                      exit={{ opacity: 0, scale: 0.96, transition: { duration: duration.fast } }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                      key={a.id}
                      transition={{ duration: duration.fast, ease: ease.out }}
                    >
                      <FileIcon name={a.name} />
                      <span className="min-w-0 truncate text-xs" title={a.name}>
                        {a.name}
                      </span>
                      <span className="shrink-0 text-2xs text-muted-foreground tabular-nums">{fileSize(a.size)}</span>
                      <button aria-label={`Remove ${a.name}`} className="focus-ring flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:text-foreground" onClick={() => set({ attachments: draft.attachments.filter((x) => x.id !== a.id) })} type="button">
                        <XIcon className="size-3" variant="stroke" />
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
                {rejected && <li className="flex h-7 items-center text-destructive-foreground text-xs">{rejected} can't be attached</li>}
              </ul>
            )}

            <div className="flex shrink-0 items-center gap-1 border-t px-2 py-1.5">
              <Button aria-label="Attach files" onClick={pick} size="icon-sm" title="Attach, or drop files here" variant="ghost">
                <PaperclipIcon />
              </Button>
              {snippets.length > 0 && <SnippetPicker onOpenChange={setPicking} onPick={insert} open={picking} snippets={snippets} />}
              <Button aria-label="Discard draft" onClick={onDiscard} size="icon-sm" title="Discard" variant="ghost">
                <Trash2Icon />
              </Button>
              <span className="ml-auto flex items-center gap-1">
                {extra}
                <Button disabled={!ready} onClick={onSend} size="sm" title={draft.to.length === 0 ? "Add a recipient" : bad ? "Fix the addresses in red" : undefined} variant="secondary">
                  <SendIcon /> Send <Kbd className="max-sm:hidden">⌘↵</Kbd>
                </Button>
              </span>
            </div>
            {dragging && (
              <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-card/80 font-medium text-primary text-sm">
                <PaperclipIcon className="mr-1.5 size-4" /> Drop to attach
              </div>
            )}
          </FileDropZone>
        )}
      </FileTrigger>
    </div>
  );
}

/** Ready-made messages to drop in at the caret, searchable. */
function SnippetPicker({ snippets, open, onOpenChange, onPick }: { snippets: MailSnippet[]; open: boolean; onOpenChange: (open: boolean) => void; onPick: (body: string) => void }) {
  const [find, setFind] = React.useState("");
  const [active, setActive] = React.useState(0);
  const f = find.trim().toLowerCase();
  const list = snippets.filter((s) => !f || `${s.name} ${s.body}`.toLowerCase().includes(f));
  const pick = (s: MailSnippet | undefined) => {
    if (!s) return;
    onOpenChange(false);
    setFind("");
    onPick(s.body);
  };
  return (
    <Popover
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) setActive(0);
      }}
      open={open}
    >
      <PopoverTrigger render={<Button aria-label="Insert a template" size="icon-sm" title="Templates (⌘/)" variant="ghost" />}>
        <FileTextIcon />
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-80 flex-col gap-1 p-1.5" side="top">
        <Input
          aria-label="Find a template"
          onChange={(event) => {
            setFind(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => (list.length ? (i + (event.key === "ArrowDown" ? 1 : -1) + list.length) % list.length : 0));
            } else if (event.key === "Enter") {
              event.preventDefault();
              pick(list[active]);
            }
          }}
          placeholder="Templates"
          value={find}
        />
        <ul aria-label="Templates" className="flex max-h-64 flex-col overflow-y-auto">
          {list.map((s, i) => (
            <li key={s.id}>
              <button
                className={cn("flex w-full flex-col gap-0.5 rounded-md px-2.5 py-1.5 text-left transition-colors duration-75", i === active ? "bg-accent" : "hover:bg-accent/60")}
                onClick={() => pick(s)}
                onPointerMove={() => setActive(i)}
                tabIndex={-1}
                type="button"
              >
                <span className="font-medium text-sm">
                  <Highlight query={find} text={s.name} />
                </span>
                <span className="line-clamp-1 text-muted-foreground text-xs">{s.body.replace(/\s+/g, " ").replace(/^Hi \{first\}, /, "")}</span>
              </button>
            </li>
          ))}
          {list.length === 0 && <li className="px-2.5 py-3 text-center text-muted-foreground text-xs">No templates</li>}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** Picks when a draft goes out by itself: a ready time, or any day and time from now on. */
function SendLater({ now, ready, onSchedule }: { now: string; ready: boolean; onSchedule: (at: string) => void }) {
  const picks = mailLaterPicks(now);
  const today = now.slice(0, 10);
  const [open, setOpen] = React.useState(false);
  const [day, setDay] = React.useState<string | null>(() => isoDay(parts(now).day + 1));
  const [time, setTime] = React.useState<string | null>("09:00");
  const at = day && time ? `${day}T${time}` : null;
  const later = Boolean(at && at > now);
  const go = (when: string) => {
    setOpen(false);
    onSchedule(when);
  };
  return (
    <Popover onOpenChange={setOpen} open={open}>
      <PopoverTrigger render={<Button aria-label="Send later" disabled={!ready} size="icon-sm" title="Send later" variant="ghost" />}>
        <ClockIcon />
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-80 flex-col gap-1 p-1.5" side="top">
        <ul aria-label="Send at" className="flex flex-col">
          {picks.map((p) => (
            <li key={p.at}>
              <button className="focus-ring flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-sm transition-colors duration-75 hover:bg-accent" onClick={() => go(p.at)} type="button">
                {p.label}
                <span className="ml-auto text-muted-foreground text-xs tabular-nums">{mailDateTime(p.at)}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-col gap-2 border-t px-1 pt-2 pb-1">
          <div className="flex gap-2">
            <DatePicker aria-label="Day" className="min-w-0 flex-1" clearable={false} min={today} onValueChange={setDay} quickPicks={false} today={today} value={day} weekStartsOn={1} />
            <TimePicker aria-label="Time" className="w-28" clearable={false} hourCycle={24} invalid={Boolean(at) && !later} onValueChange={setTime} step={15} value={time} />
          </div>
          <Button disabled={!at || !later} onClick={() => at && go(at)} size="sm" variant="secondary">
            {at && later ? `Send ${mailDateTime(at)}` : "Pick a time from now on"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
