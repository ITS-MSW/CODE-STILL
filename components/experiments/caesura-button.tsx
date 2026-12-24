"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { cn } from "@/lib/utils";

/**
 * EXPERIMENT: the Caesura. An action that sends, pays or deletes takes a
 * visible breath before it happens: a thin line draws across the button,
 * and pressing again (or Escape) cuts it off. When it does happen, a ‖
 * mark stays beside the button for a few seconds as the way back.
 * Shown on /experiments only; not used by the library yet.
 */
export function CaesuraButton({
  children,
  pending,
  onAct,
  onUndo,
  breath = 1400,
  variant = "default",
}: {
  children: React.ReactNode;
  /** What the button says while it breathes, like "Sending". */
  pending: string;
  onAct: () => void;
  onUndo?: () => void;
  breath?: number;
  variant?: "default" | "destructive";
}) {
  const [state, setState] = React.useState<"idle" | "breathing" | "done" | "stopped">("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduce = useReducedMotion();

  React.useEffect(() => () => clearTimeout(timer.current ?? undefined), []);

  const stop = () => {
    clearTimeout(timer.current ?? undefined);
    setState("stopped");
    timer.current = setTimeout(() => setState("idle"), 1600);
  };
  const press = () => {
    if (state === "breathing") return stop();
    setState("breathing");
    timer.current = setTimeout(() => {
      onAct();
      setState("done");
      timer.current = setTimeout(() => setState("idle"), 5000);
    }, breath);
  };

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        aria-live="polite"
        className="relative overflow-hidden"
        onClick={press}
        onKeyDown={(event) => {
          if (event.key === "Escape" && state === "breathing") stop();
        }}
        variant={variant}
      >
        {state === "breathing" ? `${pending}… press to stop` : state === "stopped" ? "Stopped. Nothing was sent" : children}
        {state === "breathing" && (
          <motion.span
            animate={{ scaleX: 1 }}
            className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-current opacity-70"
            initial={{ scaleX: reduce ? 1 : 0 }}
            transition={{ duration: breath / 1000, ease: "linear" }}
          />
        )}
      </Button>
      <AnimatePresence>
        {state === "done" && onUndo && (
          <motion.button
            animate={{ opacity: [1, 1, 0.35] }}
            aria-label="Undo"
            className={cn("rounded-md px-1.5 py-0.5 font-mono text-lg text-muted-foreground leading-none transition-colors hover:bg-muted hover:text-foreground")}
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            onClick={() => {
              clearTimeout(timer.current ?? undefined);
              onUndo();
              setState("idle");
            }}
            title="Undo"
            transition={{ duration: 5, times: [0, 0.6, 1] }}
            type="button"
          >
            ‖
          </motion.button>
        )}
      </AnimatePresence>
    </span>
  );
}
