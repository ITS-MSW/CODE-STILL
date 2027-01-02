"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BotIcon, CheckIcon, RotateCcwIcon } from "@/components/base/icons";
import { type ModelOption, ModelPicker } from "@/components/base/model-picker";
import { DepthStrokes } from "@/components/blocks/agent-depth";
import { NumberInput } from "@/components/base/number-input";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import { Slider, SliderValue } from "@/components/base/slider";
import { Switch } from "@/components/base/switch";
import { Textarea } from "@/components/base/textarea";
import type { AccessMode } from "@/components/screens/agent-chat";
import { agentModels } from "@/demo/agent-composer";
import { DEPTHS, type DepthId } from "@/lib/agent-depth";
import { settingsAgents } from "@/demo/screens/agent-settings";
import { useBeat } from "@/lib/caesura";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SettingsAgent {
  id: string;
  name: string;
  role: string;
  /** Runs at all. Off keeps the setup but stops every run. */
  on: boolean;
  model: string;
  /** The deepest it may think. The composer guesses each request's depth, never past this. */
  maxDepth: DepthId;
  /** What it may touch per area: on its own, after asking, or not at all. */
  access: { id: string; label: string; mode: AccessMode }[];
  instructions: string;
  /** Runs it may start in a day. */
  dailyRuns: number;
  /** Messages it may send in one run. */
  sendLimit: number;
}

export interface AgentSettingsProps {
  agents?: SettingsAgent[];
  models?: ModelOption[];
  /** The agent shown first. */
  initialAgent?: string;
  /** Called with the agent as saved. */
  onSave?: (agent: SettingsAgent) => void;
  className?: string;
}

const MODES: AccessMode[] = ["auto", "ask", "off"];
const MODE_LABEL: Record<AccessMode, string> = { ask: "Asks", auto: "Allowed", off: "Off" };
const INSTRUCTIONS_MAX = 600;
const SAVING_MS = 360;
const num = (v: number | readonly number[]) => (typeof v === "number" ? v : (v[0] ?? 0));
const same = (a: SettingsAgent | undefined, b: SettingsAgent | undefined) => JSON.stringify(a) === JSON.stringify(b);
const byId = (list: SettingsAgent[]) => Object.fromEntries(list.map((a) => [a.id, a])) as Record<string, SettingsAgent>;
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

/**
 * The settings of a workspace's agents. Pick one from the list, switch it
 * on or off, and set its model and how deeply it may think, what it may touch per area, its
 * instructions and its limits. Changes stay a draft until Save: a dot marks
 * each agent with unsaved edits, Reset or Escape puts the saved version
 * back, and Save holds its check for a beat once it lands.
 */
export function AgentSettings({ agents = settingsAgents, models = agentModels, initialAgent, onSave, className }: AgentSettingsProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const [saved, setSaved] = React.useState(() => byId(agents));
  const [draft, setDraft] = React.useState(() => byId(agents));
  const [picked, setPicked] = React.useState(() => (initialAgent && agents.some((a) => a.id === initialAgent) ? initialAgent : (agents[0]?.id ?? "")));
  const [saving, setSaving] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const phase = useBeat(saving);

  const agent = draft[picked];
  const dirty = !same(draft[picked], saved[picked]);
  const dirtyIds = new Set(agents.filter((a) => !same(draft[a.id], saved[a.id])).map((a) => a.id));
  const held = phase === "beat" && !dirty;

  const patch = (id: string, change: Partial<SettingsAgent>) => setDraft((all) => (all[id] ? { ...all, [id]: { ...all[id], ...change } } : all));
  const set = (change: Partial<SettingsAgent>) => patch(picked, change);
  const reset = () => setDraft((all) => ({ ...all, [picked]: saved[picked] as SettingsAgent }));
  const save = () => {
    if (!dirty || !agent || saving) return;
    const next = agent;
    setSaved((all) => ({ ...all, [next.id]: next }));
    onSave?.(next);
    setSaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaving(false), reduce ? 0 : SAVING_MS);
  };
  const step = (by: number) => {
    const at = agents.findIndex((a) => a.id === picked);
    const next = agents[(at + by + agents.length) % agents.length];
    if (!next) return;
    setPicked(next.id);
    // Keep focus with the pick when it was in the list.
    const list = root.current?.querySelector("[data-agent-list]");
    if (list?.contains(document.activeElement)) requestAnimationFrame(() => list.querySelector<HTMLElement>(`[data-agent="${CSS.escape(next.id)}"]`)?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Keys from a menu or list portal bubble here too; they are theirs.
    if (!(e.target instanceof Node) || !root.current?.contains(e.target)) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      save();
      return;
    }
    if (e.key === "Escape" && dirty && !e.defaultPrevented) {
      e.preventDefault();
      reset();
      root.current?.focus({ preventScroll: true });
      return;
    }
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    // Arrows belong to sliders and segmented controls; here they only move through the list.
    const arrows = e.target === root.current || (e.target instanceof Element && !!e.target.closest("[data-agent-list]"));
    if (e.key === "j" || (arrows && e.key === "ArrowDown")) {
      e.preventDefault();
      step(1);
    } else if (e.key === "k" || (arrows && e.key === "ArrowUp")) {
      e.preventDefault();
      step(-1);
    }
  };

  if (!agent)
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
  const instructionsLeft = INSTRUCTIONS_MAX - agent.instructions.length;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the root only listens for its shortcuts
    <div className={cn("relative grid overflow-hidden rounded-2xl border bg-background outline-none md:grid-cols-[15rem_1fr]", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      {/* Agents */}
      <aside aria-label="Agents" data-agent-list className="scrollbar-none flex flex-col gap-0.5 overflow-y-auto border-r bg-sunken p-2 max-md:hidden">
        {agents.map((a) => {
          const d = draft[a.id] ?? a;
          const active = a.id === picked;
          return (
            <div className="relative flex items-center gap-2 rounded-lg pr-2" key={a.id}>
              {active && <motion.span className="absolute inset-0 rounded-lg bg-background shadow-xs" layoutId="agent-settings-pick" transition={reduce ? { duration: 0 } : spring.snappy} />}
              <button
                aria-current={active ? "true" : undefined}
                data-agent={a.id}
                className={cn("focus-ring relative flex min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2 pl-2 text-left", !active && "hover:bg-background/60")}
                onClick={() => setPicked(a.id)}
                type="button"
              >
                <GradientAvatar className={cn("shrink-0 transition-opacity duration-(--duration-base)", !d.on && "opacity-40")} name={d.name} shape="square" size="lg" variant="initials" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate font-medium text-sm">{d.name}</span>
                    {dirtyIds.has(a.id) && <span aria-label="Unsaved" className="size-1.5 shrink-0 rounded-full bg-primary" role="img" />}
                  </span>
                  {d.role && <span className="block truncate text-muted-foreground text-xs">{d.role}</span>}
                </span>
              </button>
              <Switch aria-label={`${d.name} on`} checked={d.on} className="relative shrink-0" onCheckedChange={(on) => patch(a.id, { on })} />
            </div>
          );
        })}
      </aside>

      {/* Settings */}
      <section aria-label={`${agent.name} settings`} className="flex min-w-0 flex-col">
        <header className="flex flex-wrap items-center gap-2 border-b px-5 py-3">
          {/* Phones pick from a list here instead of the side. */}
          <div className="flex w-full items-center gap-2 md:hidden">
            <Select onValueChange={(v) => typeof v === "string" && setPicked(v)} value={picked}>
              <SelectTrigger aria-label="Agent" className="min-w-0 flex-1">
                <SelectValue>{agent.name}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {agents.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    <GradientAvatar name={draft[a.id]?.name ?? a.name} shape="square" size="xs" variant="initials" />
                    {draft[a.id]?.name ?? a.name}
                    {dirtyIds.has(a.id) && <span aria-label="Unsaved" className="size-1.5 rounded-full bg-primary" role="img" />}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Switch aria-label={`${agent.name} on`} checked={agent.on} onCheckedChange={(on) => set({ on })} />
          </div>
          <div className="min-w-0 flex-1 max-md:hidden">
            <p className="truncate font-semibold">{agent.name}</p>
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <span className={cn("size-1.5 rounded-full transition-colors duration-(--duration-base)", agent.on ? "bg-success" : "bg-muted-foreground/50")} />
              <span className="truncate">{agent.on ? agent.role || "On" : "Off"}</span>
            </p>
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-1.5">
            <ModelPicker
              align="end"
              models={models}
              onValueChange={(model) => set({ model })}
              value={agent.model}
            />
            {/* Always laid out, so the picker never shifts when it shows. */}
            <motion.span
              animate={{ opacity: dirty ? 1 : 0, scale: dirty ? 1 : 0.96 }}
              aria-hidden={!dirty}
              className={cn(!dirty && "pointer-events-none")}
              initial={false}
              transition={reduce ? { duration: 0 } : { duration: duration.fast, ease: ease.out }}
            >
              <Button aria-keyshortcuts="Escape" onClick={reset} size="sm" tabIndex={dirty ? undefined : -1} variant="ghost">
                <RotateCcwIcon className="size-3.5" variant="stroke" /> Reset
              </Button>
            </motion.span>
            <Button aria-keyshortcuts="Meta+S Control+S" aria-live="polite" className="min-w-18" disabled={!dirty && !saving && !held} onClick={save} size="sm">
              <ContentSwap className="flex items-center gap-1.5" id={saving ? "saving" : held ? "saved" : "save"}>
                {saving ? (
                  <BreathingMark label="Saving" />
                ) : held ? (
                  <>
                    <CheckIcon className="size-3.5" variant="stroke" /> Saved
                  </>
                ) : (
                  "Save"
                )}
              </ContentSwap>
            </Button>
          </div>
        </header>

        <ContentSwap className={cn("flex min-w-0 flex-col gap-6 p-5 transition-opacity duration-(--duration-base)", !agent.on && "opacity-60")} id={agent.id}>
          <section aria-labelledby="agent-settings-access" className="flex flex-col gap-2">
            <h2 className="font-medium text-sm" id="agent-settings-access">
              Access
            </h2>
            {agent.access.length === 0 && <p className="rounded-xl border border-dashed px-4 py-3 text-muted-foreground text-sm">No areas</p>}
            <ul className={cn("divide-y rounded-xl border", agent.access.length === 0 && "hidden")}>
              {agent.access.map((area) => (
                <li className="flex flex-wrap items-center justify-between gap-3 px-4 py-2" key={area.id}>
                  <span className="min-w-0 flex-1 text-pretty text-sm [overflow-wrap:anywhere]">{area.label}</span>
                  <SegmentedControl
                    aria-label={area.label}
                    onValueChange={(v) => v && set({ access: agent.access.map((x) => (x.id === area.id ? { ...x, mode: v as AccessMode } : x)) })}
                    value={area.mode}
                  >
                    {MODES.map((m) => (
                      <SegmentedControlItem key={m} size="sm" value={m}>
                        {MODE_LABEL[m]}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </li>
              ))}
            </ul>
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-medium text-sm" id="agent-settings-depth">
              Thinks up to
            </h2>
            <SegmentedControl aria-labelledby="agent-settings-depth" onValueChange={(v) => v && set({ maxDepth: v as DepthId })} value={agent.maxDepth}>
              {DEPTHS.map((d) => (
                <SegmentedControlItem key={d.id} size="sm" value={d.id}>
                  <DepthStrokes className="size-3" depth={d.id} />
                  {d.label}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
          </div>

          <Field className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between">
              <FieldLabel>Instructions</FieldLabel>
              <span className={cn("text-xs tabular-nums", instructionsLeft < 40 ? "text-warning-foreground" : "text-muted-foreground")}>{instructionsLeft}</span>
            </div>
            <Textarea maxLength={INSTRUCTIONS_MAX} onChange={(e) => set({ instructions: e.target.value })} rows={4} value={agent.instructions} />
          </Field>

          <div className="grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field>
              <Slider format={{ maximumFractionDigits: 0 }} max={50} min={1} onValueChange={(v) => set({ dailyRuns: num(v) })} step={1} value={agent.dailyRuns}>
                <div className="flex items-center justify-between text-sm">
                  <FieldLabel>Runs a day</FieldLabel>
                  <SliderValue />
                </div>
              </Slider>
            </Field>
            <Field className="flex flex-col gap-1.5">
              <FieldLabel>Sends per run</FieldLabel>
              <NumberInput aria-label="Sends per run" className="w-32" max={200} min={0} onValueChange={(v) => v !== null && set({ sendLimit: v })} value={agent.sendLimit} />
            </Field>
          </div>
        </ContentSwap>

      </section>
    </div>
  );
}
