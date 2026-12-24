"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { BotIcon, CheckIcon, ChevronRightIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Textarea } from "@/components/base/textarea";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AgentProposal {
  id: string;
  agent: string;
  /** What kind of action, so similar ones can be approved together. */
  action: string;
  title: string;
  target: string;
  /** The fields the agent will change or send. */
  fields: [string, string][];
  /** Optional message the agent drafted. */
  draft?: string;
  why: string;
  confidence: number;
}

export interface AgentApprovalsProps {
  proposals: AgentProposal[];
  className?: string;
}

type Verdict = "approved" | "rejected";

/**
 * The queue of things agents want to do and are waiting on a person for.
 * J and K move, A approves, R rejects, E edits the draft. When several wait
 * for the same action, approve them together. Every decision can be undone.
 */
export function AgentApprovals({ proposals, className }: AgentApprovalsProps) {
  const [done, setDone] = React.useState<Record<string, Verdict>>({});
  const [focus, setFocus] = React.useState<string | undefined>(proposals[0]?.id);
  const [editing, setEditing] = React.useState(false);
  const [drafts, setDrafts] = React.useState<Record<string, string>>({});
  const [why, setWhy] = React.useState(false);
  const [last, setLast] = React.useState<string[]>([]);
  const reduce = useReducedMotion();
  // Opening the editor puts the caret after the agent's text.
  const focusEnd = React.useCallback((el: HTMLTextAreaElement | null) => {
    el?.focus();
    el?.setSelectionRange(el.value.length, el.value.length);
  }, []);
  const open = proposals.filter((p) => !done[p.id]);
  const current = open.find((p) => p.id === focus) ?? open[0];
  const alike = current ? open.filter((p) => p.action === current.action) : [];

  const decide = (ids: string[], verdict: Verdict) => {
    const next = open.find((p) => !ids.includes(p.id) && open.indexOf(p) > open.findIndex((x) => x.id === current?.id)) ?? open.find((p) => !ids.includes(p.id));
    setDone((d) => ({ ...d, ...Object.fromEntries(ids.map((id) => [id, verdict])) }));
    setLast(ids);
    setEditing(false);
    setWhy(false);
    setFocus(next?.id);
  };
  const undo = () => {
    setDone((d) => Object.fromEntries(Object.entries(d).filter(([id]) => !last.includes(id))));
    setFocus(last[0]);
    setLast([]);
  };

  const onKey = (event: React.KeyboardEvent) => {
    if (editing || !current) return;
    const at = open.findIndex((p) => p.id === current.id);
    const k = event.key.toLowerCase();
    if (k === "j" || k === "arrowdown") setFocus(open[Math.min(open.length - 1, at + 1)]?.id);
    else if (k === "k" || k === "arrowup") setFocus(open[Math.max(0, at - 1)]?.id);
    else if (k === "a") decide([current.id], "approved");
    else if (k === "r") decide([current.id], "rejected");
    else if (k === "e" && current.draft) setEditing(true);
    else if (k === "z" && last.length) undo();
    else return;
    event.preventDefault();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions -- the queue takes focus so its shortcuts work
    <div aria-label="Approvals" className={cn("grid h-[34rem] overflow-hidden rounded-2xl border bg-background outline-none md:grid-cols-[18rem_1fr]", className)} onKeyDown={onKey} role="region" tabIndex={0}>
      <aside className="flex min-h-0 flex-col border-r bg-sunken">
        <header className="flex items-center gap-2 px-4 py-3">
          <h1 className="font-semibold text-sm">Waiting on you</h1>
          <span className="font-mono text-muted-foreground text-xs tabular-nums">{open.length}</span>
        </header>
        <ul className="flex min-h-0 flex-col gap-0.5 overflow-y-auto px-2 pb-2">
          <AnimatePresence initial={false}>
            {open.map((p) => (
              <motion.li animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0, x: done[p.id] === "approved" ? 24 : -24 }} key={p.id} transition={spring.snappy}>
                <button
                  className={cn("flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left", current?.id === p.id ? "bg-background shadow-xs" : "hover:bg-background/60")}
                  onClick={() => setFocus(p.id)}
                  type="button"
                >
                  <BotIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{p.title}</span>
                    <span className="block truncate text-muted-foreground text-xs">
                      {p.agent} · {p.target}
                    </span>
                  </span>
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
          {open.length === 0 && (
            <li className="flex flex-col items-center gap-2 py-10 text-muted-foreground text-sm">
              <CheckIcon className="size-5 text-success" variant="stroke" />
              All clear
            </li>
          )}
        </ul>
      </aside>

      <section className="relative flex min-h-0 flex-col">
        <AnimatePresence initial={false} mode="wait">
          {current ? (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6" exit={{ opacity: 0, y: -6 }} initial={reduce ? false : { opacity: 0, y: 6 }} key={current.id} transition={{ duration: 0.15 }}>
              <div className="flex items-center gap-2 text-muted-foreground text-xs">
                <BotIcon className="size-3.5 text-primary" />
                {current.agent} wants to
              </div>
              <h2 className="font-semibold text-xl tracking-tight">{current.title}</h2>
              <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 rounded-xl border bg-card p-4 text-sm">
                {current.fields.map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="tabular-nums">{v}</dd>
                  </React.Fragment>
                ))}
              </dl>
              {current.draft && (
                <div className="flex flex-col gap-1.5">
                  <p className="flex items-center justify-between text-muted-foreground text-xs">
                    Message it drafted
                    {!editing && (
                      <button className="focus-ring rounded px-1 text-foreground hover:underline" onClick={() => setEditing(true)} type="button">
                        Edit <Kbd>E</Kbd>
                      </button>
                    )}
                  </p>
                  {editing ? (
                    <Textarea
                      aria-label="Edit the message"
                      onChange={(event) => setDrafts((d) => ({ ...d, [current.id]: event.target.value }))}
                      onKeyDown={(event) => event.key === "Escape" && setEditing(false)}
                      ref={focusEnd}
                      rows={4}
                      value={drafts[current.id] ?? current.draft}
                    />
                  ) : (
                    <p className="whitespace-pre-line rounded-xl border-primary/40 border-l-2 bg-card px-4 py-3 text-sm leading-relaxed">{drafts[current.id] ?? current.draft}</p>
                  )}
                </div>
              )}
              <button aria-expanded={why} className="focus-ring flex items-center gap-1 self-start rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setWhy((w) => !w)} type="button">
                <ChevronRightIcon className={cn("size-3 transition-transform", why && "rotate-90")} variant="stroke" />
                Why · {Math.round(current.confidence * 100)}% sure
              </button>
              <AnimatePresence initial={false}>
                {why && (
                  <motion.p animate={{ height: "auto", opacity: 1 }} className="overflow-hidden text-muted-foreground text-sm" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }}>
                    {current.why}
                  </motion.p>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.p animate={{ opacity: 1 }} className="m-auto text-muted-foreground text-sm" initial={reduce ? false : { opacity: 0 }} key="empty">
              Nothing waiting
            </motion.p>
          )}
        </AnimatePresence>

        {current && (
          <footer className="flex flex-wrap items-center gap-2 border-t px-6 py-3">
            <Button onClick={() => decide([current.id], "rejected")} variant="ghost">
              <XIcon variant="stroke" /> Reject <Kbd>R</Kbd>
            </Button>
            {alike.length > 1 && (
              <Button className="ml-auto" onClick={() => decide(alike.map((p) => p.id), "approved")} variant="outline">
                Approve all {alike.length} like this
              </Button>
            )}
            <CaesuraButton className={cn(alike.length <= 1 && "ml-auto")} done="Approved" onAct={() => decide([current.id], "approved")} pending="Approving">
              <CheckIcon variant="stroke" /> Approve <Kbd className="bg-primary-foreground/15 text-primary-foreground">A</Kbd>
            </CaesuraButton>
          </footer>
        )}

        <AnimatePresence>
          {last.length > 0 && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-3 right-3 flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
              exit={{ opacity: 0, y: -6 }}
              initial={reduce ? false : { opacity: 0, y: -6 }}
              key={last.join()}
              role="status"
            >
              {last.length} {done[last[0] ?? ""] ?? "done"}
              <button className="font-medium text-primary hover:underline" onClick={undo} type="button">
                Undo <Kbd>Z</Kbd>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
