"use client";

import { animate, useMotionValueEvent, useMotionValue, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { BotIcon, PauseIcon, PlayIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export type CrewActivity = "think" | "tool" | "wait" | "write";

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
}

export interface CrewHandoff {
  from: string;
  to: string;
  at: number;
  note: string;
}

export interface AgentCrewProps {
  task: string;
  /** Length of the run, in seconds. */
  length: number;
  agents: CrewAgent[];
  segments: CrewSegment[];
  handoffs: CrewHandoff[];
  className?: string;
}

const TONE: Record<CrewActivity, string> = {
  think: "bg-chart-5/30 border-chart-5/50",
  tool: "bg-chart-1/25 border-chart-1/50",
  wait: "bg-muted border-border",
  write: "bg-chart-2/30 border-chart-2/50",
};
const WORD: Record<CrewActivity, string> = { think: "Thinking", tool: "Using a tool", wait: "Waiting", write: "Writing" };
const ROW = 52;

/**
 * Several agents on one task, side by side in time. Each lane is one agent;
 * the arrows are hand-offs. Scrub the playhead, or press play, and the
 * panel says what every agent was doing at that moment.
 */
export function AgentCrew({ task, length, agents, segments, handoffs, className }: AgentCrewProps) {
  const t = useMotionValue(length * 0.45);
  const [now, setNow] = React.useState(length * 0.45);
  const [playing, setPlaying] = React.useState(false);
  const track = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  useMotionValueEvent(t, "change", (v) => setNow(v));

  React.useEffect(() => {
    if (!playing) return;
    const from = t.get() >= length ? 0 : t.get();
    const controls = animate(t, [from, length], { duration: reduce ? 0 : (length - from) / 6, ease: "linear", onComplete: () => setPlaying(false) });
    return () => controls.stop();
  }, [length, playing, reduce, t]);

  const seek = (clientX: number) => {
    const box = track.current?.getBoundingClientRect();
    if (!box) return;
    setPlaying(false);
    t.set(Math.min(length, Math.max(0, ((clientX - box.left) / box.width) * length)));
  };
  const pct = (s: number) => `${(s / length) * 100}%`;
  const rowOf = (id: string) => agents.findIndex((a) => a.id === id);
  const at = (agent: string) => segments.find((s) => s.agent === agent && s.from <= now && s.to > now);
  const lastHandoff = handoffs.findLast((h) => h.at <= now);

  return (
    <div className={cn("grid items-start gap-4 rounded-2xl border bg-background p-5 lg:grid-cols-[1fr_17rem]", className)}>
      <section className="flex min-w-0 flex-col gap-3">
        <header className="flex items-end justify-between gap-3">
          <div>
            <h1 className="font-semibold text-lg tracking-tight">{task}</h1>
            <p className="text-muted-foreground text-sm">
              {agents.length} agents · {Math.round(length)}s run
            </p>
          </div>
          <Button aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((p) => !p)} size="sm" variant="outline">
            {playing ? <PauseIcon variant="stroke" /> : <PlayIcon variant="stroke" />} {playing ? "Pause" : "Play"}
          </Button>
        </header>

        <div className="grid grid-cols-[8rem_1fr] rounded-xl border bg-card p-3">
          <div className="flex flex-col">
            {agents.map((a) => (
              <div className="flex flex-col justify-center" key={a.id} style={{ height: ROW }}>
                <span className="flex items-center gap-1.5 font-medium text-sm">
                  <BotIcon className="size-3.5 text-muted-foreground" /> {a.name}
                </span>
                <span className="pl-5 text-muted-foreground text-xs">{a.role}</span>
              </div>
            ))}
          </div>
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- scrubbing is a pointer extra; the playhead is a keyboard slider */}
          <div
            className="relative cursor-ew-resize touch-none select-none"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              seek(event.clientX);
            }}
            onPointerMove={(event) => event.buttons && seek(event.clientX)}
            ref={track}
            style={{ height: agents.length * ROW }}
          >
            {agents.map((a, i) => (
              <span aria-hidden className="absolute inset-x-0 border-border/60 border-t" key={a.id} style={{ top: i * ROW + ROW / 2 }} />
            ))}
            {segments.map((s) => (
              <span
                className={cn("absolute h-7 rounded-md border transition-opacity duration-(--duration-fast)", TONE[s.kind], s.to <= now ? "opacity-100" : s.from > now ? "opacity-35" : "opacity-100 ring-2 ring-primary/40")}
                key={`${s.agent}-${s.from}`}
                style={{ left: pct(s.from), top: rowOf(s.agent) * ROW + (ROW - 28) / 2, width: `calc(${pct(s.to - s.from)} - 2px)` }}
                title={`${s.label} (${WORD[s.kind]})`}
              />
            ))}
            <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
              {handoffs.map((h) => {
                const y1 = rowOf(h.from) * ROW + ROW / 2;
                const y2 = rowOf(h.to) * ROW + ROW / 2;
                return (
                  <line
                    className={cn("stroke-foreground transition-opacity duration-(--duration-fast)", h.at <= now ? "opacity-70" : "opacity-15")}
                    key={`${h.from}-${h.at}`}
                    markerEnd="url(#crew-arrow)"
                    strokeDasharray="3 3"
                    strokeWidth={1.25}
                    x1={pct(h.at)}
                    x2={pct(h.at)}
                    y1={y1 + (y2 > y1 ? 14 : -14)}
                    y2={y2 + (y2 > y1 ? -16 : 16)}
                  />
                );
              })}
              <defs>
                <marker id="crew-arrow" markerHeight="6" markerWidth="6" orient="auto-start-reverse" refX="5" refY="3">
                  <path className="fill-foreground" d="M0 0 L6 3 L0 6 Z" />
                </marker>
              </defs>
            </svg>
            <div
              aria-label="Moment in the run"
              aria-valuemax={length}
              aria-valuemin={0}
              aria-valuenow={Math.round(now)}
              aria-valuetext={`${Math.round(now)} seconds`}
              className="focus-ring absolute inset-y-0 -ml-px w-0.5 rounded-full bg-primary"
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") t.set(Math.min(length, now + 1));
                if (event.key === "ArrowLeft") t.set(Math.max(0, now - 1));
              }}
              role="slider"
              style={{ left: pct(now) }}
              tabIndex={0}
            >
              <span className="absolute -top-2 left-1/2 -translate-x-1/2 rounded-full bg-primary px-1.5 font-mono text-2xs text-primary-foreground tabular-nums">{Math.round(now)}s</span>
            </div>
          </div>
        </div>
        <ul className="flex flex-wrap gap-3 text-muted-foreground text-xs">
          {(Object.keys(WORD) as CrewActivity[]).map((k) => (
            <li className="flex items-center gap-1.5" key={k}>
              <span className={cn("size-2.5 rounded-sm border", TONE[k])} /> {WORD[k]}
            </li>
          ))}
        </ul>
      </section>

      <aside aria-label={`At ${Math.round(now)} seconds`} aria-live="polite" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
        <p className="font-mono text-muted-foreground text-xs tabular-nums">At {Math.round(now)}s</p>
        {agents.map((a) => {
          const s = at(a.id);
          return (
            <div className="flex flex-col gap-0.5 border-b pb-2 last:border-b-0" key={a.id}>
              <span className="font-medium text-sm">{a.name}</span>
              <span className={cn("text-xs", s ? "text-foreground/80" : "text-muted-foreground")}>{s ? `${WORD[s.kind]}: ${s.label}` : "Idle"}</span>
            </div>
          );
        })}
        {lastHandoff && (
          <p className="rounded-lg bg-muted/60 p-2 text-xs">
            <span className="font-medium">
              {agents[rowOf(lastHandoff.from)]?.name} → {agents[rowOf(lastHandoff.to)]?.name}
            </span>{" "}
            <span className="text-muted-foreground">{lastHandoff.note}</span>
          </p>
        )}
      </aside>
    </div>
  );
}
