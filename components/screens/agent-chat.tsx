"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type AgentMarkState, type Aura, AgentMark, auraFor } from "@/components/base/agent-mark";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { ArrowDownIcon, CheckIcon, ChevronDownIcon, FileTextIcon, PanelRightIcon, PlusIcon, ShieldCheckIcon } from "@/components/base/icons";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/base/menu";
import { type ModelOption, ModelPicker } from "@/components/base/model-picker";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { AgentApproval } from "@/components/blocks/agent-approval";
import { AgentComposer, type AgentComposerMessage, type AgentRecord, type AgentSkill, type AgentSuggestion } from "@/components/blocks/agent-composer";
import { type AgentFeedback, AgentMessage, AgentRef, type AgentRefToken, AgentUserMessage } from "@/components/blocks/agent-message";
import { AgentThinking } from "@/components/blocks/agent-thinking";
import { AgentToolCalls, groupAgentParts } from "@/components/blocks/agent-tool-calls";
import { type AgentEvent, type AgentRun, type AgentScriptStep, type AgentTextPart, emptyRun, playAgentScript, reduceAgentRun } from "@/lib/agent";
import { caesura, useBeat } from "@/lib/caesura";
import { duration, ease, spring } from "@/lib/motion";
import { type DepthGuesser, type DepthId, type DepthSource, depthIndex, sourcesFromAreas } from "@/lib/agent-depth";
import { cn } from "@/lib/utils";

export type AgentStep =
  | { kind: "tool"; name: string; input: string; result: string }
  | {
      kind: "approve";
      action: string;
      preview: string;
      /** Who or what it reaches, shown as record chips on the approval. */
      targets?: AgentRefToken[];
    }
  /** An answer. `[[kind:id]]` names a record as a chip. */
  | { kind: "text"; text: string }
  /** What the agent turns over before it acts. */
  | { kind: "think"; text: string };

export interface AgentPrompt {
  label: string;
  steps: AgentStep[];
  /** Records the agent read, shown as sources. */
  sources?: string[];
}

export type AccessMode = "auto" | "ask" | "off";

export interface ChatAgent {
  id: string;
  name: string;
  role: string;
  /** The colours it wears. Defaults to a steady pick from its id. */
  aura?: Aura;
  prompts: AgentPrompt[];
  /** What the agent may touch: on its own, after asking, or not at all. */
  access: { id: string; label: string; mode: AccessMode }[];
  /** What it can read, for the box's depth guess. Defaults to the areas it may touch. */
  sources?: DepthSource[];
  /** The deepest it may think. */
  maxDepth?: DepthId;
}

export interface AgentChatProps {
  agents: ChatAgent[];
  /**
   * Earlier chats, newest first. Each replays its own `steps`, or else the
   * agent's prompt named `prompt`. A `waiting` chat stops at its first
   * approval and waits for your answer there.
   */
  history: { id: string; agent: string; prompt: string; when: string; steps?: AgentStep[]; waiting?: boolean }[];
  you: string;
  /** Models the agents can run on; shows a picker in the composer. */
  models?: ModelOption[];
  /** Replaces the keyword guess at how deeply to think, say with a model's. */
  guessDepth?: DepthGuesser;
  defaultModel?: string;
  onModelChange?: (id: string) => void;
  /** What @ can point the agent at. */
  records?: AgentRecord[];
  /** Makes record chips open the record. */
  onOpenRecord?: (ref: AgentRefToken) => void;
  /** Opens on this earlier chat (a `history` id) instead of a new one. */
  initialChat?: string;
  /** Starts a new chat with this message as soon as it opens, like a question asked elsewhere. */
  initialMessage?: { agent?: string; text: string };
  /** An approval was answered, in the chat with this id (a `history` id for earlier chats). */
  onApproval?: (chat: string, approved: boolean) => void;
  className?: string;
}

type YouTurn = { id: string; who: "you"; text: string; files?: string[] };
type AgentTurn = {
  id: string;
  who: "agent";
  run: AgentRun;
  /** Edited drafts, the approvals' targets and answer ratings, by part. */
  drafts: Record<string, string>;
  targets: Record<string, AgentRefToken[]>;
  feedback: Record<string, AgentFeedback | null>;
};
type Turn = YouTurn | AgentTurn;
/** `pending` holds a run paused at an approval while you look elsewhere, so it waits where you left it. */
type Chat = { id: string; agent: string; title: string; when: string; turns: Turn[]; sources: string[]; pending?: { turn: string; rest: AgentStep[] } };
/** The run playing now, and what it does once its approval is answered. */
type Live = { chat: string; turn: string; rest: AgentStep[] };

const MODE_LABEL: Record<AccessMode, string> = { ask: "Asks", auto: "Allowed", off: "Off" };
/** What the agent says to a question it has no script for. */
export const unscriptedReply = (agent: Pick<ChatAgent, "name">): AgentStep[] => [{ kind: "text", text: `In this demo I can run the suggested requests for ${agent.name}. Type / to see them.` }];
const DECLINED: AgentStep[] = [{ kind: "text", text: "Understood, nothing went out. Tell me what to change and I'll try again." }];

/**
 * Turns steps into a script, up to and including the first approval: the
 * run pauses there, and the steps after it wait for the answer.
 */
function toScript(steps: AgentStep[], next: () => string, targets: Record<string, AgentRefToken[]>) {
  const script: AgentScriptStep[] = [];
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const id = next();
    if (step.kind === "tool") {
      script.push({ event: { id, input: step.input, tool: step.name, type: "tool.start" }, wait: 220 }, { event: { id, result: step.result, type: "tool.end" }, wait: 800 });
    } else if (step.kind === "think") {
      script.push({ event: { id, text: step.text, type: "thinking.delta" }, wait: 300 }, { event: { id, type: "thinking.end" }, wait: 250 });
    } else if (step.kind === "text") {
      script.push({ event: { id, text: step.text, type: "text.delta" }, wait: 200 }, { event: { id, type: "text.end" }, wait: 80 });
    } else {
      if (step.targets) targets[id] = step.targets;
      script.push({ event: { action: step.action, id, preview: step.preview, type: "approval.request" }, wait: 250 }, { event: { stop: "waiting", type: "run.end" }, wait: 0 });
      return { paused: true, rest: steps.slice(i + 1), script };
    }
  }
  script.push({ event: { stop: "done", type: "run.end" }, wait: 0 });
  return { paused: false, rest: [], script };
}

/**
 * A run from steps, for chats that open already played: approvals approved,
 * times made up but steady. With `waiting`, it stops at the first approval,
 * unanswered, and hands back the steps after it.
 */
function playedRun(steps: AgentStep[], prefix: string, waiting = false) {
  const targets: Record<string, AgentRefToken[]> = {};
  let n = 0;
  let clock = 0;
  const events: AgentEvent[] = [{ at: clock, type: "run.start" }];
  let rest = steps;
  while (rest.length) {
    const next = toScript(rest, () => `${prefix}-${n++}`, targets);
    for (const { event, wait } of next.script) {
      clock += wait;
      if (event.type === "run.end" && event.stop === "waiting") {
        if (waiting) return { rest: next.rest, run: [...events, { ...event, at: clock } as AgentEvent].reduce(reduceAgentRun, emptyRun), targets };
        continue;
      }
      events.push({ ...event, at: clock } as AgentEvent);
      if (event.type === "approval.request" && !waiting) events.push({ approved: true, id: event.id, type: "approval.resolve" });
    }
    rest = next.rest;
  }
  return { rest: undefined, run: events.reduce(reduceAgentRun, emptyRun), targets };
}

/**
 * Talk to an agent and watch it work. It thinks, its tool calls fold into
 * one line, and its answer streams with record chips. Anything that leaves
 * the building waits for you, with the draft editable before you approve.
 * Stop it any time (Esc). Switch agents and models, go back to earlier
 * chats, copy, rate or rerun an answer, edit your last question, and see
 * what each agent may touch in the side panel.
 */
export function AgentChat({ agents, history, you, models, guessDepth, defaultModel, onModelChange, records, onOpenRecord, initialChat, initialMessage, onApproval, className }: AgentChatProps) {
  const reduce = useReducedMotion();
  const [chats, setChats] = React.useState<Chat[]>(() => [
    { agent: agents.find((a) => a.id === initialMessage?.agent)?.id ?? agents[0]?.id ?? "", id: "new", sources: [], title: "New chat", turns: [], when: "Now" },
    ...history.map((h): Chat => {
      const prompt = agents.find((a) => a.id === h.agent)?.prompts.find((p) => p.label === h.prompt);
      const steps = h.steps ?? prompt?.steps;
      const played = playedRun(steps ?? [], h.id, h.waiting);
      return {
        agent: h.agent,
        id: h.id,
        pending: played.rest ? { rest: played.rest, turn: `${h.id}-a` } : undefined,
        sources: prompt?.sources ?? [],
        title: h.prompt,
        turns: steps ? [{ id: `${h.id}-q`, text: h.prompt, who: "you" }, { drafts: {}, feedback: {}, id: `${h.id}-a`, run: played.run, targets: played.targets, who: "agent" }] : [],
        when: h.when,
      };
    }),
  ]);
  const [chatId, setChatId] = React.useState(() => (initialChat && history.some((h) => h.id === initialChat) ? initialChat : "new"));
  // An earlier chat that opens paused at an approval is live from the start, so its answer reaches it.
  const [live, setLive] = React.useState<Live | null>(() => {
    const open = chats.find((c) => c.id === chatId);
    return open?.pending ? { chat: open.id, rest: open.pending.rest, turn: open.pending.turn } : null;
  });
  const [panel, setPanel] = React.useState(true);
  const [model, setModel] = React.useState(defaultModel ?? models?.find((m) => !m.disabled)?.id);
  const [access, setAccess] = React.useState(() => Object.fromEntries(agents.map((a) => [a.id, a.access])) as Record<string, ChatAgent["access"]>);
  const [atBottom, setAtBottom] = React.useState(true);
  const ids = React.useRef(0);
  const cancel = React.useRef<(() => void) | null>(null);
  const log = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const stick = React.useRef(true);
  const input = React.useRef<HTMLTextAreaElement>(null);

  const chat = chats.find((c) => c.id === chatId) ?? chats[0];
  const agent = agents.find((a) => a.id === chat?.agent) ?? agents[0];
  const turns = chat?.turns ?? [];
  const liveTurn = live ? chats.find((c) => c.id === live.chat)?.turns.find((t): t is AgentTurn => t.id === live.turn && t.who === "agent") : undefined;
  const waiting = liveTurn?.run.stop === "waiting";
  const working = !!live && !waiting;
  // The header's mark keeps breathing for a beat when the run ends, then settles.
  const workPhase = useBeat(working);
  const headerState: AgentMarkState = workPhase === "active" || workPhase === "beat" ? "working" : waiting ? "waiting" : "idle";

  React.useEffect(() => () => cancel.current?.(), []);
  // Keep the newest turn in view while you're at the bottom: follow the log as it grows.
  React.useEffect(() => {
    const el = log.current;
    const body = content.current;
    if (!el || !body) return;
    const observer = new ResizeObserver(() => {
      if (stick.current) el.scrollTo({ behavior: reduce ? "auto" : "smooth", top: el.scrollHeight });
    });
    observer.observe(body);
    return () => observer.disconnect();
  }, [reduce]);

  const patchTurn = (target: string, turn: string, fn: (t: AgentTurn) => AgentTurn) =>
    setChats((all) => all.map((c) => (c.id !== target ? c : { ...c, turns: c.turns.map((t) => (t.id === turn && t.who === "agent" ? fn(t) : t)) })));
  const emitTo = (target: string, turn: string) => (event: AgentEvent) => patchTurn(target, turn, (t) => ({ ...t, run: reduceAgentRun(t.run, event) }));

  /** Plays steps into a turn until they end or an approval pauses them. */
  const play = (target: string, turn: string, steps: AgentStep[], start: boolean) => {
    const targets: Record<string, AgentRefToken[]> = {};
    const { script, rest, paused } = toScript(steps, () => `p${ids.current++}`, targets);
    if (Object.keys(targets).length) patchTurn(target, turn, (t) => ({ ...t, targets: { ...t.targets, ...targets } }));
    const full: AgentScriptStep[] = start ? [{ event: { model, type: "run.start" }, wait: 350 }, ...script] : script;
    cancel.current?.();
    setLive({ chat: target, rest, turn });
    cancel.current = playAgentScript(full, emitTo(target, turn), {
      // A paused run stays live, so Stop and Esc still reach it while it waits.
      onEnd: () => {
        if (!paused) setLive(null);
      },
      wordMs: reduce ? 0 : 32,
    });
  };

  const stop = () => {
    if (!live) return;
    cancel.current?.();
    cancel.current = null;
    emitTo(live.chat, live.turn)({ at: Date.now(), stop: "stopped", type: "run.end" });
    setLive(null);
  };

  const ask = (text: string, files?: string[], skill?: AgentSkill, into?: string) => {
    const clean = text.trim() || skill?.name || "";
    if (!clean || !agent) return;
    // A new message while it waits or works takes over from the old run.
    if (live) stop();
    const wanted = (skill?.id ?? clean).toLowerCase();
    const prompt = agent.prompts.find((p) => p.label.toLowerCase() === wanted);
    const steps: AgentStep[] = prompt?.steps ?? unscriptedReply(agent);
    let target = into ?? chatId;
    // The first message names a new chat and files it under Recent.
    if (target === "new") {
      target = `c${ids.current++}`;
      const nid = target;
      setChats((all) => [
        { agent: agent.id, id: "new", sources: [], title: "New chat", turns: [], when: "Now" },
        { agent: agent.id, id: nid, sources: prompt?.sources ?? [], title: clean.length > 40 ? `${clean.slice(0, 40)}…` : clean, turns: [], when: "Now" },
        ...all.filter((c) => c.id !== "new"),
      ]);
      setChatId(nid);
    } else if (prompt?.sources) {
      setChats((all) => all.map((c) => (c.id === target ? { ...c, sources: [...new Set([...c.sources, ...(prompt.sources ?? [])])] } : c)));
    }
    const turn = `a${ids.current++}`;
    const question: YouTurn = { files: files?.length ? files : undefined, id: `q${ids.current++}`, text: clean, who: "you" };
    const answer: AgentTurn = { drafts: {}, feedback: {}, id: turn, run: emptyRun, targets: {}, who: "agent" };
    setChats((all) => all.map((c) => (c.id === target ? { ...c, turns: [...c.turns, question, answer] } : c)));
    stick.current = true;
    setAtBottom(true);
    play(target, turn, steps, true);
  };

  // A question asked elsewhere (the home screen, the quick chat) starts here, once.
  const started = React.useRef(false);
  const startFromMessage = React.useEffectEvent(() => {
    if (started.current || !initialMessage?.text.trim()) return;
    started.current = true;
    ask(initialMessage.text);
  });
  React.useEffect(() => startFromMessage(), []);

  // The depth of the words in the box, while there are some: the empty chat's mark follows it.
  const [depthNow, setDepthNow] = React.useState<DepthId>("quick");
  const [hasWords, setHasWords] = React.useState(false);
  const typed = hasWords ? depthNow : null;
  const depthSources = React.useMemo(() => (agent ? (agent.sources ?? sourcesFromAreas(agent.access.filter((a) => a.mode !== "off"))) : undefined), [agent]);
  const send = (message: AgentComposerMessage) => ask(message.text, message.files.map((f) => f.name), message.skill);

  const decide = (turn: string, partId: string, approved: boolean) => {
    if (!live || live.turn !== turn) return;
    emitTo(live.chat, turn)({ approved, id: partId, type: "approval.resolve" });
    setChats((all) => all.map((c) => (c.id === live.chat ? { ...c, pending: undefined } : c)));
    onApproval?.(live.chat, approved);
    play(live.chat, turn, approved ? live.rest : DECLINED, false);
  };

  /** Streams one answer again, as if it were written afresh. */
  const rerun = (turn: string, part: AgentTextPart) => {
    if (live) return;
    const target = chatId;
    patchTurn(target, turn, (t) => ({ ...t, run: { ...t.run, parts: t.run.parts.map((p) => (p.id === part.id ? { ...p, streaming: true, text: "" } : p)), stop: undefined } }));
    setLive({ chat: target, rest: [], turn });
    cancel.current = playAgentScript(
      [
        { event: { id: part.id, text: part.text, type: "text.delta" }, wait: 150 },
        { event: { id: part.id, type: "text.end" }, wait: 60 },
        { event: { stop: "done", type: "run.end" }, wait: 0 },
      ],
      emitTo(target, turn),
      { onEnd: () => setLive(null), wordMs: reduce ? 0 : 32 },
    );
  };

  /** Your last question, changed: what came after it goes, and the agent answers the new one. */
  const editLast = (turn: YouTurn, text: string) => {
    const target = chatId;
    setChats((all) => all.map((c) => (c.id === target ? { ...c, turns: c.turns.slice(0, c.turns.findIndex((t) => t.id === turn.id)) } : c)));
    ask(text, turn.files, undefined, target);
  };

  /** Leaves the chat on screen: a run paused at an approval keeps waiting there; one still working stops. */
  const leave = () => {
    if (!live) return;
    if (!waiting) return stop();
    const { chat: at, turn, rest } = live;
    setChats((all) => all.map((c) => (c.id === at ? { ...c, pending: { rest, turn } } : c)));
    setLive(null);
  };

  const openChat = (id: string) => {
    if (id === chatId) return;
    leave();
    const next = chats.find((c) => c.id === id);
    if (next?.pending) setLive({ chat: id, rest: next.pending.rest, turn: next.pending.turn });
    setChatId(id);
    stick.current = true;
    setAtBottom(true);
  };

  const switchAgent = (id: string) => {
    leave();
    setChats((all) => all.map((c) => (c.id === "new" ? { ...c, agent: id } : c)));
    setChatId("new");
  };

  const lastYou = turns.findLast((t) => t.who === "you")?.id;
  const lastAgent = turns.findLast((t) => t.who === "agent")?.id;
  const skills: AgentSkill[] = (agent?.prompts ?? []).map((p) => ({ id: p.label, name: p.label }));
  const suggestions: AgentSuggestion[] = turns.length === 0 ? (agent?.prompts ?? []).map((p) => ({ id: p.label, label: p.label })) : [];
  const renderRef = onOpenRecord ? (ref: AgentRefToken) => <AgentRef {...ref} onSelect={onOpenRecord} /> : undefined;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Esc stops the agent anywhere inside
    <div
      className={cn("relative flex h-[38rem] overflow-hidden rounded-2xl border bg-background outline-none", className)}
      onKeyDown={(event) => {
        // Escape that a block inside already used (a breath stopped, a list closed) isn't ours.
        if (event.key === "Escape" && live && !event.defaultPrevented) {
          event.preventDefault();
          stop();
        }
      }}
      tabIndex={-1}
    >
      {/* Chats */}
      <aside aria-label="Chats" className="scrollbar-none flex w-56 shrink-0 flex-col gap-1 overflow-y-auto border-r bg-sunken p-2 max-md:hidden">
        <Button
          className="mb-1 justify-start gap-2"
          onClick={() => {
            openChat("new");
            requestAnimationFrame(() => input.current?.focus());
          }}
          size="sm"
          variant="outline"
        >
          <PlusIcon className="size-3.5" variant="stroke" /> New chat
        </Button>
        <p className="px-2 pt-2 pb-1 text-muted-foreground text-xs">Recent</p>
        <AnimatePresence initial={false}>
          {chats
            .filter((c) => c.id !== "new")
            .map((c) => (
              <motion.button
                animate={{ opacity: 1, y: 0 }}
                aria-current={chatId === c.id ? "page" : undefined}
                className={cn("focus-ring flex flex-col rounded-md px-2 py-1.5 text-left", chatId === c.id ? "bg-background shadow-xs" : "hover:bg-background/60")}
                initial={reduce ? false : { opacity: 0, y: -4 }}
                key={c.id}
                layout={!reduce}
                onClick={() => openChat(c.id)}
                transition={spring.snappy}
                type="button"
              >
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate text-sm">{c.title}</span>
                  {(c.pending || (live?.chat === c.id && waiting)) && <BreathingMark breathing={false} className="shrink-0 text-primary" label="Waiting on you" />}
                </span>
                <span className="truncate text-muted-foreground text-xs">
                  {agents.find((x) => x.id === c.agent)?.name} · {c.when}
                </span>
              </motion.button>
            ))}
        </AnimatePresence>
      </aside>

      {/* Conversation */}
      <section className="relative flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
          <Menu>
            {/* The agent's mark says what it's doing: it breathes while it works and holds open while it waits on you. */}
            <MenuTrigger render={<Button className="min-w-0 gap-2 px-2" size="sm" variant="ghost" />}>
              {agent && <AgentMark aura={agent.aura ?? auraFor(agent.id)} size="sm" state={headerState} />}
              <span className="truncate font-medium text-sm">{agent?.name}</span>
              <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" variant="stroke" />
            </MenuTrigger>
            <MenuContent className="w-56">
              <MenuGroup>
                <MenuGroupLabel>Talk to</MenuGroupLabel>
                {agents.map((a) => (
                  <MenuItem key={a.id} onSelect={() => switchAgent(a.id)}>
                    <AgentMark aura={a.aura ?? auraFor(a.id)} size="sm" />
                    <span className="flex min-w-0 flex-1 items-baseline gap-1.5">
                      <span className="truncate">{a.name}</span>
                      <span className="truncate text-muted-foreground text-xs">{a.role}</span>
                    </span>
                    {a.id === agent?.id && <CheckIcon className="size-3.5" variant="stroke" />}
                  </MenuItem>
                ))}
              </MenuGroup>
            </MenuContent>
          </Menu>
          <span aria-live="polite" className="sr-only">
            {workPhase === "active" ? `${agent?.name} is working` : waiting ? `${agent?.name} is waiting on you` : ""}
          </span>
          <Button aria-label={panel ? "Hide details" : "Show details"} aria-pressed={panel} className="ml-auto max-lg:hidden" onClick={() => setPanel((p) => !p)} size="icon-sm" variant="ghost">
            <PanelRightIcon className="size-4" />
          </Button>
        </header>

        <div className="relative min-h-0 flex-1">
          <div
            className="h-full overflow-y-auto"
            onScroll={(event) => {
              const el = event.currentTarget;
              stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
              setAtBottom(stick.current);
            }}
            ref={log}
          >
            <div aria-label="Conversation" ref={content} role="log">
              <ContentSwap className="mx-auto flex max-w-2xl flex-col gap-4 p-4" id={chatId}>
                {turns.length === 0 && agent && (
                  <motion.div
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex flex-col items-center gap-5 py-24 text-center max-sm:py-16"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    key={agent.id}
                    transition={reduce ? { duration: duration.fast } : caesura.settle}
                  >
                    <AgentMark aura={agent.aura ?? auraFor(agent.id)} depth={typed ? depthIndex(typed) : undefined} size="lg" />
                    <p className="max-w-full text-balance break-words font-semibold text-lg tracking-tight">{agent.name}</p>
                  </motion.div>
                )}
                {turns.map((turn) =>
                  turn.who === "you" ? (
                    <Enter key={turn.id}>
                      <AgentUserMessage author={you} files={turn.files} onEdit={turn.id === lastYou && !live ? (text) => editLast(turn, text) : undefined} text={turn.text} />
                    </Enter>
                  ) : (
                    <AgentTurnView
                      key={turn.id}
                      latest={turn.id === lastAgent}
                      live={live?.turn === turn.id}
                      onDecide={(partId, ok) => decide(turn.id, partId, ok)}
                      onDraft={(partId, text) => patchTurn(chatId, turn.id, (t) => ({ ...t, drafts: { ...t.drafts, [partId]: text } }))}
                      onFeedback={(partId, value) => patchTurn(chatId, turn.id, (t) => ({ ...t, feedback: { ...t.feedback, [partId]: value } }))}
                      onRetry={live ? undefined : (part) => rerun(turn.id, part)}
                      renderRef={renderRef}
                      turn={turn}
                    />
                  ),
                )}
              </ContentSwap>
            </div>
          </div>

          <AnimatePresence>
            {!atBottom && (
              <motion.button
                animate={{ opacity: 1, scale: 1 }}
                aria-label="Jump to latest"
                className="focus-ring absolute bottom-3 left-1/2 z-10 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border bg-popover shadow-md"
                exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: duration.instant } }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                onClick={() => {
                  stick.current = true;
                  setAtBottom(true);
                  log.current?.scrollTo({ behavior: reduce ? "auto" : "smooth", top: log.current.scrollHeight });
                }}
                transition={{ duration: duration.fast, ease: ease.out }}
                type="button"
              >
                <ArrowDownIcon className="size-3.5" variant="stroke" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="mx-auto w-full max-w-2xl px-3 pb-3">
          <AgentComposer
            aura={agent ? (agent.aura ?? auraFor(agent.id)) : undefined}
            busy={working}
            depthSources={depthSources}
            guessDepth={guessDepth}
            inputRef={input}
            maxDepth={agent?.maxDepth}
            onDepthChange={setDepthNow}
            onTextChange={(t) => setHasWords(!!t.trim())}
            label={`Message ${agent?.name ?? "the agent"}`}
            modelSlot={
              models && models.length > 0 ? (
                <ModelPicker
                  models={models}
                  onValueChange={(id) => {
                    setModel(id);
                    onModelChange?.(id);
                  }}
                  side="top"
                  value={model}
                />
              ) : undefined
            }
            onSend={send}
            onStop={stop}
            placeholder={waiting ? `${agent?.name} is waiting for you` : `Ask ${agent?.name}, / for what it can do`}
            records={records}
            skills={skills}
            suggestions={suggestions}
          />
        </div>
      </section>

      {/* Details */}
      <AnimatePresence initial={false}>
        {panel && agent && (
          <motion.aside
            animate={{ opacity: 1, width: "16rem" }}
            aria-label="Details"
            className="scrollbar-none shrink-0 overflow-y-auto overflow-x-hidden border-l bg-sunken max-lg:hidden"
            exit={{ opacity: 0, width: 0 }}
            initial={reduce ? false : { opacity: 0, width: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <ContentSwap className="flex w-64 flex-col gap-5 p-4" id={agent.id}>
              <section className="flex flex-col gap-2">
                <h2 className="flex items-center gap-1.5 font-medium text-sm">
                  <ShieldCheckIcon className="size-4 text-muted-foreground" /> What {agent.name} can do
                </h2>
                <ul className="flex flex-col gap-2.5">
                  {access[agent.id]?.map((a) => (
                    <li className="flex flex-col gap-1" key={a.id}>
                      <span className="text-xs">{a.label}</span>
                      <SegmentedControl
                        aria-label={a.label}
                        onValueChange={(v) => v && setAccess((all) => ({ ...all, [agent.id]: (all[agent.id] ?? []).map((x) => (x.id === a.id ? { ...x, mode: v as AccessMode } : x)) }))}
                        value={a.mode}
                      >
                        {(["auto", "ask", "off"] as AccessMode[]).map((m) => (
                          <SegmentedControlItem key={m} size="sm" value={m}>
                            {MODE_LABEL[m]}
                          </SegmentedControlItem>
                        ))}
                      </SegmentedControl>
                    </li>
                  ))}
                </ul>
              </section>
              <section className="flex flex-col gap-2">
                <h2 className="font-medium text-sm">Sources in this chat</h2>
                {(chat?.sources.length ?? 0) === 0 ? (
                  <p className="text-muted-foreground text-xs">Records {agent.name} reads show here.</p>
                ) : (
                  <ul className="flex flex-col gap-1">
                    {chat?.sources.map((s) => (
                      <li className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5 text-xs" key={s}>
                        <FileTextIcon className="size-3.5 shrink-0 text-muted-foreground" />
                        <span className="truncate">{s}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </ContentSwap>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Each turn and part rises in once as it arrives. */
function Enter({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div animate={{ opacity: 1, y: 0 }} className="min-w-0" initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }} transition={{ duration: duration.slow, ease: ease.out }}>
      {children}
    </motion.div>
  );
}

/** One agent turn: its run's parts drawn with the agent blocks, in order. */
function AgentTurnView({
  turn,
  live,
  latest,
  renderRef,
  onDecide,
  onDraft,
  onFeedback,
  onRetry,
}: {
  turn: AgentTurn;
  live: boolean;
  latest: boolean;
  renderRef?: (ref: AgentRefToken) => React.ReactNode;
  onDecide: (partId: string, approved: boolean) => void;
  onDraft: (partId: string, text: string) => void;
  onFeedback: (partId: string, value: AgentFeedback | null) => void;
  onRetry?: (part: AgentTextPart) => void;
}) {
  const { run } = turn;
  const stopped = run.stop === "stopped";
  const lastText = run.parts.findLast((p) => p.kind === "text")?.id;
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {/* Before the first part arrives, a quiet sign that it heard you. */}
      {live && run.parts.length === 0 && (
        <Enter>
          <span className="flex h-7 items-center">
            <BreathingMark className="text-muted-foreground" label="Starting" />
          </span>
        </Enter>
      )}
      {!live && stopped && run.parts.length === 0 && <p className="flex h-7 items-center text-muted-foreground text-xs">Stopped</p>}
      {groupAgentParts(run.parts).map((group) => (
        <Enter key={group.id}>
          {group.kind === "tools" ? (
            <AgentToolCalls tools={group.tools} />
          ) : group.kind === "thinking" ? (
            <AgentThinking part={group} />
          ) : group.kind === "approval" ? (
            <AgentApproval
              draft={turn.drafts[group.id]}
              onApprove={() => onDecide(group.id, true)}
              onDecline={() => onDecide(group.id, false)}
              onDraftChange={(text) => onDraft(group.id, text)}
              part={group}
              renderRef={renderRef}
              // A wait that no run holds any more was cut short.
              stopped={stopped || (!live && group.state === "waiting")}
              targets={turn.targets[group.id]}
            />
          ) : group.kind === "text" ? (
            <AgentMessage
              actions={latest && group.id === lastText ? "always" : "hover"}
              feedback={turn.feedback[group.id] ?? null}
              onFeedback={(value) => onFeedback(group.id, value)}
              onRetry={onRetry && group.id === lastText ? () => onRetry(group) : undefined}
              part={group}
              renderRef={renderRef}
              stopped={stopped && group.id === lastText}
            />
          ) : null}
        </Enter>
      ))}
    </div>
  );
}
