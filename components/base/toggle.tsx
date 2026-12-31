"use client";

import { ToggleGroup as ToggleGroupPrimitive, Toggle as TogglePrimitive } from "@ui-sdk/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

export const toggleVariants = cva(
  [
    "focus-ring inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-medium text-sm",
    "transition-[background-color,color,scale] duration-(--duration-fast) ease-out active:not-data-disabled:scale-[0.96] motion-reduce:active:scale-100",
    "data-pressed:bg-accent data-pressed:text-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50",
    "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
  ],
  {
    defaultVariants: { size: "default", variant: "ghost" },
    variants: {
      size: { sm: "h-6 min-w-6 px-1.5 text-xs", default: "h-7 min-w-7 px-2", lg: "h-8 min-w-8 px-2.5" },
      variant: {
        ghost: "border-transparent text-muted-foreground hover:not-data-disabled:bg-accent hover:not-data-disabled:text-foreground",
        outline: "border-input bg-background text-muted-foreground shadow-xs hover:not-data-disabled:bg-accent hover:not-data-disabled:text-foreground",
      },
    },
  },
);

/** A button that stays pressed, like Bold. */
export function Toggle({
  className,
  size,
  variant,
  ...props
}: React.ComponentProps<typeof TogglePrimitive> & VariantProps<typeof toggleVariants>) {
  return <TogglePrimitive className={cn(toggleVariants({ size, variant }), className)} {...props} />;
}

/** Toggles that share one tab stop. Arrow keys move between them. */
export function ToggleGroup({ className, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive>) {
  return (
    <ToggleGroupPrimitive
      className={cn("inline-flex w-fit items-center gap-0.5 data-[orientation=vertical]:flex-col", className)}
      {...props}
    />
  );
}
