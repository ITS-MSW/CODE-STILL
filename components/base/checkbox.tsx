import {
  Checkbox as CheckboxPrimitive,
  CheckboxGroup as CheckboxGroupPrimitive,
  CheckboxIndicator,
} from "@ui-sdk/react/checkbox";
import type * as React from "react";
import { CheckIcon, MinusIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/** On or off, or mixed when it's the parent of a group. The mark fades in calmly, no pop. */
export function Checkbox({ className, ...props }: React.ComponentProps<typeof CheckboxPrimitive>) {
  return (
    <CheckboxPrimitive
      className={cn(
        "focus-ring peer relative inline-flex size-4 shrink-0 items-center justify-center rounded-[0.3rem] border border-input bg-background shadow-xs",
        "transition-[background-color,border-color,box-shadow] duration-(--duration-fast)",
        "data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground",
        "data-indeterminate:border-primary data-indeterminate:bg-primary data-indeterminate:text-primary-foreground",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "hover:not-data-checked:not-data-indeterminate:not-data-disabled:border-muted-foreground/60",
        "pointer-coarse:after:absolute pointer-coarse:after:size-11",
        className,
      )}
      {...props}
    >
      <CheckboxIndicator className="flex transition-[opacity,scale] duration-(--duration-fast) ease-out data-ending-style:scale-90 data-starting-style:scale-90 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:scale-100">
        <CheckIcon className="size-3 in-data-indeterminate:hidden" strokeWidth={3} variant="stroke" />
        <MinusIcon className="hidden size-3 in-data-indeterminate:block" strokeWidth={3} variant="stroke" />
      </CheckboxIndicator>
    </CheckboxPrimitive>
  );
}

export function CheckboxGroup({ className, ...props }: React.ComponentProps<typeof CheckboxGroupPrimitive>) {
  return <CheckboxGroupPrimitive className={cn("flex flex-col gap-2.5", className)} {...props} />;
}
