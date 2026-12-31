"use client";

import { animate, type Easing, type SpringOptions, type Transition, useReducedMotion, useSpring } from "motion/react";
import * as React from "react";
import { type BeatPhase, caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";

/**
 * The Caesura for charts, shared by every chart so they move as one:
 *
 * - The load beat: a chart draws flat and calm, holds one beat, then its
 *   values settle into shape (`useDrawBeat` for a draw that reports its
 *   end, `useLoadBeat` for one on a timer, `useSettle`, `rise`).
 * - The cut: the point or item you're on is a small gap through the marks,
 *   never a dot, a glow or a crosshair light (`CutSheet`).
 *
 * Nothing here reads a chart's context, so SVG charts, HTML charts and
 * sparklines all use the same pieces. Transform and opacity only.
 */
export const chartBeat = {
  /** How flat the marks are drawn before their values settle. */
  drawn: 0.3,
  /** The draw, two panel lengths: long enough to read as a pen, not a wipe. */
  drawS: duration.panel * 2,
  /** A focus fill's strength at the line, fading to nothing at the floor. */
  fill: 0.24,
} as const;

/** True once a chart's values may be read: settled, or never animated. */
export const isSettled = (stage: BeatPhase) => stage === "settled" || stage === "idle";

/**
 * The load rhythm of one chart: "active" while it draws, then the held
 * "beat", then "settled". Call `drawn` when the draw ends.
 */
export function useDrawBeat() {
  const [drawing, setDrawing] = React.useState(true);
  const stage = useBeat(drawing);
  const drawn = React.useCallback(() => setDrawing(false), []);
  return { drawn, settled: isSettled(stage), stage };
}

/** The draw as a Motion transition, for engines that take one (bklit's `enterTransition`). */
export const drawTransition: Transition = { duration: chartBeat.drawS, ease: ease.inOut, type: "tween" };

export interface LoadBeat {
  /** False only on the first paint, so CSS transitions have a start to leave from. */
  begun: boolean;
  /** Drawing ("active"), holding the beat, then "settled". */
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
 * A chart's load rhythm on a timer, for charts drawn by CSS transitions or
 * by an engine that takes an enter transition: it draws for `drawS`
 * seconds (under reduced motion there is no draw, only a short pause),
 * holds one beat, then settles. Change `replay` to run it again.
 */
export function useLoadBeat(drawS: number = chartBeat.drawS, replay?: unknown): LoadBeat {
  const reduce = Boolean(useReducedMotion());
  const [begun, setBegun] = React.useState(false);
  const [drawn, setDrawn] = React.useState<unknown>(UNDRAWN);
  const drawing = drawn !== replay;
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => setBegun(true));
    const t = setTimeout(() => setDrawn(replay), (reduce ? duration.base : drawS) * 1000);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(t);
    };
  }, [drawS, reduce, replay]);
  const stage = useBeat(drawing);
  const settled = isSettled(stage);
  const [landedAt, setLandedAt] = React.useState<BeatPhase | null>(null);
  React.useEffect(() => {
    if (!settled) return;
    const t = setTimeout(() => setLandedAt("settled"), caesura.settle.duration * 1000);
    return () => clearTimeout(t);
  }, [settled]);
  const landed = settled && landedAt === "settled";
  return { begun, drawing: drawing && !reduce, enter: reduce ? NO_DRAW : drawTransition, landed, reduce, settled, stage };
}

/** Motion props for a rising bar: spread them onto a `motion` element. */
export interface RiseProps {
  animate: { opacity?: number; scaleY?: number[] };
  initial: { opacity?: number; scaleY?: number };
  transition: Transition;
}

const RISE_EASE: Easing[] = ["linear", ease.out, "linear", caesura.settle.ease];

/**
 * Motion props for one bar of a set rising on load: bars rise left to
 * right to a flat share of their height, all hold the beat together, then
 * settle to their values. Grows by `scaleY` from the element's own
 * `transform-origin` (set it to the bar's base). Under reduced motion the
 * bar fades in where it belongs.
 */
export function rise(index: number, count: number, reduce: boolean | null, drawS: number = chartBeat.drawS): RiseProps {
  if (reduce) return { animate: { opacity: 1 }, initial: { opacity: 0 }, transition: { duration: duration.base, ease: ease.out } };
  const beat = caesura.beatMs / 1000;
  const total = drawS + beat + caesura.settle.duration;
  // Each bar rises over half the draw; the starts spread over the other half.
  const span = drawS / 2;
  const start = count > 1 ? (index / (count - 1)) * (drawS - span) : 0;
  return {
    animate: { scaleY: [0, 0, chartBeat.drawn, chartBeat.drawn, 1] },
    initial: { scaleY: 0 },
    transition: {
      duration: total,
      ease: RISE_EASE,
      times: [0, start / total, (start + span) / total, (drawS + beat) / total, 1],
    },
  };
}

/** The whole load rhythm of `rise`, in seconds: when values have settled. */
export const riseTotal = (drawS: number = chartBeat.drawS) => drawS + caesura.beatMs / 1000 + caesura.settle.duration;

/**
 * Opens a group of marks to their true values after the beat. While the
 * chart draws and holds, the group sits squashed toward `mid` (a y in the
 * group's space, like the series mean or the baseline); on settle it opens
 * on `caesura.settle`. Picks up from wherever it stands, so an interrupted
 * settle never jumps back, and once open it stays open: a resize or a new
 * focus never replays it. Under reduced motion it starts open.
 */
export function useSettle(ref: React.RefObject<SVGGElement | null>, stage: BeatPhase, mid: number) {
  const reduce = useReducedMotion();
  const open = React.useRef<number | null>(null);
  const from = reduce ? 1 : chartBeat.drawn;
  React.useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    // Scaling about `mid`: translate so it stays put, then squash.
    const squash = (s: number) => g.setAttribute("transform", `translate(0 ${mid * (1 - s)}) scale(1 ${s})`);
    open.current ??= from;
    if (open.current >= 1) {
      g.removeAttribute("transform");
      return;
    }
    if (!isSettled(stage)) {
      squash(open.current);
      return;
    }
    const control = animate(open.current, 1, {
      ...caesura.settle,
      onComplete: () => {
        open.current = 1;
        g.removeAttribute("transform");
      },
      onUpdate: (v) => {
        open.current = v;
        squash(v);
      },
    });
    return () => control.stop();
  }, [from, mid, ref, stage]);
}

export interface CutSheetProps {
  /** The mask's id: apply it with `mask="url(#id)"` on what it cuts. */
  id: string;
  /** The box the marks sit in, in the SVG's user units. */
  x?: number;
  y?: number;
  width: number;
  height: number;
  /** Where the cut is along x, or null for none. Followed on `spring`; the first frame of a hover jumps there. */
  at: number | null;
  /** Whether the cut may show, like once the values have settled. */
  open?: boolean;
  /**
   * Give it to draw the sheet left to right on mount; it's called when the
   * draw ends. Leave it out and the sheet is whole from the start.
   */
  onDrawn?: () => void;
  spring?: SpringOptions;
  /**
   * Cut around an item this wide instead of through a point: two gaps,
   * one at each edge, so the item stands apart from its neighbours.
   */
  around?: number;
  /** How far the sheet reaches past the box, for stroke caps and widths. */
  bleed?: number;
}

const SPRING: SpringOptions = { damping: 30, stiffness: 300 };

/**
 * An SVG mask that does both halves of the Caesura on the marks it covers:
 * a sheet that draws left to right as a chart loads (a scale, so only a
 * transform moves), and a gap of `2 × --cut` punched where the pointer is.
 * The gap's place is the `--at` custom property on the gap itself, written
 * by a spring outside React, so it follows the pointer without a render.
 */
export function CutSheet({ id, x = 0, y = 0, width, height, at, open = true, onDrawn, spring = SPRING, around, bleed = 12 }: CutSheetProps) {
  const reduce = useReducedMotion();
  const gap = React.useRef<SVGGElement>(null);
  const sheet = React.useRef<SVGRectElement>(null);
  const done = React.useRef(onDrawn);
  const draws = React.useRef(onDrawn !== undefined);
  const left = React.useRef(x - bleed);
  React.useEffect(() => {
    done.current = onDrawn;
    left.current = x - bleed;
  });

  // The draw: the sheet's width is a scale about its left edge.
  React.useLayoutEffect(() => {
    const el = sheet.current;
    if (!el || !draws.current) return;
    if (reduce) {
      el.removeAttribute("transform");
      const t = setTimeout(() => done.current?.(), duration.base * 1000);
      return () => clearTimeout(t);
    }
    const scale = (v: number) => el.setAttribute("transform", `translate(${left.current} 0) scale(${v} 1) translate(${-left.current} 0)`);
    scale(0);
    const control = animate(0, 1, {
      duration: chartBeat.drawS,
      ease: ease.inOut,
      onComplete: () => {
        el.removeAttribute("transform");
        done.current?.();
      },
      onUpdate: scale,
    });
    return () => control.stop();
  }, [reduce]);

  const pos = useSpring(at ?? 0, spring);
  const shown = React.useRef(false);
  React.useEffect(() => pos.on("change", (v) => gap.current?.style.setProperty("--at", `${v}px`)), [pos]);
  React.useEffect(() => {
    if (at === null) {
      shown.current = false;
      return;
    }
    if (!shown.current || reduce) {
      pos.jump(at);
      gap.current?.style.setProperty("--at", `${at}px`);
    } else pos.set(at);
    shown.current = true;
  }, [at, pos, reduce]);

  const box = { height: height + bleed * 2, width: width + bleed * 2, x: x - bleed, y: y - bleed };
  const half = caesura.cut;
  const edges = around === undefined ? [0] : [-around / 2, around / 2];
  return (
    <mask {...box} id={id} maskUnits="userSpaceOnUse">
      <rect {...box} fill="white" ref={sheet} />
      <g
        ref={gap}
        style={{
          opacity: open && at !== null ? 1 : 0,
          transform: "translateX(var(--at, 0px))",
          transition: "opacity var(--duration-fast) var(--ease-out)",
        }}
      >
        {edges.map((e) => (
          <rect fill="black" height={box.height} key={e} width={half * 2} x={e - half} y={box.y} />
        ))}
      </g>
    </mask>
  );
}
