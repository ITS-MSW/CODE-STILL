import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A key, drawn like one: its own fill, a visible edge and a deeper
 * bottom lip, so it reads on any surface. Inside a filled (primary or
 * destructive) Button it turns translucent on its own.
 */
export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      className={cn(
        "pointer-events-none inline-flex h-5 min-w-5 select-none items-center justify-center gap-1 rounded-[0.3rem] border border-border-strong bg-popover px-1 font-medium font-sans text-subtle-foreground text-xs shadow-[0_1px_0_var(--border-strong)] [&_svg:not([class*='size-'])]:size-3",
        "in-data-[slot=tooltip-content]:border-background/20 in-data-[slot=tooltip-content]:bg-background/10 in-data-[slot=tooltip-content]:text-background in-data-[slot=tooltip-content]:shadow-none",
        "group-data-[variant=default]/button:border-primary-foreground/25 group-data-[variant=default]/button:bg-primary-foreground/15 group-data-[variant=default]/button:text-primary-foreground group-data-[variant=default]/button:shadow-none",
        "group-data-[variant=destructive]/button:border-current/25 group-data-[variant=destructive]/button:bg-current/15 group-data-[variant=destructive]/button:text-current group-data-[variant=destructive]/button:shadow-none",
        className,
      )}
      data-slot="kbd"
      {...props}
    />
  );
}

export function KbdGroup({ className, ...props }: React.ComponentProps<"kbd">) {
  return <kbd className={cn("inline-flex items-center gap-1", className)} data-slot="kbd-group" {...props} />;
}
