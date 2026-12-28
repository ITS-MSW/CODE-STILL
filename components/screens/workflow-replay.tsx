"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CircleAlertIcon,
  ClockIcon,
  FingerprintIcon,
  GitBranchIcon,
  MinusIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  RotateCwIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusDot } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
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

export interface WorkflowReplayProps {
  name: string;
  nodes: FlowNode[];
  runs: FlowRun[];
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
  className?: string;
}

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
 */
export function WorkflowReplay({
  name,
  nodes,
  runs: initial,
  initialRunId,
  initialFilter = "all",
  enabled: initialEnabled = true,
  onEnabledChange,
  onSelectRun,
  onFilterChange,
  onRename,
  onMove,
  onRetry,
  onTestRun,
  className,
}: WorkflowReplayProps) {
  const reduce = useReducedMotion();
  const [runs, setRuns] = React.useState(initial);
  const [runId, setRunId] = React.useState(initialRunId ?? initial[0]?.id);
  const [enabled, setEnabled] = React.useState(initialEnabled);
  const [step, setStep] = React.useState(0);
  const [playing, setPlaying] = React.useState(true);
  const [zoom, setZoom] = React.useState(1);
  const [traffic, setTraffic] = React.useState(false);
  const [pos, setPos] = React.useState(() => Object.fromEntries(nodes.map((n) => [n.id, { x: n.x ?? n.col * COL, y: n.y ?? n.row * ROW }])) as Record<string, { x: number; y: number }>);
  const [titles, setTitles] = React.useState<Record<string, string>>({});
  const [picked, setPicked] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState("runs");
  const [filter, setFilterState] = React.useState<FlowRunFilter>(initialFilter);
  const [answers, setAnswers] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(nodes.filter((n) => n.kind === "check").map((n) => [n.id, n.to?.[0]?.label ?? ""])),
  );
  const drag = React.useRef<{ id: string; x: number; y: number; ox: number; oy: number; moved: boolean; at?: { x: number; y: number } } | null>(null);
  const pan = React.useRef<{ x: number; y: number; sl: number; st: number } | null>(null);
  const canvas = React.useRef<HTMLDivElement>(null);
  // The last name each step was saved under, so a blur without a change stays quiet.
  const named = React.useRef<Record<string, string>>({});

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
  const titleOf = (id: string) => titles[id] ?? byId.get(id)?.title ?? id;
  const visited = path.slice(0, shown).map((p) => p.node);
  const noteOf = new Map(path.slice(0, shown).map((p) => [p.node, p.note]));
  const walked = new Set(visited.slice(1).map((n, i) => `${visited[i]}>${n}`));
  const last = visited.at(-1);
  const width = Math.max(...Object.values(pos).map((p) => p.x)) + W + PAD * 2;
  const height = Math.max(...Object.values(pos).map((p) => p.y)) + H + PAD * 2;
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

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- playback shortcuts for the whole screen; each has a button too
    <div
      className={cn("grid min-h-[40rem] gap-4 rounded-2xl border bg-background p-5 outline-none lg:grid-cols-[1fr_19rem]", className)}
      onKeyDown={(event) => {
        const el = event.target as HTMLElement;
        if (["INPUT", "TEXTAREA"].includes(el.tagName) || el.closest("[data-node]")) return;
        if (event.key === " " && !el.closest("button,[role=radio]")) {
          event.preventDefault();
          toggle();
        } else if (event.key === "ArrowRight") go(shown + 1);
        else if (event.key === "ArrowLeft") go(shown - 1);
        else if (event.key === "+" || event.key === "=") zoomBy(1);
        else if (event.key === "-") zoomBy(-1);
        else if (event.key.toLowerCase() === "t" && !el.closest("button")) setTraffic((t) => !t);
      }}
      tabIndex={-1}
    >
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex flex-wrap items-center gap-3">
          <div className="mr-auto min-w-0">
            <h1 className="truncate font-semibold text-lg tracking-tight">{name}</h1>
            <p className="truncate text-muted-foreground text-sm">{current?.label}</p>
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
          <div className="flex items-center">
            <Button aria-label="Zoom out" disabled={zoom === ZOOMS[0]} onClick={() => zoomBy(-1)} size="icon-sm" variant="ghost">
              <MinusIcon className="size-3.5" variant="stroke" />
            </Button>
            <span className="w-10 text-center font-mono text-muted-foreground text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
            <Button aria-label="Zoom in" disabled={zoom === ZOOMS.at(-1)} onClick={() => zoomBy(1)} size="icon-sm" variant="ghost">
              <PlusIcon className="size-3.5" variant="stroke" />
            </Button>
          </div>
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
                      {traffic ? `${hits(n.id)} of ${real.length} runs` : (noteOf.get(n.id) ?? KIND[n.kind])}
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
          <Kbd>+</Kbd> zoom · drag steps to rearrange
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
                          <StatusDot tone={OUTCOME[r.outcome].tone} /> {OUTCOME[r.outcome].label} · {r.at} · {r.path.length} steps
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
                      <button className="focus-ring flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm hover:bg-accent" key={t.node} onClick={() => setPicked(t.node)} type="button">
                        {t.label && <span className="w-8 text-muted-foreground text-xs">{t.label}</span>}
                        {titleOf(t.node)}
                        <ChevronRightIcon className="ml-auto size-3 text-muted-foreground" variant="stroke" />
                      </button>
                    ))}
                  </div>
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
              <Button className="self-start" onClick={test} size="sm">
                <PlayIcon className="size-3.5" variant="stroke" /> Run a test
              </Button>
            </div>
          )}
        </ContentSwap>
      </aside>
    </div>
  );
}
