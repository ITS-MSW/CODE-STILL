"use client";

import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { ContentSwap } from "@/components/base/content-swap";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BotIcon } from "@/components/base/icons";
import { type ModelEffort, type ModelOption, ModelPicker } from "@/components/base/model-picker";
import { AgentComposer, type AgentComposerMessage, type AgentRecord, type AgentSkill, type AgentSuggestion } from "@/components/blocks/agent-composer";
import { useControllableState } from "@/hooks/use-controllable-state";
import { isTypingTarget } from "@/hooks/use-theme-hotkey";
import { cutMask } from "@/lib/caesura";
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

/** What the home hands the host when you send: the host starts the run. */
export interface AgentHomeStart extends AgentComposerMessage {
  /** The picked agent's id. */
  agent: string;
  model?: string;
  effort?: string;
}

export interface AgentHomeProps {
  agents: AgentHomeAgent[];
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
  className?: string;
}

const NO_EFFORTS: ModelEffort[] = [];
const NO_RECORDS: AgentRecord[] = [];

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
 * its model in the toolbar. Arrows move along the row, 1 to 9 pick an
 * agent, / goes to the box. Sending hands the prompt to `onStart`.
 */
export function AgentHome({
  agents,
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
  className,
}: AgentHomeProps) {
  const root = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLTextAreaElement>(null);
  const [mounted] = React.useState(() => new Date());
  const at = now ?? mounted;
  const firstOn = agents.find(isOn)?.id ?? "";
  const [wanted, setWanted] = useControllableState({ defaultValue: defaultAgent ?? firstOn, onChange: onAgentChange, value: agentProp });
  // A pick that points at an off or missing agent falls back to the first one on.
  const current = agents.find((a) => a.id === wanted && isOn(a)) ?? agents.find(isOn);
  const fallbackModel = defaultModel ?? models?.find((m) => !m.disabled)?.id;
  const [model, setModel] = React.useState(current?.model ?? fallbackModel);
  const [effort, setEffort] = React.useState(efforts[1]?.id ?? efforts[0]?.id);
  // The draft carries over when you switch agents; the skill chip doesn't.
  const [draft, setDraft] = React.useState("");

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
      <div className="scrollbar-none flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-14 pb-10 sm:pt-20">
          <h1 className="text-balance text-center font-semibold text-xl tracking-tight">
            {greeting(at)}, {firstName(you)}
          </h1>

          <div className="flex flex-col gap-3">
            <AgentRow agents={agents} onPick={pick} picked={current?.id} />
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
        </div>
      </div>
    </div>
  );
}

/**
 * The agents as one row of radios. The line under the row is cut where the
 * picked agent stands, and the cut glides to the next pick. Arrows, Home
 * and End move along it and skip the agents that are off.
 */
function AgentRow({ agents, picked, onPick }: { agents: AgentHomeAgent[]; picked?: string; onPick: (id: string) => void }) {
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
                  {a.working && on && <BreathingMark className="text-muted-foreground" label={`${a.name} is working`} />}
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

