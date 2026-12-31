"use client";

import type * as React from "react";
import { cn } from "@/lib/utils";
import { Radio } from "./radio-group";

/**
 * A selectable card for plan pickers and option lists. Place inside
 * <RadioGroup>; the whole card is the hit area. The checked card reads by
 * its darker edge and dot, not a shadow.
 */
export function RadioCard({
  className,
  value,
  disabled,
  children,
  ...props
}: React.ComponentProps<"label"> & { value: string; disabled?: boolean }) {
  return (
    <label
      className={cn(
        "relative flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-background px-3.5 py-3 text-sm",
        "transition-[border-color] duration-(--duration-fast) ease-out",
        "hover:border-border-strong has-data-checked:border-foreground/70",
        "has-focus-visible:ring-2 has-focus-visible:ring-ring has-data-disabled:cursor-not-allowed has-data-disabled:opacity-60",
        className,
      )}
      data-slot="radio-card"
      {...props}
    >
      <Radio className="focus-visible:ring-0" disabled={disabled} value={value} />
      <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
    </label>
  );
}

export function RadioCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 flex-1 flex-col gap-0.5", className)} {...props} />;
}

export function RadioCardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("truncate font-medium text-foreground", className)} {...props} />;
}

export function RadioCardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("truncate text-muted-foreground text-xs", className)} {...props} />;
}

/** The trailing price or meta column, right-aligned. */
export function RadioCardAside({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex shrink-0 flex-col items-end gap-0.5 text-right", className)} {...props} />;
}
