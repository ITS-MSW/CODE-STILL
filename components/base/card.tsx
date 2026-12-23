import type * as React from "react";
import { cn } from "@/lib/utils";

/** A bordered surface with an optional header, content and footer. */
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col rounded-xl border bg-card text-card-foreground shadow-xs", className)}
      data-slot="card"
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "grid auto-rows-min grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1 p-4 [.border-b]:pb-4",
        className,
      )}
      data-slot="card-header"
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: React.ComponentProps<"h3">) {
  return <h3 className={cn("font-semibold text-base tracking-tight", className)} data-slot="card-title" {...props} />;
}

export function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p className={cn("col-start-1 text-muted-foreground text-sm", className)} data-slot="card-description" {...props} />
  );
}

/** Sits at the header's top right: a menu, a button or a badge. */
export function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("col-start-2 row-span-2 row-start-1 self-start", className)}
      data-slot="card-action"
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("flex-1 px-4 pb-4 first:pt-4", className)} data-slot="card-content" {...props} />
  );
}

export function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center gap-2 border-t px-4 py-3", className)}
      data-slot="card-footer"
      {...props}
    />
  );
}
