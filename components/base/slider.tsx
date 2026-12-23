import {
  SliderControl,
  SliderIndicator,
  Slider as SliderPrimitive,
  SliderThumb,
  SliderTrack,
  SliderValue as SliderValuePrimitive,
} from "@ui-sdk/react/slider";
import type * as React from "react";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Pick a number or a range by dragging. Pass an array as the value for a
 * range; one thumb is drawn per value.
 */
export function Slider({
  className,
  children,
  thumbs = 1,
  ...props
}: WithChildren<typeof SliderPrimitive> & { thumbs?: number }) {
  return (
    <SliderPrimitive className={cn("flex w-full flex-col gap-2 data-disabled:opacity-50", className)} {...props}>
      {children}
      <SliderControl className="flex h-5 w-full touch-none select-none items-center data-[orientation=vertical]:h-full data-[orientation=vertical]:w-5 data-[orientation=vertical]:justify-center">
        <SliderTrack className="relative h-1 w-full rounded-full bg-muted data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1">
          <SliderIndicator className="rounded-full bg-primary" />
          {Array.from({ length: thumbs }, (_, index) => (
            <SliderThumb
              className="size-4 rounded-full border border-primary/40 bg-background shadow-sm outline-none transition-[box-shadow,scale] duration-(--duration-fast) ease-out has-focus-visible:ring-4 has-focus-visible:ring-ring/30 data-dragging:scale-110 motion-reduce:data-dragging:scale-100"
              // Thumbs are positional: the n-th thumb holds the n-th value.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
            />
          ))}
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  );
}

export function SliderValue({ className, ...props }: React.ComponentProps<typeof SliderValuePrimitive>) {
  return <SliderValuePrimitive className={cn("text-muted-foreground text-sm tabular-nums", className)} {...props} />;
}
