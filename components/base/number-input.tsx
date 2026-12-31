import {
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
  NumberInput as NumberInputPrimitive,
} from "@ui-sdk/react/number-input";
import type * as React from "react";
import { MinusIcon, PlusIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

const stepClass =
  "focus-ring flex h-full w-7 shrink-0 cursor-pointer items-center justify-center text-muted-foreground transition-colors duration-(--duration-fast) hover:not-data-at-bound:bg-accent hover:not-data-at-bound:text-foreground active:not-data-at-bound:bg-accent/70 data-at-bound:cursor-not-allowed data-at-bound:opacity-40 [&_svg]:size-3.5";

/**
 * A number with step buttons, like a seat count. Arrow keys step; Shift
 * steps by ten. For money, set `step={0.01}` and a currency format.
 */
export function NumberInput({ className, ...props }: React.ComponentProps<typeof NumberInputPrimitive>) {
  return (
    <NumberInputPrimitive className={cn("w-full", className)} {...props}>
      <NumberInputGroup className="field-control flex h-7 items-stretch overflow-hidden">
        <NumberInputDecrement aria-label="Decrease" className={cn(stepClass, "border-e")}>
          <MinusIcon variant="stroke" />
        </NumberInputDecrement>
        <NumberInputControl className="min-w-0 flex-1 bg-transparent px-2 text-center text-sm tabular-nums outline-none" />
        <NumberInputIncrement aria-label="Increase" className={cn(stepClass, "border-s")}>
          <PlusIcon variant="stroke" />
        </NumberInputIncrement>
      </NumberInputGroup>
    </NumberInputPrimitive>
  );
}
