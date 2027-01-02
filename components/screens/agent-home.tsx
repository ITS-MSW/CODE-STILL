"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type AgentMarkState, type Aura, AgentMark, auraFor, auraGradient } from "@/components/base/agent-mark";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import { ArrowRightIcon, BotIcon, XIcon } from "@/components/base/icons";
import { type ModelOption, ModelPicker } from "@/components/base/model-picker";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { AgentComposer, type AgentComposerMessage, type AgentRecord, type AgentSkill, type AgentSuggestion } from "@/components/blocks/agent-composer";
import { AgentRef, type AgentRefToken } from "@/components/blocks/agent-message";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useNow } from "@/hooks/use-now";
import { isTypingTarget } from "@/hooks/use-theme-hotkey";
import { caesura } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { type DepthGuesser, type DepthId, type DepthSource, depthIndex } from "@/lib/agent-depth";
import { cn } from "@/lib/utils";

export interface AgentHomeAgent {
  id: string;
  name: string;
  /** A word or two on what it does, like "Finance". Shown on hover. */
  role?: string;
  /** The colours it wears. Defaults to a steady pick from its id. */
  aura?: Aura;
  /** It is running something now: its mark breathes. */
  working?: boolean;
  /** Off agents stay in the row, faded, and can't be picked. Defaults to true. */
  on?: boolean;
  /** The model it runs on unless you pick another. */
  model?: string;
  /** What / offers while it's picked. */
  skills?: AgentSkill[];
  /** The chips under the box while it's picked and the box is empty. Three show. */
  suggestions?: AgentSuggestion[];
  /** A prompt in the empty box that Tab accepts. */
  example?: string;
  /** What it can read. Given, the box sets how deeply it thinks as you type, and the mark follows. */
  sources?: DepthSource[];
  /** The deepest it may think. */
  maxDepth?: DepthId;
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

/** `working` breathes, `waiting` holds its mark open in violet, `stopped` fades. */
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
}

export interface AgentHomeProps {
  agents: AgentHomeAgent[];
  /** What the agents are paused on, newest first. Its pill hides when there are none. */
  approvals?: AgentHomeApproval[];
  /** Recent chats, newest first. */
  chats?: AgentHomeChat[];
  /** How many recent chats show, at most 4. */
  chatLimit?: number;
  /** Your name; the greeting uses the first word. */
  you: string;
  models?: ModelOption[];
  /** Replaces the keyword guess at how deeply to think, say with a model's. */
  guessDepth?: DepthGuesser;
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
  /** Shows the arrow to every chat beside the recent ones. */
  onShowAll?: () => void;
  className?: string;
}

const NO_RECORDS: AgentRecord[] = [];
const NO_APPROVALS: AgentHomeApproval[] = [];
const NO_CHATS: AgentHomeChat[] = [];
const NO_SUGGESTIONS: AgentSuggestion[] = [];
/** Chips under the box, and recent cards, at most. */
const SUGGESTIONS_SHOWN = 3;
const RECENT_MAX = 4;
/** Target chips on one approval before "+N". */
const TARGETS_SHOWN = 2;

const isOn = (a: AgentHomeAgent) => a.on !== false;
const auraOf = (a: Pick<AgentHomeAgent, "id" | "aura">) => a.aura ?? auraFor(a.id);
const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? "";

/** Two words: the part of the day and your first name. */
function greeting(at: Date, you: string) {
  const h = at.getHours();
  const part = h >= 5 && h < 12 ? "Morning" : h >= 12 && h < 18 ? "Afternoon" : "Evening";
  const name = firstName(you);
  return name ? `${part}, ${name}` : part;
}

const CHAT_STATE: Record<AgentHomeChatStatus, AgentMarkState> = { done: "idle", stopped: "idle", waiting: "waiting", working: "working" };
const CHAT_LABEL: Record<AgentHomeChatStatus, string> = { done: "done", stopped: "stopped", waiting: "waiting on you", working: "working" };

/**
 * Where a workspace's agents start. One thing in the middle: the picked
 * agent's mark, breathing in its own colours, a two-word greeting and the
 * box. The agents sit above as small pills; picking one crossfades the
 * mark and the faint wash behind it to that agent's colours. Up to three
 * chips wait under the empty box. What the agents stopped at hides behind
 * one violet pill (W), and the last few chats sit quietly at the bottom.
 * 1 to 9 pick an agent, / goes to the box, arrows walk the pills and the
 * cards. Sending hands the prompt to `onStart`; on phones the box stays at
 * the bottom and the mark shrinks.
 */
export function AgentHome({
  agents,
  approvals = NO_APPROVALS,
  chats = NO_CHATS,
  chatLimit = RECENT_MAX,
  you,
  models,
  guessDepth,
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
  // The box's depth as you type; the big mark parts and warms with it.
  const [depth, setDepth] = React.useState<DepthId>("quick");
  // The draft carries over when you switch agents; a chip's skill doesn't.
  const [draft, setDraft] = React.useState("");
  const [chipSkill, setChipSkill] = React.useState<AgentSkill | null>(null);
  const [waitingOpen, setWaitingOpen] = React.useState(false);
  // The first entrance staggers the chips in after the box; later they just return.
  const [entered, setEntered] = React.useState(false);
  const byId = React.useMemo(() => new Map(agents.map((a) => [a.id, a])), [agents]);
  const waitingOn = React.useMemo(() => new Set(approvals.map((a) => a.agent)), [approvals]);
  const recent = chats.slice(0, Math.min(chatLimit, RECENT_MAX));

  const pick = (id: string) => {
    const next = agents.find((a) => a.id === id);
    if (!next || !isOn(next) || next.id === current?.id) return;
    setWanted(next.id);
    setChipSkill(null);
    if (next.model) setModel(next.model);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
    // Keys from a popup that portals out of here aren't ours.
    if (!(event.target instanceof Node) || !root.current?.contains(event.target)) return;
    if (event.key === "/") {
      event.preventDefault();
      input.current?.focus();
    } else if ((event.key === "w" || event.key === "W") && approvals.length > 0) {
      event.preventDefault();
      setWaitingOpen(true);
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

  const aura = current ? auraOf(current) : "violet";
  const markState: AgentMarkState = !current ? "idle" : current.working ? "working" : waitingOn.has(current.id) ? "waiting" : "idle";
  const suggestions = (current?.suggestions ?? NO_SUGGESTIONS).slice(0, SUGGESTIONS_SHOWN);
  const showChips = !draft && !chipSkill && suggestions.length > 0;

  const send = (message: AgentComposerMessage) => {
    if (!current) return;
    onStart?.({ ...message, agent: current.id, model, skill: message.skill ?? chipSkill ?? undefined });
    setChipSkill(null);
  };

  const applySuggestion = (s: AgentSuggestion) => {
    const skill = s.skill ? current?.skills?.find((k) => k.id === s.skill) : undefined;
    setChipSkill(skill ?? null);
    setDraft(s.prompt ?? s.label);
    requestAnimationFrame(() => {
      const el = input.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const rise = (delay: number) =>
    reduce ? { animate: { opacity: 1 }, initial: { opacity: 0 }, transition: { duration: duration.base } } : { animate: { opacity: 1, y: 0 }, initial: { opacity: 0, y: 6 }, transition: { ...caesura.settle, delay } };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the root only listens for its shortcuts
    <div className={cn("relative isolate flex h-[40rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      {/* The picked agent's colours, washed faintly over the top of the page. */}
      <AnimatePresence initial={false}>
        <motion.span
          animate={{ opacity: 1 }}
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[24rem] w-[min(46rem,140%)] -translate-x-1/2 -translate-y-1/2"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          key={aura}
          transition={{ duration: reduce ? duration.fast : 0.6, ease: ease.out }}
        >
          <span className="absolute inset-0 opacity-16 [mask-image:radial-gradient(closest-side,black,transparent)] dark:opacity-22" style={{ background: auraGradient(aura, 100) }} />
        </motion.span>
      </AnimatePresence>

      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-3 pt-3 sm:grid-cols-[1fr_minmax(0,max-content)_1fr]">
        <span aria-hidden className="max-sm:hidden" />
        <AgentPills agents={agents} onPick={pick} picked={current?.id} waiting={waitingOn} />
        <div className="flex justify-end">
          <WaitingPill agents={byId} approvals={approvals} onOpen={onOpenApproval} onOpenChange={setWaitingOpen} open={waitingOpen} restore={() => root.current?.focus({ preventScroll: true })} />
        </div>
      </div>

      <div className="scrollbar-none flex min-h-0 flex-1 flex-col overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-4">
          <div className="flex flex-1 flex-col items-center justify-center gap-5 pt-8 pb-6 sm:flex-none sm:gap-6 sm:pt-[max(2rem,12vh)] sm:pb-8">
            <motion.div className="relative grid place-items-center" {...rise(0)}>
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{ opacity: 1, scale: 1 }}
                  className="col-start-1 row-start-1"
                  exit={{ opacity: 0, scale: reduce ? 1 : 1.06, transition: { duration: duration.base, ease: ease.out } }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
                  key={current?.id ?? "none"}
                  transition={reduce ? { duration: duration.fast } : caesura.settle}
                >
                  <AgentMark
                    aura={aura}
                    className="max-sm:size-12"
                    depth={current?.sources && draft.trim() ? depthIndex(depth) : undefined}
                    label={current ? `${current.name}, ${markState}` : undefined}
                    size="xl"
                    state={markState}
                  />
                </motion.span>
              </AnimatePresence>
            </motion.div>
            <motion.h1 className="text-balance text-center font-semibold text-2xl tracking-tight sm:text-3xl" {...rise(0.08)}>
              {at ? greeting(at, you) : "\u00a0"}
            </motion.h1>
          </div>

          {/* On phones the box leaves the column and stays at the bottom, with its chips above it. */}
          <motion.div
            className="flex flex-col gap-3 max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:order-last max-sm:-mx-4 max-sm:flex-col-reverse max-sm:bg-background/92 max-sm:px-3 max-sm:pt-2 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:backdrop-blur-md"
            {...rise(0.16)}
            onAnimationComplete={() => setEntered(true)}
          >
            {current ? (
              <ContentSwap id={current.id}>
                <AgentComposer
                  aura={aura}
                  depthSources={current.sources}
                  example={current.example}
                  guessDepth={guessDepth}
                  maxDepth={current.maxDepth}
                  onDepthChange={setDepth}
                  inputRef={input}
                  label={`Message ${current.name}`}
                  modelSlot={
                    models && models.length > 0 ? (
                      <ModelPicker models={models} onValueChange={setModel} value={model} />
                    ) : undefined
                  }
                  onSend={send}
                  onTextChange={setDraft}
                  placeholder={`Ask ${current.name}`}
                  records={records}
                  skills={current.skills}
                  text={draft}
                />
              </ContentSwap>
            ) : (
              <p className="flex h-24 items-center justify-center rounded-2xl border border-dashed text-muted-foreground text-sm">Every agent is off</p>
            )}
            <div className="flex min-h-7 justify-center">
              <AnimatePresence initial={false} mode="popLayout">
                {showChips ? (
                  <motion.ul
                    animate={{ opacity: 1 }}
                    aria-label="Suggestions"
                    className="scrollbar-none -m-1 flex max-w-full gap-1.5 overflow-x-auto overflow-y-hidden p-1"
                    exit={{ opacity: 0, transition: { duration: duration.fast } }}
                    initial={{ opacity: 0 }}
                    key={`chips-${current?.id}`}
                    transition={{ duration: duration.base, ease: ease.out }}
                  >
                    {suggestions.map((s, i) => (
                      <motion.li
                        animate={{ opacity: 1, y: 0 }}
                        className="min-w-0 max-w-64 shrink-0"
                        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                        key={s.id}
                        transition={reduce ? { duration: duration.fast } : { ...caesura.settle, delay: entered ? i * 0.03 : 0.24 + i * 0.05 }}
                      >
                        <button
                          className="focus-ring flex h-7 max-w-full items-center gap-2 rounded-full border border-border/70 bg-card/70 ps-1.5 pe-3 text-muted-foreground text-xs transition-[color,background-color,border-color] duration-(--duration-fast) hover:border-border hover:bg-card hover:text-foreground"
                          onClick={() => applySuggestion(s)}
                          title={s.label}
                          type="button"
                        >
                          <Tile aura={auraFor(s.skill ?? s.id)} />
                          <span className="truncate">{s.label}</span>
                        </button>
                      </motion.li>
                    ))}
                  </motion.ul>
                ) : chipSkill ? (
                  <motion.span
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex h-7 items-center gap-2 rounded-full border bg-card ps-1.5 pe-1 text-xs"
                    exit={{ opacity: 0, transition: { duration: duration.fast } }}
                    initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                    key="skill"
                    transition={{ duration: duration.fast, ease: ease.out }}
                  >
                    <Tile aura={auraFor(chipSkill.id)} />
                    <span className="max-w-48 truncate font-medium">{chipSkill.name}</span>
                    <button
                      aria-label={`Remove ${chipSkill.name}`}
                      className="focus-ring flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
                      onClick={() => {
                        setChipSkill(null);
                        input.current?.focus();
                      }}
                      type="button"
                    >
                      <XIcon className="size-3" variant="stroke" />
                    </button>
                  </motion.span>
                ) : null}
              </AnimatePresence>
            </div>
          </motion.div>

          {recent.length > 0 && (
            <motion.section aria-labelledby={`${uid}-recent`} className="pt-10 pb-5 sm:mt-auto sm:pb-6" {...rise(0.28)}>
              <div className="mb-2 flex h-6 items-center justify-between gap-2 px-0.5">
                <h2 className="text-muted-foreground text-xs" id={`${uid}-recent`}>
                  Recent
                </h2>
                {onShowAll && (
                  <Tooltip>
                    <TooltipTrigger render={<Button aria-label="All chats" className="text-muted-foreground hover:text-foreground" onClick={onShowAll} size="icon-xs" variant="ghost" />}>
                      <ArrowRightIcon variant="stroke" />
                    </TooltipTrigger>
                    <TooltipContent>All chats</TooltipContent>
                  </Tooltip>
                )}
              </div>
              <RecentCards agents={byId} chats={recent} onOpen={onOpenChat} />
            </motion.section>
          )}
        </div>
      </div>
    </div>
  );
}

/** Arrow keys step focus to the next or previous sibling matching `selector` in the same list. */
function walk(event: React.KeyboardEvent<HTMLElement>, selector: string, by: number) {
  if (!by) return;
  const items = [...(event.currentTarget.closest("ul")?.querySelectorAll<HTMLElement>(selector) ?? [])];
  const next = items[items.indexOf(event.currentTarget) + by];
  if (!next) return;
  event.preventDefault();
  next.focus();
}

/** A suggestion's or a skill's small square of colour. */
function Tile({ aura }: { aura: Aura }) {
  return <span aria-hidden className="size-4 shrink-0 rounded-[5px] shadow-xs" style={{ background: auraGradient(aura) }} />;
}

/**
 * The agents as one row of small radios: each its mark and name, its role
 * on hover. A faint wash of the picked agent's colours glides to the next
 * pick. Arrows, Home and End move along it and skip the agents that are off.
 */
function AgentPills({ agents, picked, waiting, onPick }: { agents: AgentHomeAgent[]; picked?: string; waiting: Set<string>; onPick: (id: string) => void }) {
  const reduce = useReducedMotion();
  const track = React.useRef<HTMLDivElement>(null);
  const layoutId = React.useId();
  const enabled = agents.filter(isOn);
  const move = (by: number | "first" | "last") => {
    if (!enabled.length) return;
    const i = enabled.findIndex((a) => a.id === picked);
    const next = by === "first" ? enabled[0] : by === "last" ? enabled.at(-1) : enabled[(i + by + enabled.length) % enabled.length];
    if (!next) return;
    onPick(next.id);
    const item = track.current?.querySelector<HTMLElement>(`[data-agent="${CSS.escape(next.id)}"]`);
    item?.focus();
    item?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };
  const tabStop = picked ?? enabled[0]?.id ?? agents[0]?.id;

  return (
    <div className="scrollbar-none -m-1 min-w-0 overflow-x-auto overflow-y-hidden p-1">
      <div
        aria-label="Agents"
        className="flex w-max gap-0.5 rounded-full"
        onKeyDown={(event) => {
          const key = event.key;
          const by = key === "ArrowRight" || key === "ArrowDown" ? 1 : key === "ArrowLeft" || key === "ArrowUp" ? -1 : key === "Home" ? "first" : key === "End" ? "last" : null;
          if (by === null) return;
          event.preventDefault();
          move(by);
        }}
        ref={track}
        role="radiogroup"
        tabIndex={-1}
      >
        {agents.map((a, i) => {
          const on = isOn(a);
          const active = a.id === picked;
          const state: AgentMarkState = !on ? "idle" : a.working ? "working" : waiting.has(a.id) ? "waiting" : "idle";
          return (
            <Tooltip key={a.id}>
              <TooltipTrigger
                render={
                  <button
                    aria-checked={active}
                    aria-disabled={on ? undefined : true}
                    className={cn(
                      "focus-ring relative flex h-8 min-w-0 max-w-48 shrink-0 items-center gap-1.5 rounded-full ps-2 pe-3 text-sm transition-[color,opacity] duration-(--duration-fast)",
                      active ? "text-foreground" : "text-muted-foreground",
                      on ? !active && "hover:text-foreground" : "cursor-not-allowed opacity-45",
                    )}
                    data-agent={a.id}
                    onClick={() => on && onPick(a.id)}
                    role="radio"
                    tabIndex={a.id === tabStop ? 0 : -1}
                    type="button"
                  />
                }
              >
                {active && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-0 overflow-hidden rounded-full border border-border/60 bg-card/60"
                    layoutId={reduce ? undefined : layoutId}
                    transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
                  >
                    <span className="absolute inset-0 opacity-14 transition-[background] duration-(--duration-slow) dark:opacity-20" style={{ background: auraGradient(auraOf(a), 90) }} />
                  </motion.span>
                )}
                <AgentMark aura={auraOf(a)} className="relative" size="sm" state={state} />
                <span className="relative truncate font-medium">{a.name}</span>
                {!on && <span className="sr-only">, off</span>}
                {state === "working" && <span className="sr-only">, working</span>}
                {state === "waiting" && <span className="sr-only">, waiting on you</span>}
              </TooltipTrigger>
              <TooltipContent>
                {on ? [a.name.length > 16 && a.name, a.role].filter(Boolean).join(" · ") || a.name : `${a.name} is off`}
                {i < 9 && <TooltipShortcut>{i + 1}</TooltipShortcut>}
              </TooltipContent>
            </Tooltip>
          );
        })}
      </div>
    </div>
  );
}

/**
 * What the agents stopped at, behind one violet pill: the still ‖ and a
 * count. It opens a short list; arrows walk it and Enter opens the item.
 */
function WaitingPill({
  approvals,
  agents,
  open,
  onOpenChange,
  onOpen,
  restore,
}: {
  approvals: AgentHomeApproval[];
  agents: Map<string, AgentHomeAgent>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpen?: (id: string) => void;
  restore: () => void;
}) {
  const reduce = useReducedMotion();
  const n = approvals.length;
  return (
    <AnimatePresence initial={false}>
      {n > 0 && (
        <motion.div
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: duration.fast } }}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
          key="waiting"
          transition={reduce ? { duration: duration.fast } : caesura.settle}
        >
          <Popover
            onOpenChange={(next) => {
              onOpenChange(next);
              if (!next) requestAnimationFrame(restore);
            }}
            open={open}
          >
            <Tooltip>
              <TooltipTrigger
                render={
                  <PopoverTrigger
                    aria-keyshortcuts="W"
                    aria-label={`${n} waiting on you`}
                    className="focus-ring flex h-8 items-center gap-1.5 rounded-full bg-primary/10 ps-2.5 pe-3 font-medium text-primary text-sm transition-colors duration-(--duration-fast) hover:bg-primary/16 data-open:bg-primary/16"
                  />
                }
              >
                <BreathingMark breathing={false} />
                <span className="relative grid overflow-hidden tabular-nums">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ opacity: 1, y: 0 }}
                      className="col-start-1 row-start-1"
                      exit={{ opacity: 0, y: reduce ? 0 : -8 }}
                      initial={{ opacity: 0, y: reduce ? 0 : 8 }}
                      key={n}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      {n}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Waiting on you <TooltipShortcut>W</TooltipShortcut>
              </TooltipContent>
            </Tooltip>
            <PopoverContent align="end" className="scrollbar-none max-h-[min(26rem,var(--available-height))] w-[22rem] overflow-y-auto p-1.5">
              <ul aria-label="Waiting on you" className="flex flex-col">
                {approvals.map((a) => (
                  <li key={a.id}>
                    <ApprovalRow
                      agent={agents.get(a.agent)}
                      approval={a}
                      onOpen={(id) => {
                        onOpenChange(false);
                        onOpen?.(id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            </PopoverContent>
          </Popover>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function ApprovalRow({ approval, agent, onOpen }: { approval: AgentHomeApproval; agent?: AgentHomeAgent; onOpen: (id: string) => void }) {
  const targets = approval.targets ?? [];
  const extra = targets.length - TARGETS_SHOWN;
  return (
    <button
      className="focus-ring flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors duration-(--duration-fast) hover:bg-accent/60"
      data-row
      onClick={() => onOpen(approval.id)}
      onKeyDown={(event) => walk(event, "[data-row]", event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0)}
      type="button"
    >
      <span className="flex h-5 shrink-0 items-center">
        <AgentMark aura={agent ? auraOf(agent) : auraFor(approval.agent)} label={agent?.name} size="sm" state="waiting" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex items-baseline gap-3">
          <span className="line-clamp-2 min-w-0 flex-1 text-pretty break-words text-sm">{approval.title}</span>
          <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{approval.when}</span>
        </span>
        {targets.length > 0 && (
          <span className="flex min-w-0 items-center gap-1 text-muted-foreground text-xs">
            {targets.slice(0, TARGETS_SHOWN).map((t) => (
              <AgentRef className="min-w-0 shrink" key={`${t.kind}:${t.id}`} {...t} />
            ))}
            {extra > 0 && <span className="shrink-0 tabular-nums">+{extra}</span>}
          </span>
        )}
      </span>
    </button>
  );
}

/** The last few chats as quiet cards: the agent's mark, the title and when. Arrows walk them. */
function RecentCards({ chats, agents, onOpen }: { chats: AgentHomeChat[]; agents: Map<string, AgentHomeAgent>; onOpen?: (id: string) => void }) {
  const reduce = useReducedMotion();
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      <AnimatePresence initial={false} mode="popLayout">
        {chats.map((c) => {
          const agent = agents.get(c.agent);
          return (
            <motion.li
              animate={{ opacity: 1, y: 0 }}
              className="min-w-0"
              exit={{ opacity: 0, transition: { duration: duration.fast } }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              key={c.id}
              layout={reduce ? false : "position"}
              transition={reduce ? { duration: duration.fast } : caesura.settle}
            >
              <button
                aria-label={`${c.title}, ${agent?.name ?? "agent"}, ${CHAT_LABEL[c.status]}, ${c.when}`}
                className={cn(
                  "focus-ring group/card relative flex h-full min-h-22 w-full flex-col gap-2.5 rounded-xl border border-border/60 bg-card/50 p-3 text-left transition-[background-color,border-color] duration-(--duration-fast) hover:border-border hover:bg-card",
                  c.status === "stopped" && "opacity-70",
                )}
                data-card
                onClick={() => onOpen?.(c.id)}
                onKeyDown={(event) => walk(event, "[data-card]", event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0)}
                type="button"
              >
                <span className="flex items-center justify-between gap-2">
                  <AgentMark aura={agent ? auraOf(agent) : auraFor(c.agent)} size="sm" state={CHAT_STATE[c.status]} />
                  <span className="flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
                    {c.status === "waiting" && <span aria-hidden className="size-1.5 rounded-full bg-primary" />}
                    {c.when}
                  </span>
                </span>
                <span className="line-clamp-2 text-pretty break-words text-sm leading-snug" title={c.title}>
                  {c.title || <span className="text-muted-foreground">Untitled</span>}
                </span>
              </button>
            </motion.li>
          );
        })}
      </AnimatePresence>
    </ul>
  );
}
