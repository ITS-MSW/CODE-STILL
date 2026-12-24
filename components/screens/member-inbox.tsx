"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, ClockIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Notch, NotchProvider, useNotch } from "@/components/base/notch";
import { StatusDot, type StatusTone } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type InboxTopic = "access" | "billing" | "space" | "guests";

export interface InboxMessage {
  id: string;
  from: string;
  company: string;
  location: string;
  subject: string;
  body: string;
  /** When it arrived, in words: "09:12", "Yesterday". */
  at: string;
  topic: InboxTopic;
}

export interface MemberInboxProps {
  messages: InboxMessage[];
  /** Ready-made replies for each topic, offered as chips. */
  replies: Record<InboxTopic, string[]>;
  className?: string;
}

const TOPIC: Record<InboxTopic, { label: string; tone: StatusTone }> = {
  access: { label: "Access", tone: "violet" },
  billing: { label: "Billing", tone: "amber" },
  guests: { label: "Guests", tone: "teal" },
  space: { label: "Space", tone: "blue" },
};

const LATER = ["Later today", "Tomorrow", "Next week"] as const;

/**
 * The front desk's inbox of member requests, cleared from the keyboard.
 * J and K move, E marks done, S snoozes, R writes a reply with a ready-made
 * start. Everything you clear slides away and reports in the Notch with an
 * Undo; the count runs down to nothing waiting.
 */
export function MemberInbox(props: MemberInboxProps) {
  return (
    <NotchProvider>
      <Inbox {...props} />
    </NotchProvider>
  );
}

function Inbox({ messages, replies, className }: MemberInboxProps) {
  const [items, setItems] = React.useState(messages);
  const [active, setActive] = React.useState(messages[0]?.id ?? null);
  const [snoozing, setSnoozing] = React.useState(false);
  const [reply, setReply] = React.useState<string | null>(null);
  const [snoozed, setSnoozed] = React.useState(0);
  const notch = useNotch();
  const reduce = useReducedMotion();
  const list = React.useRef<HTMLUListElement>(null);
  const index = items.findIndex((m) => m.id === active);
  const open = items[index];

  const move = (by: number) => {
    const next = items[Math.min(items.length - 1, Math.max(0, index + by))];
    if (!next) return;
    setActive(next.id);
    setSnoozing(false);
    setReply(null);
    list.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
  };

  const clear = (message: InboxMessage, title: string) => {
    const at = items.indexOf(message);
    const rest = items.filter((m) => m.id !== message.id);
    const next = rest[Math.min(at, rest.length - 1)];
    setItems(rest);
    setActive(next?.id ?? null);
    // Keep the keyboard in the list once the cleared row is gone.
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-id="${next?.id}"]`)?.focus({ preventScroll: true }));
    setSnoozing(false);
    setReply(null);
    notch.show({
      action: {
        label: "Undo",
        onAction: () => {
          setItems((now) => [...now.slice(0, at), message, ...now.slice(at)]);
          setActive(message.id);
          setReply(null);
          setSnoozing(false);
        },
      },
      kind: "message",
      title,
    });
  };

  const onKey = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest("textarea, input") || !open) return;
    const key = event.key.toLowerCase();
    if (key === "j" || event.key === "ArrowDown") move(1);
    else if (key === "k" || event.key === "ArrowUp") move(-1);
    else if (key === "e") clear(open, `Done: ${open.subject}`);
    else if (key === "s") setSnoozing((s) => !s);
    else if (key === "r") setReply(replies[open.topic][0] ?? "");
    else if (snoozing && ["1", "2", "3"].includes(key)) snooze(open, LATER[Number(key) - 1]);
    else return;
    event.preventDefault();
  };

  const snooze = (message: InboxMessage, when: string) => {
    setSnoozed((n) => n + 1);
    clear(message, `Snoozed until ${when.toLowerCase()}`);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- shortcuts for the list and the open message inside it
    <div className={cn("relative flex min-h-[30rem] flex-col overflow-hidden rounded-2xl border bg-background", className)} onKeyDown={onKey}>
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-4">
        <div className="flex items-baseline gap-2">
          <h1 className="font-semibold text-base tracking-tight">Member requests</h1>
          <p aria-live="polite" className="text-muted-foreground text-sm">
            {items.length ? `${items.length} waiting` : "Nothing waiting"}
            {snoozed > 0 && ` · ${snoozed} snoozed`}
          </p>
        </div>
        <p className="flex gap-1 text-muted-foreground text-xs max-sm:hidden">
          <Kbd>J</Kbd>
          <Kbd>K</Kbd>
          <Kbd>E</Kbd>
          <Kbd>S</Kbd>
          <Kbd>R</Kbd>
        </p>
        <Notch className="-top-px" position="absolute" />
      </header>
      <div className="grid flex-1 md:grid-cols-[22rem_1fr]">
      <section className="flex flex-col border-r max-md:border-r-0 max-md:border-b">
        <ul aria-label="Requests" className="flex flex-1 flex-col gap-0.5 p-2" ref={list}>
          <AnimatePresence initial={false}>
            {items.map((m) => (
              <motion.li
                animate={{ height: "auto", opacity: 1, x: 0 }}
                exit={{ height: 0, opacity: 0, x: reduce ? 0 : 40 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                key={m.id}
                layout={reduce ? false : "position"}
                transition={spring.snappy}
              >
                <button
                  aria-current={active === m.id}
                  className={cn(
                    "focus-ring flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors duration-(--duration-fast)",
                    active === m.id ? "bg-selected/60" : "hover:bg-accent/60",
                  )}
                  data-id={m.id}
                  onClick={() => {
                    setActive(m.id);
                    setSnoozing(false);
                    setReply(null);
                  }}
                  type="button"
                >
                  <span className="flex items-center gap-2 text-sm">
                    <StatusDot tone={TOPIC[m.topic].tone} />
                    <span className="truncate font-medium">{m.from}</span>
                    <span className="ml-auto shrink-0 text-muted-foreground text-xs">{m.at}</span>
                  </span>
                  <span className="truncate pl-3.5 text-sm">{m.subject}</span>
                  <span className="truncate pl-3.5 text-muted-foreground text-xs">
                    {m.company} · {m.location}
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {items.length === 0 && (
            <li className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center">
              <CheckIcon className="size-6 text-success" variant="stroke" />
              <p className="font-medium text-sm">Every request is handled</p>
              <p className="text-muted-foreground text-xs">Snoozed ones come back when you asked.</p>
            </li>
          )}
        </ul>
      </section>

      <section aria-label="Open request" className="flex min-w-0 flex-col p-5">
        <AnimatePresence initial={false} mode="wait">
          {open && (
            <motion.article
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-1 flex-col gap-4"
              exit={{ opacity: 0, y: -4 }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key={open.id}
              transition={{ duration: 0.16 }}
            >
              <header className="flex items-start gap-3">
                <GradientAvatar name={open.from} size="md" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold text-base tracking-tight">{open.subject}</h2>
                  <p className="text-muted-foreground text-sm">
                    {open.from}, {open.company} · {open.location} · {open.at}
                  </p>
                </div>
                <span className="flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs">
                  <StatusDot tone={TOPIC[open.topic].tone} /> {TOPIC[open.topic].label}
                </span>
              </header>
              <p className="max-w-prose whitespace-pre-line text-pretty text-sm leading-relaxed">{open.body}</p>

              <div className="mt-auto flex flex-col gap-3">
                {reply !== null && (
                  <div className="flex flex-col gap-2 rounded-xl border bg-card p-3">
                    <div className="flex flex-wrap gap-1.5">
                      {replies[open.topic].map((r) => (
                        <button
                          className={cn("focus-ring rounded-full border px-2.5 py-0.5 text-xs transition-colors", reply === r ? "border-primary/50 bg-primary/10" : "hover:bg-accent")}
                          key={r}
                          onClick={() => setReply(r)}
                          type="button"
                        >
                          {r.split(" ").slice(0, 5).join(" ")}…
                        </button>
                      ))}
                    </div>
                    <Textarea aria-label={`Reply to ${open.from}`} onChange={(event) => setReply(event.target.value)} rows={3} value={reply} />
                    <div className="flex justify-end gap-2">
                      <Button onClick={() => setReply(null)} size="sm" variant="ghost">
                        Cancel
                      </Button>
                      <CaesuraButton done="Sent" onAct={() => clear(open, `Reply sent to ${open.from}`)} pending="Sending" size="sm">
                        Send reply
                      </CaesuraButton>
                    </div>
                  </div>
                )}
                {snoozing && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card p-3 text-sm">
                    <ClockIcon className="size-4 text-muted-foreground" />
                    Snooze until
                    {LATER.map((when, i) => (
                      <Button key={when} onClick={() => snooze(open, when)} size="sm" variant="outline">
                        {when} <Kbd>{i + 1}</Kbd>
                      </Button>
                    ))}
                  </div>
                )}
                {reply === null && !snoozing && (
                  <div className="flex flex-wrap gap-2">
                    <Button onClick={() => setReply(replies[open.topic][0] ?? "")} size="sm">
                      Reply <Kbd className="border-current/25 bg-transparent text-current">R</Kbd>
                    </Button>
                    <Button onClick={() => clear(open, `Done: ${open.subject}`)} size="sm" variant="outline">
                      Done <Kbd>E</Kbd>
                    </Button>
                    <Button onClick={() => setSnoozing(true)} size="sm" variant="outline">
                      Snooze <Kbd>S</Kbd>
                    </Button>
                  </div>
                )}
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </section>
      </div>
    </div>
  );
}
