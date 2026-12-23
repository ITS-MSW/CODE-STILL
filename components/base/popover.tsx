import {
  PopoverClose,
  PopoverContent as PopoverContentPrimitive,
  PopoverDescription as PopoverDescriptionPrimitive,
  Popover as PopoverPrimitive,
  PopoverTitle as PopoverTitlePrimitive,
  PopoverTrigger,
} from "@ui-sdk/react/popover";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** Edit or explore something beside its trigger, like a filter or a quick form. */
export function Popover(props: React.ComponentProps<typeof PopoverPrimitive>) {
  return <PopoverPrimitive {...props} />;
}

export { PopoverClose, PopoverTrigger };

export function PopoverContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof PopoverContentPrimitive>) {
  return (
    <PopoverContentPrimitive
      className={cn("surface-popup motion-popup w-72 max-w-(--available-width) p-3 text-sm outline-none", className)}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

export function PopoverTitle({ className, ...props }: React.ComponentProps<typeof PopoverTitlePrimitive>) {
  return <PopoverTitlePrimitive className={cn("font-semibold text-sm", className)} {...props} />;
}

export function PopoverDescription({ className, ...props }: React.ComponentProps<typeof PopoverDescriptionPrimitive>) {
  return <PopoverDescriptionPrimitive className={cn("text-muted-foreground text-sm", className)} {...props} />;
}
