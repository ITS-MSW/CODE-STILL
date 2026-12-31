"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type NewWorkflow, WorkflowWizard, type WorkflowTriggerOption } from "@/components/blocks/workflow-wizard";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Empty, EmptyContent, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/base/empty";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClockIcon,
  CopyIcon,
  EllipsisIcon,
  FingerprintIcon,
  GitBranchIcon,
  MinusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RotateCwIcon,
  Trash2Icon,
  WorkflowIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusDot } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type FlowKind = "trigger" | "check" | "action" | "wait";

export interface FlowNode {
  id: string;
  kind: FlowKind;
  title: string;
  /** What the step does, in a sentence. */
  does?: string;
  /** Where it starts on the canvas: column and row, from 0. */
  col: number;
  row: number;
  /** Exact spot in canvas pixels once someone moved it; wins over col and row. */
  x?: number;
  y?: number;
  /** Next steps. A check has two, labelled. */
  to?: { node: string; label?: string }[];
}

export type FlowStep = { node: string; note: string; at?: string };

export interface FlowRun {
  id: string;
  /** What set it off. */
  label: string;
  at: string;
  outcome: "done" | "failed" | "waiting";
  /** The steps it went through, in order, with what each one did. */
  path: FlowStep[];
  error?: string;
  /** What a retry from the failed step does. */
  retry?: FlowStep[];
  test?: boolean;
}

export type FlowRunFilter = FlowRun["outcome"] | "all";

/** One workflow with its steps and recent runs, for the list and for what onCreate, onChange and onRestore report. */
export interface Workflow {
  id: string;
  name: string;
  nodes: FlowNode[];
  runs: FlowRun[];
  enabled?: boolean;
  /** The system its trigger comes from: "Doors", "Finance"... */
  source?: string;
  /** What starts it, as a line. */
  trigger?: string;
  location?: string;
  owner?: string;
}

/** What the New workflow dialog offers. Without it, locations and owners come from `workflows`. */
export interface WorkflowCreateOptions {
  locations: string[];
  owners: string[];
  /** Owner picked at first. */
  me?: string;
  triggers?: WorkflowTriggerOption[];
}

export interface WorkflowReplayProps {
  /** The workflow shown when `workflows` isn't given. */
  name?: string;
  nodes?: FlowNode[];
  runs?: FlowRun[];
  /** Its id, as onDelete and onChange report it. */
  id?: string;
  /** Several workflows: a list beside the canvas to switch between them, delete one with Delete. Read once, then kept by the screen. */
  workflows?: Workflow[];
  /** Workflow open on first render, from `workflows`. */
  initialWorkflowId?: string;
  /** Fires when another workflow is opened from the list. */
  onSelectWorkflow?: (id: string) => void;
  /** Fires when a workflow is made in the New workflow dialog (N), or duplicated. With it or `createOptions`, the header shows New workflow. */
  onCreate?: (workflow: Workflow) => void;
  /** What the New workflow dialog offers. */
  createOptions?: WorkflowCreateOptions;
  /** Fires when a workflow is deleted from its menu or with Delete in the list. With it or `workflows`, the menu shows Delete. */
  onDelete?: (id: string) => void;
  /** Fires when a deletion is undone, with the workflow as it was. */
  onRestore?: (workflow: Workflow) => void;
  /** The New workflow dialog, controlled: true opens it, false closes it. Leave it out and N and New workflow open it as before. */
  creating?: boolean;
  /** The New workflow dialog opened or closed, from N, New workflow, Escape, Cancel or a workflow made. */
  onCreatingChange?: (open: boolean) => void;
  /** Run replayed on first render. */
  initialRunId?: string;
  /** Run filter on first render. */
  initialFilter?: FlowRunFilter;
  /** Whether the workflow is on. Read once, then kept by the screen. */
  enabled?: boolean;
  /** Fires when the workflow is switched on or off. When set, the header shows the switch. */
  onEnabledChange?: (enabled: boolean) => void;
  /** Fires when another run is picked for replay. */
  onSelectRun?: (runId: string) => void;
  /** Fires when the run filter changes. */
  onFilterChange?: (filter: FlowRunFilter) => void;
  /** Fires when a step's new name is committed (blur or Enter). */
  onRename?: (nodeId: string, title: string) => void;
  /** Fires when a step is dropped somewhere new, by drag or arrow keys, in canvas pixels. */
  onMove?: (nodeId: string, at: { x: number; y: number }) => void;
  /** Fires when a failed run is retried, with the run as it now stands. */
  onRetry?: (run: FlowRun) => void;
  /** Fires when a test run is made, with the new run (it is added first in the list). */
  onTestRun?: (run: FlowRun) => void;
  /** Fires when a step is added to or removed from the canvas (or a removal is undone), with the workflow as it now stands, names and spots included. */
  onChange?: (workflow: Workflow) => void;
  className?: string;
}

const NO_NODES: FlowNode[] = [];
const NO_RUNS: FlowRun[] = [];
const NO_OPTIONS: WorkflowCreateOptions = { locations: [], owners: [] };

type ReplayProps = Omit<WorkflowReplayProps, "workflows" | "initialWorkflowId" | "onSelectWorkflow" | "onCreate" | "createOptions" | "onDelete" | "onRestore" | "creating" | "onCreatingChange" | "className" | "nodes" | "runs" | "name"> & {
  workflow: Workflow;
  /** Header controls the list owns: the menu and New workflow. */
  actions?: React.ReactNode;
  /** The header shows the view's primary action, so the panel's buttons step back. */
  hasPrimary: boolean;
  /** The workflow as it now stands, so switching away and back keeps changes. */
  onSnapshot: (workflow: Workflow) => void;
  /** The list's undo toast. */
  say: (text: string, undo?: () => void) => void;
};

type StepKind = Exclude<FlowKind, "trigger">;
const NEW_TITLE: Record<StepKind, string> = { action: "New action", check: "New check?", wait: "Wait 15 minutes" };
const ADDABLE: StepKind[] = ["action", "wait", "check"];

const W = 216;
const H = 60;
const COL = 248;
const ROW = 104;
const PAD = 24;
const STEP_MS = 650;
const ZOOMS = [0.75, 1, 1.25];
const ICON = { action: PlayIcon, check: GitBranchIcon, trigger: FingerprintIcon, wait: ClockIcon };
const KIND = { action: "Action", check: "Check", trigger: "Trigger", wait: "Wait" };
const OUTCOME = { done: { label: "Done", tone: "green" }, failed: { label: "Failed", tone: "red" }, waiting: { label: "Waiting", tone: "amber" } } as const;
const snap = (v: number) => Math.round(v / 8) * 8;

/**
 * A workflow you understand by watching it run. Pick a recent run and it
 * replays on the canvas: each step lights up with what it did, the branch
 * it took glows and the other fades. Step through it (← →, Space), show
 * how often each path is taken, drag steps around, rename them, retry a
 * failed run from where it broke, or try your own answers in a test run.
 * With several workflows a list sits beside it; make one with N, delete
 * the open one from its menu or with Delete in the list, with undo.
 */
export function WorkflowReplay({
  name = "Workflow",
  nodes = NO_NODES,
  runs = NO_RUNS,
  id = "workflow",
  workflows: listProp,
  initialWorkflowId,
  onSelectWorkflow,
  onCreate,
  createOptions,
  onDelete,
  onRestore,
  creating: creatingProp,
  onCreatingChange,
  enabled,
  onEnabledChange,
  className,
  ...rest
}: WorkflowReplayProps) {
  const reduce = useReducedMotion();
  const listed = listProp !== undefined;
  const [list, setList] = React.useState<Workflow[]>(() => listProp ?? [{ enabled, id, name, nodes, runs }]);
  const [openId, setOpenId] = React.useState(() => (listProp?.some((w) => w.id === initialWorkflowId) ? initialWorkflowId : list[0]?.id) ?? null);
  /* The New workflow dialog: the host's when it passes creating, the screen's own otherwise. */
  const [ownCreating, setOwnCreating] = React.useState(false);
  const creating = creatingProp ?? ownCreating;
  const setCreating = (next: boolean) => {
    if (next === creating) return;
    if (creatingProp === undefined) setOwnCreating(next);
    onCreatingChange?.(next);
  };
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const railRef = React.useRef<HTMLDivElement>(null);
  // The open workflow as its canvas last reported it, so its changes survive a switch.
  const latest = React.useRef(new Map<string, Workflow>());
  const onSnapshot = React.useCallback((w: Workflow) => {
    latest.current.set(w.id, w);
  }, []);
  const current = list.find((w) => w.id === openId);
  const canCreate = !!onCreate || !!createOptions;
  const canDelete = !!onDelete || listed;
  const fresh = (w: Workflow) => latest.current.get(w.id) ?? w;

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  // A host closing the dialog hands the keys back to the screen, unless the focus already went elsewhere.
  const wasCreating = React.useRef(creating);
  React.useEffect(() => {
    const at = document.activeElement;
    if (wasCreating.current && !creating && (!at || at === document.body)) requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
    wasCreating.current = creating;
  }, [creating]);

  const options = React.useMemo<WorkflowCreateOptions>(() => {
    if (createOptions) return createOptions;
    const uniq = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => !!v && v !== "All locations"))];
    return list.length ? { locations: uniq(list.map((w) => w.location)), owners: uniq(list.map((w) => w.owner)) } : NO_OPTIONS;
  }, [createOptions, list]);

  const open = (next: string) => {
    if (next === openId) return;
    // Keep what the open canvas changed before it unmounts.
    setList((all) => all.map(fresh));
    setOpenId(next);
    onSelectWorkflow?.(next);
  };
  const create = (made: NewWorkflow) => {
    const w: Workflow = { enabled: made.enabled, id: made.id, location: made.location, name: made.name, nodes: made.nodes, owner: made.owner, runs: [], source: made.source, trigger: made.triggerLabel };
    setList((all) => [w, ...all.map(fresh)]);
    setOpenId(w.id);
    onCreate?.(w);
    say(`Created ${w.name}`);
  };
  const duplicate = (w: Workflow) => {
    const copy: Workflow = { ...fresh(w), enabled: false, id: `wf-${crypto.randomUUID().slice(0, 8)}`, name: `${w.name} copy`, runs: [] };
    setList((all) => {
      const at = all.findIndex((x) => x.id === w.id);
      const next = all.map(fresh);
      next.splice(at + 1, 0, copy);
      return next;
    });
    setOpenId(copy.id);
    onCreate?.(copy);
    say(`Duplicated as ${copy.name}, off`);
  };
  const remove = (w: Workflow) => {
    const gone = fresh(w);
    const at = list.findIndex((x) => x.id === w.id);
    const rest2 = list.filter((x) => x.id !== w.id).map(fresh);
    const next = rest2[Math.min(at, rest2.length - 1)];
    setList(rest2);
    if (openId === w.id) setOpenId(next?.id ?? null);
    latest.current.delete(w.id);
    onDelete?.(w.id);
    say(`Deleted ${w.name}`, () => {
      setList((all) => {
        const back = all.map(fresh);
        back.splice(Math.min(at, back.length), 0, gone);
        return back;
      });
      setOpenId(gone.id);
      onRestore?.(gone);
    });
    refocus();
  };
  const setEnabled = (on: boolean) => {
    setList((all) => all.map((w) => (w.id === openId ? { ...w, enabled: on } : w)));
    onEnabledChange?.(on);
  };

  const newButton = canCreate && (
    <Tooltip>
      <TooltipTrigger render={<Button aria-keyshortcuts="N" onClick={() => setCreating(true)} size="sm" />}>
        <PlusIcon className="size-3.5" variant="stroke" /> <span className="max-sm:sr-only">New workflow</span>
      </TooltipTrigger>
      <TooltipContent>
        New workflow <TooltipShortcut>N</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
  const menu = current && (canCreate || canDelete) && (
    <Menu>
      <MenuTrigger render={<Button aria-label={`${current.name} options`} size="icon-sm" variant="ghost" />}>
        <EllipsisIcon className="size-4" />
      </MenuTrigger>
      <MenuContent align="end">
        {canCreate && (
          <MenuItem onSelect={() => duplicate(current)}>
            <CopyIcon className="size-3.5" /> Duplicate
          </MenuItem>
        )}
        {canCreate && canDelete && <MenuSeparator />}
        {canDelete && (
          <MenuItem destructive onSelect={() => remove(current)}>
            <Trash2Icon className="size-3.5" /> Delete
          </MenuItem>
        )}
      </MenuContent>
    </Menu>
  );

  // Phones have no room for the list: the workflows sit in a menu in the header.
  const switcher = listed && list.length > 1 && current && (
    <Menu>
      <MenuTrigger render={<Button aria-label="Switch workflow" className="md:hidden" size="icon-sm" variant="ghost" />}>
        <WorkflowIcon className="size-4" />
      </MenuTrigger>
      <MenuContent align="end">
        {list.map((w) => (
          <MenuItem key={w.id} onSelect={() => open(w.id)}>
            <StatusDot tone={w.enabled === false ? "gray" : "green"} />
            <span className="max-w-56 truncate">{w.name}</span>
            {w.id === openId && <CheckIcon className="ms-auto size-3.5" variant="stroke" />}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );

  /** ↑ ↓ (or J K) walk the list and open what they land on; Delete deletes it. */
  const railKeys = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const at = list.findIndex((w) => w.id === openId);
    const down = event.key === "ArrowDown" || event.key === "j";
    const up = event.key === "ArrowUp" || event.key === "k";
    if (down || up) {
      event.preventDefault();
      const target = list[Math.max(0, Math.min(list.length - 1, at + (down ? 1 : -1)))];
      if (!target) return;
      open(target.id);
      requestAnimationFrame(() => railRef.current?.querySelector<HTMLElement>(`[data-workflow="${target.id}"]`)?.focus());
    } else if ((event.key === "Delete" || event.key === "Backspace") && canDelete && current) {
      event.preventDefault();
      remove(current);
    }
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- N makes a workflow; the header button does too
    <div
      className={cn("relative flex min-h-[40rem] overflow-hidden rounded-2xl border bg-background outline-none", className)}
      onKeyDown={(event) => {
        const el = event.target as HTMLElement;
        if (!event.currentTarget.contains(el) || event.metaKey || event.ctrlKey || event.altKey || el.closest("input, textarea, [contenteditable=true]")) return;
        if (event.key.toLowerCase() === "n" && canCreate && !event.shiftKey) {
          event.preventDefault();
          setCreating(true);
        }
      }}
      ref={root}
      tabIndex={-1}
    >
      {listed && (
        // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- list keys; every row is a button
        <div className="flex w-60 shrink-0 flex-col border-r bg-sidebar max-md:hidden" onKeyDown={railKeys} ref={railRef}>
          <p className="flex items-center gap-2 px-4 pt-4 pb-2 font-medium text-sm">
            Workflows <span className="text-muted-foreground tabular-nums">{list.length}</span>
          </p>
          <ul aria-label="Workflows" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 pb-3">
            <AnimatePresence initial={false}>
              {list.map((w) => {
                const failed = w.runs.filter((r) => r.outcome === "failed" && !r.test).length;
                return (
                  <motion.li
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0, transition: { duration: duration.fast } }}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    key={w.id}
                    transition={{ duration: duration.base, ease: ease.out }}
                  >
                    <button
                      aria-current={w.id === openId ? "true" : undefined}
                      className={cn(
                        "focus-ring flex w-full flex-col gap-0.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-(--duration-fast)",
                        w.id === openId ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/60",
                      )}
                      data-workflow={w.id}
                      onClick={() => open(w.id)}
                      title={w.name}
                      type="button"
                    >
                      <span className="flex items-center gap-2 text-sm">
                        <StatusDot tone={w.enabled === false ? "gray" : "green"} />
                        <span className="truncate">{w.name}</span>
                      </span>
                      <span className="flex items-center gap-1.5 pl-3.5 text-muted-foreground text-xs tabular-nums">
                        <span className="truncate">{w.source ?? `${w.nodes.length} ${w.nodes.length === 1 ? "step" : "steps"}`}</span>
                        <span className="ms-auto shrink-0">{w.runs.filter((r) => !r.test).length}</span>
                        {failed > 0 && <span className="shrink-0 text-destructive">· {failed}</span>}
                      </span>
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </div>
      )}

      {current ? (
        <Replay
          {...rest}
          actions={
            (menu || newButton || switcher) && (
              <div className="flex items-center gap-1.5">
                {switcher}
                {menu}
                {newButton}
              </div>
            )
          }
          hasPrimary={canCreate}
          key={current.id}
          say={say}
          onEnabledChange={onEnabledChange || listed ? setEnabled : undefined}
          onSnapshot={onSnapshot}
          workflow={current}
        />
      ) : (
        <Empty className="flex-1">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <WorkflowIcon />
            </EmptyMedia>
            <EmptyTitle>{listed ? "No workflows" : "Workflow deleted"}</EmptyTitle>
          </EmptyHeader>
          {canCreate && (
            <EmptyContent>
              <Button onClick={() => setCreating(true)} size="sm">
                <PlusIcon className="size-3.5" variant="stroke" /> New workflow <Kbd>N</Kbd>
              </Button>
            </EmptyContent>
          )}
        </Empty>
      )}

      {canCreate && (
        <WorkflowWizard
          locations={options.locations}
          me={options.me}
          onCreate={create}
          onOpenChange={(next) => {
            setCreating(next);
            if (!next) refocus();
          }}
          open={creating}
          owners={options.owners}
          triggers={options.triggers}
        />
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 max-sm:bottom-16 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="focus-ring shrink-0 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring shrink-0 rounded text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** One workflow on the canvas: replay, step through, traffic, drag, rename, retry and test. */
function Replay({
  workflow,
  actions,
  hasPrimary,
  onSnapshot,
  say,
  initialRunId,
  initialFilter = "all",
  enabled: initialEnabled = workflow.enabled ?? true,
  onEnabledChange,
  onSelectRun,
  onFilterChange,
  onRename,
  onMove,
  onRetry,
  onTestRun,
  onChange,
}: ReplayProps) {
  const { name, nodes: initialNodes, runs: initial } = workflow;
  const [nodes, setNodes] = React.useState(initialNodes);
  const reduce = useReducedMotion();
  const [runs, setRuns] = React.useState(initial);
  const [runId, setRunId] = React.useState(initialRunId ?? initial[0]?.id);
  const [enabled, setEnabled] = React.useState(initialEnabled);
  const [step, setStep] = React.useState(0);
  const [playing, setPlaying] = React.useState(true);
  const [zoom, setZoom] = React.useState(1);
  const [traffic, setTraffic] = React.useState(false);
  const [pos, setPos] = React.useState(() => Object.fromEntries(initialNodes.map((n) => [n.id, { x: n.x ?? n.col * COL, y: n.y ?? n.row * ROW }])) as Record<string, { x: number; y: number }>);
  const [titles, setTitles] = React.useState<Record<string, string>>({});
  const [picked, setPicked] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState("runs");
  const [filter, setFilterState] = React.useState<FlowRunFilter>(initialFilter);
  const [answers, setAnswers] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(initialNodes.filter((n) => n.kind === "check").map((n) => [n.id, n.to?.[0]?.label ?? ""])),
  );
  const drag = React.useRef<{ id: string; x: number; y: number; ox: number; oy: number; moved: boolean; at?: { x: number; y: number } } | null>(null);
  const pan = React.useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const canvas = React.useRef<HTMLDivElement>(null);
  // The last name each step was saved under, so a blur without a change stays quiet.
  const named = React.useRef<Record<string, string>>({});
  const self = React.useRef<HTMLDivElement>(null);
  const nameField = React.useRef<HTMLInputElement>(null);
  const focusName = React.useRef(false);

  const asWorkflow = (list = nodes, at = pos): Workflow => ({ ...workflow, enabled, nodes: list.map((n) => ({ ...n, title: titles[n.id] ?? n.title, ...at[n.id] })), runs });
  // Hand the list the workflow as it now stands; it reads it when another one opens.
  React.useEffect(() => {
    onSnapshot({ ...workflow, enabled, nodes: nodes.map((n) => ({ ...n, title: titles[n.id] ?? n.title, ...pos[n.id] })), runs });
  }, [onSnapshot, workflow, enabled, nodes, titles, pos, runs]);
  // A step just added opens with its name ready to type over.
  React.useEffect(() => {
    if (!focusName.current || tab !== "step" || !picked) return;
    focusName.current = false;
    requestAnimationFrame(() => {
      nameField.current?.focus();
      nameField.current?.select();
    });
  }, [picked, tab]);

  const current = runs.find((r) => r.id === runId) ?? runs[0];
  const path = current?.path ?? [];
  const shown = Math.min(step, path.length);
  const finished = shown >= path.length;

  React.useEffect(() => {
    if (!playing) return;
    const t = setTimeout(
      () => {
        setStep((s) => Math.min(path.length, s + 1));
        if (step + 1 >= path.length) setPlaying(false);
      },
      reduce ? 0 : step === 0 ? 150 : STEP_MS,
    );
    return () => clearTimeout(t);
  }, [playing, step, path.length, reduce]);

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const titleOf = (id: string) => titles[id] ?? byId.get(id)?.title ?? "Removed step";
  const visited = path.slice(0, shown).map((p) => p.node);
  const noteOf = new Map(path.slice(0, shown).map((p) => [p.node, p.note]));
  const walked = new Set(visited.slice(1).map((n, i) => `${visited[i]}>${n}`));
  const last = visited.at(-1);
  const width = Math.max(0, ...Object.values(pos).map((p) => p.x)) + W + PAD * 2;
  const height = Math.max(0, ...Object.values(pos).map((p) => p.y)) + H + PAD * 2;
  // How often each step and each branch is taken across the recent runs.
  const real = runs.filter((r) => !r.test);
  const hits = (id: string) => real.filter((r) => r.path.some((p) => p.node === id)).length;
  const edgeHits = (a: string, b: string) => real.filter((r) => r.path.some((p, i) => p.node === a && r.path[i + 1]?.node === b)).length;
  const shownRuns = runs.filter((r) => filter === "all" || r.outcome === filter);
  const node = picked ? byId.get(picked) : undefined;

  const setFilter = (f: FlowRunFilter) => {
    if (f === filter) return;
    setFilterState(f);
    onFilterChange?.(f);
  };
  const rename = (id: string) => {
    const typed = titles[id];
    if (typed === undefined) return;
    const had = named.current[id] ?? byId.get(id)?.title ?? id;
    const t = typed.trim();
    // An empty name goes back to the one it had.
    if (t !== typed || !t) setTitles((all) => ({ ...all, [id]: t || had }));
    if (!t || t === had) return;
    named.current[id] = t;
    onRename?.(id, t);
  };

  const open = (id: string) => {
    if (id !== current?.id) onSelectRun?.(id);
    setRunId(id);
    setStep(0);
    setPlaying(true);
  };
  const go = (to: number) => {
    setPlaying(false);
    setStep(Math.max(0, Math.min(path.length, to)));
  };
  const toggle = () => {
    if (finished) {
      setStep(0);
      setPlaying(true);
    } else setPlaying((p) => !p);
  };
  const retry = (r: FlowRun) => {
    if (!r.retry) return;
    const fixed: FlowRun = { ...r, error: undefined, outcome: "done", path: [...r.path.slice(0, -1), ...r.retry], retry: undefined };
    setRuns((all) => all.map((x) => (x.id === r.id ? fixed : x)));
    onRetry?.(fixed);
    setStep(r.path.length - 1);
    setPlaying(true);
  };
  const test = () => {
    const steps: FlowStep[] = [];
    let at: FlowNode | undefined = nodes.find((n) => n.kind === "trigger");
    while (at && steps.length < nodes.length) {
      const choice = at.kind === "check" ? at.to?.find((t) => t.label === answers[at?.id ?? ""]) : at.to?.[0];
      steps.push({ at: "Test", node: at.id, note: at.kind === "check" ? `Answered ${choice?.label ?? "?"}` : at.kind === "trigger" ? "Started by you" : "Would run" });
      at = choice ? byId.get(choice.node) : undefined;
    }
    const fresh: FlowRun = { at: "Now", id: `test-${Date.now()}`, label: `Test run ${runs.filter((r) => r.test).length + 1}`, outcome: "done", path: steps, test: true };
    setRuns((all) => [fresh, ...all]);
    onTestRun?.(fresh);
    setTab("runs");
    setFilter("all");
    open(fresh.id);
  };
  const zoomBy = (dir: 1 | -1) => setZoom((z) => ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + dir))] ?? z);
  const refocus = () => requestAnimationFrame(() => self.current?.focus({ preventScroll: true }));

  /** Where a step added with nothing picked goes: after the last step of the main line. */
  const lineEnd = () => {
    let at = nodes.find((n) => n.kind === "trigger") ?? nodes[0];
    for (let i = 0; at?.to?.[0] && i < nodes.length; i++) at = byId.get(at.to[0].node) ?? at;
    return at;
  };
  /** Adds a step after another, on one of a check's branches when given; what came after moves down a row. */
  const addStep = (kind: StepKind, afterId?: string, branch?: string) => {
    const from = (afterId ?? picked ? byId.get(afterId ?? picked ?? "") : undefined) ?? lineEnd();
    const origin = from && pos[from.id];
    if (!from || !origin) return;
    const id = `n-${crypto.randomUUID().slice(0, 6)}`;
    const edge = branch === undefined ? from.to?.[0] : from.to?.find((t) => t.label === branch);
    const target = edge?.node;
    const made: FlowNode = { col: 0, id, kind, row: 0, title: NEW_TITLE[kind], to: target ? [{ label: kind === "check" ? "Yes" : undefined, node: target }] : undefined };
    const list = [
      ...nodes.map((n) =>
        n.id !== from.id ? n : { ...n, to: edge ? (n.to ?? []).map((t) => (t === edge ? { ...t, node: id } : t)) : [...(n.to ?? []), { label: branch ?? (n.kind === "check" ? (n.to?.length ? "No" : "Yes") : undefined), node: id }] },
      ),
      made,
    ];
    // A check's second branch steps out a column; anything else lands where the next step was.
    const spot = { x: target ? (pos[target]?.x ?? origin.x) : from.kind === "check" && from.to?.length ? origin.x + COL : origin.x, y: origin.y + ROW };
    const below = new Set<string>();
    const queue = target ? [target] : [];
    while (queue.length) {
      const next = queue.pop() as string;
      if (below.has(next)) continue;
      below.add(next);
      for (const t of list.find((n) => n.id === next)?.to ?? []) queue.push(t.node);
    }
    const at = { ...Object.fromEntries(Object.entries(pos).map(([k, p]) => [k, below.has(k) && p.y >= spot.y ? { ...p, y: p.y + ROW } : p])), [id]: spot };
    setNodes(list);
    setPos(at);
    if (kind === "check") setAnswers((a) => ({ ...a, [id]: "Yes" }));
    focusName.current = true;
    setPicked(id);
    setTab("step");
    onChange?.(asWorkflow(list, at));
  };
  /** Removes a step: what led to it goes on to what came after it, and steps nothing leads to any more go with it. */
  const removeStep = (id: string) => {
    const gone = byId.get(id);
    if (!gone || gone.kind === "trigger") return;
    const after = gone.to?.[0]?.node;
    const relinked = nodes
      .filter((n) => n.id !== id)
      .map((n) => (n.to?.some((t) => t.node === id) ? { ...n, to: n.to.flatMap((t) => (t.node !== id ? [t] : after && !n.to?.some((o) => o.node === after) ? [{ ...t, node: after }] : [])) } : n));
    const reached = new Set<string>();
    const queue = relinked.filter((n) => n.kind === "trigger").map((n) => n.id);
    if (!queue.length) for (const n of relinked) reached.add(n.id);
    while (queue.length) {
      const next = queue.pop() as string;
      if (reached.has(next)) continue;
      reached.add(next);
      for (const t of relinked.find((n) => n.id === next)?.to ?? []) queue.push(t.node);
    }
    const list = relinked.filter((n) => reached.has(n.id)).map((n) => ({ ...n, to: n.to?.length ? n.to : undefined }));
    const dropped = relinked.length - list.length;
    const before = { nodes, pos };
    setNodes(list);
    if (picked && !reached.has(picked)) setPicked(null);
    onChange?.(asWorkflow(list));
    say(`Removed ${titleOf(id)}${dropped ? ` and ${dropped} after it` : ""}`, () => {
      setNodes(before.nodes);
      setPos(before.pos);
      onChange?.(asWorkflow(before.nodes, before.pos));
    });
    refocus();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- playback shortcuts for the whole screen; each has a button too
    <div
      className="grid min-w-0 flex-1 gap-4 p-5 outline-none lg:grid-cols-[1fr_19rem]"
      ref={self}
      onKeyDown={(event) => {
        const el = event.target as HTMLElement;
        // Keys from the dialogs this screen opens bubble here through React; they aren't ours.
        if (!event.currentTarget.contains(el) || event.metaKey || event.ctrlKey || event.altKey) return;
        if (["INPUT", "TEXTAREA"].includes(el.tagName) || el.closest("[data-node]")) return;
        if (event.key === " " && !el.closest("button,[role=radio]")) {
          event.preventDefault();
          toggle();
        } else if (event.key === "ArrowRight") go(shown + 1);
        else if (event.key === "ArrowLeft") go(shown - 1);
        else if (event.key === "+" || event.key === "=") zoomBy(1);
        else if (event.key === "-") zoomBy(-1);
        else if (event.key.toLowerCase() === "t" && !el.closest("button")) setTraffic((t) => !t);
        else if ((event.key === "Delete" || event.key === "Backspace") && picked) {
          event.preventDefault();
          removeStep(picked);
        }
      }}
      tabIndex={-1}
    >
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto min-w-0">
            <h1 className="truncate font-semibold text-lg tracking-tight">{name}</h1>
            <p className="truncate text-muted-foreground text-sm">{current?.label ?? workflow.trigger}</p>
          </div>
          {onEnabledChange && (
            <div className="flex items-center gap-2 text-muted-foreground text-xs">
              <span aria-hidden className="w-5">{enabled ? "On" : "Off"}</span>
              <Switch
                aria-label="Workflow on"
                checked={enabled}
                onCheckedChange={(on) => {
                  setEnabled(on);
                  onEnabledChange(on);
                }}
              />
            </div>
          )}
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <span aria-hidden>Show traffic</span>
            <Switch aria-label="Show traffic" checked={traffic} onCheckedChange={setTraffic} />
          </div>
          <Menu>
            <MenuTrigger render={<Button size="sm" variant="ghost" />}>
              <PlusIcon className="size-3.5" variant="stroke" /> Step
            </MenuTrigger>
            <MenuContent align="end">
              {ADDABLE.map((k) => (
                <MenuItem key={k} onSelect={() => addStep(k)}>
                  {React.createElement(ICON[k], { className: "size-3.5", variant: "stroke" })} {KIND[k]}
                </MenuItem>
              ))}
            </MenuContent>
          </Menu>
          <div className="flex items-center">
            <Button aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => zoomBy(-1)} size="icon-sm" variant="ghost">
              <MinusIcon className="size-3.5" variant="stroke" />
            </Button>
            <span className="w-10 text-center font-mono text-muted-foreground text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
            <Button aria-label="Zoom in" disabled={zoom === ZOOMS.at(-1)} onClick={() => zoomBy(1)} size="icon-sm" variant="ghost">
              <PlusIcon className="size-3.5" variant="stroke" />
            </Button>
          </div>
          {actions}
        </header>

        {/* Canvas: drag the background to pan, drag a step to move it. */}
        <div
          className="relative min-h-[24rem] flex-1 cursor-grab touch-none overflow-auto rounded-xl border bg-card active:cursor-grabbing"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("[data-node]")) return;
            const el = event.currentTarget;
            el.setPointerCapture(event.pointerId);
            pan.current = { sl: el.scrollLeft, st: el.scrollTop, x: event.clientX, y: event.clientY };
          }}
          onPointerMove={(event) => {
            const p = pan.current;
            if (!p) return;
            event.currentTarget.scrollLeft = p.sl - (event.clientX - p.x);
            event.currentTarget.scrollTop = p.st - (event.clientY - p.y);
          }}
          onPointerUp={() => {
            pan.current = null;
          }}
          ref={canvas}
        >
          <div
            className="min-h-full min-w-full bg-[radial-gradient(color-mix(in_oklab,var(--foreground)_14%,transparent)_1px,transparent_1px)]"
            style={{ backgroundSize: `${16 * zoom}px ${16 * zoom}px`, height: height * zoom, width: width * zoom }}
          >
            <div className="relative origin-top-left" style={{ height, transform: `scale(${zoom})`, width }}>
              <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
                {nodes.flatMap((n) =>
                  (n.to ?? []).map((t) => {
                    const a = pos[n.id];
                    const b = pos[t.node];
                    if (!a || !b) return null;
                    const x1 = PAD + a.x + W / 2;
                    const y1 = PAD + a.y + H;
                    const x2 = PAD + b.x + W / 2;
                    const y2 = PAD + b.y;
                    const mid = (y1 + y2) / 2;
                    const d = `M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`;
                    const on = walked.has(`${n.id}>${t.node}`);
                    const skipped = visited.includes(n.id) && !on && finished;
                    const share = hits(n.id) ? edgeHits(n.id, t.node) / hits(n.id) : 0;
                    return (
                      <g key={`${n.id}-${t.node}`}>
                        <path
                          className={cn("fill-none stroke-border transition-[opacity,stroke-width] duration-(--duration-slow)", skipped && !traffic && "opacity-30", traffic && "stroke-primary/35")}
                          d={d}
                          strokeWidth={traffic ? 1.5 + share * 6 : 1.5}
                        />
                        {on && !traffic && (
                          <motion.path
                            animate={{ pathLength: 1 }}
                            className="fill-none stroke-primary"
                            d={d}
                            initial={{ pathLength: reduce ? 1 : 0 }}
                            strokeWidth={2}
                            transition={{ duration: STEP_MS / 1000 - 0.15, ease: "easeOut" }}
                          />
                        )}
                        {(t.label || traffic) && (
                          <text className={cn("fill-muted-foreground text-[10px] tabular-nums", on && !traffic && "fill-primary font-medium")} textAnchor="middle" x={(x1 + x2) / 2} y={mid - 4}>
                            {[t.label, traffic && hits(n.id) ? `${Math.round(share * 100)}%` : ""].filter(Boolean).join(" · ")}
                          </text>
                        )}
                      </g>
                    );
                  }),
                )}
              </svg>
              {nodes.map((n) => {
                const Icon = ICON[n.kind];
                const lit = visited.includes(n.id);
                const failedHere = finished && current?.outcome === "failed" && last === n.id;
                const active = last === n.id && !finished;
                const dim = finished && !lit && !traffic;
                const p = pos[n.id] ?? { x: 0, y: 0 };
                return (
                  <button
                    aria-label={`${titleOf(n.id)}, ${KIND[n.kind]}`}
                    aria-pressed={picked === n.id}
                    className={cn(
                      "focus-ring absolute flex cursor-grab touch-none select-none flex-col justify-center gap-0.5 rounded-xl border bg-background px-3 text-left shadow-xs transition-[border-color,opacity,box-shadow] duration-(--duration-slow) active:cursor-grabbing",
                      lit && !traffic && "border-primary/60 shadow-sm",
                      active && "ring-4 ring-primary/15",
                      failedHere && "border-destructive/70",
                      picked === n.id && "ring-2 ring-primary",
                      dim && "opacity-40",
                    )}
                    data-node
                    key={n.id}
                    onClick={() => {
                      if (drag.current?.moved) return;
                      setPicked(n.id);
                      setTab("step");
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Delete" || event.key === "Backspace") {
                        event.preventDefault();
                        removeStep(n.id);
                        return;
                      }
                      const by = event.shiftKey ? 32 : 8;
                      const dx = event.key === "ArrowLeft" ? -by : event.key === "ArrowRight" ? by : 0;
                      const dy = event.key === "ArrowUp" ? -by : event.key === "ArrowDown" ? by : 0;
                      if (!dx && !dy) return;
                      event.preventDefault();
                      const at = { x: Math.max(0, p.x + dx), y: Math.max(0, p.y + dy) };
                      setPos((all) => ({ ...all, [n.id]: at }));
                      if (at.x !== p.x || at.y !== p.y) onMove?.(n.id, at);
                    }}
                    onPointerDown={(event) => {
                      event.currentTarget.setPointerCapture(event.pointerId);
                      drag.current = { id: n.id, moved: false, ox: p.x, oy: p.y, x: event.clientX, y: event.clientY };
                    }}
                    onPointerMove={(event) => {
                      const d = drag.current;
                      if (!d || d.id !== n.id) return;
                      const dx = (event.clientX - d.x) / zoom;
                      const dy = (event.clientY - d.y) / zoom;
                      if (!d.moved && Math.hypot(dx, dy) < 4) return;
                      d.moved = true;
                      d.at = { x: Math.max(0, snap(d.ox + dx)), y: Math.max(0, snap(d.oy + dy)) };
                      const at = d.at;
                      setPos((all) => ({ ...all, [n.id]: at }));
                    }}
                    onPointerUp={() => {
                      const d = drag.current;
                      if (d?.at && (d.at.x !== d.ox || d.at.y !== d.oy)) onMove?.(n.id, d.at);
                      // Let the click see whether this was a drag, then forget it.
                      requestAnimationFrame(() => {
                        drag.current = null;
                      });
                    }}
                    style={{ height: H, left: PAD + p.x, top: PAD + p.y, width: W }}
                    type="button"
                  >
                    <span className="flex items-center gap-2 text-sm">
                      <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-md", lit && !traffic ? (failedHere ? "bg-destructive text-white" : "bg-primary text-primary-foreground") : "bg-muted text-muted-foreground")}>
                        {lit && !traffic && !failedHere ? <CheckIcon className="size-3" variant="stroke" /> : failedHere ? <CircleAlertIcon className="size-3" variant="stroke" /> : <Icon className="size-3" variant="stroke" />}
                      </span>
                      <span className="truncate font-medium">{titleOf(n.id)}</span>
                    </span>
                    <span className={cn("truncate pl-7 text-xs", noteOf.has(n.id) && !traffic ? "text-foreground/80" : "text-muted-foreground")}>
                      {traffic ? `${hits(n.id)} of ${real.length} ${real.length === 1 ? "run" : "runs"}` : (noteOf.get(n.id) ?? KIND[n.kind])}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Playback */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-card px-2 py-1.5">
          <Button aria-label="Previous step" disabled={shown === 0} onClick={() => go(shown - 1)} size="icon-sm" variant="ghost">
            <ChevronLeftIcon className="size-4" variant="stroke" />
          </Button>
          <Button aria-label={playing ? "Pause" : finished ? "Replay" : "Play"} onClick={toggle} size="icon-sm" variant="ghost">
            {playing ? <PauseIcon className="size-4" variant="stroke" /> : finished ? <RotateCwIcon className="size-4" variant="stroke" /> : <PlayIcon className="size-4" variant="stroke" />}
          </Button>
          <Button aria-label="Next step" disabled={finished} onClick={() => go(shown + 1)} size="icon-sm" variant="ghost">
            <ChevronRightIcon className="size-4" variant="stroke" />
          </Button>
          <ol aria-label="Steps" className="scrollbar-none flex min-w-0 flex-1 items-center gap-1 overflow-x-auto overflow-y-hidden px-1">
            {path.map((p, i) => (
              <li className="flex items-center gap-1" key={`${p.node}-${i.toString()}`}>
                {i > 0 && <span aria-hidden className={cn("h-px w-3 transition-colors duration-(--duration-base)", i < shown ? "bg-primary" : "bg-border")} />}
                <button
                  aria-current={i === shown - 1 ? "step" : undefined}
                  className={cn(
                    "focus-ring max-w-36 truncate rounded-full border px-2 py-0.5 text-xs transition-colors duration-(--duration-base)",
                    i < shown ? "border-primary/40 bg-primary/10 text-foreground" : "text-muted-foreground",
                    i === shown - 1 && "border-primary bg-primary text-primary-foreground",
                  )}
                  onClick={() => go(i + 1)}
                  title={`${titleOf(p.node)}: ${p.note}`}
                  type="button"
                >
                  {titleOf(p.node)}
                </button>
              </li>
            ))}
          </ol>
          <span aria-live="polite" className="pr-1 font-mono text-muted-foreground text-xs tabular-nums">
            {shown}/{path.length}
            {path[shown - 1]?.at ? ` · ${path[shown - 1]?.at}` : ""}
          </span>
        </div>
        <p className="flex items-center gap-2 text-muted-foreground text-xs max-sm:hidden">
          <Kbd>Space</Kbd> play <Kbd>←</Kbd>
          <Kbd>→</Kbd> step <Kbd>T</Kbd> traffic <Kbd>−</Kbd>
          <Kbd>+</Kbd> zoom <Kbd>Del</Kbd> remove · drag steps to rearrange
        </p>
      </section>

      <aside aria-label="Details" className="flex flex-col gap-3">
        <SegmentedControl aria-label="Panel" onValueChange={(v) => v && setTab(v)} value={tab}>
          <SegmentedControlItem size="sm" value="runs">
            Runs
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="step">
            Step
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="test">
            Test
          </SegmentedControlItem>
        </SegmentedControl>
        <ContentSwap className="flex flex-col gap-2" id={tab}>
          {tab === "runs" && (
            <>
              <div className="flex gap-1">
                {(["all", "done", "waiting", "failed"] as const).map((f) => (
                  <button
                    aria-pressed={filter === f}
                    className={cn("focus-ring rounded-md px-2 py-1 text-xs", filter === f ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground")}
                    key={f}
                    onClick={() => setFilter(f)}
                    type="button"
                  >
                    {f === "all" ? "All" : OUTCOME[f].label}
                  </button>
                ))}
              </div>
              {shownRuns.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-10 text-muted-foreground text-sm">
                  {runs.length ? "No runs" : "No runs yet"}
                  {runs.length === 0 && (
                    <Button onClick={() => setTab("test")} size="sm" variant="outline">
                      <PlayIcon className="size-3.5" variant="stroke" /> Try a test
                    </Button>
                  )}
                </div>
              )}
              <ul className="flex flex-col gap-1">
                <AnimatePresence initial={false}>
                  {shownRuns.map((r) => (
                    <motion.li animate={{ height: "auto", opacity: 1 }} initial={reduce ? false : { height: 0, opacity: 0 }} key={r.id} transition={{ duration: duration.base, ease: ease.out }}>
                      <button
                        aria-pressed={r.id === current?.id}
                        className={cn(
                          "focus-ring flex w-full flex-col gap-0.5 rounded-lg border px-3 py-2 text-left transition-colors duration-(--duration-fast)",
                          r.id === current?.id ? "border-primary/40 bg-selected/50" : "border-transparent hover:bg-accent/60",
                        )}
                        onClick={() => open(r.id)}
                        type="button"
                      >
                        <span className="flex items-center gap-2 text-sm">
                          <span className="truncate">{r.label}</span>
                          {r.test && <span className="rounded-full bg-primary/10 px-1.5 text-2xs text-primary">Test</span>}
                        </span>
                        <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                          <StatusDot tone={OUTCOME[r.outcome].tone} /> {OUTCOME[r.outcome].label} · {r.at} · {r.path.length} {r.path.length === 1 ? "step" : "steps"}
                        </span>
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
              {current?.outcome === "failed" && finished && (
                <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm">
                  <p>
                    <span className="font-medium">Stopped at {titleOf(last ?? "")}.</span> <span className="text-muted-foreground">{current.error}</span>
                  </p>
                  {current.retry && (
                    <Button className="self-start" onClick={() => retry(current)} size="sm" variant="outline">
                      <RotateCwIcon className="size-3.5" variant="stroke" /> Retry from here
                    </Button>
                  )}
                </div>
              )}
            </>
          )}

          {tab === "step" &&
            (node ? (
              <div className="flex flex-col gap-3">
                <p className="flex items-center gap-2 text-muted-foreground text-xs">
                  {React.createElement(ICON[node.kind], { className: "size-3.5", variant: "stroke" })} {KIND[node.kind]}
                </p>
                <Input
                  aria-label="Step name"
                  ref={nameField}
                  onBlur={() => rename(node.id)}
                  onChange={(e) => setTitles((t) => ({ ...t, [node.id]: e.target.value }))}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  value={titleOf(node.id)}
                />
                {node.does && <p className="text-pretty text-muted-foreground text-sm">{node.does}</p>}
                <dl className="grid grid-cols-2 gap-2 rounded-lg border bg-card p-3 text-xs tabular-nums">
                  <div>
                    <dt className="text-muted-foreground">Recent runs</dt>
                    <dd>
                      {hits(node.id)} of {real.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">In this run</dt>
                    <dd>{noteOf.has(node.id) ? "Yes" : visited.length < path.length && path.some((p) => p.node === node.id) ? "Coming up" : "No"}</dd>
                  </div>
                </dl>
                {noteOf.get(node.id) && <p className="rounded-lg bg-primary/5 p-2.5 text-sm">{noteOf.get(node.id)}</p>}
                {node.to && (
                  <div className="flex flex-col gap-1">
                    <p className="text-muted-foreground text-xs">Goes to</p>
                    {node.to.map((t) => (
                      <div className="group/to flex items-center gap-1" key={t.node}>
                        <button className="focus-ring flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent" onClick={() => setPicked(t.node)} type="button">
                          {t.label && <span className="w-8 shrink-0 text-muted-foreground text-xs">{t.label}</span>}
                          <span className="truncate">{titleOf(t.node)}</span>
                          <ChevronRightIcon className="ml-auto size-3 shrink-0 text-muted-foreground" variant="stroke" />
                        </button>
                        {node.kind === "check" && t.label && (
                          <Button aria-label={`Add an action on ${t.label}`} className="opacity-60 group-hover/to:opacity-100 focus-visible:opacity-100" onClick={() => addStep("action", node.id, t.label)} size="icon-xs" variant="ghost">
                            <PlusIcon className="size-3" variant="stroke" />
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
                  <span className="mr-auto text-muted-foreground text-xs">Then</span>
                  {ADDABLE.map((k) => (
                    <Button key={k} onClick={() => addStep(k, node.id)} size="xs" variant="outline">
                      {React.createElement(ICON[k], { className: "size-3", variant: "stroke" })} {KIND[k]}
                    </Button>
                  ))}
                </div>
                {node.kind !== "trigger" && (
                  <Button className="self-start" onClick={() => removeStep(node.id)} size="xs" variant="destructive-outline">
                    <Trash2Icon className="size-3" /> Remove step <Kbd>Del</Kbd>
                  </Button>
                )}
              </div>
            ) : (
              <p className="py-10 text-center text-muted-foreground text-sm">Click a step on the canvas.</p>
            ))}

          {tab === "test" && (
            <div className="flex flex-col gap-3">
              <p className="text-muted-foreground text-sm">Pick an answer for each check and watch the path it takes. Nothing real happens.</p>
              {nodes
                .filter((n) => n.kind === "check")
                .map((n) => (
                  <div className="flex flex-col gap-1.5" key={n.id}>
                    <span className="text-sm">{titleOf(n.id)}</span>
                    <SegmentedControl aria-label={titleOf(n.id)} onValueChange={(v) => v && setAnswers((a) => ({ ...a, [n.id]: v }))} value={answers[n.id] ?? ""}>
                      {(n.to ?? []).map((t) => (
                        <SegmentedControlItem key={t.node} size="sm" value={t.label ?? t.node}>
                          {t.label}
                        </SegmentedControlItem>
                      ))}
                    </SegmentedControl>
                  </div>
                ))}
              <Button className="self-start" onClick={test} size="sm" variant={hasPrimary ? "outline" : "default"}>
                <PlayIcon className="size-3.5" variant="stroke" /> Run a test
              </Button>
            </div>
          )}
        </ContentSwap>
      </aside>
    </div>
  );
}
