import { Switch as SwitchPrimitive, SwitchThumb } from "@ui-sdk/react/switch";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** A setting that takes effect at once. */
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
      <SwitchThumb className="size-3.5 rounded-full bg-background shadow-sm transition-[translate,width] duration-(--duration-base) ease-out group-active/switch:w-4.5 data-checked:translate-x-3.5 group-active/switch:data-checked:translate-x-2.5 motion-reduce:transition-none" />
    </SwitchPrimitive>
  );
}
