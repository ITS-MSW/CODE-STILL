"use client";

import {
  SliderControl,
  SliderIndicator,
  Slider as SliderPrimitive,
  SliderThumb,
  SliderTrack,
  SliderValue as SliderValuePrimitive,
} from "@ui-sdk/react/slider";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import * as React from "react";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

type Format = Intl.NumberFormatOptions | ((value: number) => string);

function formatValue(value: number, format?: Format) {
  if (typeof format === "function") return format(value);
  return new Intl.NumberFormat("en-US", format).format(value);
}

/**
 * Pick a number or a range by dragging. Pass an array as the value for a
 * range; one thumb is drawn per value.
 *
 * While a thumb moves, the track thickens, the thumb's dot fills in, the
 * thumb squishes along its path as fast as it travels, and a bubble rises
 * with the value. The label's own value fades out so the two never overlap.
 * Keys show the bubble too. Reduced motion keeps the bubble, drops the squish.
 */
export function Slider({
  className,
  children,
  thumbs = 1,
  bubble = true,
  format,
  ...props
}: WithChildren<typeof SliderPrimitive> & { thumbs?: number; bubble?: boolean }) {
  return (
    <SliderPrimitive
      className={cn("group/slider flex w-full flex-col gap-2 data-disabled:opacity-50", className)}
      format={format}
      {...props}
    >
      {children}
      <SliderControl className="flex h-6 w-full cursor-grab touch-none select-none items-center data-[orientation=vertical]:h-full data-[orientation=vertical]:w-6 data-[orientation=vertical]:justify-center data-dragging:cursor-grabbing data-disabled:cursor-not-allowed">
        <SliderTrack className="relative h-1.5 w-full rounded-full bg-muted transition-[height] duration-(--duration-base) ease-out data-dragging:h-2 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1.5">
          <SliderIndicator className="rounded-full bg-primary" />
          {Array.from({ length: thumbs }, (_, index) => (
            <SliderThumb
              className="group/thumb size-5 rounded-full outline-none"
              index={index}
              // Thumbs are positional: the n-th thumb holds the n-th value.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
            >
              {(state) => (
                <ThumbBody
                  bubble={bubble}
                  dragging={state.dragging}
                  label={formatValue(state.thumbValue, format)}
                  percent={state.percent}
                />
              )}
            </SliderThumb>
          ))}
        </SliderTrack>
      </SliderControl>
    </SliderPrimitive>
  );
}

function ThumbBody({ percent, dragging, label, bubble }: { percent: number; dragging: boolean; label: string; bubble: boolean }) {
  const reduce = useReducedMotion();
  const position = useMotionValue(percent);
  const smooth = useSpring(position, { damping: 40, mass: 0.5, stiffness: 700 });
  const velocity = useVelocity(smooth);
  // Percent per second: a quick swipe across the whole track is about 300.
  const scaleX = useTransform(velocity, [-300, 0, 300], [1.3, 1, 1.3], { clamp: true });
  const scaleY = useTransform(velocity, [-300, 0, 300], [0.84, 1, 0.84], { clamp: true });

  React.useEffect(() => {
    if (reduce) {
      position.jump(percent);
      smooth.jump(percent);
    } else position.set(percent);
  }, [percent, position, reduce, smooth]);

  return (
    <>
      <motion.span
        className={cn(
          "absolute inset-0 rounded-full bg-primary shadow-sm transition-shadow duration-(--duration-fast)",
          "group-has-focus-visible/thumb:ring-4 group-has-focus-visible/thumb:ring-ring/30",
        )}
        style={reduce ? undefined : { scaleX, scaleY }}
      >
        <span
          className={cn(
            "absolute inset-1.5 rounded-full bg-primary-foreground transition-[scale,opacity] duration-(--duration-fast) ease-out",
            dragging && "scale-50 opacity-0",
          )}
        />
      </motion.span>
      {bubble && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute bottom-full left-1/2 mb-2.5 flex h-6 min-w-8 -translate-x-1/2 origin-bottom items-center justify-center rounded-full bg-primary px-2 font-mono text-primary-foreground text-xs tabular-nums shadow-sm",
            "translate-y-1 scale-50 opacity-0 transition-[scale,translate,opacity] duration-(--duration-base) ease-out motion-reduce:scale-100 motion-reduce:translate-y-0",
            "group-has-focus-visible/thumb:translate-y-0 group-has-focus-visible/thumb:scale-100 group-has-focus-visible/thumb:opacity-100",
            dragging && "translate-y-0 scale-100 opacity-100",
          )}
        >
          {label}
        </span>
      )}
    </>
  );
}

export function SliderValue({ className, ...props }: React.ComponentProps<typeof SliderValuePrimitive>) {
  return (
    <SliderValuePrimitive
      className={cn(
        "font-mono text-muted-foreground text-xs tabular-nums transition-opacity duration-(--duration-fast) group-data-dragging/slider:opacity-0",
        className,
      )}
      {...props}
    />
  );
}
