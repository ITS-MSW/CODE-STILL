"use client";

import * as React from "react";

/**
 * The Caesura, the brand's deliberate pause, as shared behaviour:
 *
 * - The cut: where you are in a track or along a line is marked by a small
 *   gap, never a glow. `cutMask` punches that gap out of any element with
 *   a CSS mask, so it reads right on every surface, light or dark.
 * - The beat: a finished state (loaded, thought, sent, saved) holds for a
 *   short beat before it settles. `useBeat` gives that rhythm to anything.
 *
 * Measures live in app/global.css (`--cut`, `--duration-beat`); these are
 * their JS mirrors, kept in sync by hand like lib/motion.ts.
 */
export const caesura = {
  /** Half the gap, in px, matching --cut. */
  cut: 2,
  /** The held beat, in ms, matching --duration-beat. */
  beatMs: 480,
  /** Settling after the beat: no overshoot, the pause does the work. */
  settle: { duration: 0.42, ease: [0.23, 1, 0.32, 1] as const },
} as const;

/**
 * A CSS mask that cuts a gap out of an element at `at` along its main axis.
 * `at` is any CSS length or percentage, usually a custom property
 * (`var(--at)`) the component updates, so the gap moves without re-render.
 * `half` is the gap's half width; `extra` widens it, for a thumb or marker
 * that sits in the gap.
 */
export function cutMask(at: string, { half = "var(--cut)", extra = "0px", vertical = false }: { half?: string; extra?: string; vertical?: boolean } = {}) {
  const from = `calc(${at} - ${half} - ${extra})`;
  const to = `calc(${at} + ${half} + ${extra})`;
  return `linear-gradient(${vertical ? "to top" : "to right"}, #000 ${from}, transparent ${from}, transparent ${to}, #000 ${to})`;
}

export type BeatPhase = "idle" | "active" | "beat" | "settled";

/**
 * The rhythm of something that finishes. `active` is true while it works
 * (loading, thinking, sending). When it turns false the phase holds at
 * "beat" for one beat, then "settled". With `active` false from the start
 * it is "idle", so nothing replays on mount.
 */
export function useBeat(active: boolean, beatMs: number = caesura.beatMs): BeatPhase {
  const [phase, setPhase] = React.useState<BeatPhase>(active ? "active" : "idle");
  const [seen, setSeen] = React.useState(active);
  // Follow `active` during render, as React recommends for derived state.
  if (active !== seen) {
    setSeen(active);
    setPhase(active ? "active" : "beat");
  }
  React.useEffect(() => {
    if (phase !== "beat") return;
    const t = setTimeout(() => setPhase("settled"), beatMs);
    return () => clearTimeout(t);
  }, [phase, beatMs]);
  return phase;
}
