import {
  TooltipContent as TooltipContentPrimitive,
  Tooltip as TooltipPrimitive,
  TooltipShortcut as TooltipShortcutPrimitive,
  TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Names an icon button or adds a short hint. Once one tooltip is open, the
 * next opens at once, so moving along a toolbar feels instant.
 */
export function Tooltip({ delay = 500, ...props }: React.ComponentProps<typeof TooltipPrimitive>) {
  return <TooltipPrimitive delay={delay} {...props} />;
}

export { TooltipTrigger };

export function TooltipContent({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof TooltipContentPrimitive>) {
  return (
    <TooltipContentPrimitive
      className={cn(
        "motion-popup flex max-w-64 items-center gap-1.5 rounded-md bg-foreground px-2 py-1 text-background text-xs shadow-md",
        className,
      )}
      sideOffset={sideOffset}
      {...props}
    />
  );
}

/** The keyboard shortcut for the action, shown after the label. */
export function TooltipShortcut({ className, ...props }: React.ComponentProps<typeof TooltipShortcutPrimitive>) {
  return (
    <TooltipShortcutPrimitive
      className={cn("rounded-xs bg-background/16 px-1 font-sans text-2xs text-background/80", className)}
      {...props}
    />
  );
}
