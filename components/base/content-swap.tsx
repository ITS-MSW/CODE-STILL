"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type * as React from "react";
import { duration, ease } from "@/lib/motion";

/**
 * Swaps one view for the next with a short fade and lift: the old one
 * leaves upwards, the new one settles in from below. Give it the id of
 * what is showing (a section, a channel, a record). Instant with reduced
 * motion, and on the first render.
 */
export function ContentSwap({ id, className, children }: { id: string; className?: string; children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        className={className}
        exit={{ opacity: 0, transition: { duration: duration.fast * 0.7 }, y: reduce ? 0 : -4 }}
        initial={reduce ? false : { opacity: 0, y: 4 }}
        key={id}
        transition={{ duration: duration.fast, ease: ease.out }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
