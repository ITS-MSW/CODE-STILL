"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Checkbox } from "@/components/base/checkbox";
import { ChevronDownIcon, SearchIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface FacetOption {
  value: string;
  label: React.ReactNode;
  /** How many results this option would show with the other filters. */
  count: number;
  /** Plain text for searching, when the label isn't a string. */
  text?: string;
  icon?: React.ReactNode;
}

export interface FacetListProps {
  label: string;
  options: FacetOption[];
  value: string[];
  onValueChange: (value: string[]) => void;
  /** Options shown before "Show more". */
  limit?: number;
  defaultOpen?: boolean;
  className?: string;
}

/**
 * One facet of a filter rail: a heading that folds, a checkbox per option
 * with its count, and "Only" on hover to keep just that one. Options
 * that would show nothing dim. Past `limit`, the rest fold behind "Show
 * more", and a search box appears when there are many.
 */
export function FacetList({ label, options, value, onValueChange, limit = 5, defaultOpen = true, className }: FacetListProps) {
  const reduce = useReducedMotion();
  const id = React.useId();
  const [open, setOpen] = React.useState(defaultOpen);
  const [more, setMore] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const found = q ? options.filter((o) => (o.text ?? String(o.label)).toLowerCase().includes(q)) : options;
  // Picked options stay in view even when folded away.
  const shown = more || q ? found : found.filter((o, i) => i < limit || value.includes(o.value));
  const hidden = found.length - shown.length;

  const toggle = (v: string, on: boolean) => onValueChange(on ? [...value, v] : value.filter((x) => x !== v));

  return (
    <div className={cn("flex flex-col", className)} data-slot="facet-list">
      <div className="flex h-7 items-center gap-1">
        <button aria-controls={id} aria-expanded={open} className="focus-ring flex flex-1 items-center gap-1.5 rounded text-left font-medium text-xs" onClick={() => setOpen((o) => !o)} type="button">
          <ChevronDownIcon className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-fast) ease-out", !open && "-rotate-90")} variant="stroke" />
          {label}
          {value.length > 0 && <span className="rounded-full bg-primary/12 px-1.5 text-2xs text-primary tabular-nums">{value.length}</span>}
        </button>
        {value.length > 0 && (
          <button className="focus-ring rounded px-1 text-muted-foreground text-xs hover:text-foreground" onClick={() => onValueChange([])} type="button">
            Clear
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            id={id}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {options.length > limit * 2 && (
              <div className="relative mt-1 mb-1.5">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-muted-foreground" />
                <input
                  aria-label={`Search ${label.toLowerCase()}`}
                  className="h-6 w-full rounded-md border bg-background pr-2 pl-6 text-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search"
                  value={query}
                />
              </div>
            )}
            <ul aria-label={label} className="flex flex-col pb-1">
              {shown.map((o) => {
                const on = value.includes(o.value);
                return (
                  <motion.li className="group relative" initial={false} key={o.value} layout={reduce ? false : "position"} transition={{ duration: duration.base, ease: ease.out }}>
                    {/* oxlint-disable-next-line jsx-a11y/label-has-associated-control */}
                    <label className={cn("flex h-7 cursor-pointer items-center gap-2 rounded-md px-1 text-sm transition-colors duration-(--duration-fast) hover:bg-accent", o.count === 0 && !on && "text-muted-foreground/60")}>
                      <Checkbox checked={on} onCheckedChange={(c) => toggle(o.value, c === true)} />
                      {o.icon}
                      <span className="min-w-0 flex-1 truncate">{o.label}</span>
                      <span className="text-muted-foreground text-xs tabular-nums transition-opacity group-hover:opacity-0">{o.count}</span>
                    </label>
                    <button
                      className="focus-ring absolute top-1/2 right-1 -translate-y-1/2 rounded px-1 text-muted-foreground text-xs opacity-0 transition-opacity hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
                      onClick={() => onValueChange([o.value])}
                      type="button"
                    >
                      Only
                    </button>
                  </motion.li>
                );
              })}
              {q && found.length === 0 && <li className="px-1 py-1 text-muted-foreground text-xs">No match</li>}
            </ul>
            {(hidden > 0 || (more && !q && options.length > limit)) && (
              <button className="focus-ring mb-1 ml-1 rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setMore((m) => !m)} type="button">
                {more ? "Show less" : `Show ${hidden} more`}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
