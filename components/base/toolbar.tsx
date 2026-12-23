"use client";

import {
  ToolbarButton as ToolbarButtonPrimitive,
  ToolbarGroup,
  ToolbarLink,
  Toolbar as ToolbarPrimitive,
  ToolbarSeparator as ToolbarSeparatorPrimitive,
} from "@ui-sdk/react/toolbar";
import type * as React from "react";
import { buttonVariants } from "@/components/base/button";
import { toggleVariants } from "@/components/base/toggle";
import { cn } from "@/lib/utils";

/**
 * Buttons and toggles that share one tab stop, like an editor's formatting
 * bar. Arrow keys move inside. Toggles inside a Toolbar join it.
 */
export function Toolbar({ className, ...props }: React.ComponentProps<typeof ToolbarPrimitive>) {
  return (
    <ToolbarPrimitive
      className={cn(
        "flex w-fit items-center gap-0.5 rounded-lg border bg-background p-0.5 shadow-xs data-[orientation=vertical]:flex-col",
        className,
      )}
      {...props}
    />
  );
}

export { ToolbarGroup, ToolbarLink };

export function ToolbarButton({ className, ...props }: React.ComponentProps<typeof ToolbarButtonPrimitive>) {
  return (
    <ToolbarButtonPrimitive
      className={cn(buttonVariants({ size: "sm", variant: "ghost" }), toggleVariants({ size: "default" }), className)}
      {...props}
    />
  );
}

export function ToolbarSeparator({ className, ...props }: React.ComponentProps<typeof ToolbarSeparatorPrimitive>) {
  return (
    <ToolbarSeparatorPrimitive
      className={cn(
        "mx-0.5 h-4 w-px shrink-0 bg-border data-[orientation=vertical]:mx-0 data-[orientation=vertical]:my-0.5 data-[orientation=vertical]:h-px data-[orientation=vertical]:w-4",
        className,
      )}
      {...props}
    />
  );
}
