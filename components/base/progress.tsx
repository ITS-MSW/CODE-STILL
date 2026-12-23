import {
  ProgressIndicator,
  ProgressLabel as ProgressLabelPrimitive,
  Progress as ProgressPrimitive,
  ProgressTrack,
  ProgressValue as ProgressValuePrimitive,
} from "@ui-sdk/react/progress";
import type * as React from "react";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/** How far a task has come. Leave out the value while it's unknown. */
export function Progress({ className, children, ...props }: WithChildren<typeof ProgressPrimitive>) {
  return (
    <ProgressPrimitive className={cn("flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5", className)} {...props}>
      {children}
      <ProgressTrack className="h-1.5 w-full basis-full overflow-hidden rounded-full bg-muted">
        <ProgressIndicator className="h-full rounded-full bg-primary transition-[width] duration-(--duration-panel) ease-out data-indeterminate:w-1/3 data-indeterminate:animate-pulse motion-reduce:transition-none" />
      </ProgressTrack>
    </ProgressPrimitive>
  );
}

export function ProgressLabel({ className, ...props }: React.ComponentProps<typeof ProgressLabelPrimitive>) {
  return <ProgressLabelPrimitive className={cn("font-medium text-sm", className)} {...props} />;
}

export function ProgressValue({ className, ...props }: React.ComponentProps<typeof ProgressValuePrimitive>) {
  return <ProgressValuePrimitive className={cn("text-muted-foreground text-sm tabular-nums", className)} {...props} />;
}
