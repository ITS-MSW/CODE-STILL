"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Field, FieldLabel } from "@/components/base/field";
import { BotIcon, CheckIcon, PauseIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Textarea } from "@/components/base/textarea";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Permission = "off" | "ask" | "auto";

export interface AgentTool {
  id: string;
  name: string;
  /** What the tool lets the agent do. */
  does: string;
  permission: Permission;
}

export interface DryRunStep {
  id: string;
  text: string;
  tool: string;
  /** Steps that only make sense if this one ran. */
  needs?: string[];
}

export interface AgentSetupProps {
  name: string;
  instructions: string;
  tools: AgentTool[];
  task: string;
  steps: DryRunStep[];
  className?: string;
}

type Outcome = "runs" | "waits" | "skipped";

/**
 * Set up an agent and see what it would do before it does anything. Give
 * each tool Off, Ask or Auto, and the dry run on the right rewrites itself:
 * steps run, wait for you, or drop out along with the steps that need them.
 */
export function AgentSetup({ name: initialName, instructions: initialInstructions, tools: initialTools, task, steps, className }: AgentSetupProps) {
  const [name, setName] = React.useState(initialName);
  const [instructions, setInstructions] = React.useState(initialInstructions);
  const [tools, setTools] = React.useState(initialTools);
  const reduce = useReducedMotion();
  const perm = Object.fromEntries(tools.map((t) => [t.id, t.permission])) as Record<string, Permission>;

  const outcome: Record<string, Outcome> = {};
  for (const s of steps) {
    const blocked = perm[s.tool] === "off" || s.needs?.some((n) => outcome[n] === "skipped");
    outcome[s.id] = blocked ? "skipped" : perm[s.tool] === "ask" ? "waits" : "runs";
  }
  const count = (o: Outcome) => steps.filter((s) => outcome[s.id] === o).length;

  return (
    <div className={cn("grid overflow-hidden rounded-2xl border bg-background lg:grid-cols-[1fr_22rem]", className)}>
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <BotIcon className="size-5" />
          </span>
          <Field className="flex-1">
            <FieldLabel className="sr-only">Agent name</FieldLabel>
            <Input className="h-9 border-transparent bg-transparent px-1 font-semibold text-lg shadow-none hover:border-border" onChange={(e) => setName(e.target.value)} value={name} />
          </Field>
        </div>
        <Field className="flex flex-col gap-1.5">
          <FieldLabel>Instructions</FieldLabel>
          <Textarea onChange={(e) => setInstructions(e.target.value)} rows={4} value={instructions} />
        </Field>
        <div className="flex flex-col gap-2">
          <h2 className="font-medium text-sm">Tools</h2>
          <ul className="divide-y rounded-xl border">
            {tools.map((t) => (
              <li className="flex flex-wrap items-center gap-3 px-4 py-2.5" key={t.id}>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{t.name}</p>
                  <p className="text-muted-foreground text-xs">{t.does}</p>
                </div>
                <SegmentedControl aria-label={`${t.name} permission`} onValueChange={(v) => v && setTools((all) => all.map((x) => (x.id === t.id ? { ...x, permission: v as Permission } : x)))} value={t.permission}>
                  <SegmentedControlItem size="sm" value="off">
                    Off
                  </SegmentedControlItem>
                  <SegmentedControlItem size="sm" value="ask">
                    Ask
                  </SegmentedControlItem>
                  <SegmentedControlItem size="sm" value="auto">
                    Auto
                  </SegmentedControlItem>
                </SegmentedControl>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <aside aria-label="Dry run" className="flex flex-col gap-4 border-l bg-sunken p-5 max-lg:border-t max-lg:border-l-0">
        <div>
          <p className="text-muted-foreground text-xs">Dry run</p>
          <p className="font-medium text-sm">{task}</p>
        </div>
        <p aria-live="polite" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <span className="text-success">{count("runs")} on its own</span>
          <span className="text-status-amber">{count("waits")} wait for you</span>
          <span className="text-muted-foreground">{count("skipped")} skipped</span>
        </p>
        <LayoutGroup>
          <ol className="relative flex flex-col gap-1">
            <span aria-hidden className="absolute top-3 bottom-3 left-[11px] w-px bg-border" />
            {steps.map((s) => {
              const o = outcome[s.id] ?? "runs";
              const tool = tools.find((t) => t.id === s.tool);
              return (
                <motion.li className="relative flex gap-3 py-1.5" key={s.id} layout={!reduce} transition={spring.snappy}>
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ opacity: 1, scale: 1 }}
                      className={cn(
                        "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border bg-background",
                        o === "runs" && "border-success/40 text-success",
                        o === "waits" && "border-status-amber/50 bg-status-amber/10 text-status-amber",
                        o === "skipped" && "text-muted-foreground",
                      )}
                      exit={{ opacity: 0, scale: 0.6 }}
                      initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                      key={o}
                    >
                      {o === "runs" ? <CheckIcon className="size-3" variant="stroke" /> : o === "waits" ? <PauseIcon className="size-3" variant="stroke" /> : <XIcon className="size-3" variant="stroke" />}
                    </motion.span>
                  </AnimatePresence>
                  <span className="min-w-0 pt-0.5">
                    <span className={cn("block text-sm transition-colors", o === "skipped" && "text-muted-foreground line-through decoration-muted-foreground/50")}>{s.text}</span>
                    <span className="block text-muted-foreground text-xs">
                      {o === "waits" ? "Waits for your yes · " : o === "skipped" ? (perm[s.tool] === "off" ? `${tool?.name} is off · ` : "Needs an earlier step · ") : ""}
                      {tool?.name}
                    </span>
                  </span>
                </motion.li>
              );
            })}
          </ol>
        </LayoutGroup>
      </aside>
    </div>
  );
}
