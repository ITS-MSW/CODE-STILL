"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import * as React from "react";
import { useNow } from "@/hooks/use-now";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowRightIcon, BotIcon, ChevronRightIcon } from "@/components/base/icons";
import { type ModelEffort, type ModelOption, ModelPicker } from "@/components/base/model-picker";
import { AgentComposer, type AgentComposerMessage, type AgentRecord, type AgentSkill, type AgentSuggestion } from "@/components/blocks/agent-composer";
import { AgentRef, type AgentRefToken } from "@/components/blocks/agent-message";
import { useControllableState } from "@/hooks/use-controllable-state";
import { isTypingTarget } from "@/hooks/use-theme-hotkey";
import { caesura, cutMask, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AgentHomeAgent {
  id: string;
  name: string;
  /** A word or two on what it does, like "Finance". */
  role?: string;
  /** It is running something now: a ‖ breathes beside its name. */
  working?: boolean;
  /** Off agents stay in the row, faded, and can't be picked. Defaults to true. */
  on?: boolean;
  /** The model it runs on unless you pick another. */
  model?: string;
  /** What / offers while it's picked. */
  skills?: AgentSkill[];
  /** The chips under the box while it's picked. */
  suggestions?: AgentSuggestion[];
  /** A prompt in the empty box that Tab accepts. */
  example?: string;
}

/** Something an agent stopped at and won't do until you say. */
export interface AgentHomeApproval {
  id: string;
  /** What it wants to do, like "Send a reminder to Karin Solberg". */
  title: string;
  /** The agent's id. */
  agent: string;
  /** When it stopped, as shown: "4 min", "Yesterday". */
  when: string;
  /** Who or what it reaches, shown as record chips. */
  targets?: AgentRefToken[];
}

/** `working` breathes; the rest are dots: done quiet, waiting violet, stopped hollow. */
export type AgentHomeChatStatus = "done" | "waiting" | "stopped" | "working";

export interface AgentHomeChat {
  id: string;
  title: string;
  /** The agent's id. */
  agent: string;
  when: string;
  status: AgentHomeChatStatus;
}

/** What the home hands the host when you send: the host starts the run. */
export interface AgentHomeStart extends AgentComposerMessage {
  /** The picked agent's id. */
  agent: string;
  model?: string;
  effort?: string;
}

export interface AgentHomeProps {
  agents: AgentHomeAgent[];
  /** What the agents are paused on, newest first. The section hides when there are none. */
  approvals?: AgentHomeApproval[];
  /** Recent chats, newest first. */
  chats?: AgentHomeChat[];
  /** How many chats show before "All chats". */
  chatLimit?: number;
  /** Your name; the greeting uses the first word. */
  you: string;
  models?: ModelOption[];
  efforts?: ModelEffort[];
  /** The model picked first, when the agent names none. */
  defaultModel?: string;
  /** What @ can point the agent at. */
  records?: AgentRecord[];
  /** The time the greeting reads. */
  now?: Date;
  /** The picked agent's id. Leave it out and use `defaultAgent` to let the home keep it. */
  agent?: string;
  defaultAgent?: string;
  onAgentChange?: (id: string) => void;
  /** Sending from the box. The home never runs anything itself. */
  onStart?: (start: AgentHomeStart) => void;
  onOpenApproval?: (id: string) => void;
  onOpenChat?: (id: string) => void;
  /** Shows "All chats" under the recent ones. */
  onShowAll?: () => void;
  className?: string;
}

const NO_EFFORTS: ModelEffort[] = [];
const NO_RECORDS: AgentRecord[] = [];
const NO_APPROVALS: AgentHomeApproval[] = [];
const NO_CHATS: AgentHomeChat[] = [];
/** Approvals shown before "N more". */
const APPROVALS_SHOWN = 3;
/** Target chips on one approval before "+N". */
const TARGETS_SHOWN = 2;

const STATUS_LABEL: Record<AgentHomeChatStatus, string> = { done: "Done", stopped: "Stopped", waiting: "Waiting on you", working: "Working" };

const isOn = (a: AgentHomeAgent) => a.on !== false;
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

function greeting(at: Date) {
  const h = at.getHours();
  return h >= 5 && h < 12 ? "Good morning" : h >= 12 && h < 18 ? "Good afternoon" : "Good evening";
}

/**
 * Where a workspace's agents start. A greeting, the agents in a row with
 * the picked one marked by a cut in the line under them, and the prompt
 * box scoped to that agent: its skills behind /, its suggestions as chips,
 * its model in the toolbar. Under it, what the agents are paused on and the
 * last few chats. Arrows move along the row and down the lists, 1 to 9
 * pick an agent, / goes to the box. Sending hands the prompt to `onStart`;
 * the home never runs anything. On phones the box sits at the bottom.
 */
export function AgentHome({
  agents,
  approvals = NO_APPROVALS,
  chats = NO_CHATS,
  chatLimit = 5,
  you,
  models,
  efforts = NO_EFFORTS,
  defaultModel,
  records = NO_RECORDS,
  now,
  agent: agentProp,
  defaultAgent,
  onAgentChange,
  onStart,
  onOpenApproval,
  onOpenChat,
  onShowAll,
  className,
}: AgentHomeProps) {
  const reduce = useReducedMotion();
  const uid = React.useId();
  const root = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLTextAreaElement>(null);
  // Read in the browser only, so the server render and the first paint agree.
  const clock = useNow();
  const at = now ?? clock;
  const firstOn = agents.find(isOn)?.id ?? "";
  const [wanted, setWanted] = useControllableState({ defaultValue: defaultAgent ?? firstOn, onChange: onAgentChange, value: agentProp });
  // A pick that points at an off or missing agent falls back to the first one on.
  const current = agents.find((a) => a.id === wanted && isOn(a)) ?? agents.find(isOn);
  const fallbackModel = defaultModel ?? models?.find((m) => !m.disabled)?.id;
  const [model, setModel] = React.useState(current?.model ?? fallbackModel);
  const [effort, setEffort] = React.useState(efforts[1]?.id ?? efforts[0]?.id);
  // The draft carries over when you switch agents; the skill chip doesn't.
  const [draft, setDraft] = React.useState("");
  const [allApprovals, setAllApprovals] = React.useState(false);
  const names = React.useMemo(() => new Map(agents.map((a) => [a.id, a.name])), [agents]);
  const waitingOn = React.useMemo(() => new Set(approvals.map((a) => a.agent)), [approvals]);
  const shownApprovals = allApprovals ? approvals : approvals.slice(0, APPROVALS_SHOWN);
  const shownChats = chats.slice(0, chatLimit);

  const pick = (id: string) => {
    const next = agents.find((a) => a.id === id);
    if (!next || !isOn(next) || next.id === current?.id) return;
    setWanted(next.id);
    if (next.model) setModel(next.model);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
    // Keys from a menu that portals out of here aren't ours.
    if (!(event.target instanceof Node) || !root.current?.contains(event.target)) return;
    // Up and down walk the rows of both lists as one.
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && event.target instanceof Element && event.target.closest("[data-rows]")) {
      const rows = [...(root.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])];
      const i = rows.indexOf(event.target as HTMLElement);
      const next = rows[i + (event.key === "ArrowDown" ? 1 : -1)];
      if (i < 0 || !next) return;
      event.preventDefault();
      next.focus();
      return;
    }
    if (event.key === "/") {
      event.preventDefault();
      input.current?.focus();
    } else if (/^[1-9]$/.test(event.key)) {
      const next = agents[Number(event.key) - 1];
      if (!next) return;
      event.preventDefault();
      pick(next.id);
    }
  };

  if (agents.length === 0)
    return (
      <Empty className={cn("rounded-2xl border bg-background", className)}>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <BotIcon />
          </EmptyMedia>
          <EmptyTitle>No agents</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  const send = (message: AgentComposerMessage) => {
    if (!current) return;
    onStart?.({ ...message, agent: current.id, effort: models?.find((m) => m.id === model)?.noEffort ? undefined : effort, model });
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the root only listens for its shortcuts
    <div className={cn("relative flex h-[40rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      {/* layoutScroll: rows that slide to make room are measured against the scroll. */}
      <motion.div className="scrollbar-none flex-1 overflow-y-auto" layoutScroll>
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-4 pt-14 sm:pt-20 sm:pb-12">
          <h1 className="text-balance text-center font-semibold text-xl tracking-tight">
            {at ? `${greeting(at)}, ${firstName(you)}` : "\u00a0"}
          </h1>

          <div className="sm:-mb-3">
            <AgentRow agents={agents} onPick={pick} picked={current?.id} waiting={waitingOn} />
          </div>

          {/* On phones the box leaves the column and stays at the bottom, so it's always in reach. */}
          <div className="max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:order-last max-sm:-mx-4 max-sm:mt-auto max-sm:bg-background max-sm:px-3 max-sm:pt-2 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {current ? (
              <ContentSwap id={current.id}>
                <AgentComposer
                  example={current.example}
                  inputRef={input}
                  label={`Message ${current.name}`}
                  modelSlot={
                    models && models.length > 0 ? (
                      <ModelPicker effort={effort} efforts={efforts} models={models} onEffortChange={setEffort} onValueChange={setModel} value={model} />
                    ) : undefined
                  }
                  onSend={send}
                  onTextChange={setDraft}
                  placeholder={`Ask ${current.name}, @ for a record, / for a skill`}
                  records={records}
                  skills={current.skills}
                  suggestions={current.suggestions}
                  text={draft}
                />
              </ContentSwap>
            ) : (
              <p className="flex h-24 items-center justify-center rounded-2xl border border-dashed text-muted-foreground text-sm">Every agent is off</p>
            )}
          </div>

          <AnimatePresence initial={false}>
            {approvals.length > 0 && (
              <motion.section
                animate={{ height: "auto", opacity: 1 }}
                aria-labelledby={`${uid}-waiting`}
                className="-m-1 overflow-hidden p-1"
                data-rows
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                key="waiting"
                transition={reduce ? { duration: duration.fast } : caesura.settle}
              >
                <h2 className="flex h-7 items-center gap-2 px-2.5 font-medium text-muted-foreground text-xs" id={`${uid}-waiting`}>
                  Waiting on you
                  <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-primary/12 px-1.5 text-primary tabular-nums">{approvals.length}</span>
                </h2>
                <ul className="relative flex flex-col">
                  <AnimatePresence initial={false} mode="popLayout">
                    {shownApprovals.map((a) => (
                      <motion.li key={a.id} {...settle(reduce)}>
                        <ApprovalRow agent={names.get(a.agent) ?? a.agent} approval={a} onOpen={onOpenApproval} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                {approvals.length > APPROVALS_SHOWN && (
                  <Button aria-expanded={allApprovals} className="ms-1 mt-0.5 text-muted-foreground" onClick={() => setAllApprovals((v) => !v)} size="xs" variant="ghost">
                    {allApprovals ? "Fewer" : <span className="tabular-nums">{approvals.length - APPROVALS_SHOWN} more</span>}
                  </Button>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          {chats.length > 0 && (
            <section aria-labelledby={`${uid}-recent`} className="-mx-1 px-1" data-rows>
              <div className="flex h-7 items-center justify-between gap-2 ps-2.5">
                <h2 className="font-medium text-muted-foreground text-xs" id={`${uid}-recent`}>
                  Recent
                </h2>
                {onShowAll && (
                  <Button className="text-muted-foreground" onClick={onShowAll} size="xs" variant="ghost">
                    All chats
                    <ArrowRightIcon variant="stroke" />
                  </Button>
                )}
              </div>
              <ul className="relative flex flex-col">
                <AnimatePresence initial={false} mode="popLayout">
                  {shownChats.map((c) => (
                    <motion.li key={c.id} {...settle(reduce)}>
                      <ChatRow agent={names.get(c.agent) ?? c.agent} chat={c} onOpen={onOpenChat} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          )}
        </div>
      </motion.div>
    </div>
  );
}

/** A row that arrives after the home opened settles in on the Caesura's curve; the rows around it slide to make room. */
const settle = (reduce: boolean | null) => ({
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, transition: { duration: duration.fast, ease: ease.out } },
  initial: reduce ? { opacity: 0 } : { opacity: 0, y: 4 },
  layout: reduce ? false : ("position" as const),
  transition: reduce ? { duration: duration.fast } : caesura.settle,
});

const rowClass =
  "focus-ring group/row flex w-full gap-3 rounded-lg px-2.5 text-left transition-colors duration-(--duration-fast) [@media(hover:hover)]:hover:bg-muted/60";

function ApprovalRow({ approval, agent, onOpen }: { approval: AgentHomeApproval; agent: string; onOpen?: (id: string) => void }) {
  const targets = approval.targets ?? [];
  const extra = targets.length - TARGETS_SHOWN;
  return (
    <button className={cn(rowClass, "items-start py-2")} data-row onClick={() => onOpen?.(approval.id)} type="button">
      {/* The agent's ‖, at rest and violet: it paused here, and the next move is yours. */}
      <span className="flex h-5 shrink-0 items-center text-primary">
        <BreathingMark breathing={false} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex items-baseline gap-3">
          <span className="line-clamp-2 min-w-0 flex-1 text-pretty break-words text-sm">{approval.title}</span>
          <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{approval.when}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
          <span className="min-w-0 max-w-40 shrink truncate" title={agent}>
            {agent}
          </span>
          {targets.slice(0, TARGETS_SHOWN).map((t) => (
            <AgentRef className="min-w-0 shrink" key={`${t.kind}:${t.id}`} {...t} />
          ))}
          {extra > 0 && <span className="shrink-0 tabular-nums">+{extra}</span>}
        </span>
      </span>
      <ChevronRightIcon className="mt-1 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity duration-(--duration-fast) group-focus-visible/row:opacity-100 [@media(hover:hover)]:group-hover/row:opacity-100" variant="stroke" />
    </button>
  );
}

function ChatRow({ chat, agent, onOpen }: { chat: AgentHomeChat; agent: string; onOpen?: (id: string) => void }) {
  return (
    <button className={cn(rowClass, "items-center py-2")} data-row onClick={() => onOpen?.(chat.id)} type="button">
      <ChatMark status={chat.status} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-2">
        <span className="min-w-0 truncate text-sm" title={chat.title}>
          {chat.title}
        </span>
        <span className="min-w-0 max-w-40 shrink-0 truncate text-muted-foreground text-xs max-sm:max-w-full" title={agent}>
          {agent}
        </span>
      </span>
      <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{chat.when}</span>
    </button>
  );
}

/**
 * A chat's state at the start of its row. While it works the ‖ breathes;
 * when it finishes the ‖ holds still for a beat, then gives way to its dot.
 */
function ChatMark({ status }: { status: AgentHomeChatStatus }) {
  const reduce = useReducedMotion();
  const phase = useBeat(status === "working");
  const label = STATUS_LABEL[status];
  if (status === "working" || phase === "beat")
    return (
      <span className="flex size-3.5 shrink-0 items-center justify-center text-muted-foreground">
        <BreathingMark breathing={status === "working"} label={label} />
      </span>
    );
  return (
    <span className="flex size-3.5 shrink-0 items-center justify-center" title={label}>
      <motion.span
        animate={{ opacity: 1 }}
        aria-label={label}
        className={cn(
          "size-1.5 rounded-full",
          status === "waiting" ? "bg-primary" : status === "stopped" ? "border border-muted-foreground/70" : "bg-muted-foreground/45",
        )}
        // Only a dot that took over from the ‖ fades in; one that was there from the start just is.
        initial={phase === "settled" && !reduce ? { opacity: 0 } : false}
        role="img"
        transition={caesura.settle}
      />
    </span>
  );
}

/**
 * The ‖ beside an agent's name. It breathes while the agent works, holds a
 * beat when it stops, then fades; an agent paused on you keeps a still
 * violet one.
 */
function AgentMark({ name, working, waiting }: { name: string; working: boolean; waiting: boolean }) {
  const reduce = useReducedMotion();
  const phase = useBeat(working);
  const shown = working || waiting || phase === "beat";
  return (
    <AnimatePresence initial={false}>
      {shown && (
        <motion.span
          animate={{ opacity: 1 }}
          className={cn("flex shrink-0 items-center transition-colors duration-(--duration-base)", working || phase === "beat" ? "text-muted-foreground" : "text-primary")}
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          key="mark"
          transition={reduce ? { duration: duration.fast } : caesura.settle}
        >
          <BreathingMark breathing={working} label={working ? `${name} is working` : waiting ? `${name} is waiting on you` : undefined} />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/**
 * The agents as one row of radios. The line under the row is cut where the
 * picked agent stands, and the cut glides to the next pick. Arrows, Home
 * and End move along it and skip the agents that are off.
 */
function AgentRow({ agents, picked, waiting, onPick }: { agents: AgentHomeAgent[]; picked?: string; waiting: Set<string>; onPick: (id: string) => void }) {
  const reduce = useReducedMotion();
  // A pick by pointer glides the cut over; one from the keyboard lands at once, since keys repeat.
  const glideNext = React.useRef(false);
  const track = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(-16);
  const atPx = useTransform(x, (v) => `${v}px`);
  const placed = React.useRef(false);

  // Measure where the picked agent sits and move the cut there; the first time, and on resize, it just lands.
  React.useLayoutEffect(() => {
    const el = track.current;
    if (!el) return;
    const place = (glide: boolean) => {
      const item = picked ? el.querySelector<HTMLElement>(`[data-agent="${CSS.escape(picked)}"]`) : null;
      const to = item ? item.offsetLeft + item.offsetWidth / 2 : -16;
      if (glide && glideNext.current && placed.current && !reduce) animate(x, to, { duration: duration.base, ease: ease.out });
      else x.jump(to);
      placed.current = true;
      glideNext.current = false;
    };
    place(true);
    const watch = new ResizeObserver(() => place(false));
    watch.observe(el);
    return () => watch.disconnect();
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- new agents move the picked one without resizing the row
  }, [picked, reduce, x, agents]);

  const enabled = agents.filter(isOn);
  const move = (from: string | undefined, by: number | "first" | "last") => {
    if (!enabled.length) return;
    const i = enabled.findIndex((a) => a.id === from);
    const next = by === "first" ? enabled[0] : by === "last" ? enabled.at(-1) : enabled[(i + by + enabled.length) % enabled.length];
    if (!next) return;
    onPick(next.id);
    const item = track.current?.querySelector<HTMLElement>(`[data-agent="${CSS.escape(next.id)}"]`);
    item?.focus();
    item?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const tabStop = picked ?? enabled[0]?.id ?? agents[0]?.id;

  return (
    <div className="scrollbar-none -m-1 overflow-x-auto overflow-y-hidden p-1">
      <div
        aria-label="Agents"
        className="relative flex w-max min-w-full justify-center gap-1 pb-2"
        onKeyDown={(event) => {
          const key = event.key;
          const by = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : key === "Home" ? "first" : key === "End" ? "last" : null;
          if (by === null) return;
          event.preventDefault();
          move(picked, by);
        }}
        ref={track}
        role="radiogroup"
        tabIndex={-1}
      >
        {agents.map((a) => {
          const on = isOn(a);
          const active = a.id === picked;
          return (
            <button
              aria-checked={active}
              aria-disabled={on ? undefined : true}
              className={cn(
                "focus-ring flex h-11 min-w-0 max-w-56 shrink-0 items-center gap-2 rounded-lg px-2.5 text-left transition-[color,opacity] duration-(--duration-fast)",
                active ? "text-foreground" : "text-muted-foreground",
                on ? !active && "hover:text-foreground" : "cursor-not-allowed opacity-45",
              )}
              data-agent={a.id}
              key={a.id}
              onClick={() => {
                if (!on) return;
                glideNext.current = true;
                onPick(a.id);
              }}
              role="radio"
              tabIndex={a.id === tabStop ? 0 : -1}
              title={on ? [a.name, a.role].filter(Boolean).join(" · ") : `${a.name} is off`}
              type="button"
            >
              <GradientAvatar className="shrink-0" name={a.name} shape="square" size="md" variant="initials" />
              <span className="flex min-w-0 flex-col">
                <span className="flex items-center gap-1.5">
                  <span className="truncate font-medium text-sm">{a.name}</span>
                  <AgentMark name={a.name} waiting={on && waiting.has(a.id)} working={on && !!a.working} />
                </span>
                {a.role && <span className="truncate text-muted-foreground text-xs">{a.role}</span>}
              </span>
              {!on && <span className="sr-only">, off</span>}
            </button>
          );
        })}
        {/* The line under the row, cut where the picked agent stands. */}
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-border"
          style={{ "--at": atPx, maskImage: cutMask("var(--at)", { extra: "2px" }) } as React.ComponentProps<typeof motion.span>["style"]}
        />
      </div>
    </div>
  );
}

