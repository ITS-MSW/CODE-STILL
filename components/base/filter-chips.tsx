"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FilterChip<T extends string> {
  value: T;
  label: React.ReactNode;
  /** Shown after the label. Counts of 0 fade so empty filters read as empty. */
  count?: number;
}

type Single<T extends string> = { multiple?: false; value: T | null; onValueChange: (value: T | null) => void };
type Many<T extends string> = { multiple: true; value: T[]; onValueChange: (value: T[]) => void };

interface Shared<T extends string> {
  options: FilterChip<T>[];
  /** Label for the chip that clears the filter. Leave out for no such chip. */
  all?: string;
  "aria-label": string;
  className?: string;
}

export type FilterChipsProps<T extends string> = Shared<T> & (Single<T> | Many<T>);

/** The picked look's glide between chips: the house pace, settling without bounce. */
const GLIDE = { duration: duration.slow, ease: ease.out } as const;

/**
 * A row of filters you switch with one click. One at a time by default, or
 * several with `multiple`. The selected look glides between chips, and
 * counts dim when a filter would show nothing.
 */
export function FilterChips<T extends string>(props: Shared<T> & Single<T>): React.ReactElement;
export function FilterChips<T extends string>(props: Shared<T> & Many<T>): React.ReactElement;
export function FilterChips<T extends string>(props: FilterChipsProps<T>) {
  const { options, all, className } = props;
  const id = React.useId();
  const reduce = useReducedMotion();
  const picked = (v: T) => (props.multiple ? props.value.includes(v) : props.value === v);
  const none = props.multiple ? props.value.length === 0 : props.value === null;

  const toggle = (v: T) => {
    if (props.multiple) props.onValueChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v]);
    else props.onValueChange(props.value === v ? null : v);
  };
  const clear = () => (props.multiple ? props.onValueChange([]) : props.onValueChange(null));

  const chip = (key: string, on: boolean, onClick: () => void, children: React.ReactNode, count?: number) => (
    <button
      aria-pressed={on}
      className={cn(
        "focus-ring relative inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs transition-[color,opacity] duration-(--duration-fast)",
        on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
        count === 0 && !on && "opacity-45",
      )}
      key={key}
      onClick={onClick}
      type="button"
    >
      {on && (
        <motion.span
          className="absolute inset-0 rounded-full border border-border-strong bg-card"
          layoutId={props.multiple ? undefined : `${id}-chip`}
          transition={reduce ? { duration: 0 } : GLIDE}
        />
      )}
      <span className="relative inline-flex items-center gap-1.5 [&_svg]:shrink-0">{children}</span>
      {count !== undefined && <span className="relative font-mono text-2xs tabular-nums">{count}</span>}
    </button>
  );

  return (
    <div aria-label={props["aria-label"]} className={cn("flex flex-wrap items-center gap-1", className)} data-slot="filter-chips" role="group">
      {all !== undefined && chip("__all", none, clear, all)}
      {options.map((o) => chip(o.value, picked(o.value), () => toggle(o.value), o.label, o.count))}
    </div>
  );
}
