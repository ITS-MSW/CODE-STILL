import type * as React from "react";
import { cn } from "@/lib/utils";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

/**
 * A small count next to a label: sidebar items, tabs, column headers.
 * Large values shorten to "1.2K"; the full value stays in the title.
 */
export function CountBadge({
  className,
  count,
  variant = "pill",
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & {
  count: number;
  variant?: "pill" | "plain" | "accent";
}) {
  const label = count >= 10_000 ? compact.format(count) : count.toLocaleString("en");
  return (
    <span
      className={cn(
        "inline-flex h-4.5 min-w-4.5 shrink-0 items-center justify-center rounded-full font-medium text-2xs tabular-nums",
        variant === "pill" && "bg-accent px-1.5 text-subtle-foreground",
        variant === "plain" && "text-muted-foreground",
        variant === "accent" && "bg-highlight px-1.5 text-primary-foreground",
        className,
      )}
      data-slot="count-badge"
      title={count.toLocaleString("en")}
      {...props}
    >
      {label}
    </span>
  );
}
