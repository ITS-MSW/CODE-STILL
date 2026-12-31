"use client";

import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { buttonVariants } from "@/components/base/button";
import { CheckIcon } from "@/components/base/icons";
import { caesura, useBeat } from "@/lib/caesura";
import { duration } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Phase = "idle" | "breathing" | "done" | "stopped" | "undone";

/** How long the ‖ stays before it folds back into the button. */
const UNDO_MS = 5000;
/** How long "Stopped" or "Taken back" shows before the button rests. */
const NOTE_MS = 1500;
/** The breath fills evenly, easing only at its ends, so it reads as a held breath, not a load. */
const BREATH_EASE = [0.45, 0, 0.6, 1] as const;

/**
 * The Caesura, a pause before a response. Use it for actions that send,
 * pay or delete: anything that is hard to take back once it leaves.
 *
 * One button that changes shape instead of swapping pieces:
 * - Press: it rounds into a pill, the label morphs to the pending wording,
 *   and a breath fills it from the left. Press again, or Escape, to stop.
 * - The breath completes: the action runs and the label morphs to the past
 *   tense. It holds for one beat, then a ‖ splits off the button's right
 *   edge as the way back. The ‖ drains over five seconds; hovering or
 *   focusing it holds it.
 * - Then the ‖ folds back into the button and the button rests.
 *
 * Every move settles on the Caesura's settle curve, without overshoot.
 *
 * Keyboard: Enter or Space presses, Escape stops the breath, Tab reaches
 * the ‖ Undo. The state is read out through a polite live region.
 */
export function CaesuraButton({
  children,
  pending,
  done,
  stopped = "Stopped, nothing happened",
  undone = "Taken back",
  onAct,
  onUndo,
  breath = 1600,
  variant = "default",
  size = "default",
  disabled,
  className,
}: {
  children: React.ReactNode;
  /** The label while it breathes, like "Sending". */
  pending: string;
  /** The label once it has happened, like "Sent". */
  done: string;
  stopped?: string;
  undone?: string;
  onAct: () => void;
  onUndo?: () => void;
  /** How long the breath lasts before the action runs, in ms. */
  breath?: number;
  variant?: "default" | "destructive";
  size?: "sm" | "default" | "lg";
  disabled?: boolean;
  className?: string;
}) {
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [held, setHeld] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduce = useReducedMotion();
  // The past tense holds for a beat before the ‖ splits off.
  const rhythm = useBeat(phase === "breathing");
  const landed = rhythm === "settled";

  const later = (ms: number, next: () => void) => {
    clearTimeout(timer.current ?? undefined);
    timer.current = setTimeout(next, ms);
  };
  React.useEffect(() => () => clearTimeout(timer.current ?? undefined), []);

  // Once it has split off, the ‖ drains while nobody is holding it, then folds away.
  React.useEffect(() => {
    if (phase !== "done" || held || !landed) return;
    const drain = setTimeout(() => setPhase("idle"), UNDO_MS);
    return () => clearTimeout(drain);
  }, [phase, held, landed]);

  const stop = () => {
    setPhase("stopped");
    later(NOTE_MS, () => setPhase("idle"));
  };
  const press = () => {
    if (phase === "breathing") return stop();
    if (phase !== "idle") return;
    setPhase("breathing");
    later(breath, () => {
      onAct();
      setPhase("done");
    });
  };
  const undo = () => {
    onUndo?.();
    setHeld(false);
    setPhase("undone");
    later(NOTE_MS, () => setPhase("idle"));
  };

  const label =
    phase === "breathing" ? pending : phase === "done" ? done : phase === "stopped" ? stopped : phase === "undone" ? undone : children;
  const pill = phase === "breathing";
  const quiet = phase === "stopped" || phase === "undone";
  const split = phase === "done" && landed && Boolean(onUndo);
  const tone = buttonVariants({ size, variant });
  const announce =
    phase === "breathing"
      ? `${pending}. Press again or Escape to stop.`
      : phase === "done"
        ? `${done}. Undo is there for five seconds.`
        : quiet
          ? String(label)
          : "";

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : caesura.settle}>
      <motion.span className={cn("inline-flex items-center", className)} layout>
        <motion.button
          animate={{ borderRadius: pill ? 999 : split ? "8px 3px 3px 8px" : "8px 8px 8px 8px" }}
          className={cn(
            tone,
            "group/button z-10 overflow-hidden px-3",
            quiet && "border-input bg-card text-muted-foreground shadow-none hover:not-data-disabled:bg-card",
            disabled && "cursor-not-allowed opacity-50",
          )}
          data-variant={quiet ? undefined : variant}
          disabled={disabled}
          initial={false}
          layout
          onClick={press}
          onKeyDown={(event) => {
            if (event.key === "Escape" && phase === "breathing") {
              event.preventDefault();
              stop();
            }
          }}
          type="button"
        >
          <AnimatePresence>
            {pill && (
              <motion.span
                animate={{ scaleX: 1 }}
                aria-hidden
                className="absolute inset-0 origin-left border-current/40 border-r bg-current/16"
                exit={{ opacity: 0, transition: { duration: duration.base } }}
                initial={{ scaleX: reduce ? 1 : 0 }}
                transition={{ duration: breath / 1000, ease: BREATH_EASE }}
              />
            )}
          </AnimatePresence>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              className="relative inline-flex items-center gap-1.5"
              exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
              initial={reduce ? false : { opacity: 0, y: 8, filter: "blur(3px)" }}
              key={phase}
              layout="position"
            >
              {phase === "done" && <CheckIcon className="size-3.5" variant="stroke" />}
              {label}
              {pill && <span className="font-normal opacity-70">· stop</span>}
            </motion.span>
          </AnimatePresence>
        </motion.button>
        <AnimatePresence>
          {split && (
            <motion.button
              animate={{ opacity: 1, x: 0, scale: 1, marginLeft: 3 }}
              className={cn(tone, "gap-1.5 overflow-hidden rounded-l-[3px] rounded-r-lg px-2.5")}
              exit={{ opacity: 0, x: -12, scale: 0.85, marginLeft: -24 }}
              initial={{ opacity: 0, x: -12, scale: 0.85, marginLeft: -24 }}
              key="undo"
              layout
              onBlur={() => setHeld(false)}
              onClick={undo}
              onFocus={() => setHeld(true)}
              onPointerEnter={() => setHeld(true)}
              onPointerLeave={() => setHeld(false)}
              title="Undo"
              type="button"
            >
              <CaesuraMark />
              Undo
              <motion.span
                animate={{ scaleX: held ? 1 : 0 }}
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-current/50"
                initial={{ scaleX: 1 }}
                key={held ? "held" : "drain"}
                transition={held || reduce ? { duration: duration.base } : { duration: UNDO_MS / 1000, ease: "linear" }}
              />
            </motion.button>
          )}
        </AnimatePresence>
        <span aria-live="polite" className="sr-only">
          {announce}
        </span>
      </motion.span>
    </MotionConfig>
  );
}

/** The ‖ mark: two short upright strokes, the caesura in verse. */
function CaesuraMark() {
  return (
    <svg aria-hidden className="size-3.5" fill="none" viewBox="0 0 14 14">
      <path d="M5 2.5v9M9 2.5v9" stroke="currentColor" strokeLinecap="round" strokeWidth="1.6" />
    </svg>
  );
}
