"use client";

import {
  SegmentedControlItem as SegmentedControlItemPrimitive,
  SegmentedControl as SegmentedControlPrimitive,
} from "@ui-sdk/react/segmented-control";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { GlidePill, useGlidePill } from "@/components/base/glide-pill";
import { useControllableState } from "@/hooks/use-controllable-state";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

const itemVariants = cva(
  [
    "focus-ring relative z-10 inline-flex flex-1 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-medium text-muted-foreground text-sm",
    "transition-colors duration-(--duration-fast) hover:not-data-disabled:text-foreground data-checked:text-foreground",
    "in-data-gliding:data-checked:text-muted-foreground in-data-gliding:data-glide-over:text-foreground in-data-gliding:cursor-grabbing",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50 [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
  ],
  {
    defaultVariants: { size: "default" },
    variants: { size: { sm: "h-6 px-2 text-xs", default: "h-6.5", lg: "h-7.5 px-3" } },
  },
);

type SegmentedControlProps = Omit<
  WithChildren<typeof SegmentedControlPrimitive>,
  "value" | "defaultValue" | "onValueChange"
> & {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
};

/**
 * A compact row of choices with one picked. Click, use the arrow keys, or
 * grab the pill and drag it across: it clicks into each choice like a
 * notch and lands with a small press. For page sections, use Tabs.
 */
export function SegmentedControl({
  className,
  children,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  orientation,
  ...props
}: SegmentedControlProps) {
  const [value, setValue] = useControllableState({ defaultValue, onChange: onValueChange, value: valueProp });
  const vertical = orientation === "vertical";
  const { pill, track } = useGlidePill<HTMLDivElement>({ onPick: setValue, vertical });
  return (
    <SegmentedControlPrimitive
      className={cn(
        "relative inline-flex w-fit touch-pan-y items-center gap-0.5 rounded-lg bg-muted p-0.5 data-[orientation=vertical]:flex-col",
        className,
      )}
      onValueChange={(next) => setValue(next as string | null)}
      orientation={orientation}
      value={value}
      {...track}
      {...props}
    >
      <GlidePill
        className={cn(
          "rounded-md bg-card shadow-sm dark:bg-popover",
          vertical ? "inset-x-0.5 top-0" : "inset-y-0.5 left-0",
        )}
        pill={pill}
      />
      {children}
    </SegmentedControlPrimitive>
  );
}

export function SegmentedControlItem({
  className,
  size,
  value,
  ...props
}: React.ComponentProps<typeof SegmentedControlItemPrimitive> & VariantProps<typeof itemVariants>) {
  return (
    <SegmentedControlItemPrimitive
      className={cn(itemVariants({ size }), className)}
      data-glide-item=""
      data-value={value}
      value={value}
      {...props}
    />
  );
}
