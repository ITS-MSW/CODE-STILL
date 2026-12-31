"use client";

import * as React from "react";
import { buttonVariants } from "@/components/base/button";
import { CheckIcon, ChevronDownIcon } from "@/components/base/icons";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/base/menu";
import { cn } from "@/lib/utils";

export interface SplitAction {
  label: string;
  /** Shown while it runs, like "Sending invoices". */
  running?: string;
  description?: string;
  run: () => Promise<void>;
}

export interface SplitButtonProps {
  /** The main action, then the ones in the menu. */
  actions: [SplitAction, ...SplitAction[]];
  /** About how long an action takes, so the fill paces itself. */
  expectedMs?: number;
  variant?: "default" | "outline";
  className?: string;
}

type Phase = "idle" | "running" | "done";

/**
 * A main action with related ones in a menu beside it.
 *
 * Whichever action runs, the main button says what is happening and fills
 * from left to right while it works, easing toward the end until the
 * action finishes, then completing with a check. Nothing jumps to a
 * spinner, and the button keeps its width.
 */
const DONE = "Done";

export function SplitButton({ actions, expectedMs = 1600, variant = "default", className }: SplitButtonProps) {
  const [main, ...rest] = actions;
  const [phase, setPhase] = React.useState<Phase>("idle");
  const [current, setCurrent] = React.useState<SplitAction>(main);
  const [fill, setFill] = React.useState(0);

  const start = async (action: SplitAction) => {
    if (phase === "running") return;
    setCurrent(action);
    setPhase("running");
    setFill(0);
    // Two frames: let the empty bar paint, then let it ease toward 90%.
    requestAnimationFrame(() => requestAnimationFrame(() => setFill(0.9)));
    try {
      await action.run();
      setFill(1);
      setPhase("done");
      setTimeout(() => {
        setPhase("idle");
        setFill(0);
      }, 1400);
    } catch {
      setPhase("idle");
      setFill(0);
    }
  };

  const text = phase === "running" ? (current.running ?? current.label) : phase === "done" ? DONE : main.label;
  const sizes = [...new Set([main.label, current.running ?? current.label, DONE])];
  const solid = variant === "default";

  return (
    <div className={cn("inline-flex", className)} data-slot="split-button">
      <button
        aria-busy={phase === "running" || undefined}
        className={cn(buttonVariants({ variant }), "relative overflow-hidden rounded-e-none pe-3")}
        onClick={() => void start(main)}
        type="button"
      >
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute inset-0 origin-left motion-reduce:transition-none",
            solid ? "bg-primary-foreground/18" : "bg-primary/10",
            phase === "done" && "opacity-0 transition-opacity delay-700 duration-(--duration-slow)",
          )}
          style={{
            scale: `${fill} 1`,
            transition:
              phase === "running"
                ? `scale ${expectedMs}ms cubic-bezier(0.1, 0.6, 0.3, 1)`
                : "scale var(--duration-base) var(--ease-out)",
          }}
        />
        {/* Every label this run can show sits in one cell, so the button keeps the widest width instead of jumping. */}
        <span className="relative grid">
          {sizes.map((label) => (
            <span aria-hidden className="invisible col-start-1 row-start-1 flex items-center justify-center gap-1.5" key={label}>
              {label === DONE && <CheckIcon variant="stroke" />}
              {label}
            </span>
          ))}
          <span className="col-start-1 row-start-1 flex items-center justify-center gap-1.5">
            {phase === "done" && <CheckIcon variant="stroke" />}
            <span aria-live="polite">{text}</span>
          </span>
        </span>
      </button>
      <Menu>
        <MenuTrigger
          aria-label="More actions"
          disabled={phase === "running"}
          render={
            <button
              className={cn(
                buttonVariants({ size: "icon", variant }),
                "-ms-px rounded-s-none",
                solid && "border-s-primary-foreground/20",
              )}
              type="button"
            />
          }
        >
          <ChevronDownIcon variant="stroke" />
        </MenuTrigger>
        <MenuContent align="end" className="w-64">
          {rest.map((action) => (
            <MenuItem className="h-auto flex-col items-start gap-0.5 py-1.5" key={action.label} onClick={() => void start(action)}>
              <span className="font-medium">{action.label}</span>
              {action.description && <span className="text-muted-foreground text-xs">{action.description}</span>}
            </MenuItem>
          ))}
        </MenuContent>
      </Menu>
    </div>
  );
}
