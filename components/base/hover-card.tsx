import {
  HoverCardContent as HoverCardContentPrimitive,
  HoverCard as HoverCardPrimitive,
  HoverCardTrigger,
} from "@ui-sdk/react/hover-card";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** Previews a person, company or link on hover or focus. */
export function HoverCard({ delay = 400, ...props }: React.ComponentProps<typeof HoverCardPrimitive>) {
  return <HoverCardPrimitive delay={delay} {...props} />;
}

export { HoverCardTrigger };

export function HoverCardContent({
  className,
  sideOffset = 8,
  ...props
}: React.ComponentProps<typeof HoverCardContentPrimitive>) {
  return (
    <HoverCardContentPrimitive
      className={cn("surface-popup motion-popup w-72 max-w-(--available-width) p-3 text-sm", className)}
      sideOffset={sideOffset}
      {...props}
    />
  );
}
