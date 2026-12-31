import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * A setting that takes effect at once. Pressing stretches the knob toward
 * the other side, by transform alone.
 */
export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive>) {
  return (
    <SwitchPrimitive
      className={cn(
        "focus-ring group/switch relative inline-flex h-4.5 w-8 shrink-0 items-center rounded-full p-0.5",
        "bg-input transition-colors duration-(--duration-base) ease-out data-checked:bg-primary",
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:h-11",
        className,
      )}
      {...props}
    >
      <SwitchThumb
        className={cn(
          "relative size-3.5 rounded-full bg-background shadow-sm transition-[translate] duration-(--duration-base) ease-out data-checked:translate-x-3.5 motion-reduce:transition-none",
          // A press stretches the knob toward where it will go: a second disc slides out from under it, so nothing is resized.
          "after:absolute after:inset-0 after:rounded-full after:bg-background after:transition-[translate] after:duration-(--duration-base) after:ease-out motion-reduce:after:transition-none",
          "group-active/switch:after:translate-x-1 group-active/switch:data-checked:after:-translate-x-1",
        )}
      />
    </SwitchPrimitive>
  );
}
