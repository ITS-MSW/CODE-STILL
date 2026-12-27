"use client";

import { animate, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/**
 * Counts up to `value` once it scrolls into view, then eases between
 * later values. Tabular figures keep the width steady while it moves.
 * Formatting takes `Intl.NumberFormat` options so server components can pass it.
 */
export function NumberTicker({
  className,
  value,
  options,
  locale = "en",
  duration = 0.8,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  value: number;
  options?: Intl.NumberFormatOptions;
  locale?: string;
  duration?: number;
}) {
  const formatter = React.useMemo(
    () => new Intl.NumberFormat(locale, { maximumFractionDigits: 0, ...options }),
    [locale, options],
  );
  const format = formatter.format;
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -40px 0px" });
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
