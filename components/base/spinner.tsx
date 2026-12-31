import { Loader2Icon } from "@/components/base/icons";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Loading inside a control, like a button that's signing in, where the
 * Breathing Mark's ‖ would read as a pause icon. For a status that says
 * something is working on its own (a sync, a run, a check), use
 * BreathingMark instead. With reduced motion it fades instead of turning.
 */
export function Spinner({ className, label = "Loading", ...props }: React.ComponentProps<"svg"> & { label?: string }) {
  return (
    <Loader2Icon
      aria-label={label}
      className={cn("size-4 animate-spin motion-reduce:animate-[pulse_2.4s_var(--ease-in-out)_infinite]", className)}
      role="status"
      {...props}
    />
  );
}
