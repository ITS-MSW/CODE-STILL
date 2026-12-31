import {
  DrawerBackdrop,
  DrawerClose,
  DrawerContent as DrawerContentPrimitive,
  DrawerDescription as DrawerDescriptionPrimitive,
  DrawerHandle,
  Drawer as DrawerPrimitive,
  DrawerTitle as DrawerTitlePrimitive,
  DrawerTrigger,
} from "@ui-sdk/react/drawer";
import type * as React from "react";
import { XIcon } from "@/components/base/icons";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * A panel from an edge. `side="right"` is a record's side sheet; the
 * default bottom sheet drags and snaps on touch. The drawer owns its own
 * slide and falls back to a fade under reduced motion. A fling settles on
 * its snap point without overshoot, like every other settle here; pass
 * `physics` to tune it.
 */
export function Drawer({ physics, ...props }: React.ComponentProps<typeof DrawerPrimitive>) {
  return <DrawerPrimitive physics={{ momentumDampingRatio: 1, ...physics }} {...props} />;
}

export { DrawerClose, DrawerTrigger };

export function DrawerContent({
  className,
  children,
  showClose = true,
  ...props
}: WithChildren<typeof DrawerContentPrimitive> & { showClose?: boolean }) {
  return (
    <>
      <DrawerBackdrop className="fixed inset-0 z-50 bg-overlay" />
      <DrawerContentPrimitive
        className={cn(
          "group/drawer relative z-50 flex flex-col bg-popover text-popover-foreground shadow-xl outline-none",
          "data-[side=bottom]:mx-auto data-[side=bottom]:max-h-[85dvh] data-[side=bottom]:w-full data-[side=bottom]:max-w-lg data-[side=bottom]:rounded-t-2xl data-[side=bottom]:border-t",
          "data-[side=top]:mx-auto data-[side=top]:w-full data-[side=top]:max-w-lg data-[side=top]:rounded-b-2xl data-[side=top]:border-b",
          "data-[side=left]:h-full data-[side=left]:w-96 data-[side=left]:max-w-[85vw] data-[side=left]:border-e",
          "data-[side=right]:h-full data-[side=right]:w-[28rem] data-[side=right]:max-w-[85vw] data-[side=right]:border-s",
          className,
        )}
        {...props}
      >
        <DrawerHandle className="mx-auto mt-2 hidden h-1 w-10 shrink-0 rounded-full bg-border-strong group-data-[side=bottom]/drawer:block" />
        {children}
        {showClose && (
          <DrawerClose
            aria-label="Close"
            className="focus-ring absolute end-3 top-3 flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground group-data-[side=bottom]/drawer:hidden"
          >
            <XIcon className="size-4" variant="stroke" />
          </DrawerClose>
        )}
      </DrawerContentPrimitive>
    </>
  );
}

export function DrawerHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 p-5 pb-3 pe-10", className)} data-slot="drawer-header" {...props} />;
}

export function DrawerBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 pb-5", className)} data-slot="drawer-body" {...props} />;
}

export function DrawerFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mt-auto flex flex-col-reverse gap-2 border-t px-5 py-3 sm:flex-row sm:justify-end", className)}
      data-slot="drawer-footer"
      {...props}
    />
  );
}

export function DrawerTitle({ className, ...props }: React.ComponentProps<typeof DrawerTitlePrimitive>) {
  return <DrawerTitlePrimitive className={cn("text-balance font-semibold text-base tracking-tight", className)} {...props} />;
}

export function DrawerDescription({ className, ...props }: React.ComponentProps<typeof DrawerDescriptionPrimitive>) {
  return <DrawerDescriptionPrimitive className={cn("text-pretty text-muted-foreground text-sm", className)} {...props} />;
}
