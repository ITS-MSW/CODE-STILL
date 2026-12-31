"use client";

import type { Transition } from "motion/react";
import { useReducedMotion } from "motion/react";
import * as React from "react";
import { type BeatPhase, caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";

/**
 * The Caesura for charts made of shapes (slices, rings, cells, dots,
 * gauges), where the cut is a gap around a thing rather than through a
 * line:
 *
 * - `ClearanceMask` cuts one gap's clearance around a shape out of
 *   whatever it masks, so the hovered slice or a gauge's value stands
 *   apart in a pause, on any surface.
 * - `FrameCut` cuts a thin frame into a cell, the hovered cell's mark.
 * - `useArrival` gives a chart its load rhythm: it draws, holds one beat,
 *   then settles.
 */

/** How long a chart takes to draw on load, in seconds: two panel lengths, a pen rather than a wipe. */
export const DRAW_S = duration.panel * 2;

/** The draw as a Motion transition, for engines that take one (bklit's `enterTransition`). */
export const drawTransition: Transition = { duration: DRAW_S, ease: ease.inOut, type: "tween" };

/** The settle as a CSS transition value for `property`. */
export const settleCss = (property: string) => `${property} ${caesura.settle.duration}s var(--ease-out)`;

/**
 * Stroke width that, drawn black in a mask around a shape, leaves a
 * clearance of one gap (twice `--cut`) on every side. Pass the shape's own
 * stroke width for a stroked path; leave it at 0 for a filled one.
 */
export const clearance = (ownStroke = 0) => ownStroke + caesura.cut * 4;

/** Fades a cut in or out; quick, because hover is frequent. */
export const cutFade = (open: boolean): React.CSSProperties => ({
  opacity: open ? 1 : 0,
  transition: "opacity var(--duration-fast) var(--ease-out)",
});

/**
 * A mask that keeps everything in `box` except the clearance around its
 * children. Draw the shapes to cut around as children: they are filled and
 * stroked black, so pass `strokeWidth={clearance()}` (or set it on each).
 * Give a child `style={cutFade(open)}` to open and close its cut.
 */
export function ClearanceMask({
  id,
  box,
  strokeWidth = clearance(),
  children,
}: {
  id: string;
  box: { x: number; y: number; width: number; height: number };
  strokeWidth?: number;
  children: React.ReactNode;
}) {
  return (
    <mask height={box.height} id={id} maskUnits="userSpaceOnUse" width={box.width} x={box.x} y={box.y}>
      <rect fill="white" height={box.height} width={box.width} x={box.x} y={box.y} />
      <g fill="black" stroke="black" strokeLinecap="round" strokeLinejoin="round" strokeWidth={strokeWidth}>
        {children}
      </g>
    </mask>
  );
}

/**
 * A mask that cuts a thin frame into one rectangle: a gap of `--cut`,
 * inset by `--cut` from its edge, so the cell reads as a frame around its
 * own core. Point the cell's `mask` at `id`.
 */
export function FrameCut({ id, x, y, width, height, radius = 0 }: { id: string; x: number; y: number; width: number; height: number; radius?: number }) {
  const at = caesura.cut + caesura.cut / 2;
  return (
    <mask height={height} id={id} maskUnits="userSpaceOnUse" width={width} x={x} y={y}>
      <rect fill="white" height={height} rx={radius} width={width} x={x} y={y} />
      <rect
        fill="none"
        height={Math.max(0, height - at * 2)}
        rx={Math.max(0, radius - at)}
        stroke="black"
        strokeWidth={caesura.cut}
        width={Math.max(0, width - at * 2)}
        x={x + at}
        y={y + at}
      />
    </mask>
  );
}

const SOLID = "linear-gradient(#000, #000)";

/**
 * The same frame cut for an HTML box, as CSS mask layers: the outer frame
 * (four edges, `--cut` thick) and the core inside the gap. Works on any
 * surface, since it is a mask and not a painted ring.
 */
export function frameCutStyle(on: boolean): React.CSSProperties {
  if (!on) return {};
  const edge = "var(--cut)";
  const core = "calc(100% - var(--cut) * 4)";
  const mask = [SOLID, SOLID, SOLID, SOLID, SOLID].join(", ");
  return {
    maskImage: mask,
    maskPosition: "top, bottom, left, right, center",
    maskRepeat: "no-repeat",
    maskSize: `100% ${edge}, 100% ${edge}, ${edge} 100%, ${edge} 100%, ${core} ${core}`,
  };
}

/**
 * Tones for a chart that is still arriving: the focus series holds an ink
 * until the beat has passed, then takes its violet. Only the focus changes,
 * so the settle is one colour arriving, not the whole palette shuffling.
 */
export function holdFocus(tones: Record<string, string>, focus: string, settled: boolean): Record<string, string> {
  return settled || !(focus in tones) ? tones : { ...tones, [focus]: "var(--chart-ink-2)" };
}

export interface Arrival {
  /** False only on the first paint, so CSS transitions have a start to leave from. */
  begun: boolean;
  /** drawing ("active"), holding the beat, then "settled". */
  stage: BeatPhase;
  /** True once the beat has passed: values are read, colour comes in. */
  settled: boolean;
  /** True once the settle itself has run, so later moves can use their own, quicker timing. */
  landed: boolean;
  /** True while the chart draws (never under reduced motion). */
  drawing: boolean;
  reduce: boolean;
  /** The draw for engines that take an enter transition: none under reduced motion. */
  enter: Transition;
}

const NO_DRAW: Transition = { duration: 0 };
const UNDRAWN = Symbol("undrawn");

/**
 * A chart's load rhythm. It draws for `drawMs` (under reduced motion there
 * is no draw, only a short pause), holds one beat, then settles. Change
 * `replay` to run it again. Same rhythm as caesura-layer's `useLoadBeat`,
 * for charts made of shapes.
 */
export function useArrival(drawMs: number = DRAW_S * 1000, replay?: unknown): Arrival {
  const reduce = Boolean(useReducedMotion());
  const [begun, setBegun] = React.useState(false);
  const [drawn, setDrawn] = React.useState<unknown>(UNDRAWN);
  const drawing = drawn !== replay;
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setBegun(true));
    const t = setTimeout(() => setDrawn(replay), reduce ? duration.base * 1000 : drawMs);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(t);
    };
  }, [drawMs, reduce, replay]);
  const stage = useBeat(drawing);
  const settled = stage === "settled";
  const [landedAt, setLandedAt] = React.useState<BeatPhase | null>(null);
  React.useEffect(() => {
    if (!settled) return;
    const t = setTimeout(() => setLandedAt("settled"), caesura.settle.duration * 1000);
    return () => clearTimeout(t);
  }, [settled]);
  const landed = settled && landedAt === "settled";
  return { begun, drawing: drawing && !reduce, enter: reduce ? NO_DRAW : drawTransition, landed, reduce, settled, stage };
}

