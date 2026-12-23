import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Fuses buttons into one control, like a split button or a record's
 * action bar. Neighbours share a border and only the ends are rounded.
 */
export function ButtonGroup({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<"div"> & { orientation?: "horizontal" | "vertical" }) {
  return (
    <div
      className={cn(
        "flex w-fit items-stretch *:focus-visible:z-10",
        orientation === "horizontal"
          ? "*:not-first:-ms-px *:not-first:rounded-s-none *:not-last:rounded-e-none"
          : "flex-col *:not-first:-mt-px *:not-first:rounded-t-none *:not-last:rounded-b-none",
        className,
      )}
      data-orientation={orientation}
      data-slot="button-group"
      role="group"
      {...props}
    />
  );
}

/** A non-interactive cell inside a group, like a count or a unit. */
export function ButtonGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border border-input bg-muted px-2.5 text-muted-foreground text-sm",
        className,
      )}
      data-slot="button-group-text"
      {...props}
    />
  );
}
