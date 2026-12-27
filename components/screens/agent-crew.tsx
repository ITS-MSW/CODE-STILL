"use client";

import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { BotIcon, CircleAlertIcon, MinusIcon, PauseIcon, PlayIcon, PlusIcon, RotateCwIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type CrewActivity = "think" | "tool" | "wait" | "write" | "error";

export interface CrewAgent {
  id: string;
  name: string;
  role: string;
}

export interface CrewSegment {
  agent: string;
  /** Seconds from the start of the run. */
  from: number;
  to: number;
  kind: CrewActivity;
  label: string;
  tokens?: number;
  /** What the step read or produced. */
  detail?: string;
}

export interface CrewHandoff {
  from: string;
  to: string;
  at: number;
  note: string;
}

export interface CrewRun {
  id: string;
  task: string;
  started: string;
  status: "live" | "done" | "failed";
  /** Agent ids, top to bottom. */
  agents: string[];
  /** Length of the run, in seconds. */
  length: number;
  segments: CrewSegment[];
  handoffs: CrewHandoff[];
  /** Where a live run's clock stands when the screen opens. */
  startAt?: number;
  error?: string;
  /** What a retry runs from the failed step on. */
  retry?: { length: number; segments: CrewSegment[]; handoffs: CrewHandoff[] };
}

export interface AgentCrewProps {
  agents: CrewAgent[];
  runs: CrewRun[];
  /** Euros per 1,000 tokens. */
  costPerK?: number;
  className?: string;
}

const TONE: Record<CrewActivity, string> = {
  error: "bg-destructive/20 border-destructive/60 text-destructive",
  think: "bg-chart-5/25 border-chart-5/50",
  tool: "bg-chart-1/20 border-chart-1/50",
  wait: "bg-muted border-border text-muted-foreground",
  write: "bg-chart-2/25 border-chart-2/50",
};
const WORD: Record<CrewActivity, string> = { error: "Failed", think: "Thinking", tool: "Using a tool", wait: "Waiting", write: "Writing" };
const KINDS: CrewActivity[] = ["think", "tool", "write", "wait", "error"];
const ROW = 52;
const ZOOMS = [1, 2, 4];
const keyOf = (s: CrewSegment) => `${s.agent}-${s.from}`;
const secs = (n: number) => `${Math.round(n)}s`;
const isTyping = (el: EventTarget) => el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

/**
 * Several agents on one task, lane by lane in time, with the hand-offs
 * between them. Pick a run: the live one grows as you watch, the failed
 * one can be retried from the step that broke. Scrub or play it back
 * (Space, [ and ] jump hand-offs), zoom in, dim activity kinds, and
 * click any block to read what that step did and what it cost.
 */
export function AgentCrew({ agents, runs: initial, costPerK = 0.01, className }: AgentCrewProps) {
  const reduce = useReducedMotion();
  const [runs, setRuns] = React.useState(initial);
  const [runId, setRunId] = React.useState(initial[0]?.id ?? "");
  const [clock, setClock] = React.useState(() => Object.fromEntries(initial.filter((r) => r.status === "live").map((r) => [r.id, r.startAt ?? 0])) as Record<string, number>);
  const [follow, setFollow] = React.useState(true);
  const t = useMotionValue(0);
  const [scrub, setScrub] = React.useState(0);
  const [playing, setPlaying] = React.useState(false);
  const [speed, setSpeed] = React.useState(2);
  const [zoom, setZoom] = React.useState(1);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [hover, setHover] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState("now");
  const [dim, setDim] = React.useState<CrewActivity[]>([]);
  const track = React.useRef<HTMLDivElement>(null);
  const logRef = React.useRef<HTMLOListElement>(null);
  const scroller = React.useRef<HTMLDivElement>(null);
  useMotionValueEvent(t, "change", (v) => setScrub(v));

  const run = runs.find((r) => r.id === runId) ?? runs[0];
  const lanes = (run?.agents ?? []).map((id) => agents.find((a) => a.id === id)).filter((a): a is CrewAgent => !!a);
  const liveNow = run ? clock[run.id] : undefined;
  const live = run?.status === "live" && liveNow !== undefined && liveNow < run.length;
  const length = run?.length ?? 1;
  const end = live ? liveNow : length;
  const now = live && follow ? end : Math.min(scrub, end);
  const segments = (run?.segments ?? []).filter((s) => s.from < end).map((s) => ({ ...s, to: Math.min(s.to, end) }));
  const handoffs = (run?.handoffs ?? []).filter((h) => h.at <= end);
  const status = run?.status === "live" && !live ? "done" : run?.status;

  // A live run's clock keeps ticking, wherever you're looking.
  const liveIds = runs.filter((r) => r.status === "live").map((r) => r.id).join(",");
  React.useEffect(() => {
    if (!liveIds) return;
    const id = setInterval(() => {
      setClock((c) => {
        const next = { ...c };
        for (const r of runs) if (r.status === "live" && (next[r.id] ?? 0) < r.length) next[r.id] = Math.min(r.length, (next[r.id] ?? 0) + 1);
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [liveIds, runs]);

  React.useEffect(() => {
    if (!playing) return;
    const from = t.get() >= end - 0.1 ? 0 : t.get();
    const controls = animate(t, [from, end], {
      duration: reduce ? 0 : (end - from) / speed,
      ease: "linear",
      onComplete: () => {
        setPlaying(false);
        if (live) setFollow(true);
      },
    });
    return () => controls.stop();
  }, [end, live, playing, reduce, speed, t]);

  // Zoomed in, keep the playhead in view.
  React.useEffect(() => {
    const el = scroller.current;
    if (!el || zoom === 1) return;
    const x = (now / length) * el.scrollWidth;
    if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - 40) el.scrollLeft = x - el.clientWidth / 2;
  }, [now, length, zoom]);

  const seekTo = (s: number) => {
    setPlaying(false);
    setFollow(false);
    t.set(Math.min(end, Math.max(0, s)));
  };
  const seek = (clientX: number) => {
    const box = track.current?.getBoundingClientRect();
    if (box) seekTo(((clientX - box.left) / box.width) * length);
  };
  const openRun = (id: string) => {
    const r = runs.find((x) => x.id === id);
    if (!r) return;
    setRunId(id);
    setPlaying(false);
    setSelected(null);
    setFollow(true);
    setTab("now");
    setZoom(1);
    t.set(r.status === "failed" ? (r.segments.find((s) => s.kind === "error")?.from ?? r.length) : r.length);
  };
  const retry = () => {
    if (!run?.retry) return;
    const fix = run.retry;
    setRuns((all) =>
      all.map((r) =>
        r.id === run.id ? { ...r, error: undefined, handoffs: [...r.handoffs, ...fix.handoffs], length: fix.length, retry: undefined, segments: [...r.segments, ...fix.segments], status: "live" } : r,
      ),
    );
    setClock((c) => ({ ...c, [run.id]: run.length }));
    setFollow(true);
    setSelected(null);
  };
  const jump = (dir: 1 | -1) => {
    const list = dir === 1 ? handoffs.filter((h) => h.at > now + 0.2) : handoffs.filter((h) => h.at < now - 0.2).toReversed();
    const h = list[0];
    if (h) seekTo(h.at);
  };
  const pick = (s: CrewSegment) => {
    setSelected(keyOf(s));
    setTab("step");
    seekTo(s.from);
  };

  const pct = (s: number) => `${(s / length) * 100}%`;
  const rowOf = (id: string) => lanes.findIndex((a) => a.id === id);
  const nameOf = (id: string) => agents.find((a) => a.id === id)?.name ?? id;
  // At a live run's edge, the blocks still growing count as current.
  const at = (agent: string) => segments.find((s) => s.agent === agent && s.from <= now && (s.to > now || (live && s.to >= end)));
  const events = [
    ...segments.map((s) => ({ at: s.from, key: `s${keyOf(s)}`, seg: s, text: `${WORD[s.kind]}: ${s.label}`, who: nameOf(s.agent) })),
    ...handoffs.map((h) => ({ at: h.at, key: `h${h.from}-${h.at}`, seg: undefined, text: h.note, who: `${nameOf(h.from)} → ${nameOf(h.to)}` })),
  ]
    .filter((e) => e.at <= now)
    .toSorted((a, b) => a.at - b.at);
  const lastHandoff = handoffs.findLast((h) => h.at <= now);
  const tokens = segments.reduce((sum, s) => sum + (s.tokens ?? 0), 0);
  const step = segments.find((s) => keyOf(s) === selected);
  const hovered = segments.find((s) => keyOf(s) === hover);
  const ticks = Array.from({ length: Math.floor(length / (zoom >= 2 ? 5 : 10)) + 1 }, (_, i) => i * (zoom >= 2 ? 5 : 10));
  const money = (n: number) => `€${((n / 1000) * costPerK).toFixed(3)}`;

  // The log follows the playhead.
  const eventCount = events.length;
  React.useEffect(() => {
    const el = logRef.current;
    if (el && eventCount) el.scrollTo({ behavior: reduce ? "auto" : "smooth", top: el.scrollHeight });
  }, [eventCount, reduce]);

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- shortcuts for the whole screen; every action also has a button
    <div
      className={cn("flex min-h-[40rem] flex-col gap-4 rounded-2xl border bg-background p-5 outline-none", className)}
      onKeyDown={(event) => {
        if (isTyping(event.target)) return;
        const onButton = event.target instanceof HTMLElement && event.target.closest("button,[role=radio],[role=tab]");
        if (event.key === " " && !onButton) {
          event.preventDefault();
          setPlaying((p) => !p);
        } else if (event.key === "]") jump(1);
        else if (event.key === "[") jump(-1);
        else if (event.key === "+" || event.key === "=") setZoom((z) => ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + 1)] ?? z);
        else if (event.key === "-") setZoom((z) => ZOOMS[Math.max(0, ZOOMS.indexOf(z) - 1)] ?? z);
        else if (event.key === "Escape" && selected) {
          setSelected(null);
          setTab("now");
        }
      }}
      tabIndex={-1}
    >
      {/* Runs */}
      <nav aria-label="Runs" className="-mx-1 flex gap-1 overflow-x-auto overflow-y-hidden px-1">
        {runs.map((r) => {
          const done = r.status === "live" && (clock[r.id] ?? 0) >= r.length;
          const s = done ? "done" : r.status;
          return (
            <button
              aria-current={r.id === run?.id ? "true" : undefined}
              className={cn(
                "focus-ring flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-left transition-[background-color,border-color,transform] duration-(--duration-fast) active:scale-97",
                r.id === run?.id ? "border-ring/50 bg-card shadow-xs" : "border-transparent hover:bg-accent",
              )}
              key={r.id}
              onClick={() => openRun(r.id)}
              type="button"
            >
              <span className={cn("size-2 rounded-full", s === "live" ? "animate-pulse bg-primary" : s === "failed" ? "bg-destructive" : "bg-success")} />
              <span className="flex flex-col">
                <span className="font-medium text-sm">{r.task}</span>
                <span className="text-muted-foreground text-xs">{s === "live" ? `Live · ${secs(clock[r.id] ?? 0)}` : r.started}</span>
              </span>
            </button>
          );
        })}
      </nav>

      <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[1fr_18rem]">
        <ContentSwap className="flex min-w-0 flex-col gap-3" id={run?.id ?? ""}>
          <header className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <div className="mr-auto min-w-0">
              <h1 className="truncate font-semibold text-lg tracking-tight">{run?.task}</h1>
              <dl className="flex gap-3 text-muted-foreground text-xs tabular-nums">
                <div className="flex gap-1">
                  <dt className="sr-only">Length</dt>
                  <dd>{secs(end)}</dd>
                </div>
                <div className="flex gap-1">
                  <dt>Hand-offs</dt>
                  <dd className="text-foreground">{handoffs.length}</dd>
                </div>
                <div className="flex gap-1">
                  <dt>Tokens</dt>
                  <dd className="text-foreground">{tokens.toLocaleString("en")}</dd>
                </div>
                <div className="flex gap-1">
                  <dt>Cost</dt>
                  <dd className="text-foreground">{money(tokens)}</dd>
                </div>
              </dl>
            </div>
            <div className="flex items-center gap-1">
              <Button aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom((z) => ZOOMS[ZOOMS.indexOf(z) - 1] ?? z)} size="icon-sm" variant="ghost">
                <MinusIcon className="size-3.5" variant="stroke" />
              </Button>
              <span className="w-7 text-center font-mono text-muted-foreground text-xs tabular-nums">{zoom}×</span>
              <Button aria-label="Zoom in" disabled={zoom === 4} onClick={() => setZoom((z) => ZOOMS[ZOOMS.indexOf(z) + 1] ?? z)} size="icon-sm" variant="ghost">
                <PlusIcon className="size-3.5" variant="stroke" />
              </Button>
            </div>
            <Button aria-label={`Playback speed ${speed}×`} className="font-mono text-muted-foreground tabular-nums" onClick={() => setSpeed((s) => (s === 4 ? 1 : s * 2))} size="sm" variant="ghost">
              <span className="font-sans">Speed</span> <span className="text-foreground">{speed}×</span>
            </Button>
            {live && !follow ? (
              <Button className="gap-1.5" onClick={() => setFollow(true)} size="sm" variant="outline">
                <span className="size-1.5 animate-pulse rounded-full bg-primary" /> Go live
              </Button>
            ) : live ? (
              <span className="flex h-8 items-center gap-1.5 rounded-md bg-primary/10 px-2.5 font-medium text-primary text-xs">
                <span className="size-1.5 animate-pulse rounded-full bg-primary" /> Live
              </span>
            ) : (
              <Button aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((p) => !p)} size="sm" variant="outline">
                {playing ? <PauseIcon variant="stroke" /> : <PlayIcon variant="stroke" />} {playing ? "Pause" : "Play"}
              </Button>
            )}
          </header>

          <div className="grid grid-cols-[10rem_1fr] rounded-xl border bg-card">
            <div className="flex flex-col border-r pt-6 pb-2 pl-3">
              {lanes.map((a) => {
                const busy = segments.filter((s) => s.agent === a.id && s.kind !== "wait").reduce((sum, s) => sum + s.to - s.from, 0);
                const doing = at(a.id);
                return (
                  <div className="flex flex-col justify-center pr-3" key={a.id} style={{ height: ROW }}>
                    <span className="flex items-center gap-1.5 font-medium text-sm">
                      <BotIcon className={cn("size-3.5", doing && doing.kind !== "wait" ? "text-primary" : "text-muted-foreground")} /> {a.name}
                      <span className="ml-auto font-mono text-muted-foreground text-2xs tabular-nums">{end ? Math.round((busy / end) * 100) : 0}%</span>
                    </span>
                    <span className="truncate pl-5 text-muted-foreground text-xs">{a.role}</span>
                  </div>
                );
              })}
            </div>
            <div className="overflow-x-auto" ref={scroller}>
              <div className="relative px-3 pt-6 pb-2" style={{ width: `${zoom * 100}%` }}>
                {/* Ticks */}
                <div aria-hidden className="pointer-events-none absolute inset-x-3 top-0 bottom-0">
                  {ticks.map((s) => (
                    <span className="absolute top-0 bottom-0 border-border/50 border-l" key={s} style={{ left: pct(s) }}>
                      <span className="absolute top-1 left-1 font-mono text-2xs text-muted-foreground tabular-nums">{s}s</span>
                    </span>
                  ))}
                  {live && <span className="absolute top-5 bottom-0 bg-gradient-to-r from-transparent to-primary/5" style={{ left: 0, width: pct(end) }} />}
                </div>
                {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- scrubbing is a pointer extra; the playhead is a keyboard slider */}
                <div
                  className="relative cursor-ew-resize touch-none select-none"
                  onPointerDown={(event) => {
                    if ((event.target as HTMLElement).closest("[data-seg]")) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    seek(event.clientX);
                  }}
                  onPointerMove={(event) => event.buttons === 1 && event.currentTarget.hasPointerCapture(event.pointerId) && seek(event.clientX)}
                  ref={track}
                  style={{ height: lanes.length * ROW }}
                >
                  {lanes.map((a, i) => (
                    <span aria-hidden className="absolute inset-x-0 border-border/60 border-t border-dashed" key={a.id} style={{ top: i * ROW + ROW / 2 }} />
                  ))}
                  {segments.map((s) => {
                    const k = keyOf(s);
                    const running = live && s.to >= end && (run?.segments.find((x) => keyOf(x) === k)?.to ?? 0) > end;
                    const active = s.from <= now && s.to > now;
                    return (
                      <button
                        aria-label={`${nameOf(s.agent)}: ${s.label}, ${WORD[s.kind]}, ${secs(s.from)} to ${secs(s.to)}`}
                        aria-pressed={selected === k}
                        className={cn(
                          "focus-ring absolute flex h-7 items-center overflow-hidden rounded-md border px-1.5 text-left text-2xs transition-[opacity,box-shadow] duration-(--duration-fast)",
                          TONE[s.kind],
                          s.from > now ? "opacity-35" : "opacity-100",
                          dim.includes(s.kind) && "opacity-15",
                          active && "ring-2 ring-primary/40",
                          selected === k && "ring-2 ring-primary",
                          running && "animate-pulse",
                        )}
                        data-seg
                        key={k}
                        onBlur={() => setHover(null)}
                        onClick={() => pick(s)}
                        onFocus={() => setHover(k)}
                        onPointerEnter={() => setHover(k)}
                        onPointerLeave={() => setHover(null)}
                        style={{ left: pct(s.from), top: rowOf(s.agent) * ROW + (ROW - 28) / 2, width: `calc(${pct(s.to - s.from)} - 2px)` }}
                        type="button"
                      >
                        <span className="truncate">{s.label}</span>
                      </button>
                    );
                  })}
                  <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
                    {handoffs.map((h) => {
                      const y1 = rowOf(h.from) * ROW + ROW / 2;
                      const y2 = rowOf(h.to) * ROW + ROW / 2;
                      const down = y2 > y1;
                      return (
                        <line
                          className={cn("stroke-foreground transition-opacity duration-(--duration-fast)", h.at <= now ? "opacity-70" : "opacity-15")}
                          key={`${h.from}-${h.at}`}
                          markerEnd="url(#crew-arrow)"
                          strokeDasharray="3 3"
                          strokeWidth={1.25}
                          x1={pct(h.at)}
                          x2={pct(h.at)}
                          y1={y1 + (down ? 14 : -14)}
                          y2={y2 + (down ? -16 : 16)}
                        />
                      );
                    })}
                    <defs>
                      <marker id="crew-arrow" markerHeight="6" markerWidth="6" orient="auto-start-reverse" refX="5" refY="3">
                        <path className="fill-foreground" d="M0 0 L6 3 L0 6 Z" />
                      </marker>
                    </defs>
                  </svg>
                  <AnimatePresence>
                    {hovered && (
                      <motion.div
                        animate={{ opacity: 1, y: 0 }}
                        className="pointer-events-none absolute z-20 -translate-y-full rounded-lg border bg-popover px-2.5 py-1.5 text-xs shadow-md"
                        exit={{ opacity: 0, transition: { duration: duration.fast } }}
                        initial={reduce ? false : { opacity: 0, y: 4 }}
                        key={keyOf(hovered)}
                        style={{ left: `min(${pct(hovered.from)}, calc(100% - 13rem))`, top: rowOf(hovered.agent) * ROW + 6 }}
                        transition={{ duration: duration.fast, ease: ease.out }}
                      >
                        <span className="block font-medium">{hovered.label}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {WORD[hovered.kind]} · {secs(hovered.to - hovered.from)}
                          {hovered.tokens ? ` · ${hovered.tokens.toLocaleString("en")} tokens` : ""}
                        </span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <div
                    aria-label="Moment in the run"
                    aria-valuemax={Math.round(end)}
                    aria-valuemin={0}
                    aria-valuenow={Math.round(now)}
                    aria-valuetext={`${Math.round(now)} seconds`}
                    className="focus-ring absolute -top-1 -bottom-1 z-10 -ml-px w-0.5 rounded-full bg-primary"
                    onKeyDown={(event) => {
                      const by = event.shiftKey ? 5 : 1;
                      if (event.key === "ArrowRight") seekTo(now + by);
                      else if (event.key === "ArrowLeft") seekTo(now - by);
                      else if (event.key === "Home") seekTo(0);
                      else if (event.key === "End") seekTo(end);
                      else return;
                      event.preventDefault();
                    }}
                    role="slider"
                    style={{ left: pct(now) }}
                    tabIndex={0}
                  >
                    <span className="absolute -top-4 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 font-mono text-2xs text-primary-foreground tabular-nums">{secs(now)}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <ul aria-label="Show or dim" className="flex flex-wrap gap-1">
              {KINDS.filter((k) => k !== "error" || segments.some((s) => s.kind === "error")).map((k) => (
                <li key={k}>
                  <button
                    aria-pressed={!dim.includes(k)}
                    className={cn("focus-ring flex items-center gap-1.5 rounded-md px-1.5 py-1 text-xs transition-opacity hover:bg-accent", dim.includes(k) ? "text-muted-foreground opacity-50" : "")}
                    onClick={() => setDim((d) => (d.includes(k) ? d.filter((x) => x !== k) : [...d, k]))}
                    type="button"
                  >
                    <span className={cn("size-2.5 rounded-sm border", TONE[k])} /> {WORD[k]}
                  </button>
                </li>
              ))}
            </ul>
            <p className="ml-auto flex items-center gap-2 text-muted-foreground text-xs max-sm:hidden">
              <Kbd>Space</Kbd> play <Kbd>[</Kbd>
              <Kbd>]</Kbd> hand-offs <Kbd>−</Kbd>
              <Kbd>+</Kbd> zoom
            </p>
          </div>

          <section aria-label="Log" className="flex min-h-48 flex-1 flex-col overflow-hidden rounded-xl border bg-card">
            <h2 className="flex items-center justify-between border-b px-3 py-2 font-medium text-sm">
              Log <span className="font-mono font-normal text-muted-foreground text-xs tabular-nums">{events.length} events</span>
            </h2>
            <ol className="relative flex-1 basis-0 overflow-y-auto py-1" ref={logRef}>
              <AnimatePresence initial={false}>
                {events.map((e, i) => (
                  <motion.li animate={{ opacity: 1, x: 0 }} initial={reduce ? false : { opacity: 0, x: -4 }} key={e.key} transition={{ duration: duration.fast, ease: ease.out }}>
                    <button
                      className={cn(
                        "focus-ring flex w-full items-baseline gap-3 px-3 py-1 text-left text-xs hover:bg-accent",
                        i === events.length - 1 && "bg-primary/5",
                        e.seg && selected === keyOf(e.seg) && "bg-accent",
                        e.seg?.kind === "error" && "text-destructive",
                      )}
                      onClick={() => (e.seg ? pick(e.seg) : seekTo(e.at))}
                      type="button"
                    >
                      <span className="w-8 shrink-0 font-mono text-muted-foreground tabular-nums">{secs(e.at)}</span>
                      <span className={cn("w-28 shrink-0 truncate font-medium", !e.seg && "text-primary")}>{e.who}</span>
                      <span className={cn("min-w-0 flex-1 truncate", e.seg?.kind !== "error" && "text-muted-foreground")}>{e.text}</span>
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          </section>
        </ContentSwap>

        <aside aria-label="Details" className="flex flex-col gap-3 self-start rounded-xl border bg-card p-3">
          <AnimatePresence initial={false}>
            {status === "failed" && run?.error && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                <div className="flex flex-col gap-2 rounded-lg border border-destructive/40 bg-destructive/5 p-3">
                  <p className="flex items-start gap-2 text-sm">
                    <CircleAlertIcon className="mt-0.5 size-4 shrink-0 text-destructive" />
                    <span>
                      <span className="font-medium">{nameOf(run.segments.find((s) => s.kind === "error")?.agent ?? "")} stopped.</span> <span className="text-muted-foreground">{run.error}</span>
                    </span>
                  </p>
                  {run.retry && (
                    <Button className="self-start" onClick={retry} size="sm" variant="outline">
                      <RotateCwIcon className="size-3.5" variant="stroke" /> Retry from {secs(run.length)}
                    </Button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <SegmentedControl aria-label="Panel" onValueChange={(v) => v && setTab(v)} value={tab}>
            <SegmentedControlItem size="sm" value="now">
              Now
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="step">
              Step
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="handoffs">
              Hand-offs
            </SegmentedControlItem>
          </SegmentedControl>
          <ContentSwap className="flex flex-col gap-2" id={`${run?.id}-${tab}`}>
            {tab === "now" && (
              <>
                <p className="font-mono text-muted-foreground text-xs tabular-nums">At {secs(now)}</p>
                {lanes.map((a) => {
                  const s = at(a.id);
                  return (
                    <div className="flex flex-col gap-1 border-b pb-2 last:border-b-0" key={a.id}>
                      <span className="font-medium text-sm">{a.name}</span>
                      <span className={cn("text-xs", s ? "text-foreground/80" : "text-muted-foreground")}>{s ? `${WORD[s.kind]}: ${s.label}` : "Idle"}</span>
                      {s && s.kind !== "wait" && (
                        <span className="h-1 overflow-hidden rounded-full bg-muted">
                          <span className="block h-full rounded-full bg-primary/70" style={{ width: `${((now - s.from) / Math.max(1, (run?.segments.find((x) => keyOf(x) === keyOf(s))?.to ?? s.to) - s.from)) * 100}%` }} />
                        </span>
                      )}
                    </div>
                  );
                })}
                {lastHandoff && (
                  <p className="rounded-lg bg-muted/60 p-2 text-xs">
                    <span className="font-medium">
                      {nameOf(lastHandoff.from)} → {nameOf(lastHandoff.to)}
                    </span>{" "}
                    <span className="text-muted-foreground">{lastHandoff.note}</span>
                  </p>
                )}
              </>
            )}
            {tab === "step" &&
              (step ? (
                <>
                  <p className="flex items-center gap-2 text-xs">
                    <span className={cn("size-2.5 rounded-sm border", TONE[step.kind])} />
                    <span className="text-muted-foreground">
                      {nameOf(step.agent)} · {WORD[step.kind]}
                    </span>
                  </p>
                  <p className="font-medium">{step.label}</p>
                  <dl className="grid grid-cols-3 gap-2 rounded-lg border bg-background p-2 text-xs tabular-nums">
                    <div>
                      <dt className="text-muted-foreground">Took</dt>
                      <dd>{secs(step.to - step.from)}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Tokens</dt>
                      <dd>{step.tokens?.toLocaleString("en") ?? "–"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Cost</dt>
                      <dd>{step.tokens ? money(step.tokens) : "–"}</dd>
                    </div>
                  </dl>
                  {step.detail && <p className="text-pretty text-muted-foreground text-sm">{step.detail}</p>}
                  <div className="flex gap-1">
                    {[-1, 1].map((dir) => {
                      const lane = segments.filter((s) => s.agent === step.agent);
                      const next = lane[lane.findIndex((s) => keyOf(s) === selected) + dir];
                      return (
                        <Button className="flex-1" disabled={!next} key={dir} onClick={() => next && pick(next)} size="sm" variant="outline">
                          {dir === -1 ? "Previous step" : "Next step"}
                        </Button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="py-6 text-center text-muted-foreground text-sm">Click a block to see that step.</p>
              ))}
            {tab === "handoffs" && (
              <ol className="flex flex-col gap-1">
                {handoffs.map((h) => (
                  <li key={`${h.from}-${h.at}`}>
                    <button
                      className={cn("focus-ring flex w-full flex-col gap-0.5 rounded-lg p-2 text-left hover:bg-accent", h.at > now && "opacity-50", h === lastHandoff && "bg-accent")}
                      onClick={() => seekTo(h.at)}
                      type="button"
                    >
                      <span className="flex items-center gap-2 text-xs">
                        <span className="font-mono text-muted-foreground tabular-nums">{secs(h.at)}</span>
                        <span className="font-medium">
                          {nameOf(h.from)} → {nameOf(h.to)}
                        </span>
                      </span>
                      <span className="text-muted-foreground text-xs">{h.note}</span>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </ContentSwap>
        </aside>
      </div>
    </div>
  );
}
