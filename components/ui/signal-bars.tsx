import type * as React from "react";
import { cn } from "@/lib/utils";

export const PRIORITIES = ["none", "low", "medium", "high", "urgent"] as const;
export type Priority = (typeof PRIORITIES)[number];

const priorityLevel: Record<Priority, number> = { none: 0, low: 1, medium: 2, high: 3, urgent: 4 };

/**
 * Rising bars for a 0-4 level: priority, account health, signal strength.
 * Filled bars take the current text color, empty bars a faint track.
 */
export function SignalBars({
  className,
  level,
  bars = 4,
  label,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { level: number; bars?: number; label: string }) {
  return (
    <span
      aria-label={label}
      className={cn("inline-flex h-3 shrink-0 items-end gap-[2px]", className)}
      data-slot="signal-bars"
      role="img"
      {...props}
    >
      {Array.from({ length: bars }, (_, i) => (
        <span
          className={cn("w-[3px] rounded-[1px]", i < level ? "bg-current" : "bg-current opacity-20")}
          key={i}
          style={{ height: `${((i + 1) / bars) * 100}%` }}
        />
      ))}
    </span>
  );
}

const priorityTone: Record<Priority, string> = {
  none: "text-muted-foreground",
  low: "text-muted-foreground",
  medium: "text-subtle-foreground",
  high: "text-foreground",
  urgent: "text-destructive",
};

/** Priority as bars, with an optional label. Urgent turns red. */
export function PriorityIndicator({
  className,
  priority,
  showLabel = false,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { priority: Priority; showLabel?: boolean }) {
  const name = priority === "none" ? "No priority" : `${priority[0].toUpperCase()}${priority.slice(1)}`;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", priorityTone[priority], className)} {...props}>
      <SignalBars label={`${name} priority`} level={priorityLevel[priority]} />
      {showLabel && <span className="text-subtle-foreground">{name}</span>}
    </span>
  );
}
