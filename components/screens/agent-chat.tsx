"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CopyIcon,
  FileTextIcon,
  PanelRightIcon,
  PaperclipIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SparklesIcon,
  SquareIcon,
  ThumbsUpIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Spinner } from "@/components/base/spinner";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type AgentStep =
  | { kind: "tool"; name: string; input: string; result: string }
  | { kind: "approve"; action: string; preview: string }
  | { kind: "text"; text: string };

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
  prompts: AgentPrompt[];
  /** What the agent may touch: on its own, after asking, or not at all. */
  access: { id: string; label: string; mode: AccessMode }[];
}

export interface AgentChatProps {
  agents: ChatAgent[];
  /** Earlier chats, newest first; each replays one of its agent's prompts. */
  history: { id: string; agent: string; prompt: string; when: string }[];
  you: string;
  className?: string;
}

type AgentItem = { id: number; who: "agent"; step: AgentStep; state: "running" | "done" | "waiting" | "declined" | "stopped"; shown?: number; draft?: string; liked?: boolean };
type Item = { id: number; who: "you"; text: string; files?: string[] } | AgentItem;
type Chat = { id: string; agent: string; title: string; when: string; items: Item[]; sources: string[] };
type Entry = Item | { id: string; who: "tools"; tools: AgentItem[] };

/** Groups tool calls that sit next to each other, so a long run reads as one line. */
function group(items: Item[]) {
  const out: Entry[] = [];
  for (const item of items) {
    const prev = out.at(-1);
    const isTool = item.who === "agent" && item.step.kind === "tool";
    if (isTool && prev && prev.who === "tools") prev.tools.push(item);
    else if (isTool) out.push({ id: `t${item.id}`, tools: [item], who: "tools" });
    else out.push(item);
  }
  return out;
}

const toolName = (t: AgentItem | undefined) => (t?.step.kind === "tool" ? t.step.name : "");
const MODE_LABEL: Record<AccessMode, string> = { ask: "Asks", auto: "Allowed", off: "Off" };

/**
 * Talk to an agent and watch it work. Tool calls stream in and fold into
 * one line once done; anything that leaves the building waits for you,
 * and you can edit the draft before approving. Stop it any time (Esc).
 * Switch agents, go back to earlier chats, copy or rerun an answer, and
 * see what each agent may touch in the side panel.
 */
export function AgentChat({ agents, history, you, className }: AgentChatProps) {
  const reduce = useReducedMotion();
  const [chats, setChats] = React.useState<Chat[]>(() => {
    let n = 0;
    const replay = (agentId: string, prompt: string): Item[] => {
      const p = agents.find((a) => a.id === agentId)?.prompts.find((x) => x.label === prompt);
      if (!p) return [];
      return [
        { id: n++, text: prompt, who: "you" },
        ...p.steps.map((step): Item => ({ id: n++, shown: step.kind === "text" ? step.text.split(" ").length : undefined, state: "done", step, who: "agent" })),
      ];
    };
    return [
      { agent: agents[0]?.id ?? "", id: "new", items: [], sources: [], title: "New chat", when: "Now" },
      ...history.map((h) => ({
        agent: h.agent,
        id: h.id,
        items: replay(h.agent, h.prompt),
        sources: agents.find((a) => a.id === h.agent)?.prompts.find((p) => p.label === h.prompt)?.sources ?? [],
        title: h.prompt,
        when: h.when,
      })),
    ];
  });
  const [chatId, setChatId] = React.useState("new");
  const [busy, setBusy] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const [files, setFiles] = React.useState<string[]>([]);
  const [slashAt, setSlashAt] = React.useState(0);
  const [panel, setPanel] = React.useState(true);
  const [access, setAccess] = React.useState(() => Object.fromEntries(agents.map((a) => [a.id, a.access])) as Record<string, ChatAgent["access"]>);
  const [atBottom, setAtBottom] = React.useState(true);
  const [copied, setCopied] = React.useState<number | null>(null);
  const [openTools, setOpenTools] = React.useState<string[]>([]);
  const ids = React.useRef(1000);
  const queue = React.useRef<AgentStep[]>([]);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const log = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const stick = React.useRef(true);
  const input = React.useRef<HTMLTextAreaElement>(null);
  const fileInput = React.useRef<HTMLInputElement>(null);

  const chat = chats.find((c) => c.id === chatId) ?? chats[0];
  const agent = agents.find((a) => a.id === chat?.agent) ?? agents[0];
  const items = chat?.items ?? [];

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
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

  const setItems = (fn: (all: Item[]) => Item[], id: string) => setChats((all) => all.map((c) => (c.id === id ? { ...c, items: fn(c.items) } : c)));
  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, reduce ? 0 : ms));
  const patch = (id: number, p: Partial<AgentItem>, target: string) => setItems((all) => all.map((i) => (i.id === id && i.who === "agent" ? { ...i, ...p } : i)), target);

  const run = (target: string) => {
    const step = queue.current.shift();
    if (!step) {
      setBusy(false);
      return;
    }
    const id = ids.current++;
    if (step.kind === "tool") {
      setItems((all) => [...all, { id, state: "running", step, who: "agent" }], target);
      later(800, () => {
        patch(id, { state: "done" }, target);
        later(220, () => run(target));
      });
    } else if (step.kind === "approve") {
      setItems((all) => [...all, { draft: step.preview, id, state: "waiting", step, who: "agent" }], target);
    } else {
      const words = step.text.split(" ");
      setItems((all) => [...all, { id, shown: reduce ? words.length : 0, state: "running", step, who: "agent" }], target);
      words.forEach((_, i) => later(35 * (i + 1), () => patch(id, { shown: i + 1, state: i + 1 === words.length ? "done" : "running" }, target)));
      later(35 * words.length + 100, () => run(target));
    }
  };

  const ask = (text: string) => {
    const clean = text.trim();
    if (busy || !clean || !agent) return;
    const prompt = agent.prompts.find((p) => p.label.toLowerCase() === clean.toLowerCase());
    const steps: AgentStep[] = prompt?.steps ?? [{ kind: "text", text: `In this demo I can run the suggested requests for ${agent.name}. Type / to see them.` }];
    let target = chatId;
    // The first message names a new chat and files it under Recent.
    if (chatId === "new") {
      target = `c${ids.current++}`;
      const nid = target;
      setChats((all) => [
        { agent: agent.id, id: "new", items: [], sources: [], title: "New chat", when: "Now" },
        { agent: agent.id, id: nid, items: [], sources: prompt?.sources ?? [], title: clean.length > 40 ? `${clean.slice(0, 40)}…` : clean, when: "Now" },
        ...all.filter((c) => c.id !== "new"),
      ]);
      setChatId(nid);
    } else if (prompt?.sources) {
      setChats((all) => all.map((c) => (c.id === target ? { ...c, sources: [...new Set([...c.sources, ...(prompt.sources ?? [])])] } : c)));
    }
    const sent = files;
    setItems((all) => [...all, { files: sent.length ? sent : undefined, id: ids.current++, text: clean, who: "you" }], target);
    setDraft("");
    setFiles([]);
    setBusy(true);
    stick.current = true;
    setAtBottom(true);
    queue.current = [...steps];
    later(350, () => run(target));
  };

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    queue.current = [];
    setItems((all) => all.map((i) => (i.who === "agent" && (i.state === "running" || i.state === "waiting") ? { ...i, state: "stopped" } : i)), chatId);
    setBusy(false);
  };

  const decide = (item: AgentItem, ok: boolean) => {
    patch(item.id, { state: ok ? "done" : "declined" }, chatId);
    if (!ok) queue.current = [{ kind: "text", text: "Understood, I won't do that. Tell me what to change and I'll try again." }];
    later(250, () => run(chatId));
  };

  const rerun = (item: AgentItem) => {
    if (busy || item.step.kind !== "text") return;
    const words = item.step.text.split(" ");
    patch(item.id, { shown: 0, state: "running" }, chatId);
    setBusy(true);
    words.forEach((_, i) => later(35 * (i + 1), () => patch(item.id, { shown: i + 1, state: i + 1 === words.length ? "done" : "running" }, chatId)));
    later(35 * words.length + 50, () => setBusy(false));
  };

  // A slash at the start lists what the agent can do.
  const slash = draft.startsWith("/") && !busy ? (agent?.prompts ?? []).filter((p) => p.label.toLowerCase().includes(draft.slice(1).trim().toLowerCase())) : [];

  const openChat = (id: string) => {
    if (busy) stop();
    setChatId(id);
    stick.current = true;
    setAtBottom(true);
  };

  const switchAgent = (id: string) => {
    if (busy) stop();
    setChats((all) => all.map((c) => (c.id === "new" ? { ...c, agent: id } : c)));
    setChatId("new");
  };

  const lastAgentText = items.findLast((i): i is AgentItem => i.who === "agent" && i.step.kind === "text")?.id;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Esc stops the agent anywhere inside
    <div
      className={cn("relative flex h-[38rem] overflow-hidden rounded-2xl border bg-background", className)}
      onKeyDown={(event) => {
        if (event.key === "Escape" && busy) {
          event.preventDefault();
          stop();
        }
      }}
    >
      {/* Chats */}
      <aside aria-label="Chats" className="flex w-56 shrink-0 flex-col gap-1 border-r bg-sunken p-2 max-md:hidden">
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
                className={cn("focus-ring flex flex-col rounded-md px-2 py-1.5 text-left", chatId === c.id ? "bg-background shadow-xs" : "hover:bg-background/60")}
                initial={reduce ? false : { opacity: 0, y: -4 }}
                key={c.id}
                layout={!reduce}
                onClick={() => openChat(c.id)}
                transition={spring.snappy}
                type="button"
              >
                <span className="truncate text-sm">{c.title}</span>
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
            <MenuTrigger render={<Button className="gap-2 px-2" size="sm" variant="ghost" />}>
              <span className="flex size-6 items-center justify-center rounded-md bg-primary/12 text-primary">
                <SparklesIcon className="size-3.5" />
              </span>
              <span className="font-medium text-sm">{agent?.name}</span>
              <span className="text-muted-foreground text-xs">{agent?.role}</span>
              <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
            </MenuTrigger>
            <MenuContent className="w-56">
              <MenuGroup>
                <MenuGroupLabel>Talk to</MenuGroupLabel>
                {agents.map((a) => (
                  <MenuItem key={a.id} onSelect={() => switchAgent(a.id)}>
                    <SparklesIcon className="size-3.5 text-primary" />
                    <span className="flex-1">
                      {a.name} <span className="text-muted-foreground">· {a.role}</span>
                    </span>
                    {a.id === agent?.id && <CheckIcon className="size-3.5" variant="stroke" />}
                  </MenuItem>
                ))}
              </MenuGroup>
            </MenuContent>
          </Menu>
          <AnimatePresence>
            {busy && (
              <motion.span animate={{ opacity: 1 }} className="flex items-center gap-1.5 text-muted-foreground text-xs" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }}>
                <Spinner className="size-3" /> working
              </motion.span>
            )}
          </AnimatePresence>
          <Button aria-label={panel ? "Hide details" : "Show details"} aria-pressed={panel} className="ml-auto max-lg:hidden" onClick={() => setPanel((p) => !p)} size="icon-sm" variant="ghost">
            <PanelRightIcon className="size-4" />
          </Button>
        </header>

        <div
          aria-live="polite"
          className="flex-1 overflow-y-auto"
          onScroll={(event) => {
            const el = event.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
            setAtBottom(stick.current);
          }}
          ref={log}
        >
          <div ref={content}>
          <ContentSwap className="mx-auto flex max-w-2xl flex-col gap-3 p-4" id={chatId}>
            {items.length === 0 && (
              <div className="flex flex-col items-center gap-4 py-16 text-center">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                  <SparklesIcon className="size-5" />
                </span>
                <p className="font-medium">What should {agent?.name} do?</p>
                <div className="flex max-w-md flex-wrap justify-center gap-1.5">
                  {agent?.prompts.map((p) => (
                    <button
                      className="focus-ring rounded-full border px-3 py-1.5 text-xs transition-[background-color,transform] duration-(--duration-fast) hover:bg-accent active:scale-97"
                      key={p.label}
                      onClick={() => ask(p.label)}
                      type="button"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {group(items).map((entry) =>
              entry.who === "tools" ? (
                <ToolRun
                  entry={entry}
                  key={entry.id}
                  onToggle={() => setOpenTools((o) => (o.includes(entry.id) ? o.filter((x) => x !== entry.id) : [...o, entry.id]))}
                  open={openTools.includes(entry.id)}
                  reduce={!!reduce}
                />
              ) : (
                <motion.div animate={{ opacity: 1, y: 0 }} initial={reduce ? false : { opacity: 0, y: 6 }} key={entry.id} layout={!reduce} transition={spring.snappy}>
                  {entry.who === "you" ? (
                    <div className="ml-auto flex max-w-[80%] items-end justify-end gap-2">
                      <div className="flex flex-col items-end gap-1">
                        {entry.files?.map((f) => (
                          <span className="flex items-center gap-1.5 rounded-lg border bg-card px-2 py-1 text-xs" key={f}>
                            <FileTextIcon className="size-3.5 text-muted-foreground" /> {f}
                          </span>
                        ))}
                        <p className="rounded-2xl rounded-br-md bg-primary px-3 py-2 text-primary-foreground text-sm">{entry.text}</p>
                      </div>
                      <GradientAvatar name={you} size="sm" />
                    </div>
                  ) : entry.step.kind === "approve" ? (
                    <Approval item={entry} onDecide={decide} onDraft={(text) => patch(entry.id, { draft: text }, chatId)} />
                  ) : entry.step.kind === "text" ? (
                    <div className="group flex flex-col gap-1">
                      <p className="text-pretty text-sm leading-relaxed">
                        {entry.step.text.split(" ").slice(0, entry.shown).join(" ")}
                        {entry.state === "running" && <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-foreground/60" />}
                        {entry.state === "stopped" && <span className="ml-1 text-muted-foreground text-xs">Stopped</span>}
                      </p>
                      {entry.state === "done" && (
                        <div className={cn("flex items-center gap-0.5 transition-opacity", entry.id === lastAgentText ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100")}>
                          <Button
                            aria-label="Copy"
                            onClick={() => {
                              navigator.clipboard?.writeText(entry.step.kind === "text" ? entry.step.text : "").catch(() => {});
                              setCopied(entry.id);
                              setTimeout(() => setCopied(null), 1400);
                            }}
                            size="icon-xs"
                            variant="ghost"
                          >
                            {copied === entry.id ? <CheckIcon className="size-3 text-success" variant="stroke" /> : <CopyIcon className="size-3" />}
                          </Button>
                          <Button aria-label="Good answer" aria-pressed={!!entry.liked} onClick={() => patch(entry.id, { liked: !entry.liked }, chatId)} size="icon-xs" variant="ghost">
                            <ThumbsUpIcon className={cn("size-3", entry.liked && "text-primary")} variant={entry.liked ? "fill" : "duotone"} />
                          </Button>
                          <Button aria-label="Run again" disabled={busy} onClick={() => rerun(entry)} size="icon-xs" variant="ghost">
                            <RotateCcwIcon className="size-3" variant="stroke" />
                          </Button>
                        </div>
                      )}
                    </div>
                  ) : null}
                </motion.div>
              ),
            )}
          </ContentSwap>
          </div>
        </div>

        <AnimatePresence>
          {!atBottom && (
            <motion.button
              animate={{ opacity: 1, y: 0 }}
              aria-label="Jump to latest"
              className="absolute bottom-32 left-1/2 z-10 flex size-8 -translate-x-1/2 items-center justify-center rounded-full border bg-popover shadow-md"
              exit={{ opacity: 0, y: 6 }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              onClick={() => {
                stick.current = true;
    setAtBottom(true);
                log.current?.scrollTo({ behavior: reduce ? "auto" : "smooth", top: log.current.scrollHeight });
              }}
              type="button"
            >
              <ArrowDownIcon className="size-3.5" variant="stroke" />
            </motion.button>
          )}
        </AnimatePresence>

        {/* Composer */}
        <div className="relative mx-auto w-full max-w-2xl p-3">
          <AnimatePresence>
            {slash.length > 0 && (
              <motion.ul
                animate={{ opacity: 1, y: 0 }}
                aria-label="Requests"
                className="absolute inset-x-3 bottom-full z-20 mb-1 rounded-xl border bg-popover p-1 shadow-lg"
                exit={{ opacity: 0, transition: { duration: duration.fast }, y: 4 }}
                initial={reduce ? false : { opacity: 0, y: 4 }}
                role="listbox"
                style={{ transformOrigin: "50% 100%" }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <li className="px-2 pt-1 pb-1.5 text-muted-foreground text-xs">{agent?.name} can</li>
                {slash.map((p, i) => (
                  <li key={p.label}>
                    <button
                      aria-selected={i === slashAt}
                      className={cn("flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-sm", i === slashAt ? "bg-accent" : "hover:bg-accent/60")}
                      onClick={() => ask(p.label)}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setSlashAt(i)}
                      role="option"
                      type="button"
                    >
                      <SparklesIcon className="size-3.5 text-primary" />
                      {p.label}
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
          <form
            className="flex flex-col gap-2 rounded-2xl border bg-card p-2 shadow-xs focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25"
            onSubmit={(event) => {
              event.preventDefault();
              ask(draft);
            }}
          >
            {files.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-1">
                {files.map((f) => (
                  <span className="flex items-center gap-1.5 rounded-lg border bg-background py-1 pr-1 pl-2 text-xs" key={f}>
                    <FileTextIcon className="size-3.5 text-muted-foreground" /> {f}
                    <button aria-label={`Remove ${f}`} className="rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={() => setFiles((all) => all.filter((x) => x !== f))} type="button">
                      <XIcon className="size-2.5" variant="stroke" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <textarea
              aria-label={`Message ${agent?.name}`}
              className="max-h-32 min-h-10 resize-none bg-transparent px-1.5 py-1 text-sm outline-none placeholder:text-muted-foreground"
              onChange={(event) => {
                setDraft(event.target.value);
                setSlashAt(0);
              }}
              onKeyDown={(event) => {
                if (slash.length) {
                  if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    setSlashAt((i) => (i + (event.key === "ArrowDown" ? 1 : slash.length - 1)) % slash.length);
                    return;
                  }
                  const p = slash[slashAt];
                  if ((event.key === "Enter" || event.key === "Tab") && p) {
                    event.preventDefault();
                    ask(p.label);
                    return;
                  }
                }
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  ask(draft);
                }
              }}
              placeholder={busy ? `${agent?.name} is working, Esc to stop` : `Ask ${agent?.name}, or type / for what it can do`}
              ref={input}
              rows={1}
              value={draft}
            />
            <div className="flex items-center gap-1">
              <input
                className="hidden"
                multiple
                onChange={(event) => {
                  const picked = [...(event.target.files ?? [])].map((f) => f.name);
                  setFiles((all) => [...new Set([...all, ...picked])]);
                  event.target.value = "";
                }}
                ref={fileInput}
                type="file"
              />
              <Button aria-label="Attach a file" onClick={() => fileInput.current?.click()} size="icon-sm" type="button" variant="ghost">
                <PaperclipIcon className="size-4" />
              </Button>
              <span className="text-muted-foreground text-xs max-sm:hidden">
                <Kbd>/</Kbd> requests
              </span>
              {busy ? (
                <Button className="ml-auto gap-1.5" onClick={stop} size="sm" type="button" variant="outline">
                  <SquareIcon className="size-3" variant="fill" /> Stop <Kbd>Esc</Kbd>
                </Button>
              ) : (
                <Button aria-label="Send" className="ml-auto" disabled={!draft.trim()} size="icon-sm" type="submit">
                  <ArrowUpIcon variant="stroke" />
                </Button>
              )}
            </div>
          </form>
        </div>
      </section>

      {/* Details */}
      <AnimatePresence initial={false}>
        {panel && agent && (
          <motion.aside
            animate={{ opacity: 1, width: "16rem" }}
            aria-label="Details"
            className="shrink-0 overflow-hidden border-l bg-sunken max-lg:hidden"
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
                        <FileTextIcon className="size-3.5 text-muted-foreground" />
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

function ToolRun({ entry, open, onToggle, reduce }: { entry: Extract<Entry, { who: "tools" }>; open: boolean; onToggle: () => void; reduce: boolean }) {
  const running = entry.tools.some((t) => t.state === "running");
  const stopped = entry.tools.at(-1)?.state === "stopped";
  const opened = running || open;
  return (
    <motion.div animate={{ opacity: 1, y: 0 }} className="rounded-xl border bg-card text-sm" initial={reduce ? false : { opacity: 0, y: 6 }} layout={!reduce} transition={spring.snappy}>
      <button aria-expanded={opened} className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-muted-foreground" disabled={running} onClick={onToggle} type="button">
        {running ? <Spinner className="size-3.5" /> : stopped ? <SquareIcon className="size-3" /> : <CheckIcon className="size-3.5 text-success" variant="stroke" />}
        <span className="text-xs">{running ? `Working: ${toolName(entry.tools.at(-1))}` : stopped ? `Stopped during ${toolName(entry.tools.at(-1))}` : `Used ${entry.tools.length} ${entry.tools.length === 1 ? "tool" : "tools"}`}</span>
        {!running && <ChevronRightIcon className={cn("ml-auto size-3.5 transition-transform duration-(--duration-fast)", opened && "rotate-90")} variant="stroke" />}
      </button>
      <AnimatePresence initial={false}>
        {opened && (
          <motion.ol
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden border-t"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {entry.tools.map((t) =>
              t.step.kind === "tool" ? (
                <li className="flex items-start gap-2 px-3 py-1.5 text-xs" key={t.id}>
                  <span className="mt-0.5 flex size-3.5 items-center justify-center">
                    {t.state === "running" ? <Spinner className="size-3" /> : t.state === "stopped" ? <SquareIcon className="size-2.5" /> : <CheckIcon className="size-3 text-success" variant="stroke" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{t.step.name}</span> <span className="font-mono text-muted-foreground">{t.step.input}</span>
                    {t.state === "done" && <span className="block text-muted-foreground">{t.step.result}</span>}
                  </span>
                </li>
              ) : null,
            )}
          </motion.ol>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

const focusEl = (el: HTMLTextAreaElement | null) => el?.focus();

function Approval({ item, onDecide, onDraft }: { item: AgentItem; onDecide: (item: AgentItem, ok: boolean) => void; onDraft: (text: string) => void }) {
  const [editing, setEditing] = React.useState(false);
  if (item.step.kind !== "approve") return null;
  const waiting = item.state === "waiting";
  const edited = item.draft !== undefined && item.draft !== item.step.preview;
  return (
    <div className={cn("flex flex-col gap-2 rounded-xl border p-3 transition-colors duration-(--duration-base)", waiting ? "border-warning/50 bg-warning/5" : "bg-card")}>
      <p className="flex items-center gap-2 font-medium text-sm">
        {waiting && <span className="size-1.5 animate-pulse rounded-full bg-warning" />}
        {item.step.action}
      </p>
      {editing && waiting ? (
        <textarea
          aria-label="Edit before sending"
          className="min-h-28 resize-y rounded-lg border bg-background p-2.5 text-xs leading-relaxed outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
          onChange={(event) => onDraft(event.target.value)}
          ref={focusEl}
          value={item.draft ?? item.step.preview}
        />
      ) : (
        <p className="whitespace-pre-line rounded-lg border bg-background p-2.5 text-muted-foreground text-xs leading-relaxed">{item.draft ?? item.step.preview}</p>
      )}
      {waiting ? (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onDecide(item, true)} size="sm">
            <CheckIcon variant="stroke" /> Approve
          </Button>
          <Button onClick={() => setEditing((e) => !e)} size="sm" variant="outline">
            <PencilIcon className="size-3.5" /> {editing ? "Done editing" : "Edit"}
          </Button>
          <Button onClick={() => onDecide(item, false)} size="sm" variant="ghost">
            <XIcon variant="stroke" /> Decline
          </Button>
        </div>
      ) : (
        <p className={cn("text-xs", item.state === "done" ? "text-success" : "text-muted-foreground")}>
          {item.state === "done" ? (edited ? "Approved with your edits" : "Approved") : item.state === "stopped" ? "Stopped before approval" : "Declined"}
        </p>
      )}
    </div>
  );
}
