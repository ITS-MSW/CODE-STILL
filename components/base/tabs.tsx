"use client";

import {
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  Tabs as TabsPrimitive,
  TabsTab as TabsTabPrimitive,
} from "@ui-sdk/react/tabs";
import * as React from "react";
import { GlidePill, useGlidePill } from "@/components/base/glide-pill";
import { useControllableState } from "@/hooks/use-controllable-state";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabsContextValue = { pick: (value: string) => void; vertical: boolean };
const TabsContext = React.createContext<TabsContextValue>({ pick: () => {}, vertical: false });

type TabsProps = Omit<React.ComponentProps<typeof TabsPrimitive>, "value" | "defaultValue" | "onValueChange"> & {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
};

/** Switches between panels of one page, like a record's Overview and Activity. */
export function Tabs({
  className,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  orientation,
  ...props
}: TabsProps) {
  const [value, setValue] = useControllableState({ defaultValue, onChange: onValueChange, value: valueProp });
  const context = React.useMemo(() => ({ pick: setValue, vertical: orientation === "vertical" }), [setValue, orientation]);
  return (
    <TabsContext value={context}>
      <TabsPrimitive
        className={cn("flex flex-col gap-3 data-[orientation=vertical]:flex-row", className)}
        onValueChange={(next) => setValue(next as string | null)}
        orientation={orientation}
        value={value}
        {...props}
      />
    </TabsContext>
  );
}

/**
 * `underline` sits on a page's edge; `pill` sits inside a card or toolbar.
 * Either way the indicator reaches toward the next tab and settles with
 * a soft spring, and the picked tab can be dragged across.
 */
export function TabsList({
  className,
  children,
  variant = "underline",
  ...props
}: WithChildren<typeof TabsListPrimitive> & { variant?: "underline" | "pill" }) {
  const { pick, vertical } = React.use(TabsContext);
  const { pill, track } = useGlidePill<HTMLDivElement>({ onPick: pick, vertical });
  return (
    <TabsListPrimitive
      className={cn(
        "group/tabs-list relative flex w-fit touch-pan-y items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        variant === "underline" &&
          "w-full border-b data-[orientation=vertical]:w-fit data-[orientation=vertical]:border-e data-[orientation=vertical]:border-b-0",
        variant === "pill" && "rounded-lg bg-muted p-0.5",
        className,
      )}
      data-variant={variant}
      {...track}
      {...props}
    >
      <GlidePill
        className={cn(
          variant === "underline" &&
            (vertical ? "-right-px top-0 w-0.5 rounded-full bg-foreground" : "-bottom-px left-0 h-0.5 rounded-full bg-foreground"),
          variant === "pill" &&
            cn("rounded-md bg-card shadow-sm dark:bg-popover", vertical ? "inset-x-0.5 top-0" : "inset-y-0.5 left-0"),
        )}
        pill={pill}
      />
      {children}
    </TabsListPrimitive>
  );
}

export function TabsTab({ className, value, ...props }: React.ComponentProps<typeof TabsTabPrimitive>) {
  return (
    <TabsTabPrimitive
      className={cn(
        "focus-ring relative z-10 inline-flex h-7 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 font-medium text-muted-foreground text-sm",
        "transition-colors duration-(--duration-fast) hover:not-data-disabled:text-foreground data-selected:text-foreground",
        "in-data-gliding:data-selected:text-muted-foreground in-data-gliding:data-glide-over:text-foreground in-data-gliding:cursor-grabbing",
        "group-data-[variant=underline]/tabs-list:mb-1.5 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
        className,
      )}
      data-glide-item=""
      data-value={String(value)}
      value={value}
      {...props}
    />
  );
}

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPanelPrimitive>) {
  return <TabsPanelPrimitive className={cn("focus-ring flex-1 rounded-md", className)} {...props} />;
}
