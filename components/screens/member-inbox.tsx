"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { CaesuraButton } from "@/components/base/caesura-button";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArchiveIcon, CheckIcon, ClockIcon, InboxIcon, NotebookPenIcon, PanelRightIcon, SearchIcon, StarIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuItemIcon, MenuTrigger } from "@/components/base/menu";
import { Notch, NotchProvider, useNotch } from "@/components/base/notch";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusDot, type StatusTone } from "@/components/base/status-pill";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type InboxTopic = "access" | "billing" | "space" | "guests";
export type InboxFolder = "open" | "snoozed" | "done";
type Folder = InboxFolder;

export interface InboxEntry {
  id: string;
  kind: "in" | "out" | "note";
  who: string;
  at: string;
  text: string;
}

export interface InboxMember {
  plan: string;
  seats: number;
  since: string;
  /** Unpaid amount, already formatted. */
  owes?: string;
  contact: string;
}

export interface InboxMessage {
  id: string;
  from: string;
  company: string;
  location: string;
  subject: string;
  body: string;
  /** When it arrived, in words: "09:12", "Yesterday". */
  at: string;
  /** Minutes the member has been waiting for an answer. */
  waiting: number;
  topic: InboxTopic;
  /** Earlier back and forth, oldest first. The body is the newest message. */
  earlier?: InboxEntry[];
  member?: InboxMember;
  assignee?: string;
  starred?: boolean;
  /** Which folder it sits in. Defaults to the inbox. */
  folder?: InboxFolder;
  /** Replies and notes written after the newest message, oldest first. */
  followUps?: InboxEntry[];
}

export interface MemberInboxProps {
  messages: InboxMessage[];
  /** Ready-made replies for each topic. `{first}` becomes the member's first name. */
  replies: Record<InboxTopic, string[]>;
  team: string[];
  me: string;
  /** Folder showing on first render. */
  initialFolder?: InboxFolder;
  /** Request open on first render. */
  initialMessageId?: string;
  /** Fires when the folder tab changes. */
  onFolderChange?: (folder: InboxFolder) => void;
  /** Fires when a request is picked. */
  onSelect?: (messageId: string) => void;
  /** Fires when a reply is sent; the request then moves to Done (onMove fires too) and its wait resets to 0. */
  onReply?: (messageId: string, entry: InboxEntry) => void;
  /** Fires when an internal note is added. */
  onNote?: (messageId: string, entry: InboxEntry) => void;
  /** Fires when a request closes, reopens, snoozes or wakes. `until` is set for a snooze. */
  onMove?: (messageId: string, folder: InboxFolder, until?: InboxSnooze) => void;
  /** Fires when Undo puts a request back, with the request exactly as restored. */
  onUndo?: (message: InboxMessage) => void;
  /** Fires when a request is starred or unstarred. */
  onStar?: (messageId: string, starred: boolean) => void;
  /** Fires when a request is assigned. */
  onAssign?: (messageId: string, assignee: string) => void;
  /** Fires when a request's topic changes. */
  onTopicChange?: (messageId: string, topic: InboxTopic) => void;
  /** Opens the member's page in the host. When set, the company in the side panel becomes a link. */
  onOpenMember?: (message: InboxMessage) => void;
  /** Requests that arrive after the inbox opened. Pass a new array to push more: ids it doesn't have yet slide in at the top; ones it has are left as they are. */
  incoming?: InboxMessage[];
  /** Show passing notices (closed, snoozed, Undo) in the Notch at the top. Off, they show as a small pill at the bottom of the inbox. Defaults to on. */
  notch?: boolean;
  className?: string;
}

const TOPIC: Record<InboxTopic, { label: string; tone: StatusTone }> = {
  access: { label: "Access", tone: "violet" },
  billing: { label: "Billing", tone: "amber" },
  guests: { label: "Guests", tone: "teal" },
  space: { label: "Space", tone: "blue" },
};
const LATER = ["In 3 hours", "Tomorrow", "Next week"] as const;
export type InboxSnooze = (typeof LATER)[number];

type Item = InboxMessage & { folder: Folder; thread: InboxEntry[] };
const toItem = (m: InboxMessage): Item => ({ ...m, folder: m.folder ?? "open", thread: [...(m.earlier ?? []), { at: m.at, id: `${m.id}-in`, kind: "in", text: m.body, who: m.from }, ...(m.followUps ?? [])] });
/** The request back in the shape a host keeps it. */
const toMessage = ({ thread, ...m }: Item): InboxMessage => {
  const at = thread.findIndex((e) => e.id === `${m.id}-in`);
  return { ...m, followUps: thread.slice(at + 1) };
};
const waited = (m: number) => (m < 60 ? `${m}m` : m < 1440 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`);
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

/**
 * The front desk's inbox of member requests, run like a real help desk.
 * J and K move, E closes, S snoozes, R replies, N writes an internal note,
 * I shows who the member is. Inbox, Snoozed and Done keep everything, so a
 * closed request can always be reopened, and the Notch offers Undo.
 */
export function MemberInbox(props: MemberInboxProps) {
  return (
    <NotchProvider>
      <Inbox {...props} />
    </NotchProvider>
  );
}

function Inbox({
  messages,
  replies,
  team,
  me,
  initialFolder,
  initialMessageId,
  onFolderChange,
  onSelect,
  onReply,
  onNote,
  onMove,
  onUndo,
  onStar,
  onAssign,
  onTopicChange,
  onOpenMember,
  incoming,
  notch: showNotch = true,
  className,
}: MemberInboxProps) {
  const [items, setItems] = React.useState(() => [...(incoming ?? []).filter((m) => !messages.some((x) => x.id === m.id)), ...messages].map(toItem));
  // Requests pushed in after mount join at the top and glow for a moment.
  const [seenIncoming, setSeenIncoming] = React.useState(incoming);
  const [fresh, setFresh] = React.useState<ReadonlySet<string>>(() => new Set());
  if (incoming !== seenIncoming) {
    setSeenIncoming(incoming);
    const added = (incoming ?? []).filter((m) => !items.some((x) => x.id === m.id));
    if (added.length) {
      setItems((all) => [...added.map(toItem), ...all]);
      setFresh(new Set(added.map((m) => m.id)));
    }
  }
  React.useEffect(() => {
    if (!fresh.size) return;
    const t = setTimeout(() => setFresh(new Set()), 2400);
    return () => clearTimeout(t);
  }, [fresh]);
  const [folder, setFolderState] = React.useState<Folder>(() => initialFolder ?? messages.find((m) => m.id === initialMessageId)?.folder ?? "open");
  const [active, setActive] = React.useState<string | null>(initialMessageId ?? messages[0]?.id ?? null);
  const [topic, setTopic] = React.useState<InboxTopic | null>(null);
  const [mine, setMine] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [composer, setComposer] = React.useState<{ mode: "reply" | "note"; text: string } | null>(null);
  const [snoozing, setSnoozing] = React.useState(false);
  const [context, setContext] = React.useState(true);
  const notchApi = useNotch();
  // A notice in the Notch, or in a pill at the bottom when the host turns the Notch off.
  const [pill, setPill] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  React.useEffect(() => {
    if (!pill) return;
    const t = setTimeout(() => setPill(null), 5000);
    return () => clearTimeout(t);
  }, [pill]);
  const notch = {
    show: (item: { kind: "message"; title: string; action?: { label: string; onAction: () => void } }) => {
      if (showNotch) notchApi.show(item);
      else setPill({ id: Date.now(), text: item.title, undo: item.action?.onAction });
    },
  };
  const reduce = useReducedMotion();
  const list = React.useRef<HTMLUListElement>(null);
  // The composer opens with the caret after the ready-made text.
  const focusEnd = React.useCallback((el: HTMLTextAreaElement | null) => {
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const search = React.useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const inFolder = items.filter((m) => m.folder === folder);
  const shown = inFolder
    .filter((m) => (!topic || m.topic === topic) && (!mine || m.assignee === me) && (!q || `${m.from} ${m.company} ${m.subject} ${m.body}`.toLowerCase().includes(q)))
    .toSorted((a, b) => Number(b.starred ?? 0) - Number(a.starred ?? 0));
  const open = shown.find((m) => m.id === active) ?? shown[0] ?? null;
  const index = shown.findIndex((m) => m.id === open?.id);
  const first = open?.from.split(" ")[0] ?? "";

  // Undo runs from the Notch later, when the folder showing may have changed.
  const folderNow = React.useRef(folder);
  React.useEffect(() => {
    folderNow.current = folder;
  }, [folder]);

  const setFolder = (to: Folder) => {
    if (to === folder) return;
    setFolderState(to);
    onFolderChange?.(to);
  };

  const select = (id: string | undefined, focus = true) => {
    if (!id) return;
    if (id !== open?.id) onSelect?.(id);
    setActive(id);
    setComposer(null);
    setSnoozing(false);
    if (focus) requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus());
  };

  const update = (id: string, patch: Partial<Item>) => setItems((all) => all.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  const star = (id: string, starred: boolean) => {
    update(id, { starred });
    onStar?.(id, starred);
  };
  const assign = (id: string, assignee: string) => {
    update(id, { assignee });
    onAssign?.(id, assignee);
  };
  const retopic = (id: string, next: InboxTopic) => {
    update(id, { topic: next });
    onTopicChange?.(id, next);
  };

  const moveTo = (id: string, to: Folder, title: string, extra: Partial<Item> = {}, until?: InboxSnooze) => {
    const before = items.find((m) => m.id === id);
    if (!before) return;
    const rest = shown.filter((m) => m.id !== id);
    const next = rest[Math.min(index, rest.length - 1)];
    update(id, { folder: to, ...extra });
    onMove?.(id, to, until);
    select(next?.id);
    notch.show({
      action: {
        label: "Undo",
        onAction: () => {
          setItems((all) => all.map((m) => (m.id === id ? before : m)));
          onUndo?.(toMessage(before));
          setFolderState(before.folder);
          if (before.folder !== folderNow.current) onFolderChange?.(before.folder);
          setActive(id);
          onSelect?.(id);
        },
      },
      kind: "message",
      title,
    });
  };

  const send = () => {
    if (!open || !composer?.text.trim()) return;
    const entry: InboxEntry = { at: "Now", id: `${open.id}-${open.thread.length}`, kind: composer.mode === "note" ? "note" : "out", text: composer.text.trim(), who: me };
    if (composer.mode === "note") {
      update(open.id, { thread: [...open.thread, entry] });
      onNote?.(open.id, entry);
      setComposer(null);
      notch.show({ kind: "message", title: "Note added for the team" });
    } else {
      onReply?.(open.id, entry);
      moveTo(open.id, "done", `Replied to ${open.from}`, { thread: [...open.thread, entry], waiting: 0 });
    }
  };

  const startReply = (mode: "reply" | "note") => setComposer({ mode, text: mode === "reply" ? (replies[open?.topic ?? "space"][0] ?? "").replaceAll("{first}", first) : "" });

  const onKey = (event: React.KeyboardEvent) => {
    if (typing(event.target)) return;
    const k = event.key.toLowerCase();
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (k === "/") search.current?.focus();
    else if (k === "j" || event.key === "ArrowDown") select(shown[Math.min(shown.length - 1, index + 1)]?.id);
    else if (k === "k" || event.key === "ArrowUp") select(shown[Math.max(0, index - 1)]?.id);
    else if (k === "i") setContext((c) => !c);
    else if (k === "g") setFolder(folder === "open" ? "snoozed" : folder === "snoozed" ? "done" : "open");
    else if (!open) return;
    else if (k === "e") moveTo(open.id, folder === "done" ? "open" : "done", folder === "done" ? `Reopened: ${open.subject}` : `Closed: ${open.subject}`);
    else if (k === "s") setSnoozing((s) => !s);
    else if (snoozing && ["1", "2", "3"].includes(k)) {
      const until = LATER[Number(k) - 1] ?? LATER[0];
      moveTo(open.id, "snoozed", `Snoozed: ${until.toLowerCase()}`, {}, until);
    }
    else if (k === "r") startReply("reply");
    else if (k === "n") startReply("note");
    else if (k === "f") star(open.id, !open.starred);
    else if (k === "a") assign(open.id, me);
    else return;
    event.preventDefault();
  };

  const counts = { done: items.filter((m) => m.folder === "done").length, open: items.filter((m) => m.folder === "open").length, snoozed: items.filter((m) => m.folder === "snoozed").length };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the inbox's shortcuts work anywhere inside it
    <div className={cn("relative flex h-[38rem] flex-col overflow-hidden rounded-2xl border bg-background", className)} onKeyDown={onKey}>
      <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
        <h1 className="font-semibold text-base">Member requests</h1>
        <SegmentedControl aria-label="Folder" className="max-sm:hidden" onValueChange={(v) => v && setFolder(v as Folder)} value={folder}>
          {(["open", "snoozed", "done"] as const).map((f) => (
            <SegmentedControlItem key={f} size="sm" value={f}>
              {f === "open" ? "Inbox" : f === "snoozed" ? "Snoozed" : "Done"}
              <span className="ml-1 font-mono text-2xs text-muted-foreground tabular-nums">{counts[f]}</span>
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        {showNotch && <Notch className="-top-px" position="absolute" />}
          <button
            aria-pressed={mine}
            className={cn("focus-ring ml-auto flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2 text-sm transition-colors", mine ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setMine((v) => !v)}
            type="button"
          >
            <GradientAvatar name={me} size="xs" /> Mine
          </button>
        <Button aria-label={context ? "Hide member details" : "Show member details"} aria-pressed={context} className="max-lg:hidden" onClick={() => setContext((c) => !c)} size="icon" variant="ghost">
          <PanelRightIcon />
        </Button>
      </header>

      <div className={cn("grid min-h-0 flex-1", context ? "md:grid-cols-[20rem_minmax(0,1fr)] lg:grid-cols-[20rem_minmax(0,1fr)_16rem]" : "md:grid-cols-[20rem_minmax(0,1fr)]")}>
        <section className="flex min-h-0 flex-col border-r max-md:border-r-0">
          <div className="flex flex-col gap-2 border-b p-2">
            <label className="flex h-8 items-center gap-2 rounded-md border bg-sunken px-2.5 text-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
              <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
              <input
                aria-label="Search requests"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") setQuery("");
                  else if (event.key === "ArrowDown" || event.key === "Enter") {
                    event.preventDefault();
                    select(shown[0]?.id);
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
            <div className="flex items-center">
              <FilterChips
                aria-label="Topic"
                className="min-w-0 flex-1 flex-nowrap scrollbar-none overflow-x-auto overflow-y-hidden"
                onValueChange={setTopic}
                options={(Object.keys(TOPIC) as InboxTopic[]).map((t) => ({ count: inFolder.filter((m) => m.topic === t).length, label: TOPIC[t].label, value: t }))}
                value={topic}
              />
            </div>
          </div>
          <ul aria-label="Requests" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-2" ref={list}>
            <AnimatePresence initial={false}>
              {shown.map((m) => (
                <motion.li
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: reduce ? 0 : 24 }}
                  initial={reduce ? false : { opacity: 0, y: fresh.has(m.id) ? -8 : 0 }}
                  key={m.id}
                  layout={reduce ? false : "position"}
                  transition={{ duration: duration.base, ease: ease.out }}
                >
                  <button
                    aria-current={open?.id === m.id}
                    className={cn(
                      "focus-ring group flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors duration-75",
                      open?.id === m.id ? "bg-selected/60" : fresh.has(m.id) ? "bg-primary/8 duration-(--duration-slow)" : "hover:bg-accent/50",
                    )}
                    data-id={m.id}
                    onClick={() => select(m.id, false)}
                    type="button"
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <StatusDot tone={TOPIC[m.topic].tone} />
                      <span className="truncate font-medium">{m.from}</span>
                      {m.starred && <StarIcon className="size-3 shrink-0 text-status-amber" variant="fill" />}
                      {m.assignee && <GradientAvatar className="shrink-0" name={m.assignee} size="xs" />}
                      <span
                        className={cn(
                          "ml-auto shrink-0 font-mono text-2xs tabular-nums",
                          m.folder !== "open" ? "text-muted-foreground" : m.waiting >= 1440 ? "text-destructive-foreground" : m.waiting >= 120 ? "text-status-amber" : "text-muted-foreground",
                        )}
                        title={m.folder === "open" ? `Waiting ${waited(m.waiting)}` : undefined}
                      >
                        {m.folder === "open" ? waited(m.waiting) : m.at}
                      </span>
                    </span>
                    <span className="truncate pl-3.5 text-sm">{m.subject}</span>
                    <span className="truncate pl-3.5 text-muted-foreground text-xs">
                      {m.company} · {m.location}
                    </span>
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
            {shown.length === 0 && (
              <li className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
                {folder === "open" && !q && !topic && !mine ? (
                  <>
                    <CheckIcon className="size-6 text-success" variant="stroke" />
                    <p className="font-medium text-sm">Every request is handled</p>
                    {counts.snoozed > 0 && (
                      <Button onClick={() => setFolder("snoozed")} size="sm" variant="ghost">
                        {counts.snoozed} snoozed
                      </Button>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-muted-foreground text-sm">Nothing here</p>
                    {(q || topic || mine) && (
                      <Button
                        onClick={() => {
                          setQuery("");
                          setTopic(null);
                          setMine(false);
                        }}
                        size="sm"
                        variant="outline"
                      >
                        Clear filters
                      </Button>
                    )}
                  </>
                )}
              </li>
            )}
          </ul>
        </section>

        <section aria-label="Open request" className="flex min-h-0 min-w-0 flex-col max-md:hidden">
          {open ? (
            <ContentSwap className="flex min-h-0 flex-1 flex-col" id={open.id}>
              <header className="flex shrink-0 items-start gap-3 border-b px-5 py-3">
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-semibold text-base">{open.subject}</h2>
                  <p className="truncate text-muted-foreground text-xs">
                    {open.from} · {open.company} · {open.location}
                  </p>
                </div>
                <Button aria-label={open.starred ? "Unstar" : "Star"} aria-pressed={open.starred} onClick={() => star(open.id, !open.starred)} size="icon-sm" title="Star (F)" variant="ghost">
                  <StarIcon className={cn(open.starred && "text-status-amber")} variant={open.starred ? "fill" : "duotone"} />
                </Button>
                <Menu>
                  <MenuTrigger render={<Button size="sm" variant="outline" />}>
                    {open.assignee ? <GradientAvatar name={open.assignee} size="xs" /> : null}
                    {open.assignee ? (open.assignee === me ? "You" : open.assignee.split(" ")[0]) : "Assign"}
                  </MenuTrigger>
                  <MenuContent align="end" className="w-48">
                    {team.map((p) => (
                      <MenuItem key={p} onSelect={() => assign(open.id, p)} value={p}>
                        <MenuItemIcon>
                          <GradientAvatar name={p} size="xs" />
                        </MenuItemIcon>
                        {p === me ? `${p} (you)` : p}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
                <Menu>
                  <MenuTrigger render={<Button size="sm" variant="outline" />}>
                    <StatusDot tone={TOPIC[open.topic].tone} /> {TOPIC[open.topic].label}
                  </MenuTrigger>
                  <MenuContent align="end" className="w-40">
                    {(Object.keys(TOPIC) as InboxTopic[]).map((t) => (
                      <MenuItem key={t} onSelect={() => retopic(open.id, t)} value={t}>
                        <MenuItemIcon>
                          <StatusDot tone={TOPIC[t].tone} />
                        </MenuItemIcon>
                        {TOPIC[t].label}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
              </header>

              <ol className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
                {open.thread.map((e) => (
                  <li className={cn("flex gap-3", e.kind !== "in" && "flex-row-reverse")} key={e.id}>
                    <GradientAvatar className="mt-0.5 shrink-0" name={e.who} size="md" />
                    <div
                      className={cn(
                        "max-w-[min(32rem,85%)] rounded-xl px-3.5 py-2.5",
                        e.kind === "in" && "rounded-tl-sm border bg-card",
                        e.kind === "out" && "rounded-tr-sm bg-primary/10",
                        e.kind === "note" && "rounded-tr-sm border border-status-amber/40 border-dashed bg-status-amber/8",
                      )}
                    >
                      <p className="mb-1 flex items-baseline gap-2 text-xs">
                        <span className="font-medium">{e.who === me ? "You" : e.who}</span>
                        <span className="text-muted-foreground">{e.at}</span>
                        {e.kind === "note" && <span className="text-status-amber">Internal note</span>}
                      </p>
                      <p className="whitespace-pre-line text-pretty break-words text-sm leading-relaxed">{e.text}</p>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="shrink-0 border-t p-3">
                {composer ? (
                    <form
                      className={cn("flex flex-col gap-2 rounded-xl border p-2.5", composer.mode === "note" ? "border-status-amber/40 border-dashed bg-status-amber/5" : "bg-card")}
                      onSubmit={(event) => {
                        event.preventDefault();
                        send();
                      }}
                    >
                      <div className="flex items-center gap-2">
                        <SegmentedControl aria-label="Write" onValueChange={(v) => v && setComposer((c) => (c ? { ...c, mode: v as "reply" | "note" } : c))} value={composer.mode}>
                          <SegmentedControlItem size="sm" value="reply">
                            Reply
                          </SegmentedControlItem>
                          <SegmentedControlItem size="sm" value="note">
                            Note
                          </SegmentedControlItem>
                        </SegmentedControl>
                        {composer.mode === "reply" && (
                          <div className="flex min-w-0 flex-1 gap-1 scrollbar-none overflow-x-auto overflow-y-hidden">
                            {replies[open.topic].map((r) => {
                              const text = r.replaceAll("{first}", first);
                              return (
                                <button
                                  className={cn("focus-ring shrink-0 rounded-full border px-2.5 py-0.5 text-xs transition-colors", composer.text === text ? "border-primary/50 bg-primary/10" : "hover:bg-accent")}
                                  key={r}
                                  onClick={() => setComposer({ mode: "reply", text })}
                                  title={text}
                                  type="button"
                                >
                                  {text.split(" ").slice(0, 4).join(" ")}…
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                      <textarea
                        aria-label={composer.mode === "note" ? "Note for the team" : `Reply to ${open.from}`}
                        className="field-sizing-content max-h-40 min-h-16 w-full resize-none bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
                        onChange={(event) => setComposer({ ...composer, text: event.target.value })}
                        onKeyDown={(event) => {
                          if (event.key === "Escape") setComposer(null);
                          else if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                            event.preventDefault();
                            event.currentTarget.form?.requestSubmit();
                          }
                        }}
                        placeholder={composer.mode === "note" ? "Only your team sees this" : `Write to ${first}`}
                        ref={focusEnd}
                        value={composer.text}
                      />
                      <div className="flex items-center gap-2">
                        <span className="text-muted-foreground text-xs">{composer.mode === "reply" ? "Sending closes the request" : "Stays open"}</span>
                        <Button className="ml-auto" onClick={() => setComposer(null)} size="sm" type="button" variant="ghost">
                          Cancel
                        </Button>
                        {composer.mode === "reply" ? (
                          <CaesuraButton disabled={!composer.text.trim()} done="Sent" onAct={send} pending="Sending" size="sm">
                            Send <Kbd>⌘↵</Kbd>
                          </CaesuraButton>
                        ) : (
                          <Button disabled={!composer.text.trim()} size="sm" type="submit">
                            Add note
                          </Button>
                        )}
                      </div>
                    </form>
                  ) : snoozing ? (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <ClockIcon className="size-4 text-muted-foreground" />
                      Snooze until
                      {LATER.map((when, i) => (
                        <Button key={when} onClick={() => moveTo(open.id, "snoozed", `Snoozed: ${when.toLowerCase()}`, {}, when)} size="sm" variant="outline">
                          {when} <Kbd>{i + 1}</Kbd>
                        </Button>
                      ))}
                      <Button className="ml-auto" onClick={() => setSnoozing(false)} size="sm" variant="ghost">
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {folder !== "done" ? (
                        <>
                          <Button onClick={() => startReply("reply")} size="sm">
                            Reply <Kbd>R</Kbd>
                          </Button>
                          <Button onClick={() => startReply("note")} size="sm" variant="outline">
                            <NotebookPenIcon className="size-3.5" /> Note <Kbd>N</Kbd>
                          </Button>
                          <Button onClick={() => moveTo(open.id, "done", `Closed: ${open.subject}`)} size="sm" variant="outline">
                            <ArchiveIcon className="size-3.5" /> Close <Kbd>E</Kbd>
                          </Button>
                          {folder === "open" && (
                            <Button onClick={() => setSnoozing(true)} size="sm" variant="outline">
                              <ClockIcon className="size-3.5" /> Snooze <Kbd>S</Kbd>
                            </Button>
                          )}
                          {folder === "snoozed" && (
                            <Button onClick={() => moveTo(open.id, "open", `Back in the inbox: ${open.subject}`)} size="sm" variant="outline">
                              <InboxIcon className="size-3.5" /> Wake now
                            </Button>
                          )}
                        </>
                      ) : (
                        <Button onClick={() => moveTo(open.id, "open", `Reopened: ${open.subject}`)} size="sm" variant="outline">
                          <InboxIcon className="size-3.5" /> Reopen <Kbd>E</Kbd>
                        </Button>
                      )}
                    </div>
                  )}
              </div>
            </ContentSwap>
          ) : (
            <p className="m-auto text-muted-foreground text-sm">Pick a request</p>
          )}
        </section>

        {context && (
          <aside aria-label="Member" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-l bg-sunken p-4 max-lg:hidden">
            {open ? (
              <>
                {onOpenMember ? (
                  <button className="focus-ring -m-1.5 flex items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors hover:bg-background/70" onClick={() => onOpenMember(toMessage(open))} title={`Open ${open.company}`} type="button">
                    <GradientAvatar className="shrink-0" name={open.company} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">{open.company}</p>
                      <p className="truncate text-muted-foreground text-xs">{open.location}</p>
                    </div>
                  </button>
                ) : (
                  <div className="flex items-center gap-2.5">
                    <GradientAvatar className="shrink-0" name={open.company} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">{open.company}</p>
                      <p className="truncate text-muted-foreground text-xs">{open.location}</p>
                    </div>
                  </div>
                )}
                {open.member && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                    <dt className="text-muted-foreground">Plan</dt>
                    <dd className="text-right">{open.member.plan}</dd>
                    <dt className="text-muted-foreground">Seats</dt>
                    <dd className="text-right tabular-nums">{open.member.seats}</dd>
                    <dt className="text-muted-foreground">Member since</dt>
                    <dd className="text-right">{open.member.since}</dd>
                    <dt className="text-muted-foreground">Main contact</dt>
                    <dd className="truncate text-right">{open.member.contact}</dd>
                    <dt className="text-muted-foreground">Unpaid</dt>
                    <dd className={cn("text-right tabular-nums", open.member.owes ? "text-destructive-foreground" : "text-muted-foreground")}>{open.member.owes ?? "Nothing"}</dd>
                  </dl>
                )}
                <div className="flex flex-col gap-1.5 border-t pt-3">
                  <p className="font-medium text-xs">Other requests</p>
                  {items
                    .filter((m) => m.company === open.company && m.id !== open.id)
                    .map((m) => (
                      <button
                        className="focus-ring flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs transition-colors hover:bg-background/70"
                        key={m.id}
                        onClick={() => {
                          setFolder(m.folder);
                          setActive(m.id);
                          onSelect?.(m.id);
                        }}
                        type="button"
                      >
                        <StatusDot tone={TOPIC[m.topic].tone} />
                        <span className="min-w-0 flex-1 truncate">{m.subject}</span>
                        <span className="text-muted-foreground">{m.folder === "done" ? "Done" : m.folder === "snoozed" ? "Snoozed" : "Open"}</span>
                      </button>
                    ))}
                  {items.every((m) => m.company !== open.company || m.id === open.id) && <p className="text-muted-foreground text-xs">None</p>}
                </div>
              </>
            ) : null}
          </aside>
        )}
      </div>
      <AnimatePresence>
        {pill && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={pill.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="min-w-0 truncate">{pill.text}</span>
            {pill.undo && (
              <button
                className="focus-ring shrink-0 font-medium text-primary hover:underline"
                onClick={() => {
                  pill.undo?.();
                  setPill(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring -m-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground" onClick={() => setPill(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
