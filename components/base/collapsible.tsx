import {
  CollapsiblePanel as CollapsiblePanelPrimitive,
  Collapsible as CollapsiblePrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from "@ui-sdk/react/collapsible";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** Shows and hides one section. For several, use Accordion. */
export function Collapsible(props: React.ComponentProps<typeof CollapsiblePrimitive>) {
  return <CollapsiblePrimitive {...props} />;
}

export function CollapsibleTrigger({ className, ...props }: React.ComponentProps<typeof CollapsibleTriggerPrimitive>) {
  return <CollapsibleTriggerPrimitive className={cn("focus-ring cursor-pointer rounded-md", className)} {...props} />;
}

export function CollapsiblePanel({ className, ...props }: React.ComponentProps<typeof CollapsiblePanelPrimitive>) {
  return (
    <CollapsiblePanelPrimitive
      className={cn(
        "h-(--collapsible-panel-height) overflow-hidden [transition:height_var(--duration-base)_var(--ease-out),opacity_var(--duration-fast)_var(--ease-out)] data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:[transition:opacity_var(--duration-fast)_var(--ease-out)]",
        className,
      )}
      {...props}
    />
  );
}
