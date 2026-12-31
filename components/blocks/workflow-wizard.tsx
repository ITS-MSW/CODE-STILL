"use client";

import { AnimatePresence, Reorder, motion, useDragControls, useReducedMotion } from "motion/react";
import * as React from "react";
import { StepDialog } from "@/components/blocks/step-dialog";
import { Button } from "@/components/base/button";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/base/combobox";
import { Field, FieldLabel } from "@/components/base/field";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BellRingIcon,
  CalendarDaysIcon,
  ClockIcon,
  GaugeIcon,
  GitBranchIcon,
  GripVerticalIcon,
  KeyRoundIcon,
  MapPinIcon,
  PlayIcon,
  PlusIcon,
  ReceiptIcon,
  ScrollTextIcon,
  SparklesIcon,
  WorkflowIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { RadioCard, RadioCardContent, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { Switch } from "@/components/base/switch";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type WorkflowSource = "doors" | "bookings" | "finance" | "front-desk" | "sensors" | "contracts";
export type WorkflowStepKind = "action" | "wait" | "check";

/** A step as it's set up in the wizard. */
export interface WorkflowDraftStep {
  id: string;
  kind: WorkflowStepKind;
  title: string;
  /** A wait's length in minutes. */
  minutes?: number;
  /** A check's step on No. Empty: the workflow stops there. */
  otherwise?: string;
}

/** Something that can start a workflow, with steps worth suggesting for it. */
export interface WorkflowTriggerOption {
  id: string;
  source: WorkflowSource;
  label: string;
  suggest?: Omit<WorkflowDraftStep, "id">[];
}

/** A step on the canvas. Same shape as Workflow Replay's FlowNode. */
export interface WorkflowWizardNode {
  id: string;
  kind: "trigger" | WorkflowStepKind;
  title: string;
  does?: string;
  col: number;
  row: number;
  to?: { node: string; label?: string }[];
}

/** The workflow, as onCreate reports it. */
export interface NewWorkflow {
  id: string;
  name: string;
  /** Id of the trigger from `triggers`. */
  trigger: string;
  /** What starts it, as a line. */
  triggerLabel: string;
  /** The system the trigger comes from, as a label: "Doors", "Finance"... */
  source: string;
  /** A location from `locations`, or "All locations". */
  location: string;
  owner: string;
  steps: WorkflowDraftStep[];
  /** The steps laid out on the canvas: the trigger first, then the main line, a check's No step beside it. */
  nodes: WorkflowWizardNode[];
  enabled: boolean;
}

export interface WorkflowWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The last step was confirmed. Return a Promise to keep the dialog open until it settles. */
  onCreate: (workflow: NewWorkflow) => void | Promise<void>;
  /** The filled-in form was closed and thrown away. */
  onDiscard?: () => void;
  locations: string[];
  owners: string[];
  /** Owner picked at first. Defaults to the first of `owners`. */
  me?: string;
  /** What can start a workflow. Defaults to `WORKFLOW_TRIGGERS`. */
  triggers?: WorkflowTriggerOption[];
  /** Values to start from. The form starts over when these change. */
  initialValues?: Partial<Pick<NewWorkflow, "name" | "trigger" | "location" | "owner" | "steps" | "enabled">>;
  className?: string;
}

export const WORKFLOW_SOURCES: Record<WorkflowSource, { label: string; icon: typeof KeyRoundIcon }> = {
  bookings: { icon: CalendarDaysIcon, label: "Bookings" },
  contracts: { icon: ScrollTextIcon, label: "Contracts" },
  doors: { icon: KeyRoundIcon, label: "Doors" },
  finance: { icon: ReceiptIcon, label: "Finance" },
  "front-desk": { icon: BellRingIcon, label: "Front desk" },
  sensors: { icon: GaugeIcon, label: "Sensors" },
};

export const WORKFLOW_TRIGGERS: WorkflowTriggerOption[] = [
  {
    id: "badge-refused",
    label: "Badge refused 3 times",
    source: "doors",
    suggest: [
      { kind: "check", otherwise: "Tell the front desk", title: "Is the member active?" },
      { kind: "action", title: "Reset the badge" },
      { kind: "action", title: "Message the member" },
    ],
  },
  {
    id: "door-held",
    label: "Door held open 2 min",
    source: "doors",
    suggest: [
      { kind: "action", title: "Alert the duty manager" },
      { kind: "wait", minutes: 5, title: "Wait 5 minutes" },
      { kind: "check", otherwise: "Open a ticket for ops", title: "Is it closed now?" },
    ],
  },
  {
    id: "no-show",
    label: "Booking not checked in after 15 min",
    source: "bookings",
    suggest: [
      { kind: "action", title: "Release the room" },
      { kind: "action", title: "Message the booker" },
    ],
  },
  {
    id: "late-cancel",
    label: "Booking cancelled under 24 h",
    source: "bookings",
    suggest: [
      { kind: "check", title: "Is it the 3rd this month?" },
      { kind: "action", title: "Add a late fee" },
    ],
  },
  {
    id: "invoice-overdue",
    label: "Invoice 7 days overdue",
    source: "finance",
    suggest: [
      { kind: "action", title: "Send a reminder" },
      { kind: "wait", minutes: 4320, title: "Wait 3 days" },
      { kind: "check", otherwise: "Close the case", title: "Still unpaid?" },
      { kind: "action", title: "Tell the account owner" },
    ],
  },
  {
    id: "payment-failed",
    label: "Card payment failed",
    source: "finance",
    suggest: [
      { kind: "wait", minutes: 1440, title: "Wait a day" },
      { kind: "action", title: "Retry the card" },
    ],
  },
  {
    id: "visitor",
    label: "Visitor checked in",
    source: "front-desk",
    suggest: [
      { kind: "action", title: "Notify the host" },
      { kind: "action", title: "Print a guest pass" },
    ],
  },
  {
    id: "parcel",
    label: "Parcel received",
    source: "front-desk",
    suggest: [
      { kind: "action", title: "Message the member" },
      { kind: "wait", minutes: 2880, title: "Wait 2 days" },
      { kind: "check", otherwise: "Close it", title: "Still uncollected?" },
    ],
  },
  {
    id: "too-warm",
    label: "Room above 26 °C",
    source: "sensors",
    suggest: [
      { kind: "action", title: "Turn up the cooling" },
      { kind: "wait", minutes: 15, title: "Wait 15 minutes" },
      { kind: "check", otherwise: "Close it", title: "Still too warm?" },
      { kind: "action", title: "Open a ticket for facilities" },
    ],
  },
  {
    id: "crowded",
    label: "Floor over capacity",
    source: "sensors",
    suggest: [{ kind: "action", title: "Alert the community team" }],
  },
  {
    id: "contract-ending",
    label: "Contract ends in 60 days",
    source: "contracts",
    suggest: [
      { kind: "action", title: "Open a renewal deal" },
      { kind: "action", title: "Book a check-in" },
    ],
  },
  {
    id: "contract-signed",
    label: "Contract signed",
    source: "contracts",
    suggest: [
      { kind: "action", title: "Issue badges" },
      { kind: "action", title: "Send the welcome pack" },
    ],
  },
];

const ALL = "All locations";
const KINDS: { kind: WorkflowStepKind; label: string; icon: typeof PlayIcon }[] = [
  { icon: PlayIcon, kind: "action", label: "Action" },
  { icon: ClockIcon, kind: "wait", label: "Wait" },
  { icon: GitBranchIcon, kind: "check", label: "Check" },
];
const KIND_ICON = { action: PlayIcon, check: GitBranchIcon, wait: ClockIcon };
const WAITS = [
  { label: "5 min", value: "5" },
  { label: "15 min", value: "15" },
  { label: "1 h", value: "60" },
  { label: "1 day", value: "1440" },
  { label: "3 days", value: "4320" },
];
const NO_VALUES: WorkflowWizardProps["initialValues"] = {};
const MAX_STEPS = 12;

const PREVIEW_STEPS = 8;
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;
const newId = () => `s-${crypto.randomUUID().slice(0, 6)}`;
const waitLabel = (m = 15) => WAITS.find((w) => w.value === String(m))?.label ?? (m >= 1440 ? `${Math.round(m / 1440)} ${Math.round(m / 1440) === 1 ? "day" : "days"}` : m >= 60 ? `${Math.round(m / 60)} h` : `${m} min`);
const blankTitle = (kind: WorkflowStepKind, minutes?: number) => (kind === "wait" ? `Wait ${waitLabel(minutes)}` : "");

/** The steps as canvas nodes: the main line straight down, a check's No step one column over. */
export function layoutWorkflow(trigger: string, steps: WorkflowDraftStep[]): WorkflowWizardNode[] {
  const main = steps.map((s) => s.id);
  const nodes: WorkflowWizardNode[] = [{ col: 0, id: "trigger", kind: "trigger", row: 0, title: trigger, to: main[0] ? [{ node: main[0] }] : undefined }];
  steps.forEach((s, i) => {
    const next = main[i + 1];
    const no = s.kind === "check" && s.otherwise?.trim() ? `${s.id}-no` : undefined;
    const to = s.kind === "check" ? [...(next ? [{ label: "Yes", node: next }] : []), ...(no ? [{ label: "No", node: no }] : [])] : next ? [{ node: next }] : [];
    nodes.push({ col: 0, does: s.kind === "wait" ? `Waits ${waitLabel(s.minutes)}.` : undefined, id: s.id, kind: s.kind, row: i + 1, title: s.title.trim(), to: to.length ? to : undefined });
    if (no) nodes.push({ col: 1, id: no, kind: "action", row: i + 2, title: s.otherwise?.trim() ?? "" });
  });
  return nodes;
}

interface Draft {
  trigger: string | null;
  steps: WorkflowDraftStep[];
  location: string;
  owner: string;
  name: string;
  enabled: boolean;
}

/**
 * Sets up a workflow in four steps: what starts it (a door, a booking,
 * an invoice, the front desk, a sensor or a contract), what it does
 * (actions, waits and yes/no checks you add, drag into order and name,
 * with steps suggested for the trigger), where and whose it is, and its
 * name. The flow on the left grows as you go.
 */
export function WorkflowWizard({
  open,
  onOpenChange,
  onCreate,
  onDiscard,
  locations,
  owners,
  me,
  triggers = WORKFLOW_TRIGGERS,
  initialValues = NO_VALUES,
  className,
}: WorkflowWizardProps) {
  const reduce = useReducedMotion();
  const blank = (): Draft => ({
    enabled: initialValues?.enabled ?? true,
    location: initialValues?.location ?? ALL,
    name: initialValues?.name ?? "",
    owner: initialValues?.owner ?? me ?? owners[0] ?? "",
    steps: initialValues?.steps ?? [],
    trigger: initialValues?.trigger ?? null,
  });
  const [draft, setDraft] = React.useState<Draft>(blank);
  const [pristine, setPristine] = React.useState<Draft>(draft);
  const [step, setStep] = React.useState(0);
  const firstSource = triggers.find((t) => t.id === draft.trigger)?.source ?? triggers[0]?.source ?? "doors";
  const [source, setSource] = React.useState<WorkflowSource>(firstSource);
  const [focusId, setFocusId] = React.useState<string | null>(null);
  const source0 = JSON.stringify(initialValues);
  const [seen, setSeen] = React.useState(source0);
  if (source0 !== seen) {
    setSeen(source0);
    const next = blank();
    setDraft(next);
    setPristine(next);
    setStep(0);
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setSteps = (fn: (s: WorkflowDraftStep[]) => WorkflowDraftStep[]) => setDraft((d) => ({ ...d, steps: fn(d.steps) }));
  const reset = () => {
    const next = blank();
    setDraft(next);
    setPristine(next);
  };

  const trigger = triggers.find((t) => t.id === draft.trigger);
  const sources = (Object.keys(WORKFLOW_SOURCES) as WorkflowSource[]).filter((s) => triggers.some((t) => t.source === s));
  const SourceIcon = WORKFLOW_SOURCES[trigger?.source ?? source].icon;
  const suggestions = (trigger?.suggest ?? []).filter((s) => !draft.steps.some((x) => x.title.trim().toLowerCase() === s.title.toLowerCase()));
  const named = draft.steps.filter((s) => s.title.trim());
  const suggestedName = trigger ? `${trigger.label}${draft.location !== ALL ? `, ${draft.location}` : ""}` : "";
  const dirty = JSON.stringify(draft) !== JSON.stringify(pristine);

  const pickTrigger = (id: string) => {
    const was = trigger;
    const next = triggers.find((t) => t.id === id);
    setDraft((d) => ({
      ...d,
      // A name that only followed the trigger follows the new one.
      name: was && d.name.trim().startsWith(was.label) ? "" : d.name,
      // Steps nobody touched yet are the old trigger's suggestions: start the new one clean.
      steps: d.steps.length === 0 || d.steps.every((s) => was?.suggest?.some((x) => x.title === s.title)) ? [] : d.steps,
      trigger: id,
    }));
    if (next) setSource(next.source);
  };
  const add = (kind: WorkflowStepKind, from?: Omit<WorkflowDraftStep, "id">) => {
    if (draft.steps.length >= MAX_STEPS) return;
    const id = newId();
    const minutes = kind === "wait" ? (from?.minutes ?? 15) : undefined;
    setSteps((all) => [...all, { id, kind, minutes, otherwise: kind === "check" ? (from?.otherwise ?? "") : undefined, title: from?.title ?? blankTitle(kind, minutes) }]);
    if (!from) setFocusId(id);
  };
  const addAll = () => {
    for (const s of suggestions.slice(0, MAX_STEPS - draft.steps.length)) add(s.kind, s);
  };
  const patch = (id: string, change: Partial<WorkflowDraftStep>) => setSteps((all) => all.map((s) => (s.id === id ? { ...s, ...change } : s)));
  const remove = (id: string) => {
    const at = draft.steps.findIndex((s) => s.id === id);
    setSteps((all) => all.filter((s) => s.id !== id));
    setFocusId(draft.steps[at + 1]?.id ?? draft.steps[at - 1]?.id ?? null);
  };
  const shift = (id: string, by: -1 | 1) =>
    setSteps((all) => {
      const at = all.findIndex((s) => s.id === id);
      const to = at + by;
      if (at < 0 || to < 0 || to >= all.length) return all;
      const next = [...all];
      [next[at], next[to]] = [next[to] as WorkflowDraftStep, next[at] as WorkflowDraftStep];
      return next;
    });

  const workflow = (): NewWorkflow => {
    const steps = named.map((s) => ({ ...s, otherwise: s.kind === "check" ? s.otherwise?.trim() : undefined, title: s.title.trim() }));
    const label = trigger?.label ?? "";
    return {
      enabled: draft.enabled,
      id: `wf-${crypto.randomUUID().slice(0, 8)}`,
      location: draft.location,
      name: draft.name.trim() || suggestedName,
      nodes: layoutWorkflow(label, steps),
      owner: draft.owner,
      source: WORKFLOW_SOURCES[trigger?.source ?? source].label,
      steps,
      trigger: trigger?.id ?? "",
      triggerLabel: label,
    };
  };

  const fields: React.ReactNode[] = [
    // 1 · Trigger
    <React.Fragment key="trigger">
      <div className="scrollbar-none -mx-1 -my-1 overflow-x-auto overflow-y-hidden p-1">
        <FilterChips
          aria-label="Source"
          className="flex-nowrap"
          onValueChange={(v) => v && setSource(v)}
          options={sources.map((s) => {
            const Icon = WORKFLOW_SOURCES[s].icon;
            return {
              label: (
                <>
                  <Icon className="size-3.5" /> {WORKFLOW_SOURCES[s].label}
                </>
              ),
              value: s,
            };
          })}
          value={source}
        />
      </div>
      <RadioGroup aria-label="Trigger" className="flex flex-col gap-2" onValueChange={(v) => pickTrigger(String(v))} value={draft.trigger ?? ""}>
        {triggers
          .filter((t) => t.source === source)
          .map((t) => (
            <RadioCard className="px-3 py-2.5" key={t.id} value={t.id}>
              <RadioCardContent>
                <RadioCardTitle>{t.label}</RadioCardTitle>
              </RadioCardContent>
              {t.suggest && <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{plural(t.suggest.length, "step")}</span>}
            </RadioCard>
          ))}
      </RadioGroup>
    </React.Fragment>,

    // 2 · Steps
    <React.Fragment key="steps">
      {draft.steps.length > 0 && (
        <Reorder.Group axis="y" className="flex flex-col gap-1.5" onReorder={(order: WorkflowDraftStep[]) => set("steps", order)} values={draft.steps}>
          {draft.steps.map((s, i) => (
            <StepRow
              first={i === 0}
              focus={focusId === s.id}
              index={i}
              key={s.id}
              last={i === draft.steps.length - 1}
              onFocused={() => setFocusId(null)}
              onPatch={(change) => patch(s.id, change)}
              onRemove={() => remove(s.id)}
              onShift={(by) => shift(s.id, by)}
              reduce={!!reduce}
              step={s}
            />
          ))}
        </Reorder.Group>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        {KINDS.map((k) => (
          <Button disabled={draft.steps.length >= MAX_STEPS} key={k.kind} onClick={() => add(k.kind)} size="xs" variant="outline">
            <k.icon className="size-3" variant="stroke" /> {k.label}
          </Button>
        ))}
        {draft.steps.length > 0 && <span className="ms-auto text-muted-foreground text-xs tabular-nums">{draft.steps.length}/{MAX_STEPS}</span>}
      </div>
      {suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {suggestions.map((s) => {
            const Icon = KIND_ICON[s.kind];
            return (
              <button
                className="focus-ring flex h-6 cursor-pointer items-center gap-1 rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
                key={s.title}
                onClick={() => add(s.kind, s)}
                type="button"
              >
                <Icon className="size-3" variant="stroke" /> {s.title}
              </button>
            );
          })}
          {suggestions.length > 1 && (
            <Button onClick={addAll} size="xs" variant="ghost">
              <SparklesIcon className="size-3" /> Add all
            </Button>
          )}
        </div>
      )}
    </React.Fragment>,

    // 3 · Where and who
    <React.Fragment key="where">
      <div className="flex flex-col gap-1.5">
        <span className="font-medium text-sm">Location</span>
        <FilterChips
          aria-label="Location"
          className="flex-wrap"
          onValueChange={(v) => set("location", v ?? ALL)}
          options={[ALL, ...locations].map((l) => ({ label: l, value: l }))}
          value={draft.location}
        />
      </div>
      {owners.length > 0 && (
        <Field>
          <FieldLabel>Owner</FieldLabel>
          <Combobox onValueChange={(v) => typeof v === "string" && set("owner", v)} value={draft.owner || null}>
            <ComboboxInput placeholder="Choose someone" />
            <ComboboxContent>
              <ComboboxEmpty>No one matches.</ComboboxEmpty>
              <ComboboxList>
                {owners.map((o) => (
                  <ComboboxItem key={o} label={o} value={o}>
                    <GradientAvatar name={o} size="xs" />
                    <span className="truncate">{o}</span>
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </Field>
      )}
    </React.Fragment>,

    // 4 · Name
    <React.Fragment key="name">
      <Field>
        <FieldLabel>Name</FieldLabel>
        <Input data-step-focus="" maxLength={80} onChange={(e) => set("name", e.target.value)} placeholder={suggestedName || "When…"} value={draft.name} />
        {suggestedName && draft.name.trim() !== suggestedName && (
          <button
            className="focus-ring flex h-6 cursor-pointer items-center gap-1 self-start rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
            onClick={() => set("name", suggestedName)}
            type="button"
          >
            <SparklesIcon className="size-3" /> {suggestedName}
          </button>
        )}
      </Field>
      <Field className="flex-row items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
        <FieldLabel className="flex items-center gap-2">
          <PlayIcon className="size-4 text-muted-foreground" />
          Turn on now
        </FieldLabel>
        <Switch checked={draft.enabled} onCheckedChange={(on) => set("enabled", on)} />
      </Field>
    </React.Fragment>,
  ];

  const steps = [
    { id: "trigger", title: "When", valid: !!trigger },
    { id: "steps", title: "Then", valid: named.length > 0 && named.length === draft.steps.length },
    { id: "where", title: "Where", valid: !!draft.owner || owners.length === 0 },
    { id: "name", title: "Name", valid: (draft.name.trim() || suggestedName).length >= 3 },
  ];

  return (
    <StepDialog
      className={className}
      compactPreview={
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-background">
            <SourceIcon className="size-4 text-muted-foreground" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{draft.name.trim() || suggestedName || "New workflow"}</p>
            <p className="truncate text-muted-foreground text-xs tabular-nums">
              {plural(named.length, "step")} · {draft.location}
            </p>
          </div>
        </div>
      }
      dirty={dirty}
      onComplete={async () => {
        await onCreate(workflow());
        reset();
      }}
      onDiscard={() => {
        reset();
        onDiscard?.();
      }}
      onOpenChange={onOpenChange}
      onStepChange={(index) => setStep(index)}
      open={open}
      preview={
        <FlowPreview
          active={step}
          enabled={draft.enabled}
          icon={SourceIcon}
          location={draft.location}
          name={draft.name.trim() || suggestedName}
          owner={draft.owner}
          reduce={!!reduce}
          source={WORKFLOW_SOURCES[trigger?.source ?? source].label}
          steps={draft.steps}
          trigger={trigger?.label}
        />
      }
      steps={steps.map((s, i) => ({ ...s, content: fields[i] }))}
      title="New workflow"
    />
  );
}

/** One step in the list: drag it by the grip or move it with Alt ↑ ↓, name it, set its wait or its No branch. */
function StepRow({
  step: s,
  index,
  first,
  last,
  focus,
  reduce,
  onFocused,
  onPatch,
  onRemove,
  onShift,
}: {
  step: WorkflowDraftStep;
  index: number;
  first: boolean;
  last: boolean;
  focus: boolean;
  reduce: boolean;
  onFocused: () => void;
  onPatch: (change: Partial<WorkflowDraftStep>) => void;
  onRemove: () => void;
  onShift: (by: -1 | 1) => void;
}) {
  const controls = useDragControls();
  const Icon = KIND_ICON[s.kind];
  const title = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (!focus) return;
    title.current?.focus();
    onFocused();
  }, [focus, onFocused]);
  const keys = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      onShift(e.key === "ArrowUp" ? -1 : 1);
      // The row moves in the DOM; keep the caret in it.
      const el = e.currentTarget;
      requestAnimationFrame(() => el.focus());
    } else if (e.key === "Backspace" && !e.currentTarget.value && e.currentTarget === title.current) {
      e.preventDefault();
      onRemove();
    }
  };
  return (
    <Reorder.Item
      className="group flex flex-col gap-1.5 rounded-lg border bg-background p-1.5"
      dragControls={controls}
      dragListener={false}
      initial={reduce ? false : { opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      layout={reduce ? undefined : "position"}
      transition={{ duration: duration.base, ease: ease.out }}
      value={s}
    >
      <div className="flex items-center gap-1.5">
        <button
          aria-label={`Drag step ${index + 1}`}
          className="flex h-7 w-4 shrink-0 cursor-grab touch-none items-center justify-center rounded text-muted-foreground/50 hover:text-muted-foreground active:cursor-grabbing"
          onPointerDown={(e) => controls.start(e)}
          tabIndex={-1}
          type="button"
        >
          <GripVerticalIcon className="size-3.5" variant="stroke" />
        </button>
        <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" title={KINDS.find((k) => k.kind === s.kind)?.label}>
          <Icon className="size-3" variant="stroke" />
        </span>
        <Input
          aria-label={`Step ${index + 1}`}
          className="min-w-0 flex-1"
          maxLength={60}
          onChange={(e) => onPatch({ title: e.target.value })}
          onKeyDown={keys}
          placeholder={s.kind === "check" ? "Is it…?" : "Do what"}
          ref={title}
          size="sm"
          value={s.title}
        />
        <div className="flex shrink-0 items-center opacity-60 transition-opacity duration-(--duration-fast) group-focus-within:opacity-100 group-hover:opacity-100">
          <Button aria-keyshortcuts="Alt+ArrowUp" aria-label="Move up" disabled={first} onClick={() => onShift(-1)} size="icon-xs" variant="ghost">
            <ArrowUpIcon className="size-3" variant="stroke" />
          </Button>
          <Button aria-keyshortcuts="Alt+ArrowDown" aria-label="Move down" disabled={last} onClick={() => onShift(1)} size="icon-xs" variant="ghost">
            <ArrowDownIcon className="size-3" variant="stroke" />
          </Button>
          <Button aria-label="Remove step" onClick={onRemove} size="icon-xs" variant="ghost">
            <XIcon className="size-3" variant="stroke" />
          </Button>
        </div>
      </div>
      {s.kind === "wait" && (
        <div className="scrollbar-none overflow-x-auto overflow-y-hidden pl-12">
          <FilterChips
            aria-label="Wait for"
            className="flex-nowrap"
            onValueChange={(v) => {
              if (!v) return;
              const minutes = Number(v);
              // A name that only said how long follows the new length.
              onPatch({ minutes, ...(s.title.startsWith("Wait ") || !s.title.trim() ? { title: blankTitle("wait", minutes) } : {}) });
            }}
            options={WAITS}
            value={String(s.minutes ?? 15)}
          />
        </div>
      )}
      {s.kind === "check" && (
        <div className="flex items-center gap-2 pl-12">
          <span className="w-6 shrink-0 text-muted-foreground text-xs">No</span>
          <Input aria-label={`Step ${index + 1}, if no`} className="min-w-0 flex-1" maxLength={60} onChange={(e) => onPatch({ otherwise: e.target.value })} onKeyDown={keys} placeholder="Stop" size="sm" value={s.otherwise ?? ""} />
        </div>
      )}
    </Reorder.Item>
  );
}

/** The workflow as it will run, top to bottom. Each part lights up while its step is open. */
function FlowPreview({
  active,
  name,
  trigger,
  source,
  icon: Icon,
  steps,
  location,
  owner,
  enabled,
  reduce,
}: {
  active: number;
  name: string;
  trigger?: string;
  source: string;
  icon: typeof KeyRoundIcon;
  steps: WorkflowDraftStep[];
  location: string;
  owner: string;
  enabled: boolean;
  reduce: boolean;
}) {
  const enter = { animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -4 }, initial: reduce ? false : { opacity: 0, y: 6 }, transition: { duration: duration.base, ease: ease.out } } as const;
  return (
    <div className="flex w-full max-w-72 flex-col gap-1 rounded-2xl border bg-card p-1.5 shadow-lg">
      <Part active={active === 3 || active === 2}>
        <div className="flex items-center gap-2">
          <WorkflowIcon className={cn("size-4 shrink-0", enabled ? "text-primary" : "text-muted-foreground")} />
          <p className={cn("min-w-0 flex-1 truncate font-semibold text-sm tracking-tight", !name && "text-muted-foreground")}>{name || "New workflow"}</p>
          <span className={cn("size-1.5 shrink-0 rounded-full transition-colors duration-(--duration-base)", enabled ? "bg-success" : "bg-muted-foreground/40")} />
        </div>
        <p className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
          <MapPinIcon className="size-3.5 shrink-0" />
          <span className="truncate">{location}</span>
          {owner && (
            <>
              <GradientAvatar className="ms-auto shrink-0" name={owner} size="xs" />
              <span className="max-w-24 truncate">{owner.split(" ")[0]}</span>
            </>
          )}
        </p>
      </Part>
      <Part active={active === 0}>
        <div className="flex items-center gap-2">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Icon className="size-3.5" />
          </span>
          <div className="min-w-0">
            <p className="text-2xs text-muted-foreground">{source}</p>
            <p className={cn("truncate text-xs", !trigger && "text-muted-foreground")}>{trigger ?? "Pick a trigger"}</p>
          </div>
        </div>
      </Part>
      <Part active={active === 1}>
        <ol className="flex flex-col">
          <AnimatePresence initial={false}>
            {steps.slice(0, PREVIEW_STEPS).map((s, i) => {
              const StepIcon = KIND_ICON[s.kind];
              return (
                <motion.li className="relative flex flex-col pl-3" key={s.id} layout={reduce ? undefined : "position"} {...enter}>
                  <span aria-hidden className={cn("absolute top-0 left-[1.3rem] w-px bg-border", i === Math.min(steps.length, PREVIEW_STEPS) - 1 && s.kind !== "check" ? "h-2" : "bottom-0")} />
                  <span className="relative flex items-center gap-2 py-1">
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-md border bg-background text-muted-foreground">
                      <StepIcon className="size-3" variant="stroke" />
                    </span>
                    <span className={cn("min-w-0 truncate text-xs", !s.title.trim() && "text-muted-foreground")}>{s.title.trim() || "Untitled"}</span>
                  </span>
                  {s.kind === "check" && (
                    <span className="relative flex items-center gap-1.5 pb-1 pl-7 text-2xs text-muted-foreground">
                      <span className="rounded bg-muted px-1">No</span>
                      <span className="truncate">{s.otherwise?.trim() || "Stop"}</span>
                    </span>
                  )}
                </motion.li>
              );
            })}
          </AnimatePresence>
          {steps.length > PREVIEW_STEPS && <li className="py-1 pl-10 text-2xs text-muted-foreground tabular-nums">+{steps.length - PREVIEW_STEPS}</li>}
          {steps.length === 0 && (
            <li className="flex items-center gap-2 py-1 pl-3 text-muted-foreground text-xs">
              <span className="flex size-5 items-center justify-center rounded-md border border-dashed">
                <PlusIcon className="size-3" variant="stroke" />
              </span>
              Steps
            </li>
          )}
        </ol>
      </Part>
    </div>
  );
}

function Part({ active, children }: { active: boolean; children: React.ReactNode }) {
  return <div className={cn("flex flex-col gap-1.5 rounded-xl px-3 py-2.5 transition-colors duration-(--duration-base)", active ? "bg-primary/6" : "bg-transparent")}>{children}</div>;
}
