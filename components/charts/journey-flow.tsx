"use client";

import * as React from "react";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { settleCss } from "@/components/charts/caesura-shapes";
import { caesura } from "@/lib/caesura";
import { cn } from "@/lib/utils";

export interface JourneyFlowProps {
  /** Each step people go through, largest first. */
  stages: { label: string; value: number }[];
  /** People who stopped after a stage, with the main reason. */
  lost: { from: number; reason: string; value: number }[];
  noun?: string;
  className?: string;
}

type Focus = { kind: "stage"; index: number } | { kind: "lost"; index: number } | null;

const W = 600;
const TOP = 34;
const TALL = 130;
const BAR = 12;
const DROP = 218;
/** How far everything steps away from the step or loss under the pointer: one gap, the cut. */
const PART = caesura.cut * 2;
/** How much of the draw one stage takes to come in; the rest is the stagger. */
const RISE = 0.5;
const n = (v: number) => v.toLocaleString("en-GB");
const MOVE = "transition-[opacity,transform] duration-(--duration-fast) ease-out motion-reduce:transition-none";

/**
 * Where people go between a first tour and a signed membership, and where
 * they leave. The main stream runs left to right; each loss peels off
 * downward with its reason. Point at, or tab to, a step to trace the path
 * that reached it, or at a loss to see how many left there and why; the
 * rest of the flow parts around it, a cut that is also the keyboard's focus
 * mark. Click it, or press Enter, to give it the violet. On load the
 * stages draw in ink, left to right, hold a beat, then the violet settles in.
 */
export function JourneyFlow({ stages, lost, noun = "people", className }: JourneyFlowProps) {
  const [focus, setFocus] = React.useState<Focus>(null);
  const [picked, setPicked] = React.useState<NonNullable<Focus>>({ index: Math.max(0, stages.length - 1), kind: "stage" });
  const { begun, reduce, settled } = useLoadBeat();
  // The violet arrives with the settle.
  const isPicked = (kind: "stage" | "lost", i: number) => settled && picked.kind === kind && picked.index === i;
  /** The draw for the piece at step `at` along the stream (stage i at i). */
  const draw = (at: number, grow = false): React.CSSProperties => {
    const delay = reduce ? 0 : (at / Math.max(1, stages.length - 1)) * chartBeat.drawS * (1 - RISE);
    const length = chartBeat.drawS * RISE;
    return {
      opacity: begun ? 1 : 0,
      transition: `opacity ${length}s var(--ease-out) ${delay.toFixed(3)}s${grow ? `, transform ${length}s var(--ease-out) ${delay.toFixed(3)}s` : ""}`,
      ...(grow ? { transform: begun || reduce ? "none" : "scaleY(0.2)", transformBox: "fill-box" as const, transformOrigin: "top" } : {}),
    };
  };
  // Along the stream: stage i sits at 2i, the loss after it at 2i + 0.5,
  // the flow after it at 2i + 1. Whatever is before the hovered piece steps
  // left, whatever is after it steps right, and the piece itself holds.
  const pivot = !focus ? null : focus.kind === "stage" ? 2 * focus.index : 2 * (lost[focus.index]?.from ?? 0) + 0.5;
  const part = (at: number, self: boolean) => {
    if (pivot === null || self) return undefined;
    return { transform: `translateX(${(at < pivot ? -1 : 1) * PART}px)` };
  };
  const first = stages[0]?.value || 1;
  const h = (v: number) => (v / first) * TALL;
  const gap = (W - 40 - BAR) / (stages.length - 1);
  const x = (i: number) => 20 + i * gap;

  const lit = (kind: "flow" | "stage" | "lost", i: number) => {
    if (!focus) return true;
    if (focus.kind === "stage") return kind === "lost" ? false : kind === "flow" ? i < focus.index : i <= focus.index;
    return kind === "lost" ? i === focus.index : kind === "stage" ? i === lost[focus.index].from : false;
  };
  const dim = (kind: "flow" | "stage" | "lost", i: number) => !lit(kind, i) && "opacity-75";

  const flow = (i: number) => {
    const x1 = x(i) + BAR;
    const x2 = x(i + 1);
    const t = h(stages[i + 1].value);
    const mid = (x1 + x2) / 2;
    return `M${x1} ${TOP} C${mid} ${TOP} ${mid} ${TOP} ${x2} ${TOP} L${x2} ${TOP + t} C${mid} ${TOP + t} ${mid} ${TOP + t} ${x1} ${TOP + t}Z`;
  };
  const drop = (l: JourneyFlowProps["lost"][number]) => {
    const x1 = x(l.from) + BAR;
    const y1 = TOP + h(stages[l.from].value) - h(l.value);
    const y2 = TOP + h(stages[l.from].value);
    const t = h(l.value);
    const end = x1 + gap * 0.45;
    return `M${x1} ${y1} C${end} ${y1} ${end} ${y1} ${end} ${DROP - 12} L${end - t} ${DROP - 12} C${end - t} ${y2} ${end - t} ${y2} ${x1} ${y2}Z`;
  };

  const readout = () => {
    if (focus?.kind === "stage") {
      const s = stages[focus.index];
      return (
        <>
          <span className="font-medium tabular-nums">{n(s.value)}</span>{" "}
          <span className="text-muted-foreground">
            of {n(first)} {noun} reached {s.label.toLowerCase()} · {Math.round((s.value / first) * 100)}%
          </span>
        </>
      );
    }
    if (focus?.kind === "lost") {
      const l = lost[focus.index];
      return (
        <>
          <span className="font-medium tabular-nums">{n(l.value)}</span>{" "}
          <span className="text-muted-foreground">
            stopped after {stages[l.from].label.toLowerCase()} · mostly “{l.reason.toLowerCase()}”
          </span>
        </>
      );
    }
    const end = stages.at(-1);
    return (
      <span className="text-muted-foreground">
        {end ? `${Math.round((end.value / first) * 100)}% of tours became members. ` : ""}Point at a step or a loss
      </span>
    );
  };

  const target = (next: NonNullable<Focus>, label: string) => ({
    "aria-label": label,
    "aria-pressed": picked.kind === next.kind && picked.index === next.index,
    // No focus ring: the flow parting around the focused piece is the mark.
    className: "cursor-pointer outline-none transition-transform duration-(--duration-fast) ease-out motion-reduce:transition-none",
    onBlur: () => setFocus(null),
    onClick: () => setPicked(next),
    onFocus: () => setFocus(next),
    onKeyDown: (event: React.KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      setPicked(next);
    },
    onPointerEnter: () => setFocus(next),
    role: "button" as const,
    tabIndex: 0,
  });

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <p aria-live="polite" className="min-h-5 text-sm">
        {readout()}
      </p>
      <svg className="w-full overflow-visible" onPointerLeave={() => setFocus(null)} viewBox={`0 0 ${W} 250`}>
        {stages.slice(0, -1).map((s, i) => (
          <g key={s.label} style={draw(i + 0.5)}>
            <path className={cn("pointer-events-none", MOVE, dim("flow", i))} d={flow(i)} style={{ fill: "var(--chart-ink-3)", ...part(2 * i + 1, false) }} />
          </g>
        ))}
        {lost.map((l, i) => (
          <g
            key={l.reason}
            {...target({ index: i, kind: "lost" }, `${l.value} stopped after ${stages[l.from].label}: ${l.reason}`)}
            style={part(2 * l.from + 0.5, focus?.kind === "lost" && focus.index === i)}
          >
            <g style={draw(l.from + 0.5)}>
              <path
                className={cn("transition-opacity duration-(--duration-fast) ease-out", dim("lost", i))}
                d={drop(l)}
                style={{
                  ...(isPicked("lost", i) ? { fill: "var(--chart-focus)", fillOpacity: 0.45 } : { fill: "var(--chart-ink-2)" }),
                  transition: `opacity var(--duration-fast) var(--ease-out), ${settleCss("fill")}, ${settleCss("fill-opacity")}`,
                }}
              />
              <text
                className={cn("fill-muted-foreground text-[10px] transition-opacity duration-(--duration-fast)", dim("lost", i))}
                textAnchor="middle"
                x={x(l.from) + BAR + gap * 0.45 - h(l.value) / 2}
                y={DROP + 2}
              >
                {l.reason}
              </text>
              <text className="fill-foreground font-medium text-[10px] tabular-nums" textAnchor="middle" x={x(l.from) + BAR + gap * 0.45 - h(l.value) / 2} y={DROP + 15}>
                −{n(l.value)}
              </text>
            </g>
          </g>
        ))}
        {stages.map((s, i) => (
          <g key={s.label} {...target({ index: i, kind: "stage" }, `${s.label}: ${s.value}`)} style={part(2 * i, focus?.kind === "stage" && focus.index === i)}>
            {/* A wider, invisible target than the thin bar: its labels and a margin. */}
            <rect className="fill-transparent" height={TOP} width={96} x={i === stages.length - 1 ? x(i) + BAR - 96 : x(i)} y={0} />
            <rect className="fill-transparent" height={h(s.value)} width={BAR + 16} x={x(i) - 8} y={TOP} />
            <g style={draw(i, true)}>
              <rect
                className={cn("transition-opacity duration-(--duration-fast) ease-out", dim("stage", i))}
                height={h(s.value)}
                style={{ fill: isPicked("stage", i) ? "var(--chart-focus)" : "var(--chart-ink-1)", transition: `opacity var(--duration-fast) var(--ease-out), ${settleCss("fill")}` }}
                rx={3}
                width={BAR}
                x={x(i)}
                y={TOP}
              />
            </g>
            <g style={draw(i)}>
              <text className="fill-foreground font-medium text-[11px] tabular-nums" textAnchor={i === stages.length - 1 ? "end" : "start"} x={i === stages.length - 1 ? x(i) + BAR : x(i)} y={TOP - 18}>
                {n(s.value)}
              </text>
              <text className="fill-muted-foreground text-[10px]" textAnchor={i === stages.length - 1 ? "end" : "start"} x={i === stages.length - 1 ? x(i) + BAR : x(i)} y={TOP - 6}>
                {s.label}
              </text>
            </g>
          </g>
        ))}
      </svg>
    </div>
  );
}
