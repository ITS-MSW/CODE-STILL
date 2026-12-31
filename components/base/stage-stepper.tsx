"use client";

import { useReducedMotion } from "motion/react";
import * as React from "react";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** The whole run takes this long however many stages it crosses, so a far move is no slower than a near one. */
const RUN_MS = duration.slow * 1000;
const OUT = `cubic-bezier(${ease.out.join(", ")})`;

/**
 * A pipeline of stages: New, Qualified, Proposal, Won. Stages up to the
 * current one are filled. When `onChange` is set, each stage is a button.
 *
 * The bars read as one line cut into stages (the Caesura cut). Moving to
 * another stage sends the ink run across the cuts as one piece, stage by
 * stage, in the same time however far it goes, instead of filling every
 * bar at once. Hovering a stage ahead tints its bar.
 */
export function StageStepper({
  className,
  stages,
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<"div">, "onChange"> & {
  stages: readonly string[];
  value: string;
  onChange?: (stage: string) => void;
}) {
  const reduce = useReducedMotion();
  const active = stages.indexOf(value);
  // Where the run last came from, followed during render so the sweep knows its direction.
  const [seen, setSeen] = React.useState(active);
  const [from, setFrom] = React.useState(active);
  if (active !== seen) {
    setFrom(seen);
    setSeen(active);
  }
  const lo = Math.min(from, active);
  const hi = Math.max(from, active);
  const crossing = hi - lo;
  const step = crossing > 0 ? RUN_MS / crossing : 0;

  /** The bar at `i` changes when it lies between the old and new stage; it waits its turn in the sweep. */
  const timing = (i: number): React.CSSProperties | undefined => {
    if (reduce || i <= lo || i > hi) return undefined;
    const turn = active > from ? i - lo - 1 : hi - i;
    const last = turn === crossing - 1;
    return { transitionDelay: `${turn * step}ms`, transitionDuration: `${step}ms`, transitionTimingFunction: last ? OUT : "linear" };
  };

  return (
    <div
      aria-label="Stage"
      className={cn("grid auto-cols-[minmax(0,1fr)] grid-flow-col gap-1.5", className)}
      data-slot="stage-stepper"
      role={onChange ? "radiogroup" : "list"}
      {...props}
    >
      {stages.map((stage, i) => {
        const done = i <= active;
        const Tag = onChange ? "button" : "div";
        return (
          <Tag
            aria-checked={onChange ? i === active : undefined}
            className={cn("group flex min-w-0 flex-col gap-1.5 rounded-sm text-left", onChange && "focus-ring cursor-pointer")}
            key={stage}
            onClick={onChange ? () => onChange(stage) : undefined}
            role={onChange ? "radio" : "listitem"}
            title={stage}
            type={onChange ? "button" : undefined}
          >
            {/* Bars reach 1px into the column gap on each side, so the gap between them is the cut. */}
            <span className="relative -mx-px h-[3px] overflow-hidden rounded-full bg-border group-first:ml-0 group-last:mr-0">
              {onChange && !done && (
                <span
                  className="absolute inset-0 bg-border-strong opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100"
                />
              )}
              <span
                className={cn(
                  "absolute inset-0 origin-left bg-foreground transition-transform duration-(--duration-slow) ease-out motion-reduce:transition-none",
                  done ? "scale-x-100" : "scale-x-0",
                )}
                style={timing(i)}
              />
            </span>
            <span
              className={cn(
                "truncate text-xs transition-colors duration-(--duration-fast)",
                i === active ? "font-medium text-foreground" : "text-muted-foreground",
              )}
            >
              {stage}
            </span>
          </Tag>
        );
      })}
    </div>
  );
}
