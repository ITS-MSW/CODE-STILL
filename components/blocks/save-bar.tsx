"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CheckIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Spinner } from "@/components/base/spinner";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SaveBarProps {
  /** How many fields differ from what was saved. The bar shows while this is above 0. */
  changes: number;
  onSave: () => Promise<void> | void;
  onDiscard: () => void;
  /** Position it yourself; it sits at the bottom of its nearest positioned parent by default. */
  className?: string;
}

/**
 * Rises when a form has unsaved changes and says how many. ⌘S saves from
 * anywhere on the page while it shows. After a save it says so for a
 * moment, then sinks away.
 */
export function SaveBar({ changes, onSave, onDiscard, className }: SaveBarProps) {
  const [state, setState] = React.useState<"idle" | "saving" | "saved">("idle");
  const reduce = useReducedMotion();

  const save = React.useCallback(async () => {
    if (state === "saving") return;
    setState("saving");
    try {
      await onSave();
      setState("saved");
    } catch {
      // A refused save (say, a field to fix) leaves the bar ready to try again.
      setState("idle");
    }
  }, [onSave, state]);

  React.useEffect(() => {
    if (state !== "saved") return;
    const id = setTimeout(() => setState("idle"), 1400);
    return () => clearTimeout(id);
  }, [state]);

  React.useEffect(() => {
    if (changes === 0) return;
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [changes, save]);

  const show = changes > 0 || state !== "idle";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className={cn("absolute inset-x-4 bottom-4 z-20 flex h-12 items-center gap-3 rounded-xl border bg-popover px-4 shadow-lg", className)}
          data-slot="save-bar"
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
          initial={reduce ? false : { opacity: 0, y: 16 }}
          role="status"
          transition={spring.snappy}
        >
          <AnimatePresence initial={false} mode="wait">
            {state === "saved" ? (
              <motion.span animate={{ opacity: 1 }} className="flex items-center gap-2 text-sm" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key="saved">
                <CheckIcon className="size-4 text-success" variant="stroke" /> Saved
              </motion.span>
            ) : (
              <motion.span animate={{ opacity: 1 }} className="text-sm tabular-nums" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key="count">
                {changes} unsaved {changes === 1 ? "change" : "changes"}
              </motion.span>
            )}
          </AnimatePresence>
          {state !== "saved" && (
            <span className="ml-auto flex items-center gap-2">
              <Button disabled={state === "saving"} onClick={onDiscard} size="sm" variant="ghost">
                Discard
              </Button>
              <Button className="relative" disabled={state === "saving"} onClick={() => void save()} size="sm">
                {/* The label keeps its room while the spinner shows, so the button never changes width. */}
                <span className={cn("flex items-center gap-1.5", state === "saving" && "invisible")}>
                  Save <Kbd className="max-sm:hidden">⌘S</Kbd>
                </span>
                {state === "saving" && <Spinner className="absolute inset-0 m-auto size-3.5" />}
              </Button>
            </span>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
