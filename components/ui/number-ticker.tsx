"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Counts up to `value` once it scrolls into view, then eases between
 * later values. Tabular figures keep the width steady while it moves.
 */
export function NumberTicker({
  className,
  value,
  format = (n) => Math.round(n).toLocaleString("en"),
  duration = 0.8,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  value: number;
  format?: (value: number) => string;
  duration?: number;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();
  const current = React.useRef(0);

  React.useEffect(() => {
    const node = ref.current;
    if (!node || !inView) return;
    if (reduce) {
      current.current = value;
      node.textContent = format(value);
      return;
    }
    const controls = animate(current.current, value, {
      duration,
      ease: ease.out,
      onUpdate: (latest) => {
        current.current = latest;
        node.textContent = format(latest);
      },
    });
    return () => controls.stop();
  }, [value, inView, reduce, duration, format]);

  return (
    <span className={cn("tabular-nums", className)} data-slot="number-ticker" ref={ref} {...props}>
      {format(reduce ? value : 0)}
    </span>
  );
}
