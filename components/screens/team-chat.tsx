"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowUpIcon, HashIcon, MessageCircleIcon, XIcon } from "@/components/base/icons";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ChatMessage {
  id: string;
  author: string;
  at: string;
  text: string;
  reactions?: Record<string, string[]>;
  replies?: { id: string; author: string; at: string; text: string }[];
}

export interface ChatChannel {
  id: string;
  name: string;
  unread?: number;
  messages: ChatMessage[];
}

export interface TeamChatProps {
  me: string;
  team: string[];
  channels: ChatChannel[];
  className?: string;
}

const QUICK = ["👍", "🎉", "👀"];

/**
 * The team's chat. Open a thread from any message and it slides in beside
 * the channel. React with one tap. Type @ in the composer and pick a
 * teammate; Enter sends.
 */
export function TeamChat({ me, team, channels: initial, className }: TeamChatProps) {
  const [channels, setChannels] = React.useState(initial);
  const [channel, setChannel] = React.useState(initial[0]?.id);
  const [thread, setThread] = React.useState<string | null>(null);
  const reduce = useReducedMotion();
  const current = channels.find((c) => c.id === channel) ?? channels[0];
  const open = current?.messages.find((m) => m.id === thread);

  const edit = (fn: (m: ChatMessage[]) => ChatMessage[]) => setChannels((all) => all.map((c) => (c.id === current?.id ? { ...c, messages: fn(c.messages) } : c)));
  const react = (id: string, emoji: string) =>
    edit((msgs) =>
      msgs.map((m) => {
        if (m.id !== id) return m;
        const who = m.reactions?.[emoji] ?? [];
        const next = who.includes(me) ? who.filter((w) => w !== me) : [...who, me];
        return { ...m, reactions: { ...m.reactions, [emoji]: next } };
      }),
    );
  const send = (text: string) => edit((msgs) => [...msgs, { at: "Now", author: me, id: `m-${msgs.length}`, text }]);
  const reply = (text: string) =>
    edit((msgs) => msgs.map((m) => (m.id === thread ? { ...m, replies: [...(m.replies ?? []), { at: "Now", author: me, id: `r-${m.replies?.length ?? 0}`, text }] } : m)));

  return (
    <div className={cn("grid h-[32rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[13rem_1fr_auto]", className)}>
      <nav aria-label="Channels" className="flex flex-col gap-0.5 border-r bg-sunken p-2 max-md:hidden">
        <p className="px-2 py-1.5 font-semibold text-sm">Meridian team</p>
        {channels.map((c) => (
          <button
            aria-current={c.id === channel ? "page" : undefined}
            className={cn("focus-ring flex items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm", c.id === channel ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground")}
            key={c.id}
            onClick={() => {
              setChannel(c.id);
              setThread(null);
              setChannels((all) => all.map((x) => (x.id === c.id ? { ...x, unread: 0 } : x)));
            }}
            type="button"
          >
            <HashIcon className="size-3.5" variant="stroke" />
            <span className="truncate">{c.name}</span>
            {c.unread ? <span className="ml-auto rounded-full bg-primary px-1.5 font-medium text-2xs text-primary-foreground">{c.unread}</span> : null}
          </button>
        ))}
      </nav>

      <section className="flex min-w-0 flex-col">
        <header className="flex h-11 shrink-0 items-center gap-1.5 border-b px-4 font-medium text-sm">
          <HashIcon className="size-3.5 text-muted-foreground" variant="stroke" /> {current?.name}
        </header>
        <ul className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
          {current?.messages.map((m, i) => {
            const grouped = current.messages[i - 1]?.author === m.author;
            return (
              <li className={cn("group relative flex gap-2.5 rounded-lg px-2 py-1 hover:bg-accent/40", thread === m.id && "bg-selected/40")} key={m.id}>
                <span className="w-7 shrink-0">{!grouped && <GradientAvatar name={m.author} size="lg" />}</span>
                <div className="min-w-0 flex-1">
                  {!grouped && (
                    <p className="flex items-baseline gap-2 text-sm">
                      <span className="font-medium">{m.author}</span>
                      <span className="text-muted-foreground text-xs">{m.at}</span>
                    </p>
                  )}
                  <p className="text-pretty text-sm leading-relaxed">{m.text}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1 empty:hidden">
                    {Object.entries(m.reactions ?? {})
                      .filter(([, who]) => who.length > 0)
                      .map(([emoji, who]) => (
                        <button
                          aria-pressed={who.includes(me)}
                          className={cn("rounded-full border px-1.5 text-xs tabular-nums transition-colors", who.includes(me) ? "border-primary/50 bg-primary/10" : "hover:bg-accent")}
                          key={emoji}
                          onClick={() => react(m.id, emoji)}
                          title={who.join(", ")}
                          type="button"
                        >
                          {emoji} {who.length}
                        </button>
                      ))}
                    {m.replies?.length ? (
                      <button className="flex items-center gap-1 rounded-md px-1 text-primary text-xs hover:underline" onClick={() => setThread(m.id)} type="button">
                        {m.replies.length} {m.replies.length === 1 ? "reply" : "replies"}
                      </button>
                    ) : null}
                  </div>
                </div>
                <div className="absolute -top-3 right-2 hidden gap-0.5 rounded-lg border bg-popover p-0.5 shadow-sm group-focus-within:flex group-hover:flex">
                  {QUICK.map((e) => (
                    <button aria-label={`React ${e}`} className="rounded-md px-1 text-sm hover:bg-accent" key={e} onClick={() => react(m.id, e)} type="button">
                      {e}
                    </button>
                  ))}
                  <button aria-label="Reply in thread" className="rounded-md px-1 text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => setThread(m.id)} type="button">
                    <MessageCircleIcon className="size-3.5" variant="stroke" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
        <Composer label={`Message #${current?.name}`} onSend={send} team={team} />
      </section>

      <AnimatePresence initial={false}>
        {open && (
          <motion.aside
            animate={{ opacity: 1, width: 300 }}
            aria-label="Thread"
            className="flex flex-col overflow-hidden border-l max-md:hidden"
            exit={{ opacity: 0, width: 0 }}
            initial={reduce ? false : { opacity: 0, width: 0 }}
            transition={spring.snappy}
          >
            <header className="flex h-11 shrink-0 items-center justify-between border-b px-3">
              <span className="font-medium text-sm">Thread</span>
              <Button aria-label="Close the thread" onClick={() => setThread(null)} size="icon-sm" variant="ghost">
                <XIcon variant="stroke" />
              </Button>
            </header>
            <ul className="flex w-[300px] flex-1 flex-col gap-3 overflow-y-auto p-3">
              {[{ at: open.at, author: open.author, id: "root", text: open.text }, ...(open.replies ?? [])].map((r, i) => (
                <li className={cn("flex gap-2", i === 0 && "border-b pb-3")} key={r.id}>
                  <GradientAvatar name={r.author} size="md" />
                  <div className="min-w-0">
                    <p className="flex items-baseline gap-2 text-sm">
                      <span className="font-medium">{r.author}</span>
                      <span className="text-muted-foreground text-xs">{r.at}</span>
                    </p>
                    <p className="text-sm">{r.text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <div className="w-[300px]">
              <Composer label="Reply in thread" onSend={reply} team={team} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

function Composer({ label, onSend, team }: { label: string; onSend: (text: string) => void; team: string[] }) {
  const [text, setText] = React.useState("");
  const [pick, setPick] = React.useState(0);
  const mention = /@(\w*)$/.exec(text);
  const matches = mention ? team.filter((n) => n.toLowerCase().startsWith(mention[1]?.toLowerCase() ?? "")).slice(0, 4) : [];
  const choose = (name: string) => {
    setText((t) => t.replace(/@(\w*)$/, `@${name.split(" ")[0]} `));
    setPick(0);
  };
  return (
    <div className="relative p-3 pt-0">
      {matches.length > 0 && (
        <ul className="absolute right-3 bottom-full left-3 mb-1 rounded-lg border bg-popover p-1 shadow-lg">
          {matches.map((n, i) => (
            <li key={n}>
              <button className={cn("flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm", i === pick ? "bg-accent" : "hover:bg-accent/60")} aria-current={i === pick ? "true" : undefined} onClick={() => choose(n)} onMouseDown={(e) => e.preventDefault()} type="button">
                <GradientAvatar name={n} size="sm" /> {n}
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-2 rounded-xl border bg-card px-3 py-1.5 focus-within:ring-2 focus-within:ring-ring/30"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) onSend(text.trim());
          setText("");
        }}
      >
        <textarea
          aria-label={label}
          className="max-h-24 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (matches.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              setPick((p) => (p + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
            } else if (matches.length && (event.key === "Enter" || event.key === "Tab")) {
              event.preventDefault();
              choose(matches[pick] ?? matches[0] ?? "");
            } else if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={`${label}, @ to mention`}
          rows={1}
          value={text}
        />
        <Button aria-label="Send" disabled={!text.trim()} size="icon-sm" type="submit">
          <ArrowUpIcon variant="stroke" />
        </Button>
      </form>
    </div>
  );
}
