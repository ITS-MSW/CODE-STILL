"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowDownIcon, ChevronDownIcon, CopyIcon, HashIcon, MessageCircleIcon, PencilIcon, PinIcon, SearchIcon, SmilePlusIcon, Trash2Icon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { ChatComposer } from "@/components/blocks/chat-composer";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ChatReply {
  id: string;
  author: string;
  at: string;
  text: string;
}

export interface ChatMessage {
  id: string;
  author: string;
  /** Clock time, like "09:05". */
  at: string;
  /** Groups messages under a divider, like "Yesterday" or "Today". */
  day: string;
  text: string;
  reactions?: Record<string, string[]>;
  replies?: ChatReply[];
  edited?: boolean;
  pinned?: boolean;
}

export interface ChatChannel {
  id: string;
  name: string;
  kind: "channel" | "dm";
  topic?: string;
  /** Messages from this index on are new to you. */
  unreadFrom?: number;
  messages: ChatMessage[];
  /** A scripted answer that arrives a moment after you post here, for the demo. */
  answer?: { author: string; text: string };
}

export interface TeamChatProps {
  me: string;
  team: string[];
  online: string[];
  channels: ChatChannel[];
  /** Conversation showing on first render. */
  initialChannelId?: string;
  /** Message whose thread is open on first render, in the first conversation. */
  initialThreadId?: string;
  /** Fires when another conversation is opened. */
  onChannelChange?: (channelId: string) => void;
  /** Fires when a thread opens or closes (null). */
  onThreadChange?: (messageId: string | null) => void;
  /** Fires when you leave a conversation, which clears its "New" line: save it with no `unreadFrom`. */
  onRead?: (channelId: string) => void;
  /** Fires when you post a message. */
  onSend?: (channelId: string, message: ChatMessage) => void;
  /** Fires when you save an edit that changed the text. The message is then marked edited. */
  onEdit?: (channelId: string, messageId: string, text: string) => void;
  /** Fires when a message is deleted. */
  onDelete?: (channelId: string, messageId: string) => void;
  /** Fires when Undo puts a deleted message back at `index` in its conversation. */
  onDeleteUndo?: (channelId: string, message: ChatMessage, index: number) => void;
  /** Fires when you add (true) or take back (false) a reaction. */
  onReact?: (channelId: string, messageId: string, emoji: string, reacted: boolean) => void;
  /** Fires when a message is pinned or unpinned. */
  onPin?: (channelId: string, messageId: string, pinned: boolean) => void;
  /** Fires when you reply in a thread. `alsoSent` is the copy posted to the conversation when that box is ticked. */
  onThreadReply?: (channelId: string, messageId: string, reply: ChatReply, alsoSent?: ChatMessage) => void;
  className?: string;
}

const EMOJI = ["👍", "🎉", "👀", "🙏", "✅", "❤️", "😂", "🔥"];

/**
 * The team's chat, close to the tools people already use. Threads open
 * beside the channel, reactions take one tap, @ picks a teammate, ↑ in an
 * empty box edits your last message, and ⌘K jumps to any channel. Replies
 * show who is typing, and new messages sit under a "New" line.
 */
export function TeamChat({
  me,
  team,
  online,
  channels: initial,
  initialChannelId,
  initialThreadId,
  onChannelChange,
  onThreadChange,
  onRead,
  onSend,
  onEdit,
  onDelete,
  onDeleteUndo,
  onReact,
  onPin,
  onThreadReply,
  className,
}: TeamChatProps) {
  const [channels, setChannels] = React.useState(initial);
  const [channelId, setChannelId] = React.useState(initialChannelId ?? initial[0]?.id);
  const [thread, setThreadState] = React.useState<string | null>(initialThreadId ?? null);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [typing, setTyping] = React.useState<{ channel: string; who: string } | null>(null);
  const [switcher, setSwitcher] = React.useState(false);
  const [atBottom, setAtBottom] = React.useState(true);
  const [notice, setNotice] = React.useState<{ text: string; undo?: () => void } | null>(null);
  const log = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const current = channels.find((c) => c.id === channelId) ?? channels[0];
  const open = current?.messages.find((m) => m.id === thread);
  const pins = current?.messages.filter((m) => m.pinned) ?? [];

  const setThread = (id: string | null) => {
    if (id === thread) return;
    setThreadState(id);
    onThreadChange?.(id);
  };

  const edit = (fn: (m: ChatMessage[]) => ChatMessage[], id = current?.id) => setChannels((all) => all.map((c) => (c.id === id ? { ...c, messages: fn(c.messages) } : c)));
  const patch = (mid: string, p: Partial<ChatMessage>) => edit((msgs) => msgs.map((m) => (m.id === mid ? { ...m, ...p } : m)));

  const toBottom = React.useCallback(
    (smooth = true) => requestAnimationFrame(() => log.current?.scrollTo({ behavior: smooth && !reduce ? "smooth" : "auto", top: log.current.scrollHeight })),
    [reduce],
  );

  // Open on the "New" line when there is one, otherwise on the latest message.
  React.useEffect(() => {
    const line = log.current?.querySelector<HTMLElement>("[data-new-line]");
    if (line && log.current) log.current.scrollTop = line.offsetTop - log.current.clientHeight / 3;
    else toBottom(false);
  }, [toBottom]);

  React.useEffect(() => {
    if (typing && atBottom) toBottom();
  }, [typing, atBottom, toBottom]);

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(id);
  }, [notice]);

  const pick = (id: string) => {
    setSwitcher(false);
    setThread(null);
    setEditing(null);
    if (id === current?.id) return;
    setChannelId(id);
    // Opening a channel keeps its "New" line until you leave, like most chat apps.
    setChannels((all) => all.map((c) => (c.id === current?.id ? { ...c, unreadFrom: undefined } : c)));
    if (current?.unreadFrom !== undefined) onRead?.(current.id);
    onChannelChange?.(id);
    requestAnimationFrame(() => {
      const line = log.current?.querySelector<HTMLElement>("[data-new-line]");
      if (line) line.scrollIntoView({ block: "center" });
      else toBottom(false);
    });
  };

  const react = (mid: string, emoji: string) => {
    const was = current?.messages.find((m) => m.id === mid)?.reactions?.[emoji]?.includes(me) ?? false;
    if (current) onReact?.(current.id, mid, emoji, !was);
    edit((msgs) =>
      msgs.map((m) => {
        if (m.id !== mid) return m;
        const who = m.reactions?.[emoji] ?? [];
        return { ...m, reactions: { ...m.reactions, [emoji]: who.includes(me) ? who.filter((w) => w !== me) : [...who, me] } };
      }),
    );
  };

  const send = (text: string) => {
    const c = current;
    if (!c) return;
    const mine: ChatMessage = { at: clock(c.messages.length), author: me, day: "Today", id: `m${Date.now()}`, text };
    edit((msgs) => [...msgs, mine]);
    onSend?.(c.id, mine);
    toBottom();
    if (c.answer) {
      const answer = c.answer;
      setChannels((all) => all.map((x) => (x.id === c.id ? { ...x, answer: undefined } : x)));
      setTimeout(() => setTyping({ channel: c.id, who: answer.author }), 900);
      setTimeout(() => {
        setTyping(null);
        edit((msgs) => [...msgs, { at: clock(msgs.length), author: answer.author, day: "Today", id: `m${Date.now()}`, text: answer.text }], c.id);
        toBottom();
      }, 3200);
    }
  };

  const remove = (mid: string) => {
    const c = current;
    const index = c?.messages.findIndex((m) => m.id === mid) ?? -1;
    const gone = c?.messages[index];
    if (!c || !gone) return;
    edit((msgs) => msgs.filter((m) => m.id !== mid));
    onDelete?.(c.id, mid);
    if (thread === mid) setThread(null);
    setNotice({
      text: "Message deleted",
      // Put back just that message, so anything posted since stays.
      undo: () => {
        edit((msgs) => (msgs.some((m) => m.id === mid) ? msgs : msgs.toSpliced(Math.min(index, msgs.length), 0, gone)), c.id);
        onDeleteUndo?.(c.id, gone, index);
      },
    });
  };

  const reply = (text: string, alsoChannel: boolean) => {
    if (!open) return;
    const r: ChatReply = { at: clock(open.replies?.length ?? 0), author: me, id: `r${Date.now()}`, text };
    const copy: ChatMessage | undefined = alsoChannel ? { at: r.at, author: me, day: "Today", id: `m${Date.now()}`, text } : undefined;
    edit((msgs) => {
      const next = msgs.map((m) => (m.id === open.id ? { ...m, replies: [...(m.replies ?? []), r] } : m));
      return copy ? [...next, copy] : next;
    });
    if (current) onThreadReply?.(current.id, open.id, r, copy);
  };

  const lastMine = current?.messages.findLast((m) => m.author === me);
  const days = current ? [...new Set(current.messages.map((m) => m.day))] : [];

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- ⌘K opens the channel switcher anywhere in the chat
    <div
      className={cn("relative grid h-[38rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[14rem_minmax(0,1fr)_auto]", className)}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
          event.preventDefault();
          setSwitcher(true);
        }
      }}
    >
      <nav aria-label="Conversations" className="flex min-h-0 flex-col gap-3 border-r bg-sunken p-2 max-md:hidden">
        <button
          className="focus-ring flex h-8 items-center gap-2 rounded-md border bg-background px-2.5 text-muted-foreground text-sm shadow-xs transition-colors hover:text-foreground"
          onClick={() => setSwitcher(true)}
          type="button"
        >
          <SearchIcon className="size-3.5" variant="stroke" /> Jump to
          <Kbd className="ml-auto">⌘K</Kbd>
        </button>
        {(["channel", "dm"] as const).map((kind) => (
          <div className="flex flex-col gap-0.5" key={kind}>
            <p className="px-2 pb-1 text-muted-foreground text-xs">{kind === "channel" ? "Channels" : "Direct messages"}</p>
            {channels
              .filter((c) => c.kind === kind)
              .map((c) => {
                const unread = c.unreadFrom !== undefined && c.id !== channelId ? c.messages.length - c.unreadFrom : 0;
                return (
                  <button
                    aria-current={c.id === channelId ? "page" : undefined}
                    className={cn(
                      "focus-ring flex h-7 items-center gap-2 rounded-md px-2 text-left text-sm transition-colors",
                      c.id === channelId ? "bg-background font-medium text-foreground shadow-xs" : unread ? "font-medium text-foreground hover:bg-background/60" : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                    )}
                    key={c.id}
                    onClick={() => pick(c.id)}
                    type="button"
                  >
                    {kind === "channel" ? (
                      <HashIcon className="size-3.5 shrink-0" variant="stroke" />
                    ) : (
                      <span className="relative shrink-0">
                        <GradientAvatar name={c.name} size="xs" />
                        <span className={cn("absolute -right-0.5 -bottom-0.5 size-2 rounded-full ring-2 ring-sunken", online.includes(c.name) ? "bg-success" : "bg-muted-foreground/40")} />
                      </span>
                    )}
                    <span className="truncate">{c.name}</span>
                    {unread > 0 && <span className="ml-auto rounded-full bg-primary px-1.5 font-medium text-2xs text-primary-foreground tabular-nums">{unread}</span>}
                  </button>
                );
              })}
          </div>
        ))}
      </nav>

      <section className="relative flex min-h-0 min-w-0 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
          <button className="focus-ring -ml-1.5 flex items-center gap-2 rounded-md px-1.5 py-1 md:pointer-events-none" onClick={() => setSwitcher(true)} type="button">
            {current?.kind === "channel" ? <HashIcon className="size-4 text-muted-foreground" variant="stroke" /> : <GradientAvatar name={current?.name ?? ""} size="xs" />}
            <span className="font-semibold text-sm">{current?.name}</span>
            <ChevronDownIcon className="size-3 text-muted-foreground md:hidden" variant="stroke" />
          </button>
          {current?.topic && <span className="truncate text-muted-foreground text-xs max-lg:hidden">{current.topic}</span>}
          {pins.length > 0 && (
            <Popover>
              <PopoverTrigger render={<Button className="ml-auto shrink-0" size="sm" variant="ghost" />}>
                <PinIcon className="size-3.5" /> {pins.length}
              </PopoverTrigger>
              <PopoverContent align="end" className="flex w-80 flex-col gap-2">
                <p className="font-medium text-xs">Pinned</p>
                {pins.map((m) => (
                  <button
                    className="focus-ring flex gap-2 rounded-md p-1.5 text-left hover:bg-accent"
                    key={m.id}
                    onClick={() => log.current?.querySelector<HTMLElement>(`[data-mid="${m.id}"]`)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" })}
                    type="button"
                  >
                    <GradientAvatar name={m.author} size="sm" />
                    <span className="min-w-0 text-xs">
                      <span className="font-medium">{m.author}</span>
                      <span className="line-clamp-2 text-muted-foreground">{m.text}</span>
                    </span>
                  </button>
                ))}
              </PopoverContent>
            </Popover>
          )}
        </header>

        <div
          aria-label={`Messages in ${current?.name}`}
          className="min-h-0 flex-1 overflow-y-auto py-3"
          onScroll={(event) => {
            const el = event.currentTarget;
            setAtBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 40);
          }}
          ref={log}
          role="log"
        >
          {days.map((d) => (
            <div key={d}>
              <div className="mx-4 my-3 flex items-center gap-3 font-medium text-2xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                {d}
                <span className="h-px flex-1 bg-border" />
              </div>
              {current?.messages.map((m, i) => {
                if (m.day !== d) return null;
                const prev = current.messages[i - 1];
                const grouped = prev?.author === m.author && prev.day === m.day && i !== current.unreadFrom;
                const mentionsMe = m.text.includes(`@${me.split(" ")[0]}`);
                return (
                  <React.Fragment key={m.id}>
                    {i === current.unreadFrom && (
                      <div className="mx-4 my-2 flex items-center gap-2 text-2xs text-destructive-foreground" data-new-line>
                        <span className="h-px flex-1 bg-destructive/40" />
                        New
                      </div>
                    )}
                    <Message
                      editing={editing === m.id}
                      grouped={grouped}
                      highlighted={thread === m.id}
                      me={me}
                      mentionsMe={mentionsMe}
                      message={m}
                      onCancelEdit={() => setEditing(null)}
                      onCopy={() => {
                        void navigator.clipboard?.writeText(m.text);
                        setNotice({ text: "Copied" });
                      }}
                      onDelete={() => remove(m.id)}
                      onEdit={() => setEditing(m.id)}
                      onPin={() => {
                        patch(m.id, { pinned: !m.pinned });
                        onPin?.(current.id, m.id, !m.pinned);
                      }}
                      onReact={(e) => react(m.id, e)}
                      onSave={(text) => {
                        patch(m.id, { edited: text !== m.text || m.edited, text });
                        if (text !== m.text) onEdit?.(current.id, m.id, text);
                        setEditing(null);
                      }}
                      onThread={() => setThread(m.id)}
                      team={team}
                    />
                  </React.Fragment>
                );
              })}
            </div>
          ))}
          <AnimatePresence>
            {typing?.channel === current?.id && (
              <motion.p
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 px-6 pt-1 text-muted-foreground text-xs"
                exit={{ opacity: 0 }}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <span aria-hidden className="flex gap-0.5">
                  {[0, 1, 2].map((d) => (
                    <span className="size-1 rounded-full bg-muted-foreground motion-safe:animate-pulse" key={d} style={{ animationDelay: `${d * 150}ms` }} />
                  ))}
                </span>
                {typing?.who.split(" ")[0]} is typing
              </motion.p>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {!atBottom && (
            <motion.button
              animate={{ opacity: 1, scale: 1 }}
              className="absolute right-4 bottom-20 z-10 flex items-center gap-1.5 rounded-full border bg-popover px-3 py-1.5 text-xs shadow-md"
              exit={{ opacity: 0, scale: 0.95 }}
              initial={reduce ? false : { opacity: 0, scale: 0.95 }}
              onClick={() => toBottom()}
              transition={{ duration: duration.fast, ease: ease.out }}
              type="button"
            >
              <ArrowDownIcon className="size-3" variant="stroke" /> Latest
            </motion.button>
          )}
        </AnimatePresence>

        <ChatComposer
          label={current?.kind === "channel" ? `Message #${current.name}` : `Message ${current?.name}`}
          onEditLast={() => lastMine && setEditing(lastMine.id)}
          onSend={send}
          people={team}
        />
      </section>

      <AnimatePresence initial={false}>
        {open && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label="Thread"
            className="absolute inset-y-0 right-0 z-20 flex w-full max-w-80 flex-col border-l bg-popover shadow-xl md:static md:w-80 md:shadow-none"
            exit={{ opacity: 0, x: 16 }}
            initial={reduce ? false : { opacity: 0, x: 16 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <Thread message={open} onClose={() => setThread(null)} onReply={reply} team={team} me={me} />
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {notice && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-20 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
            exit={{ opacity: 0, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            role="status"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            {notice.text}
            {notice.undo && (
              <button
                className="focus-ring font-medium text-primary hover:underline"
                onClick={() => {
                  notice.undo?.();
                  setNotice(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {switcher && <Switcher channels={channels} online={online} onClose={() => setSwitcher(false)} onPick={pick} />}
      </AnimatePresence>
    </div>
  );
}

/** A clock time a few minutes after the demo's last message, so new ones read as fresh. */
const clock = (n: number) => `10:${String(20 + (n % 40)).padStart(2, "0")}`;

/** Message text with @mentions of teammates picked out. */
function Rich({ text, team, me }: { text: string; team: string[]; me: string }) {
  const firsts = new Set(team.map((t) => t.split(" ")[0]));
  return (
    <>
      {text.split(/(@[A-Za-zÀ-ÿ]+)/).map((part, i) =>
        part.startsWith("@") && firsts.has(part.slice(1)) ? (
          // oxlint-disable-next-line react/no-array-index-key -- pieces of one fixed message
          <span className={cn("rounded px-0.5 font-medium", part.slice(1) === me.split(" ")[0] ? "bg-status-amber/20 text-foreground" : "bg-primary/10 text-primary")} key={i}>
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

function Message({
  message: m,
  grouped,
  highlighted,
  mentionsMe,
  editing,
  me,
  team,
  onReact,
  onThread,
  onEdit,
  onSave,
  onCancelEdit,
  onDelete,
  onPin,
  onCopy,
}: {
  message: ChatMessage;
  grouped: boolean;
  highlighted: boolean;
  mentionsMe: boolean;
  editing: boolean;
  me: string;
  team: string[];
  onReact: (emoji: string) => void;
  onThread: () => void;
  onEdit: () => void;
  onSave: (text: string) => void;
  onCancelEdit: () => void;
  onDelete: () => void;
  onPin: () => void;
  onCopy: () => void;
}) {
  const [draft, setDraft] = React.useState(m.text);
  const [picker, setPicker] = React.useState(false);
  const mine = m.author === me;
  const reactions = Object.entries(m.reactions ?? {}).filter(([, who]) => who.length > 0);

  return (
    <div
      className={cn(
        "group relative flex gap-3 px-4 transition-colors duration-100",
        grouped ? "py-0.5" : "mt-2 pt-1 pb-0.5",
        highlighted ? "bg-selected/40" : mentionsMe ? "bg-status-amber/8" : "hover:bg-accent/30",
        mentionsMe && "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-status-amber",
      )}
      data-mid={m.id}
    >
      <span className="w-8 shrink-0">
        {grouped ? (
          <span className="block pt-0.5 text-right font-mono text-[10px] text-muted-foreground opacity-0 group-hover:opacity-100">{m.at}</span>
        ) : (
          <GradientAvatar name={m.author} size="lg" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        {!grouped && (
          <p className="flex items-baseline gap-2 text-sm">
            <span className="font-semibold">{m.author}</span>
            <span className="font-mono text-2xs text-muted-foreground">{m.at}</span>
            {m.pinned && <PinIcon className="size-3 self-center text-status-amber" />}
          </p>
        )}
        {editing ? (
          <form
            className="flex flex-col gap-1.5 py-1"
            onSubmit={(event) => {
              event.preventDefault();
              if (draft.trim()) onSave(draft.trim());
            }}
          >
            <textarea
              aria-label="Edit message"
              className="field-sizing-content min-h-9 w-full resize-none rounded-lg border bg-card px-3 py-2 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  setDraft(m.text);
                  onCancelEdit();
                } else if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              ref={(el) => {
                if (el && document.activeElement !== el) {
                  el.focus();
                  el.setSelectionRange(el.value.length, el.value.length);
                }
              }}
              value={draft}
            />
            <span className="text-2xs text-muted-foreground">
              <Kbd>Esc</Kbd> cancel · <Kbd>↵</Kbd> save
            </span>
          </form>
        ) : (
          <p className="whitespace-pre-wrap text-pretty break-words text-sm leading-relaxed">
            <Rich me={me} team={team} text={m.text} />
            {m.edited && <span className="ml-1 text-2xs text-muted-foreground">(edited)</span>}
          </p>
        )}
        {(reactions.length > 0 || m.replies?.length) && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {reactions.map(([emoji, who]) => (
              <button
                aria-label={`${emoji} ${who.length}, from ${who.join(", ")}`}
                aria-pressed={who.includes(me)}
                className={cn(
                  "focus-ring flex h-6 items-center gap-1 rounded-full border px-2 text-xs tabular-nums transition-[background-color,border-color,scale] duration-100 active:scale-95",
                  who.includes(me) ? "border-primary/50 bg-primary/10 text-primary" : "bg-card hover:border-border-strong",
                )}
                key={emoji}
                onClick={() => onReact(emoji)}
                title={who.map((w) => (w === me ? "You" : w)).join(", ")}
                type="button"
              >
                {emoji} {who.length}
              </button>
            ))}
            {m.replies?.length ? (
              <button className="focus-ring flex h-6 items-center gap-1.5 rounded-md px-1.5 text-primary text-xs hover:bg-primary/10" onClick={onThread} type="button">
                <span className="-space-x-1 flex">
                  {[...new Set(m.replies.map((r) => r.author))].slice(0, 3).map((a) => (
                    <GradientAvatar className="ring-1 ring-background" key={a} name={a} size="xs" />
                  ))}
                </span>
                {m.replies.length} {m.replies.length === 1 ? "reply" : "replies"}
                <span className="text-muted-foreground">· last {m.replies.at(-1)?.at}</span>
              </button>
            ) : null}
          </div>
        )}
      </div>
      {!editing && (
        <div
          className={cn(
            "absolute -top-3 right-3 z-10 flex gap-0.5 rounded-lg border bg-popover p-0.5 shadow-sm",
            picker ? "flex" : "hidden group-focus-within:flex group-hover:flex",
          )}
        >
          {EMOJI.slice(0, 3).map((e) => (
            <button aria-label={`React ${e}`} className="focus-ring flex size-7 items-center justify-center rounded-md text-sm transition-transform hover:bg-accent active:scale-90" key={e} onClick={() => onReact(e)} type="button">
              {e}
            </button>
          ))}
          <Popover onOpenChange={setPicker} open={picker}>
            <PopoverTrigger aria-label="More reactions" className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground">
              <SmilePlusIcon className="size-4" />
            </PopoverTrigger>
            <PopoverContent align="end" className="grid w-auto grid-cols-4 gap-0.5 p-1">
              {EMOJI.map((e) => (
                <button
                  aria-label={`React ${e}`}
                  className="focus-ring flex size-8 items-center justify-center rounded-md text-base transition-transform hover:bg-accent active:scale-90"
                  key={e}
                  onClick={() => {
                    onReact(e);
                    setPicker(false);
                  }}
                  type="button"
                >
                  {e}
                </button>
              ))}
            </PopoverContent>
          </Popover>
          <ToolButton label="Reply in thread" onClick={onThread}>
            <MessageCircleIcon />
          </ToolButton>
          <ToolButton label={m.pinned ? "Unpin" : "Pin"} onClick={onPin}>
            <PinIcon />
          </ToolButton>
          <ToolButton label="Copy text" onClick={onCopy}>
            <CopyIcon />
          </ToolButton>
          {mine && (
            <>
              <ToolButton label="Edit" onClick={onEdit}>
                <PencilIcon />
              </ToolButton>
              <ToolButton danger label="Delete" onClick={onDelete}>
                <Trash2Icon />
              </ToolButton>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function ToolButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      className={cn("focus-ring flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground [&_svg]:size-3.5", danger && "hover:bg-destructive/10 hover:text-destructive-foreground")}
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}

function Thread({ message, team, me, onClose, onReply }: { message: ChatMessage; team: string[]; me: string; onClose: () => void; onReply: (text: string, alsoChannel: boolean) => void }) {
  const [also, setAlso] = React.useState(false);
  return (
    <>
      <header className="flex h-12 shrink-0 items-center justify-between border-b px-3">
        <span className="font-semibold text-sm">Thread</span>
        <Button aria-label="Close the thread" onClick={onClose} size="icon-sm" variant="ghost">
          <XIcon variant="stroke" />
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <div className="flex gap-2.5 border-b pb-3">
          <GradientAvatar name={message.author} size="md" />
          <div className="min-w-0">
            <p className="flex items-baseline gap-2 text-sm">
              <span className="font-semibold">{message.author}</span>
              <span className="font-mono text-2xs text-muted-foreground">{message.at}</span>
            </p>
            <p className="text-pretty break-words text-sm">
              <Rich me={me} team={team} text={message.text} />
            </p>
          </div>
        </div>
        <p className="text-muted-foreground text-xs">
          {message.replies?.length ?? 0} {message.replies?.length === 1 ? "reply" : "replies"}
        </p>
        {(message.replies ?? []).map((r) => (
          <div className="flex gap-2.5" key={r.id}>
            <GradientAvatar name={r.author} size="md" />
            <div className="min-w-0">
              <p className="flex items-baseline gap-2 text-sm">
                <span className="font-semibold">{r.author}</span>
                <span className="font-mono text-2xs text-muted-foreground">{r.at}</span>
              </p>
              <p className="text-pretty break-words text-sm">
                <Rich me={me} team={team} text={r.text} />
              </p>
            </div>
          </div>
        ))}
      </div>
      <ChatComposer
        footer={
          // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the checkbox is inside the label
          <label className="flex cursor-pointer items-center gap-1.5">
            <Checkbox checked={also} onCheckedChange={(c) => setAlso(Boolean(c))} /> Also send to the channel
          </label>
        }
        label="Reply"
        onSend={(t) => onReply(t, also)}
        people={team}
      />
    </>
  );
}

function Switcher({ channels, online, onPick, onClose }: { channels: ChatChannel[]; online: string[]; onPick: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = React.useState("");
  const [at, setAt] = React.useState(0);
  const reduce = useReducedMotion();
  const hits = channels.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <motion.div
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-40 flex items-start justify-center bg-background/40 pt-16 backdrop-blur-[1px]"
      exit={{ opacity: 0 }}
      initial={reduce ? false : { opacity: 0 }}
      onClick={onClose}
      transition={{ duration: duration.fast }}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions jsx-a11y/click-events-have-key-events -- clicks inside keep the switcher open */}
      <motion.div
        animate={{ scale: 1, y: 0 }}
        aria-label="Jump to a conversation"
        className="w-[min(26rem,90%)] overflow-hidden rounded-xl border bg-popover shadow-xl"
        initial={reduce ? false : { scale: 0.97, y: -4 }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        transition={{ duration: duration.fast, ease: ease.out }}
      >
        <input
          aria-label="Find a conversation"
          className="h-11 w-full border-b bg-transparent px-4 text-sm outline-none placeholder:text-muted-foreground"
          onChange={(event) => {
            setQ(event.target.value);
            setAt(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") onClose();
            else if (event.key === "ArrowDown") setAt((a) => Math.min(hits.length - 1, a + 1));
            else if (event.key === "ArrowUp") setAt((a) => Math.max(0, a - 1));
            else if (event.key === "Enter" && hits[at]) onPick(hits[at].id);
            else return;
            event.preventDefault();
          }}
          placeholder="Jump to a channel or person"
          ref={(el) => el?.focus()}
          value={q}
        />
        <ul className="max-h-64 overflow-y-auto p-1">
          {hits.map((c, i) => (
            <li key={c.id}>
              <button
                className={cn("flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-sm", i === at ? "bg-accent" : "hover:bg-accent/60")}
                onClick={() => onPick(c.id)}
                onMouseEnter={() => setAt(i)}
                type="button"
              >
                {c.kind === "channel" ? <HashIcon className="size-3.5 text-muted-foreground" variant="stroke" /> : <GradientAvatar name={c.name} size="xs" />}
                {c.name}
                {c.kind === "dm" && <span className={cn("size-1.5 rounded-full", online.includes(c.name) ? "bg-success" : "bg-muted-foreground/40")} />}
                {i === at && <Kbd className="ml-auto">↵</Kbd>}
              </button>
            </li>
          ))}
          {hits.length === 0 && <li className="px-3 py-4 text-center text-muted-foreground text-sm">Nothing called “{q}”</li>}
        </ul>
      </motion.div>
    </motion.div>
  );
}
