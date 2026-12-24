"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowUpIcon, CheckIcon, ChevronRightIcon, SparklesIcon, XIcon } from "@/components/base/icons";
import { Spinner } from "@/components/base/spinner";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type AgentStep =
  | { kind: "tool"; name: string; input: string; result: string }
  | { kind: "approve"; action: string; preview: string }
  | { kind: "text"; text: string };

export interface AgentPrompt {
  label: string;
  steps: AgentStep[];
}

export interface AgentChatProps {
  agent: string;
  you: string;
  prompts: AgentPrompt[];
  className?: string;
}

type Item =
  | { id: number; who: "you"; text: string }
  | { id: number; who: "agent"; step: AgentStep; state: "running" | "done" | "waiting" | "declined"; shown?: number };

/**
 * Talk to an agent and watch it work. Each tool it calls opens as a card
 * that settles into its result; anything that leaves the building stops
 * and waits for you to approve or decline it. Its words arrive as it
 * writes them.
 */
export function AgentChat({ agent, you, prompts, className }: AgentChatProps) {
  const [items, setItems] = React.useState<Item[]>([]);
  const [busy, setBusy] = React.useState(false);
  const [draft, setDraft] = React.useState("");
  const queue = React.useRef<AgentStep[]>([]);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const log = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const nextId = React.useRef(0);
  const short = agent.split(/[ ,]/)[0];

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // Keep the newest turn in view, scrolling only the conversation.
  React.useEffect(() => {
    const el = log.current;
    if (el && items.length) el.scrollTo({ behavior: reduce ? "auto" : "smooth", top: el.scrollHeight });
  }, [items, reduce]);

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, reduce ? 0 : ms));
  const patch = (id: number, p: Partial<Extract<Item, { who: "agent" }>>) =>
    setItems((all) => all.map((i) => (i.id === id && i.who === "agent" ? { ...i, ...p } : i)));

  const run = () => {
    const step = queue.current.shift();
    if (!step) {
      setBusy(false);
      return;
    }
    const id = nextId.current++;
    if (step.kind === "tool") {
      setItems((all) => [...all, { id, state: "running", step, who: "agent" }]);
      later(900, () => {
        patch(id, { state: "done" });
        later(250, run);
      });
    } else if (step.kind === "approve") {
      setItems((all) => [...all, { id, state: "waiting", step, who: "agent" }]);
    } else {
      const words = step.text.split(" ");
      setItems((all) => [...all, { id, shown: reduce ? words.length : 0, state: "running", step, who: "agent" }]);
      words.forEach((_, i) => later(40 * (i + 1), () => patch(id, { shown: i + 1, state: i + 1 === words.length ? "done" : "running" })));
      later(40 * words.length + 100, run);
    }
  };

  const ask = (text: string, steps: AgentStep[]) => {
    if (busy || !text.trim()) return;
    setItems((all) => [...all, { id: nextId.current++, text, who: "you" }]);
    setDraft("");
    setBusy(true);
    queue.current = [...steps];
    later(400, run);
  };

  const decide = (id: number, ok: boolean) => {
    patch(id, { state: ok ? "done" : "declined" });
    if (!ok) queue.current = [{ kind: "text", text: "Understood, I won't send it. Tell me what to change and I'll try again." }];
    later(300, run);
  };

  const fallback: AgentStep[] = [{ kind: "text", text: "In this demo I can only run the suggested requests. Pick one below." }];

  return (
    <div className={cn("flex h-[34rem] flex-col overflow-hidden rounded-2xl border bg-background", className)}>
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
        <span className="flex size-6 items-center justify-center rounded-md bg-primary/12 text-primary">
          <SparklesIcon className="size-3.5" />
        </span>
        <span className="font-medium text-sm">{agent}</span>
        {busy && <span className="text-muted-foreground text-xs">working…</span>}
      </header>

      <div aria-live="polite" className="flex flex-1 flex-col gap-3 overflow-y-auto p-4" ref={log}>
        {items.length === 0 && (
          <div className="m-auto flex flex-col items-center gap-3 text-center">
            <SparklesIcon className="size-6 text-primary" />
            <p className="font-medium text-sm">What should {short} do?</p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.div animate={{ opacity: 1, y: 0 }} initial={reduce ? false : { opacity: 0, y: 6 }} key={item.id} transition={spring.snappy}>
              {item.who === "you" ? (
                <div className="ml-auto flex max-w-[80%] items-end justify-end gap-2">
                  <p className="rounded-2xl rounded-br-md bg-primary px-3 py-2 text-primary-foreground text-sm">{item.text}</p>
                  <GradientAvatar name={you} size="sm" />
                </div>
              ) : item.step.kind === "tool" ? (
                <ToolCard done={item.state === "done"} step={item.step} />
              ) : item.step.kind === "approve" ? (
                <div className={cn("flex max-w-[85%] flex-col gap-2 rounded-xl border p-3", item.state === "waiting" ? "border-warning/50 bg-warning/5" : "bg-card")}>
                  <p className="font-medium text-sm">{item.step.action}</p>
                  <p className="whitespace-pre-line rounded-lg border bg-background p-2.5 text-muted-foreground text-xs">{item.step.preview}</p>
                  {item.state === "waiting" ? (
                    <div className="flex gap-2">
                      <Button onClick={() => decide(item.id, true)} size="sm">
                        <CheckIcon variant="stroke" /> Approve
                      </Button>
                      <Button onClick={() => decide(item.id, false)} size="sm" variant="outline">
                        <XIcon variant="stroke" /> Decline
                      </Button>
                    </div>
                  ) : (
                    <p className={cn("text-xs", item.state === "done" ? "text-success" : "text-muted-foreground")}>{item.state === "done" ? "Approved and sent" : "Declined"}</p>
                  )}
                </div>
              ) : (
                <p className="max-w-[85%] text-pretty text-sm leading-relaxed">
                  {item.step.text.split(" ").slice(0, item.shown).join(" ")}
                  {item.state === "running" && <span className="ml-0.5 inline-block h-3.5 w-1.5 translate-y-0.5 animate-pulse rounded-sm bg-foreground/60" />}
                </p>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="flex flex-col gap-2 border-t p-3">
        {!busy && (
          <div className="flex flex-wrap gap-1.5">
            {prompts.map((p) => (
              <button className="focus-ring rounded-full border px-2.5 py-1 text-xs transition-colors hover:bg-accent" key={p.label} onClick={() => ask(p.label, p.steps)} type="button">
                {p.label}
              </button>
            ))}
          </div>
        )}
        <form
          className="flex items-center gap-2 rounded-xl border bg-card px-3 py-1.5 focus-within:ring-2 focus-within:ring-ring/30"
          onSubmit={(event) => {
            event.preventDefault();
            const match = prompts.find((p) => p.label.toLowerCase() === draft.trim().toLowerCase());
            ask(draft, match?.steps ?? fallback);
          }}
        >
          <input
            aria-label={`Message ${agent}`}
            className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            disabled={busy}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={busy ? `${short} is working` : `Ask ${short}`}
            value={draft}
          />
          <Button aria-label="Send" disabled={busy || !draft.trim()} size="icon-sm" type="submit">
            <ArrowUpIcon variant="stroke" />
          </Button>
        </form>
      </div>
    </div>
  );
}

function ToolCard({ step, done }: { step: Extract<AgentStep, { kind: "tool" }>; done: boolean }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="max-w-[85%] rounded-xl border bg-card text-sm">
      <button aria-expanded={open} className="focus-ring flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left" onClick={() => setOpen((o) => !o)} type="button">
        <span className="flex size-4 items-center justify-center">{done ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <Spinner className="size-3.5" />}</span>
        <span className="font-medium">{step.name}</span>
        <span className="truncate text-muted-foreground text-xs">{done ? step.result : step.input}</span>
        <ChevronRightIcon className={cn("ml-auto size-3.5 shrink-0 text-muted-foreground transition-transform", open && "rotate-90")} variant="stroke" />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.dl animate={{ height: "auto", opacity: 1 }} className="overflow-hidden border-t font-mono text-xs" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }}>
            <div className="grid grid-cols-[4rem_1fr] gap-2 px-3 pt-2">
              <dt className="text-muted-foreground">input</dt>
              <dd>{step.input}</dd>
            </div>
            <div className="grid grid-cols-[4rem_1fr] gap-2 px-3 pt-1 pb-2">
              <dt className="text-muted-foreground">result</dt>
              <dd>{done ? step.result : "…"}</dd>
            </div>
          </motion.dl>
        )}
      </AnimatePresence>
    </div>
  );
}
