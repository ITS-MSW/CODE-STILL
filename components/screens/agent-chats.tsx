"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type Aura, AgentMark, auraFor } from "@/components/base/agent-mark";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import { FilterChips } from "@/components/base/filter-chips";
import { Highlight } from "@/components/base/highlight";
import { BanIcon, EllipsisIcon, ExternalLinkIcon, MessageSquareIcon, PencilIcon, PinIcon, PlusIcon, SearchIcon, SearchXIcon, Trash2Icon, XIcon } from "@/components/base/icons";
import { Input, InputClear, InputGroup } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuContextTrigger, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { useNow } from "@/hooks/use-now";
import { cutMask } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type AgentChatStatus = "done" | "waiting" | "stopped" | "working";

export interface AgentChatSummary {
  id: string;
  title: string;
  /** The agent's id, one of `agents`. */
  agent: string;
  /** The chat's last line. */
  preview: string;
  /** When the chat last moved, ISO 8601. */
  updatedAt: string;
  /** `waiting` is waiting on you; `working` is running now. */
  status: AgentChatStatus;
  pinned?: boolean;
}

export interface AgentChatsProps {
  chats: AgentChatSummary[];
  /** `aura` is the colours its mark wears; it defaults to a steady pick from the id. */
  agents: { id: string; name: string; aura?: Aura }[];
  /** What "today" is, ISO 8601. Leave out for the real clock. */
  now?: string;
  onOpen: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  /** Fires once the undo window has passed. */
  onDelete: (id: string) => void;
  onPin?: (id: string, pinned: boolean) => void;
  className?: string;
}

type Filter = "waiting" | "done" | "stopped";
type GroupId = "pinned" | "today" | "yesterday" | "week" | "earlier";

const GROUPS: { id: GroupId; label: string }[] = [
  { id: "pinned", label: "Pinned" },
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "week", label: "This week" },
  { id: "earlier", label: "Earlier" },
];
const FILTERS: { value: Filter; label: string }[] = [
  { label: "Needs you", value: "waiting" },
  { label: "Done", value: "done" },
  { label: "Stopped", value: "stopped" },
];
const STATUS_LABEL: Record<AgentChatStatus, string> = { done: "Done", stopped: "Stopped", waiting: "Needs you", working: "Working" };
const DAY = 86_400_000;
/** The cut, as a vertical stroke: two short strokes with the gap between. */
const CUT = cutMask("50%", { vertical: true });
const UNDO_MS = 6000;

// UTC throughout, like the rest of the library, so server and browser agree.
const timeFmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const weekdayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", weekday: "short" });
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const yearFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const fullFmt = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

const dayOf = (ms: number) => Math.floor(ms / DAY);
const ago = (iso: string, now: number) => Math.max(0, dayOf(now) - dayOf(Date.parse(iso)));
const groupOf = (c: AgentChatSummary, now: number): GroupId => {
  if (c.pinned) return "pinned";
  const d = ago(c.updatedAt, now);
  return d === 0 ? "today" : d === 1 ? "yesterday" : d < 7 ? "week" : "earlier";
};
/** Short enough for a column: the time today and yesterday, the weekday this week, the date before. */
function when(iso: string, now: number) {
  const at = new Date(iso);
  const d = ago(iso, now);
  if (d === 0) return timeFmt.format(at);
  if (d === 1) return "Yesterday";
  if (d < 7) return weekdayFmt.format(at);
  return new Date(now).getUTCFullYear() === at.getUTCFullYear() ? dateFmt.format(at) : yearFmt.format(at);
}
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
const newestFirst = (a: AgentChatSummary, b: AgentChatSummary) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt);
const matches = (c: AgentChatSummary, q: string) => !q || c.title.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q);

/**
 * Every agent chat in a workspace. Search titles and last lines, narrow by
 * agent or by status, and walk the list with J and K. Chats group by day
 * under a Pinned group; a chat that needs you holds a still ‖, one that's
 * working breathes. Open, pin, rename in place or delete with undo, from
 * the row's menu or its keys.
 */
export function AgentChats({ chats, agents, now: nowProp, onOpen, onNew, onRename, onDelete, onPin, className }: AgentChatsProps) {
  const reduce = useReducedMotion();
  const id = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);
  const clock = useNow();

  // The host's list, with this screen's own pins, renames and deletes on top.
  // Compared by content, so a host that passes a fresh array each render keeps them.
  const sig = React.useMemo(() => JSON.stringify(chats), [chats]);
  const [items, setItems] = React.useState(chats);
  const [source, setSource] = React.useState(sig);
  const [query, setQuery] = React.useState("");
  const [agent, setAgent] = React.useState<string | null>(null);
  const [status, setStatus] = React.useState<Filter | null>(null);
  const [focusId, setFocusId] = React.useState<string | null>(null);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const [undo, setUndo] = React.useState<{ chat: AgentChatSummary; at: number } | null>(null);
  const undoTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = React.useRef<AgentChatSummary | null>(null);
  const cancelledRef = React.useRef(false);
  const focusRef = React.useRef<string | null>(null);
  if (sig !== source) {
    setSource(sig);
    // A chat still waiting on its undo stays gone.
    setItems(chats.filter((c) => c.id !== undo?.chat.id));
  }

  // Timers fire after render, so they reach the host through the latest callback.
  const latest = React.useRef({ onDelete });
  React.useEffect(() => {
    latest.current = { onDelete };
  });
  // A delete still waiting on its undo goes through if the screen closes.
  React.useEffect(
    () => () => {
      clearTimeout(undoTimer.current);
      if (pending.current) latest.current.onDelete(pending.current.id);
    },
    [],
  );

  const now = nowProp ? Date.parse(nowProp) : (clock?.getTime() ?? Math.max(0, ...items.map((c) => Date.parse(c.updatedAt))));
  const q = query.trim().toLowerCase();
  const byId = React.useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);
  const searched = items.filter((c) => matches(c, q));
  const shown = searched.filter((c) => (!agent || c.agent === agent) && (!status || c.status === status));
  const groups = GROUPS.map((g) => ({ ...g, rows: shown.filter((c) => groupOf(c, now) === g.id).toSorted(newestFirst) })).filter((g) => g.rows.length > 0);
  const order = groups.flatMap((g) => g.rows);
  const focused = order.find((c) => c.id === focusId) ?? order[0];
  const filtered = !!q || !!agent || !!status;

  const rowEl = (chatId: string) => root.current?.querySelector<HTMLElement>(`[data-chat="${CSS.escape(chatId)}"]`) ?? null;
  const focusRow = (chatId: string | undefined) => {
    if (!chatId) return;
    focusRef.current = chatId;
    setFocusId(chatId);
    requestAnimationFrame(() => rowEl(chatId)?.focus());
  };
  const move = (by: number) => {
    if (!order.length) return;
    const at = focused ? order.indexOf(focused) : -1;
    const next = order[Math.min(order.length - 1, Math.max(0, at + by))];
    focusRow(next?.id);
  };

  const open = (c: AgentChatSummary) => {
    focusRef.current = c.id;
    setFocusId(c.id);
    onOpen(c.id);
  };
  const pin = (c: AgentChatSummary) => {
    const pinned = !c.pinned;
    setItems((all) => all.map((x) => (x.id === c.id ? { ...x, pinned } : x)));
    onPin?.(c.id, pinned);
    focusRow(c.id);
  };
  const startRename = (c: AgentChatSummary) => {
    cancelledRef.current = false;
    focusRef.current = c.id;
    setFocusId(c.id);
    setDraft(c.title);
    setRenaming(c.id);
  };
  /** `refocus` is false when focus already went elsewhere, like a click on another row. */
  const endRename = (save: boolean, refocus = true) => {
    const c = items.find((x) => x.id === renaming);
    setRenaming(null);
    if (!c) return;
    const title = draft.trim();
    if (save && title && title !== c.title) {
      setItems((all) => all.map((x) => (x.id === c.id ? { ...x, title } : x)));
      onRename(c.id, title);
    }
    if (refocus) focusRow(c.id);
  };
  const commitPending = () => {
    clearTimeout(undoTimer.current);
    if (pending.current) onDelete(pending.current.id);
    pending.current = null;
  };
  const remove = (c: AgentChatSummary) => {
    // One undo at a time: a second delete makes the first final.
    commitPending();
    const at = order.indexOf(c);
    const next = order[at + 1] ?? order[at - 1];
    setItems((all) => all.filter((x) => x.id !== c.id));
    pending.current = c;
    setUndo({ at: items.indexOf(c), chat: c });
    undoTimer.current = setTimeout(() => {
      if (pending.current) latest.current.onDelete(pending.current.id);
      pending.current = null;
      setUndo(null);
    }, UNDO_MS);
    focusRef.current = next?.id ?? null;
    if (next) focusRow(next.id);
    else requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  const restore = () => {
    if (!undo) return;
    clearTimeout(undoTimer.current);
    pending.current = null;
    const { chat, at } = undo;
    setItems((all) => [...all.slice(0, at), chat, ...all.slice(at)]);
    setUndo(null);
    focusRow(chat.id);
  };
  const clearFilters = () => {
    setQuery("");
    setAgent(null);
    setStatus(null);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Keys from a menu's portal bubble here too; they are the menu's.
    if (!(e.target instanceof Node) || !root.current?.contains(e.target) || e.defaultPrevented) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && undo && !typing(e.target)) {
      e.preventDefault();
      restore();
      return;
    }
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (k === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if (k === "j" || k === "ArrowDown") {
      e.preventDefault();
      move(e.target === root.current && !focusId ? 0 : 1);
    } else if (k === "k" || k === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (k === "n") {
      e.preventDefault();
      onNew();
    } else if (k === "Escape" && filtered) {
      e.preventDefault();
      clearFilters();
    } else if (focused && !renaming && (e.target === root.current || (e.target instanceof Element && !!e.target.closest("[data-row]")))) {
      if (k === "Enter" && e.target === root.current) {
        e.preventDefault();
        open(focused);
      } else if (k === "p") {
        e.preventDefault();
        pin(focused);
      } else if (k === "r") {
        e.preventDefault();
        startRename(focused);
      } else if (k === "Backspace" || k === "Delete") {
        e.preventDefault();
        remove(focused);
      }
    }
  };

  const agentOptions = agents.map((a) => ({
    count: searched.filter((c) => c.agent === a.id && (!status || c.status === status)).length,
    label: (
      <span className="flex min-w-0 items-center gap-1.5">
        <AgentMark aura={a.aura ?? auraFor(a.id)} size="sm" />
        <span className="max-w-40 truncate">{a.name}</span>
      </span>
    ),
    value: a.id,
  }));
  const statusOptions = FILTERS.map((f) => ({ ...f, count: searched.filter((c) => c.status === f.value && (!agent || c.agent === agent)).length }));

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the root only listens for the list's shortcuts
    <div className={cn("relative flex h-[38rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-3">
        <h1 className="mr-auto flex items-baseline gap-2 font-semibold tracking-tight">
          Chats <span className="font-mono font-normal text-muted-foreground text-xs tabular-nums">{items.length}</span>
        </h1>
        <InputGroup className="group/search w-56 max-sm:order-last max-sm:w-full">
          <SearchIcon />
          <Input
            aria-keyshortcuts="/"
            aria-label="Search chats"
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                if (query) setQuery("");
                else root.current?.focus({ preventScroll: true });
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                focusRow(order[0]?.id);
              } else if (e.key === "Enter" && q && order[0]) {
                // Enter opens the best match, so search, Enter is one motion.
                e.preventDefault();
                open(order[0]);
              }
            }}
            placeholder="Search"
            ref={search}
            type="search"
            value={query}
          />
          {query ? <InputClear onClick={() => setQuery("")} /> : <Kbd aria-hidden className="group-focus-within/search:opacity-0">/</Kbd>}
        </InputGroup>
        <Button aria-keyshortcuts="N" onClick={onNew} size="sm">
          <PlusIcon className="size-3.5" variant="stroke" /> New chat
        </Button>
      </header>

      <div className="scrollbar-none flex items-center gap-2 overflow-x-auto overflow-y-hidden border-b px-4 py-2">
        <FilterChips aria-label="Agent" all="All" className="shrink-0 flex-nowrap" onValueChange={setAgent} options={agentOptions} value={agent} />
        <span aria-hidden className="h-4 w-px shrink-0 bg-border" />
        <FilterChips aria-label="Status" className="shrink-0 flex-nowrap" onValueChange={setStatus} options={statusOptions} value={status} />
      </div>

      <ContentSwap className="flex min-h-0 flex-1 flex-col" id={`${agent ?? "all"}-${status ?? "any"}-${items.length === 0 ? "none" : order.length === 0 ? "nomatch" : "list"}`}>
        {items.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <MessageSquareIcon />
              </EmptyMedia>
              <EmptyTitle>No chats yet</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={onNew} size="sm" variant="outline">
                <PlusIcon className="size-3.5" variant="stroke" /> New chat
              </Button>
            </EmptyContent>
          </Empty>
        ) : order.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon />
              </EmptyMedia>
              <EmptyTitle>No matches</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={clearFilters} size="sm" variant="outline">
                <XIcon className="size-3.5" variant="stroke" /> Clear filters
              </Button>
            </EmptyContent>
          </Empty>
        ) : (
          <motion.div className="min-h-0 flex-1 overflow-y-auto pb-16" layoutScroll>
            {groups.map((g) => (
              <section aria-labelledby={`${id}-${g.id}`} key={g.id}>
                <h2 className="sticky top-0 z-10 flex items-center gap-1.5 bg-background px-5 pt-3 pb-1 text-muted-foreground text-xs" id={`${id}-${g.id}`}>
                  {g.id === "pinned" && <PinIcon className="size-3" />}
                  {g.label}
                </h2>
                <ul className="flex flex-col px-2">
                  <AnimatePresence initial={false}>
                    {g.rows.map((c) => (
                      <Row
                        agent={byId.get(c.agent)}
                        chat={c}
                        draft={draft}
                        focused={focused?.id === c.id}
                        key={c.id}
                        onDelete={() => remove(c)}
                        onDraft={setDraft}
                        onEndRename={endRename}
                        onFocus={() => {
                          focusRef.current = c.id;
                          setFocusId(c.id);
                        }}
                        onOpen={() => open(c)}
                        onPin={() => pin(c)}
                        onRename={() => startRename(c)}
                        query={query}
                        reduce={!!reduce}
                        still={!!q}
                        renaming={renaming === c.id}
                        restoreFocus={() => (focusRef.current ? rowEl(focusRef.current) : null) ?? rowEl(c.id) ?? root.current}
                        showWhen={g.id === "yesterday" ? timeFmt.format(new Date(c.updatedAt)) : when(c.updatedAt, now)}
                        cancelledRef={cancelledRef}
                      />
                    ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
          </motion.div>
        )}
      </ContentSwap>

      <AnimatePresence>
        {undo && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-1/2 z-20 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover py-1.5 pr-1.5 pl-3 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={undo.chat.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="min-w-0 truncate">
              Deleted <span className="text-muted-foreground">{undo.chat.title || "Untitled"}</span>
            </span>
            <Button aria-keyshortcuts="Meta+Z Control+Z" onClick={restore} size="xs" variant="ghost">
              Undo
            </Button>
            <button
              aria-label="Dismiss"
              className="focus-ring relative flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
              onClick={() => {
                commitPending();
                setUndo(null);
              }}
              type="button"
            >
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface RowProps {
  chat: AgentChatSummary;
  /** Left out when the chat's agent is no longer in the list. */
  agent?: { id: string; name: string; aura?: Aura };
  showWhen: string;
  query: string;
  focused: boolean;
  renaming: boolean;
  draft: string;
  reduce: boolean;
  /** Rows appear and move without animating, as while typing a search. */
  still: boolean;
  cancelledRef: React.RefObject<boolean>;
  restoreFocus: () => HTMLElement | null;
  onFocus: () => void;
  onOpen: () => void;
  onPin: () => void;
  onRename: () => void;
  onDelete: () => void;
  onDraft: (title: string) => void;
  onEndRename: (save: boolean, refocus?: boolean) => void;
}

/** One chat: a button that opens it, its menu on the ellipsis or a right click, and the title field while renaming. */
function Row({ chat: c, agent, showWhen, query, focused, renaming, draft, reduce, still, cancelledRef, restoreFocus, onFocus, onOpen, onPin, onRename, onDelete, onDraft, onEndRename }: RowProps) {
  const waiting = c.status === "waiting";
  const title = c.title || "Untitled";
  const cells = (
    <>
      <span className="row-span-2 flex h-5 items-center justify-center self-start md:row-span-1 md:self-center">
        <StatusMark status={c.status} />
      </span>
      <span className={cn("col-start-2 row-start-1 min-w-0 text-sm", !renaming && "truncate", waiting ? "font-medium text-foreground" : "text-foreground", !c.title && "text-muted-foreground")} title={renaming ? undefined : title}>
        {renaming ? (
          <Input
            aria-label="Chat title"
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- renaming starts from a key or the menu, so the field takes focus
            autoFocus
            className="-my-0.5 -ml-1.5 w-[calc(100%+0.375rem)] px-1.5"
            data-rename={c.id}
            onBlur={() => {
              if (!cancelledRef.current) onEndRename(true, false);
            }}
            onChange={(e) => onDraft(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                cancelledRef.current = true;
                onEndRename(true);
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelledRef.current = true;
                onEndRename(false);
              }
              e.stopPropagation();
            }}
            size="sm"
            value={draft}
          />
        ) : (
          <Highlight query={query} text={title} />
        )}
      </span>
      <span className="col-span-2 col-start-2 row-start-2 flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs md:col-span-1 md:col-start-3 md:row-start-1 md:text-sm" title={c.preview}>
        {/* On phones the agent is its mark alone, in its colours. */}
        {agent && (
          <span className="flex shrink-0 md:hidden">
            <AgentMark aura={agent.aura ?? auraFor(agent.id)} size="sm" />
            <span className="sr-only">{agent.name}, </span>
          </span>
        )}
        <span className="min-w-0 truncate">
          <Highlight query={query} text={c.preview} />
        </span>
      </span>
      <span className="hidden min-w-0 items-center gap-1.5 text-muted-foreground text-xs md:col-start-4 md:row-start-1 md:flex" title={agent?.name}>
        {agent && (
          <>
            <AgentMark aura={agent.aura ?? auraFor(agent.id)} size="sm" />
            <span className="min-w-0 truncate">{agent.name}</span>
          </>
        )}
      </span>
      <time className="col-start-3 row-start-1 text-right font-mono text-2xs text-muted-foreground tabular-nums md:col-start-5 md:text-xs" dateTime={c.updatedAt} title={fullFmt.format(new Date(c.updatedAt))}>
        {showWhen}
      </time>
    </>
  );
  const grid = "relative grid w-full grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 rounded-lg py-2 pr-10 pl-3 text-left md:h-10 md:grid-cols-[1rem_minmax(0,16rem)_minmax(0,1fr)_minmax(0,7rem)_5.5rem] md:py-0";
  return (
    <Menu>
      <MenuContextTrigger
        render={
          <motion.li
            animate={{ opacity: 1, y: 0 }}
            className="group/row relative scroll-my-10"
            data-row={c.id}
            initial={still ? false : reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            layout={still || reduce ? false : "position"}
            transition={{ duration: duration.base, ease: ease.out }}
          />
        }
      >
        {/* Where you are: the row lifts and a cut stroke marks it. Keys move it many times a minute, so it moves without animating. */}
        <span aria-hidden className={cn("pointer-events-none absolute inset-0 rounded-lg bg-accent/60", focused ? "opacity-100" : "opacity-0")}>
          <span className="absolute inset-y-2.5 left-1 w-0.5 rounded-full bg-foreground/60" style={{ maskImage: CUT }} />
        </span>
        {renaming ? (
          <div className={grid}>{cells}</div>
        ) : (
          <button
            className={cn(grid, "outline-none transition-colors duration-(--duration-fast)", !focused && "hover:bg-accent/30")}
            aria-keyshortcuts="Enter P R Delete"
            data-chat={c.id}
            onClick={onOpen}
            onFocus={onFocus}
            tabIndex={focused ? 0 : -1}
            type="button"
          >
            {cells}
          </button>
        )}
        <MenuTrigger
          aria-label={`Actions for ${title}`}
          className={cn(
            "focus-ring absolute top-1/2 right-2 flex size-7 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-[opacity,color,background-color] duration-(--duration-fast) hover:bg-accent hover:text-foreground data-open:bg-accent data-open:opacity-100 pointer-coarse:opacity-100",
            focused || renaming ? "opacity-100" : "opacity-0 group-hover/row:opacity-100",
            renaming && "pointer-events-none opacity-0",
          )}
          tabIndex={focused && !renaming ? 0 : -1}
        >
          <EllipsisIcon className="size-4" variant="stroke" />
        </MenuTrigger>
      </MenuContextTrigger>
      <MenuContent align="end" className="w-48" finalFocus={() => document.querySelector<HTMLElement>(`[data-rename="${CSS.escape(c.id)}"]`) ?? restoreFocus()}>
        <MenuItem onSelect={onOpen} shortcut="↵">
          <ExternalLinkIcon /> Open
        </MenuItem>
        <MenuItem onSelect={onPin} shortcut="P">
          <PinIcon /> {c.pinned ? "Unpin" : "Pin"}
        </MenuItem>
        <MenuItem onSelect={onRename} shortcut="R">
          <PencilIcon /> Rename
        </MenuItem>
        <MenuSeparator />
        <MenuItem destructive onSelect={onDelete} shortcut="⌫">
          <Trash2Icon /> Delete
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

/** Working breathes; needing you holds the ‖ still, in violet, because it's yours to act on. */
function StatusMark({ status }: { status: AgentChatStatus }) {
  return (
    <>
      {status === "working" && <BreathingMark className="text-muted-foreground" />}
      {status === "waiting" && <BreathingMark breathing={false} className="text-primary" />}
      {status === "stopped" && <BanIcon aria-hidden className="size-3 text-muted-foreground/70" />}
      <span className="sr-only">{STATUS_LABEL[status]}</span>
    </>
  );
}
