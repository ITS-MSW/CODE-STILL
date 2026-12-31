"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { CheckIcon, ChevronRightIcon, CircleAlertIcon, CopyIcon, SquareIcon, WrenchIcon } from "@/components/base/icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { useControllableState } from "@/hooks/use-controllable-state";
import { formatElapsed, useElapsed } from "@/hooks/use-elapsed";
import type { AgentPart, AgentToolPart } from "@/lib/agent";
import { caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Tool calls that ran back to back, drawn as one `AgentToolCalls`. */
export interface AgentToolGroup {
  kind: "tools";
  id: string;
  tools: AgentToolPart[];
}

/** What a screen draws for a run: every part as it is, with neighbouring tool calls gathered up. */
export type AgentRenderGroup = Exclude<AgentPart, AgentToolPart> | AgentToolGroup;

/**
 * Turns a run's parts into what to draw, in order: consecutive tool calls
 * become one group (keyed by its first call, so it keeps its place as the
 * group grows); every other part passes through.
 */
export function groupAgentParts(parts: AgentPart[]): AgentRenderGroup[] {
  const out: AgentRenderGroup[] = [];
  for (const part of parts) {
    const prev = out.at(-1);
    if (part.kind !== "tool") out.push(part);
    else if (prev?.kind === "tools") prev.tools.push(part);
    else out.push({ id: `tools-${part.id}`, kind: "tools", tools: [part] });
  }
  return out;
}

const name = (t: AgentToolPart | undefined) => t?.label ?? t?.tool ?? "";
const plural = (n: number) => `${n} ${n === 1 ? "tool" : "tools"}`;

/** JSON reads better indented; anything else shows as given. */
function pretty(value: string | undefined): string {
  const raw = (value ?? "").trim();
  if (!raw.startsWith("{") && !raw.startsWith("[")) return raw;
  try {
    return JSON.stringify(JSON.parse(raw), null, 2);
  } catch {
    return raw;
  }
}

function StateIcon({ state, className }: { state: AgentToolPart["state"]; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className={cn("relative flex size-3.5 shrink-0 items-center justify-center", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="flex"
          exit={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.8 }}
          key={state}
          transition={{ duration: duration.fast, ease: ease.out }}
        >
          {state === "running" ? (
            <BreathingMark className="text-muted-foreground" label="Running" />
          ) : state === "error" ? (
            <CircleAlertIcon aria-label="Failed" className="size-3.5 text-destructive" />
          ) : state === "stopped" ? (
            <SquareIcon aria-label="Stopped" className="size-2.5 text-muted-foreground" variant="fill" />
          ) : (
            <CheckIcon aria-label="Done" className="size-3.5 text-success" variant="stroke" />
          )}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function Duration({ tool }: { tool: AgentToolPart }) {
  const ms = useElapsed(tool.startedAt, tool.endedAt);
  return <span className="shrink-0 text-subtle-foreground text-xs tabular-nums">{formatElapsed(ms)}</span>;
}

function Payload({ label, text, tone, onCopy }: { label: string; text: string; tone?: "error"; onCopy?: (text: string) => void }) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex h-6 items-center justify-between">
        <span className={cn("text-xs", tone === "error" ? "text-destructive" : "text-muted-foreground")}>{label}</span>
        {text && (
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  aria-label={copied ? "Copied" : `Copy ${label.toLowerCase()}`}
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => {
                    navigator.clipboard?.writeText(text).catch(() => {});
                    onCopy?.(text);
                    setCopied(true);
                    if (timer.current) clearTimeout(timer.current);
                    timer.current = setTimeout(() => setCopied(false), 1400);
                  }}
                  size="icon-xs"
                  variant="ghost"
                />
              }
            >
              <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex"
                  exit={{ opacity: 0, scale: reduce ? 1 : 0.7 }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.7 }}
                  key={copied ? "done" : "copy"}
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  {copied ? <CheckIcon className="size-3 text-success" variant="stroke" /> : <CopyIcon className="size-3" variant="stroke" />}
                </motion.span>
              </AnimatePresence>
            </TooltipTrigger>
            <TooltipContent>{copied ? "Copied" : "Copy"}</TooltipContent>
          </Tooltip>
        )}
      </div>
      {text ? (
        <pre
          className={cn(
            "max-h-48 overflow-auto overscroll-contain whitespace-pre-wrap rounded-md border bg-background px-2.5 py-2 font-mono text-xs leading-relaxed wrap-anywhere",
            tone === "error" && "border-destructive/30 text-destructive",
          )}
        >
          {text}
        </pre>
      ) : (
        <p className="text-muted-foreground text-xs">Empty</p>
      )}
    </div>
  );
}

const fold = (reduce: boolean | null) => (reduce ? { opacity: 0 } : { height: 0, opacity: 0 });

function ToolRow({ tool, open, onToggle, onCopy }: { tool: AgentToolPart; open: boolean; onToggle: () => void; onCopy?: (text: string) => void }) {
  const reduce = useReducedMotion();
  const detailsId = React.useId();
  const input = pretty(tool.input);
  return (
    <motion.li animate={{ opacity: 1, y: 0 }} className="min-w-0" initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }} transition={{ duration: duration.base, ease: ease.out }}>
      <button
        aria-controls={detailsId}
        aria-expanded={open}
        className="focus-ring flex h-8 w-full min-w-0 items-center gap-2 px-3 text-left text-sm transition-colors duration-(--duration-fast) hover:bg-accent/50"
        data-tool-row=""
        onClick={onToggle}
        type="button"
      >
        <StateIcon state={tool.state} />
        <span className={cn("min-w-0 truncate", tool.state === "stopped" && "text-muted-foreground")} title={name(tool)}>
          {name(tool)}
        </span>
        {tool.label && <span className="min-w-0 shrink-[2] truncate font-mono text-2xs text-subtle-foreground max-sm:hidden">{tool.tool}</span>}
        <span className="ml-auto flex shrink-0 items-center gap-2">
          <Duration tool={tool} />
          <ChevronRightIcon aria-hidden className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-base) motion-reduce:transition-none", open && "rotate-90")} variant="stroke" />
        </span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={fold(reduce)}
            id={detailsId}
            initial={fold(reduce)}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex flex-col gap-2 px-3 pt-0.5 pb-3 pl-8.5">
              {tool.input !== undefined && <Payload label="Input" onCopy={onCopy} text={input} />}
              {tool.state === "error" ? (
                <Payload label="Error" onCopy={onCopy} text={tool.error ?? ""} tone="error" />
              ) : tool.state === "done" ? (
                <Payload label="Result" onCopy={onCopy} text={pretty(tool.result)} />
              ) : tool.state === "stopped" ? (
                <p className="text-muted-foreground text-xs">Stopped before it returned</p>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export interface AgentToolCallsProps {
  /** Calls that ran back to back, in order. `groupAgentParts` gathers them from a run. */
  tools: AgentToolPart[];
  /** Whether the list of calls shows. Left to the block when not given. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Called with an input or result after it's copied. */
  onCopy?: (text: string) => void;
  className?: string;
}

/**
 * The agent's tool calls as one quiet line: a breathing ‖ and "Working:
 * Searched invoices" while they run. When the last call returns, its time
 * lands and holds for one beat, then the line settles into "Used 4 tools
 * · 2.1s", or what failed. A stop folds at once. Open it for each call with its time, then any call for its
 * input and result, indented as JSON, to read or copy. Up and Down move
 * between calls.
 */
export function AgentToolCalls({ tools, open: openProp, defaultOpen = false, onOpenChange, onCopy, className }: AgentToolCallsProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useControllableState({ defaultValue: defaultOpen, onChange: onOpenChange, value: openProp });
  const [rows, setRows] = React.useState<string[]>([]);
  const listId = React.useId();
  const list = React.useRef<HTMLOListElement>(null);
  const header = React.useRef<HTMLButtonElement>(null);

  const current = tools.findLast((t) => t.state === "running");
  const last = tools.at(-1);
  const failed = tools.filter((t) => t.state === "error").length;
  const stopped = !current && last?.state === "stopped";
  const ended = !current && tools.length > 0 && tools.every((t) => t.endedAt !== undefined);
  const lastEnd = ended ? Math.max(...tools.map((t) => t.endedAt ?? 0)) : undefined;
  const elapsed = useElapsed(tools[0]?.startedAt, lastEnd);
  const one = tools.length === 1 ? tools[0] : undefined;
  const phase = useBeat(!!current);
  // The last call just returned: the working line holds its final time for a beat before it folds. A stop doesn't wait.
  const held = phase === "beat" && !stopped ? last : undefined;
  const working = current ?? held;

  const state = current ? "running" : stopped ? "stopped" : failed ? "error" : "done";
  const label = working
    ? `Working: ${name(working)}`
    : stopped
      ? `Stopped during ${name(last)}`
      : failed
        ? one
          ? `${name(one)} failed`
          : `Used ${plural(tools.length)} · ${failed} failed`
        : one
          ? name(one)
          : `Used ${plural(tools.length)}`;

  // Up and Down walk the calls; Home and End jump to either end; Up from the first goes back to the header.
  const walk = (event: React.KeyboardEvent) => {
    const items = Array.from(list.current?.querySelectorAll<HTMLButtonElement>("[data-tool-row]") ?? []);
    const at = items.indexOf(document.activeElement as HTMLButtonElement);
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, End: items.length - 1, Home: 0 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    if (to < 0) header.current?.focus();
    else items[Math.min(to, items.length - 1)]?.focus();
  };

  if (tools.length === 0) return null;

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <button
        aria-controls={listId}
        aria-expanded={open}
        className="focus-ring group/tools -mx-1.5 flex h-7 w-fit max-w-full items-center gap-1.5 rounded-md px-1.5 text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:text-foreground"
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && open) {
            event.preventDefault();
            list.current?.querySelector<HTMLButtonElement>("[data-tool-row]")?.focus();
          }
        }}
        ref={header}
        type="button"
      >
        <span className="flex size-3.5 shrink-0 items-center justify-center">
          {working ? (
            <BreathingMark breathing={!!current} label={current ? "Working" : undefined} />
          ) : state === "error" ? (
            <CircleAlertIcon aria-hidden className="size-3.5 text-destructive" />
          ) : state === "stopped" ? (
            <SquareIcon aria-hidden className="size-2.5" variant="fill" />
          ) : (
            <WrenchIcon aria-hidden className="size-3.5" />
          )}
        </span>
        <ContentSwap className="flex min-w-0 items-center gap-1.5" id={working ? `run-${working.id}` : state}>
          <span className="min-w-0 truncate">{label}</span>
          {!stopped && (
            // The time lands in ink as the last call returns, and holds there for the beat.
            <span className={cn("shrink-0 tabular-nums transition-colors duration-(--duration-fast)", held ? "text-foreground" : "text-subtle-foreground")}>
              {working ? formatElapsed(elapsed) : `· ${formatElapsed(elapsed)}`}
            </span>
          )}
        </ContentSwap>
        {/* Glides to the new end of the line as it folds, and shows on hover, focus, touch or open, like Agent Thinking's. */}
        <motion.span className="flex shrink-0" layout={reduce ? false : "position"} transition={reduce ? { duration: 0 } : caesura.settle}>
          <ChevronRightIcon
            aria-hidden
            className={cn(
              "size-3.5 opacity-0 transition-[opacity,rotate] duration-(--duration-base) group-hover/tools:opacity-100 group-focus-visible/tools:opacity-100 motion-reduce:transition-opacity [@media(hover:none)]:opacity-100",
              open && "rotate-90 opacity-100",
            )}
            variant="stroke"
          />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={fold(reduce)}
            id={listId}
            initial={fold(reduce)}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow keys move between the row buttons inside */}
            <ol className="mt-1 flex flex-col divide-y overflow-hidden rounded-lg border bg-card" onKeyDown={walk} ref={list}>
              <AnimatePresence initial={false}>
                {/* A call that starts while the list is open slides in; the ones already there don't. */}
                {tools.map((t) => (
                  <ToolRow
                    key={t.id}
                    onCopy={onCopy}
                    onToggle={() => setRows((all) => (all.includes(t.id) ? all.filter((x) => x !== t.id) : [...all, t.id]))}
                    open={rows.includes(t.id)}
                    tool={t}
                  />
                ))}
              </AnimatePresence>
            </ol>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
