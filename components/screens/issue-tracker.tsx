"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CircleDashedIcon, CircleDotIcon, CircleCheckIcon, CirclePauseIcon, PlusIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { SignalBars } from "@/components/base/signal-bars";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type IssueStatus = "backlog" | "todo" | "doing" | "done";

export interface Issue {
  id: string;
  key: string;
  title: string;
  status: IssueStatus;
  /** 1 is urgent, 4 is low. */
  priority: 1 | 2 | 3 | 4;
  assignee: string;
  location: string;
}

export interface IssueTrackerProps {
  project: string;
  prefix: string;
  issues: Issue[];
  me: string;
  className?: string;
}

const STATUS: { id: IssueStatus; name: string; Icon: typeof CircleDotIcon; tone: string }[] = [
  { Icon: CircleDotIcon, id: "doing", name: "In progress", tone: "text-status-amber" },
  { Icon: CirclePauseIcon, id: "todo", name: "To do", tone: "text-foreground/70" },
  { Icon: CircleDashedIcon, id: "backlog", name: "Backlog", tone: "text-muted-foreground" },
  { Icon: CircleCheckIcon, id: "done", name: "Done", tone: "text-success" },
];
const ORDER: IssueStatus[] = ["backlog", "todo", "doing", "done"];
const PRIORITY = { 1: "Urgent", 2: "High", 3: "Medium", 4: "Low" } as const;

/**
 * Building issues, run from the keyboard. Arrow keys move, 1 to 4 set the
 * priority, S moves an issue to its next status and it slides into its new
 * group. C adds an issue in place. Filter by location with the chips.
 */
export function IssueTracker({ project, prefix, issues: initial, me, className }: IssueTrackerProps) {
  const [issues, setIssues] = React.useState(initial);
  const [focus, setFocus] = React.useState(initial[0]?.id);
  const [place, setPlace] = React.useState<string | null>(null);
  const [adding, setAdding] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const list = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const places = [...new Set(initial.map((i) => i.location))];
  const shown = issues.filter((i) => !place || i.location === place);
  const flat = STATUS.flatMap((s) => shown.filter((i) => i.status === s.id).toSorted((a, b) => a.priority - b.priority));

  const go = (id: string | undefined) => {
    if (!id) return;
    setFocus(id);
    requestAnimationFrame(() => list.current?.querySelector<HTMLElement>(`[data-id="${id}"]`)?.focus());
  };
  const update = (id: string, patch: Partial<Issue>) => setIssues((all) => all.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  const onKey = (event: React.KeyboardEvent) => {
    if ((event.target as HTMLElement).closest("input")) return;
    const at = flat.findIndex((i) => i.id === focus);
    const cur = flat[at];
    const k = event.key.toLowerCase();
    if (k === "arrowdown" || k === "j") go(flat[Math.min(flat.length - 1, at + 1)]?.id);
    else if (k === "arrowup" || k === "k") go(flat[Math.max(0, at - 1)]?.id);
    else if (cur && ["1", "2", "3", "4"].includes(k)) update(cur.id, { priority: Number(k) as Issue["priority"] });
    else if (cur && k === "s") update(cur.id, { status: ORDER[(ORDER.indexOf(cur.status) + 1) % ORDER.length] });
    else if (k === "c") setAdding(true);
    else return;
    event.preventDefault();
  };

  const add = () => {
    if (!title.trim()) return setAdding(false);
    const id = `new-${issues.length}`;
    const next = Math.max(...issues.map((i) => Number(i.key.split("-")[1]) || 0)) + 1;
    setIssues((all) => [{ assignee: me, id, key: `${prefix}-${next}`, location: place ?? places[0] ?? "", priority: 3, status: "todo", title: title.trim() }, ...all]);
    setTitle("");
    setAdding(false);
    go(id);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- shortcuts for the issue list
    <div className={cn("flex flex-col overflow-hidden rounded-2xl border bg-background", className)} onKeyDown={onKey}>
      <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
        <h1 className="font-semibold text-base tracking-tight">{project}</h1>
        <div className="flex flex-wrap gap-1">
          {[null, ...places].map((p) => (
            <button
              aria-pressed={place === p}
              className={cn("focus-ring rounded-full border px-2.5 py-0.5 text-xs transition-colors", place === p ? "border-foreground/30 bg-card shadow-xs" : "border-transparent text-muted-foreground hover:text-foreground")}
              key={p ?? "all"}
              onClick={() => setPlace(p)}
              type="button"
            >
              {p ?? "All"}
            </button>
          ))}
        </div>
        <p className="ml-auto flex items-center gap-1 text-muted-foreground text-xs max-sm:hidden">
          <Kbd>C</Kbd> new <Kbd>1–4</Kbd> priority <Kbd>S</Kbd> status
        </p>
      </header>

      <div className="flex flex-col" ref={list}>
        <AnimatePresence initial={false}>
          {adding && (
            <motion.form
              animate={{ height: "auto", opacity: 1 }}
              className="flex items-center gap-2 overflow-hidden border-b bg-card px-4 py-2"
              exit={{ height: 0, opacity: 0 }}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              onSubmit={(event) => {
                event.preventDefault();
                add();
              }}
            >
              <PlusIcon className="size-4 text-muted-foreground" variant="stroke" />
              <input
                aria-label="New issue title"
                className="h-7 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                onBlur={add}
                onChange={(event) => setTitle(event.target.value)}
                onKeyDown={(event) => event.key === "Escape" && setAdding(false)}
                placeholder="What's wrong? Enter to add, Escape to cancel"
                // Opened on purpose with C, so it takes the focus.
                ref={(el) => el?.focus()}
                value={title}
              />
            </motion.form>
          )}
        </AnimatePresence>
        <LayoutGroup>
          {STATUS.map((s) => {
            const rows = flat.filter((i) => i.status === s.id);
            if (rows.length === 0) return null;
            return (
              <motion.section key={s.id} layout={reduce ? false : "position"} transition={spring.snappy}>
                <h2 className="flex items-center gap-2 bg-muted/40 px-4 py-1.5 font-medium text-xs">
                  <s.Icon className={cn("size-3.5", s.tone)} variant="stroke" /> {s.name}
                  <span className="font-mono text-muted-foreground tabular-nums">{rows.length}</span>
                </h2>
                <ul>
                  {rows.map((i) => (
                    <motion.li key={i.id} layout={reduce ? false : "position"} layoutId={reduce ? undefined : i.id} transition={spring.snappy}>
                      <button
                        className={cn(
                          "flex w-full items-center gap-3 border-b px-4 py-2 text-left text-sm outline-none transition-colors",
                          focus === i.id ? "bg-selected/50" : "hover:bg-accent/40",
                          i.status === "done" && "text-muted-foreground",
                        )}
                        data-id={i.id}
                        onClick={() => setFocus(i.id)}
                        onFocus={() => setFocus(i.id)}
                        type="button"
                      >
                        <span className="flex w-5 justify-center">
                          {i.priority === 1 ? (
                            <span aria-label="Urgent" className="rounded-sm bg-status-red px-1 font-bold text-2xs text-white" role="img">
                              !
                            </span>
                          ) : (
                            <SignalBars label={PRIORITY[i.priority]} level={5 - i.priority} />
                          )}
                        </span>
                        <span className="w-16 shrink-0 font-mono text-muted-foreground text-xs">{i.key}</span>
                        <s.Icon className={cn("size-3.5 shrink-0", s.tone)} variant="stroke" />
                        <span className={cn("min-w-0 flex-1 truncate", i.status === "done" && "line-through")}>{i.title}</span>
                        <span className="shrink-0 rounded-full border px-2 py-0.5 text-muted-foreground text-xs max-sm:hidden">{i.location}</span>
                        <GradientAvatar name={i.assignee} size="sm" />
                      </button>
                    </motion.li>
                  ))}
                </ul>
              </motion.section>
            );
          })}
        </LayoutGroup>
      </div>
    </div>
  );
}
