import {
  ScrollAreaContent,
  ScrollAreaCorner,
  ScrollArea as ScrollAreaPrimitive,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaViewport,
} from "@ui-sdk/react/scroll-area";
import type * as React from "react";
import { cn } from "@/lib/utils";

const scrollbarClass =
  "flex p-0.5 opacity-0 transition-opacity duration-(--duration-base) data-visible:opacity-100 data-[orientation=horizontal]:h-2.5 data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:flex-col";

/** A scrolling region with thin scrollbars that show while you scroll. */
export function ScrollArea({
  className,
  children,
  orientation = "vertical",
  ...props
}: React.ComponentProps<typeof ScrollAreaPrimitive> & { orientation?: "vertical" | "horizontal" | "both" }) {
  return (
    <ScrollAreaPrimitive className={cn("relative overflow-hidden", className)} {...props}>
      <ScrollAreaViewport className="focus-ring size-full rounded-[inherit] overscroll-contain">
        <ScrollAreaContent>{children}</ScrollAreaContent>
      </ScrollAreaViewport>
      {orientation !== "horizontal" && (
        <ScrollAreaScrollbar className={scrollbarClass} orientation="vertical">
          <ScrollAreaThumb className="relative flex-1 rounded-full bg-border-strong data-dragging:bg-muted-foreground" />
        </ScrollAreaScrollbar>
      )}
      {orientation !== "vertical" && (
        <ScrollAreaScrollbar className={scrollbarClass} orientation="horizontal">
          <ScrollAreaThumb className="relative flex-1 rounded-full bg-border-strong data-dragging:bg-muted-foreground" />
        </ScrollAreaScrollbar>
      )}
      {orientation === "both" && <ScrollAreaCorner />}
    </ScrollAreaPrimitive>
  );
}
