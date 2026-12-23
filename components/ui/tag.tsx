import type * as React from "react";
import { cn } from "@/lib/utils";
import { type StatusTone, statusTone } from "./status-pill";

/**
 * A label for grouping: "B2B", "Enterprise", "• Design".
 * `outline` draws a tinted border (Locally tags), `dot` a leading dot (Gr8r labels).
 */
export function Tag({
  className,
  tone = "gray",
  variant = "outline",
  children,
  ...props
}: React.ComponentProps<"span"> & { tone?: StatusTone; variant?: "outline" | "dot" | "solid" }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 font-medium text-xs",
        statusTone[tone],
        variant === "outline" && "border border-(--tone)/30 text-(--tone)",
        variant === "dot" && "border border-border bg-background text-subtle-foreground",
        variant === "solid" && "bg-(--tone)/12 text-(--tone)",
        className,
      )}
      data-slot="tag"
      {...props}
    >
      {variant === "dot" && <span aria-hidden className="size-1.5 shrink-0 rounded-[2px] bg-(--tone)" />}
      <span className="truncate">{children}</span>
    </span>
  );
}
