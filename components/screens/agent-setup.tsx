"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { FileDropZone, FileTrigger } from "@/components/base/file-trigger";
import { BotIcon, CheckIcon, ChevronDownIcon, FileTextIcon, PauseIcon, PlayIcon, PlusIcon, RotateCcwIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/base/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { RadioCard } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Slider, SliderValue } from "@/components/base/slider";
import { Spinner } from "@/components/base/spinner";
import { Switch } from "@/components/base/switch";
import { TagInput } from "@/components/base/tag-input";
import { Textarea } from "@/components/base/textarea";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type Permission = "off" | "ask" | "auto";
export type Tone = "warm" | "neutral" | "firm";
export type Schedule = "ask" | "weekly" | "event";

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
  /** What the dry run reports once the step has run. */
  result: string;
  /** Steps that only make sense if this one ran. */
  needs?: string[];
  /** Runs once per member; `{n}` in the text becomes the count. */
  perMember?: boolean;
  /** Sends something out, so the send limit applies. */
  sends?: boolean;
  /** Money it would charge, so the spend limit applies. */
  amount?: number;
}

export interface AgentLimits {
  maxSends: number;
  spend: number;
  never: string[];
  quietHours: boolean;
}

export interface AgentSetupProps {
  name: string;
  role: string;
  instructions: string;
  tone: Tone;
  /** One sample message per tone. */
  samples: Record<Tone, string>;
  /** Words that become chips in the instructions. */
  variables: string[];
  tools: AgentTool[];
  knowledge: { id: string; name: string; synced: string; on: boolean }[];
  limits: AgentLimits;
  schedule: Schedule;
  /** Members the test tasks would reach. */
  members: string[];
  tasks: { id: string; label: string; steps: DryRunStep[] }[];
  version: number;
  className?: string;
}

type Outcome = { kind: "runs" | "waits" | "skipped"; note?: string };
type Config = Pick<AgentSetupProps, "name" | "role" | "instructions" | "tone" | "tools" | "knowledge" | "limits" | "schedule">;
type Section = "basics" | "tools" | "knowledge" | "limits" | "schedule";

const SECTIONS: { id: Section; label: string }[] = [
  { id: "basics", label: "Basics" },
  { id: "tools", label: "Tools" },
  { id: "knowledge", label: "Knowledge" },
  { id: "limits", label: "Limits" },
  { id: "schedule", label: "Schedule" },
];
const SCHEDULE: Record<Schedule, string> = { ask: "Only when someone asks", event: "When an invoice is 7 days late", weekly: "Every Monday at 09:00" };
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const euro = { currency: "EUR", maximumFractionDigits: 0, style: "currency" } as const;
const num = (v: number | readonly number[]) => (typeof v === "number" ? v : (v[0] ?? 0));

/** Lists what changed since the live version, in words. */
function diff(a: Config, b: Config) {
  const out: string[] = [];
  if (a.name !== b.name) out.push(`Name: ${b.name}`);
  if (a.role !== b.role) out.push(`Role: ${b.role}`);
  if (a.instructions !== b.instructions) out.push("Instructions edited");
  if (a.tone !== b.tone) out.push(`Tone: ${b.tone}`);
  for (const t of b.tools) {
    const was = a.tools.find((x) => x.id === t.id);
    if (was && was.permission !== t.permission) out.push(`${t.name}: ${was.permission} → ${t.permission}`);
  }
  for (const k of b.knowledge) {
    const was = a.knowledge.find((x) => x.id === k.id);
    if (!was) out.push(`Added ${k.name}`);
    else if (was.on !== k.on) out.push(`${k.name} ${k.on ? "on" : "off"}`);
  }
  if (a.limits.maxSends !== b.limits.maxSends) out.push(`Send limit: ${b.limits.maxSends}`);
  if (a.limits.spend !== b.limits.spend) out.push(`Spend limit: €${b.limits.spend}`);
  if (a.limits.never.join() !== b.limits.never.join()) out.push("Never-contact list changed");
  if (a.limits.quietHours !== b.limits.quietHours) out.push(`Quiet hours ${b.limits.quietHours ? "on" : "off"}`);
  if (a.schedule !== b.schedule) out.push(`Runs: ${SCHEDULE[b.schedule].toLowerCase()}`);
  return out;
}

/**
 * Set up an agent and see what it would do before it does anything. Name
 * it, write its instructions with variables, pick a tone and hear it, give
 * each tool Off, Ask or Auto, choose what it may read, cap what it sends
 * and spends, and schedule it. The dry run plays the test task against
 * the current setup, and nothing goes live until you publish the changes.
 */
export function AgentSetup({ samples, variables, members, tasks, version: initialVersion, className, ...initial }: AgentSetupProps) {
  const reduce = useReducedMotion();
  const start: Config = { instructions: initial.instructions, knowledge: initial.knowledge, limits: initial.limits, name: initial.name, role: initial.role, schedule: initial.schedule, tone: initial.tone, tools: initial.tools };
  const [live, setLive] = React.useState<Config>(start);
  const [config, setConfig] = React.useState<Config>(start);
  const [version, setVersion] = React.useState(initialVersion);
  const [section, setSection] = React.useState<Section>("basics");
  const [taskId, setTaskId] = React.useState(tasks[0]?.id ?? "");
  const [shown, setShown] = React.useState<number | null>(null);
  const [ranWith, setRanWith] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ id: number; text: string } | null>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const textarea = React.useRef<HTMLTextAreaElement>(null);
  // Where the caret was last in the instructions, so a variable lands there.
  const [caret, setCaret] = React.useState<[number, number] | null>(null);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const set = <K extends keyof Config>(key: K, value: Config[K]) => setConfig((c) => ({ ...c, [key]: value }));
  const setLimit = <K extends keyof AgentLimits>(key: K, value: AgentLimits[K]) => setConfig((c) => ({ ...c, limits: { ...c.limits, [key]: value } }));
  const changes = diff(live, config);
  const dirtyIn = (s: Section) =>
    changes.some((c) =>
      s === "basics"
        ? /^(Name|Role|Instructions|Tone)/.test(c)
        : s === "tools"
          ? config.tools.some((t) => c.startsWith(`${t.name}:`))
          : s === "knowledge"
            ? config.knowledge.some((k) => c.includes(k.name))
            : s === "limits"
              ? /limit|Never|Quiet/.test(c)
              : c.startsWith("Runs"),
    );

  // The dry run, worked out from the setup as it stands.
  const task = tasks.find((t) => t.id === taskId) ?? tasks[0];
  const reach = members.filter((m) => !config.limits.never.includes(m));
  const perm = Object.fromEntries(config.tools.map((t) => [t.id, t.permission])) as Record<string, Permission>;
  const outcome: Record<string, Outcome> = {};
  for (const s of task?.steps ?? []) {
    const tool = config.tools.find((t) => t.id === s.tool);
    if (perm[s.tool] === "off") outcome[s.id] = { kind: "skipped", note: `${tool?.name} is off` };
    else if (s.needs?.some((n) => outcome[n]?.kind === "skipped")) outcome[s.id] = { kind: "skipped", note: "Needs an earlier step" };
    else if (s.perMember && reach.length === 0) outcome[s.id] = { kind: "skipped", note: "No one left to contact" };
    else if (s.amount && s.amount > config.limits.spend) outcome[s.id] = { kind: "waits", note: `Over your €${config.limits.spend} spend limit` };
    else if (s.sends && perm[s.tool] === "auto" && reach.length > config.limits.maxSends)
      outcome[s.id] = { kind: "waits", note: `${config.limits.maxSends} go out, ${reach.length - config.limits.maxSends} wait for you` };
    else if (perm[s.tool] === "ask") outcome[s.id] = { kind: "waits", note: "Waits for your yes" };
    else outcome[s.id] = { kind: "runs" };
  }
  const count = (k: Outcome["kind"]) => (task?.steps ?? []).filter((s) => outcome[s.id]?.kind === k).length;
  const stale = ranWith !== null && ranWith !== JSON.stringify([config, taskId]);
  const running = shown !== null && shown < (task?.steps.length ?? 0);

  const dryRun = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setRanWith(JSON.stringify([config, taskId]));
    if (reduce) {
      setShown(task?.steps.length ?? 0);
      return;
    }
    setShown(0);
    (task?.steps ?? []).forEach((_, i) => timers.current.push(setTimeout(() => setShown(i + 1), 650 * (i + 1))));
  };
  const publish = () => {
    setLive(config);
    setVersion((v) => v + 1);
    setNotice((n) => ({ id: (n?.id ?? 0) + 1, text: `Live as version ${version + 1}` }));
  };
  const insert = (word: string) => {
    const el = textarea.current;
    const token = `{${word}}`;
    const [at, endAt] = caret ?? [config.instructions.length, config.instructions.length];
    set("instructions", config.instructions.slice(0, at) + token + config.instructions.slice(endAt));
    setCaret([at + token.length, at + token.length]);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(at + token.length, at + token.length);
    });
  };
  const unknown = [...config.instructions.matchAll(/\{([^}]+)\}/g)].map((m) => m[1] ?? "").filter((v) => !variables.includes(v));

  return (
    <div className={cn("relative grid overflow-hidden rounded-2xl border bg-background lg:grid-cols-[1fr_22rem]", className)}>
      <div className="flex min-w-0 flex-col">
        {/* Header */}
        <header className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary/12 text-primary">
            <BotIcon className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{config.name || "Untitled agent"}</p>
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <span className="size-1.5 rounded-full bg-success" /> Live, version {version}
              {changes.length > 0 && <span className="text-foreground">· changes not live yet</span>}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {changes.length > 0 && (
              <>
                <Popover>
                  <PopoverTrigger render={<Button className="gap-1" size="sm" variant="ghost" />}>
                    {plural(changes.length, "change")} <ChevronDownIcon className="size-3" variant="stroke" />
                  </PopoverTrigger>
                  <PopoverContent align="end" className="w-64 p-2">
                    <p className="px-2 pt-1 pb-2 text-muted-foreground text-xs">Since version {version}</p>
                    <ul className="flex flex-col gap-0.5">
                      {changes.map((c) => (
                        <li className="rounded-md px-2 py-1 text-sm" key={c}>
                          {c}
                        </li>
                      ))}
                    </ul>
                  </PopoverContent>
                </Popover>
                <Button onClick={() => setConfig(live)} size="sm" variant="ghost">
                  <RotateCcwIcon className="size-3.5" variant="stroke" /> Discard
                </Button>
              </>
            )}
            <Button disabled={changes.length === 0} onClick={publish} size="sm">
              Publish
            </Button>
          </div>
        </header>

        <div className="grid min-h-0 flex-1 md:grid-cols-[10rem_1fr]">
          <nav aria-label="Sections" className="flex gap-1 border-b p-2 md:flex-col md:border-r md:border-b-0">
            {SECTIONS.map((s) => (
              <button
                aria-current={section === s.id ? "page" : undefined}
                className={cn("focus-ring relative flex items-center rounded-md px-2.5 py-1.5 text-left text-sm", section === s.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                key={s.id}
                onClick={() => setSection(s.id)}
                type="button"
              >
                {section === s.id && <motion.span className="absolute inset-0 rounded-md bg-accent" layoutId="setup-section" transition={reduce ? { duration: 0 } : spring.snappy} />}
                <span className="relative">{s.label}</span>
                {dirtyIn(s.id) && <span aria-label="Changed" className="relative ml-auto size-1.5 rounded-full bg-primary" />}
              </button>
            ))}
          </nav>

          <ContentSwap className="flex min-w-0 flex-col gap-5 p-5" id={section}>
            {section === "basics" && (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Name</FieldLabel>
                    <Input onChange={(e) => set("name", e.target.value)} value={config.name} />
                  </Field>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Role</FieldLabel>
                    <Input onChange={(e) => set("role", e.target.value)} value={config.role} />
                  </Field>
                </div>
                <Field className="flex flex-col gap-1.5">
                  <FieldLabel>Instructions</FieldLabel>
                  <Textarea
                    onChange={(e) => set("instructions", e.target.value)}
                    onSelect={(e) => setCaret([e.currentTarget.selectionStart, e.currentTarget.selectionEnd])}
                    ref={textarea}
                    rows={5}
                    value={config.instructions}
                  />
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-muted-foreground">Insert</span>
                    {variables.map((v) => (
                      <button className="focus-ring rounded-md border bg-card px-1.5 py-0.5 font-mono transition-transform duration-(--duration-fast) hover:bg-accent active:scale-97" key={v} onClick={() => insert(v)} type="button">
                        {`{${v}}`}
                      </button>
                    ))}
                    <span className={cn("ml-auto tabular-nums", unknown.length ? "text-destructive" : "text-muted-foreground")}>
                      {unknown.length ? `Unknown: {${unknown[0]}}` : `${config.instructions.length} characters`}
                    </span>
                  </div>
                </Field>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-medium text-sm">How {config.name || "it"} sounds</h2>
                    <SegmentedControl aria-label="Tone" onValueChange={(v) => v && set("tone", v as Tone)} value={config.tone}>
                      <SegmentedControlItem size="sm" value="warm">
                        Warm
                      </SegmentedControlItem>
                      <SegmentedControlItem size="sm" value="neutral">
                        Neutral
                      </SegmentedControlItem>
                      <SegmentedControlItem size="sm" value="firm">
                        Firm
                      </SegmentedControlItem>
                    </SegmentedControl>
                  </div>
                  <div className="rounded-xl border bg-card">
                    <ContentSwap className="whitespace-pre-line px-4 py-3 text-sm leading-relaxed" id={config.tone}>
                      {samples[config.tone]}
                    </ContentSwap>
                  </div>
                </div>
              </>
            )}

            {section === "tools" && (
              <ul className="divide-y rounded-xl border">
                {config.tools.map((t) => (
                  <li className="flex flex-wrap items-center gap-3 px-4 py-2.5" key={t.id}>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">{t.name}</p>
                      <p className="text-muted-foreground text-xs">{t.does}</p>
                    </div>
                    <SegmentedControl
                      aria-label={`${t.name} permission`}
                      onValueChange={(v) => v && set("tools", config.tools.map((x) => (x.id === t.id ? { ...x, permission: v as Permission } : x)))}
                      value={t.permission}
                    >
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
            )}

            {section === "knowledge" && (
              <div className="flex flex-col gap-3">
                <ul className="divide-y rounded-xl border">
                  <AnimatePresence initial={false}>
                    {config.knowledge.map((k) => (
                      <motion.li
                        animate={{ height: "auto", opacity: 1 }}
                        className="flex items-center gap-3 px-4 py-2.5"
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        key={k.id}
                        transition={{ duration: duration.base, ease: ease.out }}
                      >
                        <FileTextIcon className={cn("size-4", k.on ? "text-primary" : "text-muted-foreground")} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm">{k.name}</p>
                          <p className="text-muted-foreground text-xs">Synced {k.synced}</p>
                        </div>
                        <Switch aria-label={`Read ${k.name}`} checked={k.on} onCheckedChange={(on) => set("knowledge", config.knowledge.map((x) => (x.id === k.id ? { ...x, on } : x)))} />
                      </motion.li>
                    ))}
                  </AnimatePresence>
                </ul>
                <FileTrigger onSelect={(files) => set("knowledge", [...config.knowledge, ...files.map((f) => ({ id: `f-${f.name}`, name: f.name, on: true, synced: "just now" }))])}>
                  {({ open }) => (
                    <FileDropZone>
                      {({ dragging }) => (
                        <button
                          className={cn(
                            "focus-ring flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:bg-accent/50",
                            dragging && "border-primary bg-primary/6 text-foreground",
                          )}
                          onClick={open}
                          type="button"
                        >
                          <PlusIcon className="size-4" variant="stroke" /> Add a document
                        </button>
                      )}
                    </FileDropZone>
                  )}
                </FileTrigger>
                <p className="text-muted-foreground text-xs">{plural(config.knowledge.filter((k) => k.on).length, "document")} read. {config.name || "The agent"} cites them when it explains a decision.</p>
              </div>
            )}

            {section === "limits" && (
              <div className="flex flex-col gap-5">
                <Field>
                  <Slider format={{ maximumFractionDigits: 0 }} max={10} min={1} onValueChange={(v) => setLimit("maxSends", num(v))} step={1} value={config.limits.maxSends}>
                    <div className="flex items-center justify-between text-sm">
                      <FieldLabel>Messages it may send in one run</FieldLabel>
                      <SliderValue />
                    </div>
                  </Slider>
                </Field>
                <Field>
                  <Slider format={euro} max={200} min={0} onValueChange={(v) => setLimit("spend", num(v))} step={10} value={config.limits.spend}>
                    <div className="flex items-center justify-between text-sm">
                      <FieldLabel>Money it may charge without asking</FieldLabel>
                      <SliderValue />
                    </div>
                  </Slider>
                </Field>
                <Field className="flex flex-col gap-1.5">
                  <FieldLabel>Never contact</FieldLabel>
                  <TagInput
                    aria-label="Never contact"
                    onValueChange={(v) => setLimit("never", v)}
                    placeholder="Member names"
                    validate={(v) => (members.includes(v) ? undefined : "Not a member with an overdue invoice")}
                    value={config.limits.never}
                  />
                  <div className="flex flex-wrap gap-1">
                    {members
                      .filter((m) => !config.limits.never.includes(m))
                      .map((m) => (
                        <button className="focus-ring rounded-full border px-2 py-0.5 text-muted-foreground text-xs hover:bg-accent hover:text-foreground" key={m} onClick={() => setLimit("never", [...config.limits.never, m])} type="button">
                          + {m}
                        </button>
                      ))}
                  </div>
                </Field>
                <div className="flex items-center justify-between gap-3 rounded-xl border px-4 py-3">
                  <div>
                    <p className="text-sm">Quiet hours</p>
                    <p className="text-muted-foreground text-xs">Nothing goes out between 20:00 and 08:00</p>
                  </div>
                  <Switch aria-label="Quiet hours" checked={config.limits.quietHours} onCheckedChange={(on) => setLimit("quietHours", on)} />
                </div>
              </div>
            )}

            {section === "schedule" && (
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 font-medium text-sm">When {config.name || "it"} runs</legend>
                <RadioGroup aria-label={`When ${config.name || "it"} runs`} className="gap-2" name="schedule" onValueChange={(next) => set("schedule", next as Schedule)} value={config.schedule}>
                  {(Object.keys(SCHEDULE) as Schedule[]).map((s) => (
                    <RadioCard className="rounded-xl px-4" key={s} value={s}>
                      {SCHEDULE[s]}
                    </RadioCard>
                  ))}
                </RadioGroup>
                <p className="pt-1 text-muted-foreground text-xs">{config.schedule === "weekly" ? "Next run Monday, Dec 28 at 09:00." : config.schedule === "event" ? "2 invoices would start a run today." : "It waits until someone asks."}</p>
              </fieldset>
            )}
          </ContentSwap>
        </div>
      </div>

      {/* Dry run */}
      <aside aria-label="Dry run" className="flex flex-col gap-4 border-l bg-sunken p-5 max-lg:border-t max-lg:border-l-0">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-xs">Dry run</p>
            <Menu>
              <MenuTrigger render={<button className="focus-ring flex items-center gap-1 rounded text-left font-medium text-sm" type="button" />}>
                {task?.label} <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
              </MenuTrigger>
              <MenuContent className="w-64">
                {tasks.map((t) => (
                  <MenuItem
                    key={t.id}
                    onSelect={() => {
                      setTaskId(t.id);
                      setShown(null);
                      setRanWith(null);
                    }}
                  >
                    <span className="flex-1">{t.label}</span>
                    {t.id === task?.id && <CheckIcon className="size-3.5" variant="stroke" />}
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
          </div>
          <Button disabled={running} onClick={dryRun} size="sm" variant={stale || shown === null ? "default" : "outline"}>
            {running ? <Spinner className="size-3.5" /> : <PlayIcon className="size-3.5" variant="stroke" />} {shown === null ? "Run" : "Run again"}
          </Button>
        </div>
        <AnimatePresence initial={false}>
          {stale && !running && (
            <motion.p
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden text-warning-foreground text-xs"
              exit={{ height: 0, opacity: 0 }}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              The setup changed since this run.
            </motion.p>
          )}
        </AnimatePresence>
        <p aria-live="polite" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <span className="text-success">{count("runs")} on its own</span>
          <span className="text-warning-foreground">{count("waits")} wait for you</span>
          <span className="text-muted-foreground">{count("skipped")} skipped</span>
        </p>
        <LayoutGroup>
          <ol className="relative flex flex-col gap-1">
            <span aria-hidden className="absolute top-3 bottom-3 left-[11px] w-px bg-border" />
            {(task?.steps ?? []).map((s, i) => {
              const o = outcome[s.id] ?? { kind: "runs" };
              const tool = config.tools.find((t) => t.id === s.tool);
              const pending = shown !== null && i >= shown;
              const now = shown !== null && i === shown && running;
              const done = shown !== null && i < shown;
              const text = s.text.replace("{n}", plural(reach.length, "member"));
              return (
                <motion.li className={cn("relative flex gap-3 py-1.5 transition-opacity duration-(--duration-base)", pending && !now && "opacity-40")} key={s.id} layout={!reduce} transition={spring.snappy}>
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ opacity: 1, scale: 1 }}
                      className={cn(
                        "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border bg-background",
                        !now && o.kind === "runs" && "border-success/40 text-success",
                        !now && o.kind === "waits" && "border-warning/50 bg-warning/10 text-warning",
                        !now && o.kind === "skipped" && "text-muted-foreground",
                      )}
                      exit={{ opacity: 0, scale: 0.6 }}
                      initial={reduce ? false : { opacity: 0, scale: 0.6 }}
                      key={now ? "now" : o.kind}
                    >
                      {now ? <Spinner className="size-3" /> : o.kind === "runs" ? <CheckIcon className="size-3" variant="stroke" /> : o.kind === "waits" ? <PauseIcon className="size-3" variant="stroke" /> : <XIcon className="size-3" variant="stroke" />}
                    </motion.span>
                  </AnimatePresence>
                  <span className="min-w-0 pt-0.5">
                    <span className={cn("block text-sm transition-colors", o.kind === "skipped" && "text-muted-foreground line-through decoration-muted-foreground/50")}>{text}</span>
                    <span className="block text-muted-foreground text-xs">
                      {o.note ? `${o.note} · ` : ""}
                      {tool?.name}
                    </span>
                    <AnimatePresence initial={false}>
                      {done && o.kind === "runs" && (
                        <motion.span
                          animate={{ height: "auto", opacity: 1 }}
                          className="block overflow-hidden font-mono text-2xs text-success"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          transition={{ duration: duration.fast, ease: ease.out }}
                        >
                          {s.result}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </span>
                </motion.li>
              );
            })}
          </ol>
        </LayoutGroup>
        <p className="mt-auto text-muted-foreground text-xs">
          {SCHEDULE[config.schedule]}
          {config.limits.quietHours ? ", not between 20:00 and 08:00" : ""}.
        </p>
      </aside>

      <AnimatePresence>
        {notice && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={notice.id}
            onAnimationComplete={() => timers.current.push(setTimeout(() => setNotice((n) => (n?.id === notice.id ? null : n)), 2400))}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <CheckIcon className="size-3.5 text-success" variant="stroke" /> {notice.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
