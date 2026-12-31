"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SearchIcon, XIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ActiveFilter {
  id: string;
  label: string;
  /** How many results would come back if only this filter were removed. */
  without: number;
}

export interface NoResultsProps {
  query: string;
  filters: ActiveFilter[];
  onRemove: (id: string) => void;
  onClearQuery?: () => void;
  /** Results for the words alone, with no filters. */
  withoutFilters: number;
  className?: string;
}

/**
 * An empty search that tells you which filter is in the way. Every
 * active filter becomes a chip that says how many results removing it
 * would bring back, sorted so the one that's hiding the most is first.
 */
export function NoResults({ query, filters, onRemove, onClearQuery, withoutFilters, className }: NoResultsProps) {
  const reduce = useReducedMotion();
  const ranked = filters.toSorted((a, b) => b.without - a.without);
  const best = ranked[0];

  return (
    <div className={cn("flex flex-col items-center gap-5 rounded-2xl border bg-card px-6 py-10 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <SearchIcon className="size-5" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h2 className="font-semibold text-lg tracking-tight">Nothing matches “{query}” with these filters</h2>
        <p className="text-muted-foreground text-sm">
          {best && best.without > 0 ? (
            <>
              <span className="text-foreground">{best.label}</span> is hiding the most: {best.without} {best.without === 1 ? "result" : "results"} without it.
            </>
          ) : (
            "No single filter is to blame. Try fewer words."
          )}
        </p>
      </div>
      <ul className="flex flex-wrap justify-center gap-2">
        <AnimatePresence initial={false}>
          {ranked.map((f, i) => (
            <motion.li
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              key={f.id}
              layout={!reduce}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <button
                className={cn(
                  "group flex items-center gap-2 rounded-full border py-1 pr-2 pl-3 text-sm transition-colors hover:bg-muted",
                  i === 0 && f.without > 0 && "border-chart-1/50 bg-chart-1/5",
                )}
                onClick={() => onRemove(f.id)}
                type="button"
              >
                {f.label}
                <span className={cn("rounded-full px-1.5 text-xs tabular-nums", f.without ? "bg-chart-1/15 text-chart-1" : "bg-muted text-muted-foreground")}>
                  +{f.without}
                </span>
                <XIcon className="size-3.5 text-muted-foreground group-hover:text-foreground" variant="stroke" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {onClearQuery && withoutFilters > 0 && (
        <button className="text-muted-foreground text-xs transition-colors hover:text-foreground" onClick={onClearQuery} type="button">
          Or clear every filter: {withoutFilters} {withoutFilters === 1 ? "result" : "results"} for “{query}”
        </button>
      )}
    </div>
  );
}
