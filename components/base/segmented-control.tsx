import {
  SegmentedControlIndicator,
  SegmentedControlItem as SegmentedControlItemPrimitive,
  SegmentedControl as SegmentedControlPrimitive,
} from "@ui-sdk/react/segmented-control";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

const itemVariants = cva(
  [
    "focus-ring relative z-10 inline-flex flex-1 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-medium text-muted-foreground text-sm",
    "transition-colors duration-(--duration-fast) hover:text-foreground data-checked:text-foreground",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
  ],
  {
    defaultVariants: { size: "default" },
    variants: { size: { sm: "h-6 px-2 text-xs", default: "h-6.5", lg: "h-7.5 px-3" } },
  },
);

/**
 * A compact row of choices with one picked. The highlight slides to the
 * picked item. For page sections, use Tabs.
 */
export function SegmentedControl({
  className,
  children,
  ...props
}: WithChildren<typeof SegmentedControlPrimitive>) {
  return (
    <SegmentedControlPrimitive
      className={cn("relative inline-flex w-fit items-center gap-0.5 rounded-lg bg-muted p-0.5", className)}
      {...props}
    >
      <SegmentedControlIndicator
        className={cn(
          "absolute top-(--segmented-control-indicator-top) left-(--segmented-control-indicator-left) h-(--segmented-control-indicator-height) w-(--segmented-control-indicator-width)",
          "rounded-md bg-background shadow-sm not-data-visible:opacity-0 dark:bg-input",
          "transition-[left,width,opacity] duration-(--duration-base) ease-in-out motion-reduce:transition-none",
        )}
      />
      {children}
    </SegmentedControlPrimitive>
  );
}

export function SegmentedControlItem({
  className,
  size,
  ...props
}: React.ComponentProps<typeof SegmentedControlItemPrimitive> & VariantProps<typeof itemVariants>) {
  return <SegmentedControlItemPrimitive className={cn(itemVariants({ size }), className)} {...props} />;
}
