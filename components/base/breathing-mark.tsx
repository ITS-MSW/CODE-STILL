"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { caesura } from "@/lib/caesura";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** One slow breath of the ‖, in seconds: long enough to read as calm, not as loading. */
const BREATH = 2.4;
/** How far each stroke drifts out at the top of a breath, in px. */
const DRIFT = 1.25;

/**
 * The Caesura's "working" mark, in place of a spinner: two short strokes
 * (‖) whose gap opens and closes slowly while `breathing`. When it stops
 * they come to rest together on the settle curve. Pauses while off screen;
 * with reduced motion it breathes in opacity only. Sized by font size, so
 * it sits in a line of text like an icon; colour follows `currentColor`.
 */
export function BreathingMark({ breathing = true, className, label }: { breathing?: boolean; className?: string; /** Read out instead of staying hidden, like "Working". */ label?: string }) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(box);
  const live = breathing && seen;
  const loop = { duration: BREATH, ease: ease.inOut, repeat: Infinity };
  const stroke = (side: -1 | 1) =>
    live
      ? reduce
        ? { animate: { opacity: [1, 0.45, 1], x: 0 }, transition: loop }
        : { animate: { opacity: 1, x: [0, side * DRIFT, 0] }, transition: loop }
      : { animate: { opacity: 1, x: 0 }, transition: reduce ? { duration: 0 } : caesura.settle };
  return (
    <span
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn("inline-flex size-3.5 shrink-0 items-center justify-center gap-0.5", className)}
      ref={box}
      role={label ? "status" : undefined}
    >
      <motion.span className="h-[70%] w-0.5 rounded-full bg-current" initial={false} {...stroke(-1)} />
      <motion.span className="h-[70%] w-0.5 rounded-full bg-current" initial={false} {...stroke(1)} />
    </span>
  );
}
