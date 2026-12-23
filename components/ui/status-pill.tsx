import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** Maps a status tone to its hue from global.css, exposed as `--tone`. */
export const statusTone = {
  gray: "[--tone:var(--color-status-gray)]",
  blue: "[--tone:var(--color-status-blue)]",
  green: "[--tone:var(--color-status-green)]",
  amber: "[--tone:var(--color-status-amber)]",
  orange: "[--tone:var(--color-status-orange)]",
  red: "[--tone:var(--color-status-red)]",
  violet: "[--tone:var(--color-status-violet)]",
  pink: "[--tone:var(--color-status-pink)]",
  teal: "[--tone:var(--color-status-teal)]",
} as const;

export type StatusTone = keyof typeof statusTone;

export const statusPillVariants = cva(
  "inline-flex h-5 max-w-full shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 font-medium text-xs",
  {
    defaultVariants: { tone: "gray", variant: "soft" },
    variants: {
      tone: statusTone,
      variant: {
        soft: "bg-(--tone)/10 text-(--tone) dark:bg-(--tone)/16",
        outline: "border border-border bg-background text-subtle-foreground",
        plain: "px-0 text-subtle-foreground",
      },
    },
  },
);

export interface StatusPillProps
  extends React.ComponentProps<"span">,
    VariantProps<typeof statusPillVariants> {
  /** Pulses the dot, for live or in-progress states. */
  live?: boolean;
}

/** A status with a colored dot: "• Qualified", "• Overdue", "• Draft". */
export function StatusPill({ className, tone, variant, live, children, ...props }: StatusPillProps) {
  return (
    <span className={cn(statusPillVariants({ tone, variant }), className)} data-slot="status-pill" {...props}>
      <StatusDot live={live} tone={tone ?? "gray"} />
      <span className="truncate">{children}</span>
    </span>
  );
}

/** A lone status dot, for tabs, kanban headers and calendar events. */
export function StatusDot({
  className,
  tone = "gray",
  live,
  ...props
}: React.ComponentProps<"span"> & { tone?: StatusTone; live?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-1.5 shrink-0 rounded-full bg-(--tone)",
        statusTone[tone],
        live && "animate-pulse-dot",
        className,
      )}
      data-slot="status-dot"
      {...props}
    />
  );
}
