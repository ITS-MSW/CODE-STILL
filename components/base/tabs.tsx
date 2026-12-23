import {
  TabsIndicator,
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  Tabs as TabsPrimitive,
  TabsTab as TabsTabPrimitive,
} from "@ui-sdk/react/tabs";
import type * as React from "react";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Switches between panels of one page, like a record's Overview and Activity. */
export function Tabs({ className, ...props }: React.ComponentProps<typeof TabsPrimitive>) {
  return <TabsPrimitive className={cn("flex flex-col gap-3 data-[orientation=vertical]:flex-row", className)} {...props} />;
}

/**
 * `underline` sits on a page's edge; `pill` sits inside a card or toolbar.
 * The indicator slides between tabs either way.
 */
export function TabsList({
  className,
  children,
  variant = "underline",
  ...props
}: WithChildren<typeof TabsListPrimitive> & { variant?: "underline" | "pill" }) {
  return (
    <TabsListPrimitive
      className={cn(
        "group/tabs-list relative flex w-fit items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        variant === "underline" && "w-full border-b data-[orientation=vertical]:w-fit data-[orientation=vertical]:border-e data-[orientation=vertical]:border-b-0",
        variant === "pill" && "rounded-lg bg-muted p-0.5",
        className,
      )}
      data-variant={variant}
      {...props}
    >
      {children}
      <TabsIndicator
        className={cn(
          "pointer-events-none absolute not-data-visible:opacity-0 transition-[left,top,width,height] duration-(--duration-base) ease-in-out motion-reduce:transition-none",
          variant === "underline" &&
            "-bottom-px left-(--active-tab-left) h-0.5 w-(--active-tab-width) rounded-full bg-foreground data-[orientation=vertical]:top-(--active-tab-top) data-[orientation=vertical]:-right-px data-[orientation=vertical]:bottom-auto data-[orientation=vertical]:left-auto data-[orientation=vertical]:h-(--active-tab-height) data-[orientation=vertical]:w-0.5",
          variant === "pill" &&
            "top-(--active-tab-top) left-(--active-tab-left) -z-0 h-(--active-tab-height) w-(--active-tab-width) rounded-md bg-background shadow-sm dark:bg-input",
        )}
      />
    </TabsListPrimitive>
  );
}

export function TabsTab({ className, ...props }: React.ComponentProps<typeof TabsTabPrimitive>) {
  return (
    <TabsTabPrimitive
      className={cn(
        "focus-ring relative z-10 inline-flex h-7 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 font-medium text-muted-foreground text-sm",
        "transition-colors duration-(--duration-fast) hover:text-foreground data-selected:text-foreground",
        "group-data-[variant=underline]/tabs-list:mb-1.5 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPanelPrimitive>) {
  return <TabsPanelPrimitive className={cn("focus-ring flex-1 rounded-md", className)} {...props} />;
}
