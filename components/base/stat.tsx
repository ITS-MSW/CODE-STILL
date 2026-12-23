import type * as React from "react";
import { cn } from "@/lib/utils";

/** A metric: label on top, the value large, a hint below. */
export function Stat({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex min-w-0 flex-col gap-1", className)} data-slot="stat" {...props} />;
}

export function StatLabel({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("truncate text-muted-foreground text-sm", className)} data-slot="stat-label" {...props} />
  );
}

export function StatValue({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex items-baseline gap-2 font-medium text-[1.375rem] text-foreground tabular-nums leading-7 tracking-tighter",
        className,
      )}
      data-slot="stat-value"
      {...props}
    />
  );
}

/** The line under the value. `tone` colors it for overdue or growth. */
export function StatHint({
  className,
  tone = "muted",
  ...props
}: React.ComponentProps<"div"> & { tone?: "muted" | "positive" | "negative" | "warning" }) {
  return (
    <div
      className={cn(
        "truncate text-xs",
        tone === "muted" && "text-muted-foreground",
        tone === "positive" && "text-success-foreground",
        tone === "negative" && "text-destructive-foreground",
        tone === "warning" && "text-warning-foreground",
        className,
      )}
      data-slot="stat-hint"
      {...props}
    />
  );
}
