"use client";

import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A pipeline of stages: New, Qualified, Proposal, Won. Stages up to the
 * current one are filled. When `onChange` is set, each stage is a button.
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
  const active = stages.indexOf(value);
  return (
    <div
      aria-label="Stage"
      className={cn("grid auto-cols-fr grid-flow-col gap-1.5", className)}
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
            className={cn(
              "group flex min-w-0 flex-col gap-1.5 rounded-sm text-left outline-none",
              onChange && "cursor-pointer focus-visible:ring-2 focus-visible:ring-ring",
            )}
            key={stage}
            onClick={onChange ? () => onChange(stage) : undefined}
            role={onChange ? "radio" : "listitem"}
            type={onChange ? "button" : undefined}
          >
            <span className="relative h-[3px] overflow-hidden rounded-full bg-border">
              <span
                className={cn(
                  "absolute inset-0 origin-left rounded-full bg-foreground transition-transform duration-(--duration-slow) ease-out",
                  done ? "scale-x-100" : "scale-x-0",
                  onChange && !done && "group-hover:scale-x-100 group-hover:bg-border-strong",
                )}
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
