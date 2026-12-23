import {
  MeterIndicator,
  MeterLabel as MeterLabelPrimitive,
  Meter as MeterPrimitive,
  MeterTrack,
  MeterValue as MeterValuePrimitive,
} from "@ui-sdk/react/meter";
import type * as React from "react";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A measurement in a range, like seats used or storage. Not for progress. */
export function Meter({ className, children, ...props }: WithChildren<typeof MeterPrimitive>) {
  return (
    <MeterPrimitive className={cn("flex w-full flex-wrap items-center justify-between gap-x-2 gap-y-1.5", className)} {...props}>
      {children}
      <MeterTrack className="h-1.5 w-full basis-full overflow-hidden rounded-full bg-muted">
        <MeterIndicator className="h-full rounded-full bg-primary transition-[width] duration-(--duration-panel) ease-out motion-reduce:transition-none" />
      </MeterTrack>
    </MeterPrimitive>
  );
}

export function MeterLabel({ className, ...props }: React.ComponentProps<typeof MeterLabelPrimitive>) {
  return <MeterLabelPrimitive className={cn("font-medium text-sm", className)} {...props} />;
}

export function MeterValue({ className, ...props }: React.ComponentProps<typeof MeterValuePrimitive>) {
  return <MeterValuePrimitive className={cn("text-muted-foreground text-sm tabular-nums", className)} {...props} />;
}
