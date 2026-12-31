import { RadioGroup as RadioGroupPrimitive, Radio as RadioPrimitive, RadioIndicator } from "@ui-sdk/react/radio";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** One of a few options, all visible. For cards, use RadioCard. */
export function RadioGroup({ className, ...props }: React.ComponentProps<typeof RadioGroupPrimitive>) {
  return <RadioGroupPrimitive className={cn("flex flex-col gap-2.5", className)} {...props} />;
}

export function Radio({ className, ...props }: React.ComponentProps<typeof RadioPrimitive>) {
  return (
    <RadioPrimitive
      className={cn(
        "focus-ring peer relative inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-input bg-background shadow-xs",
        "transition-[border-color,box-shadow] duration-(--duration-fast)",
        "data-checked:border-primary data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "hover:not-data-checked:not-data-disabled:border-muted-foreground/60",
        "pointer-coarse:after:absolute pointer-coarse:after:size-11",
        className,
      )}
      {...props}
    >
      <RadioIndicator className="size-2 rounded-full bg-primary transition-[opacity,scale] duration-(--duration-fast) ease-out data-ending-style:scale-75 data-starting-style:scale-75 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:scale-100" />
    </RadioPrimitive>
  );
}
