"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Kbd } from "@/components/base/kbd";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SelectionBarProps {
  /** How many items are picked. The bar shows while this is above 0. */
  count: number;
  /** What one item is called, like "invoice". An "s" is added for more. */
  noun: string;
  /** The plural, when adding "s" is wrong ("companies"). */
  plural?: string;
  /** A short fact about the picked items, like their total. */
  summary?: React.ReactNode;
  onClear: () => void;
  /** The actions for the picked items. */
  children: React.ReactNode;
  className?: string;
}

/**
 * Rises from the bottom of a list once something is picked, says how many,
 * and holds what you can do with all of them. Escape clears the selection.
 */
export function SelectionBar({ count, noun, plural, summary, onClear, children, className }: SelectionBarProps) {
  const reduce = useReducedMotion();

  React.useEffect(() => {
    if (count === 0) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !(event.target as HTMLElement).closest("input, textarea, [role=dialog], [role=menu], [role=listbox]")) onClear();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, onClear]);

  return (
    <AnimatePresence>
      {count > 0 && (
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className={cn("sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-xl border bg-popover px-4 py-2.5 shadow-lg", className)}
          data-slot="selection-bar"
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          transition={spring.snappy}
        >
          <p aria-live="polite" className="text-sm">
            <span className="font-medium tabular-nums">
              {count} {count === 1 ? noun : (plural ?? `${noun}s`)}
            </span>
            {summary && <span className="text-muted-foreground tabular-nums"> · {summary}</span>}
          </p>
          <div className="ml-auto flex items-center gap-2">
            <button className="focus-ring flex h-7 items-center gap-1.5 rounded-md px-2 text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:text-foreground" onClick={onClear} type="button">
              Clear <Kbd className="max-sm:hidden">Esc</Kbd>
            </button>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
