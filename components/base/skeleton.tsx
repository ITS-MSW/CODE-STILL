import type React from "react";
import { cn } from "@/lib/utils";

/**
 * A placeholder in the shape of what's loading. It breathes slowly in
 * opacity, on the same 2.4s breath as the Breathing Mark, instead of a
 * shimmer sweeping across: calmer, and it paints nothing as it moves.
 * Placeholders mounted together breathe together.
 */
export function Skeleton({
  className,
  ...props
}: React.ComponentProps<"div">): React.ReactElement {
  return (
    <div
      className={cn("animate-[pulse_2.4s_var(--ease-in-out)_infinite] rounded-sm bg-muted", className)}
      data-slot="skeleton"
      {...props}
    />
  );
}
