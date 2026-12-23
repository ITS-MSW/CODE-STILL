import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Label and value rows for a record: "Owner  Jane Moore".
 * Labels keep a fixed column so values line up down the panel.
 */
export function PropertyList({ className, ...props }: React.ComponentProps<"dl">) {
  return (
    <dl
      className={cn("grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1", className)}
      data-slot="property-list"
      {...props}
    />
  );
}

export function Property({
  className,
  icon,
  label,
  children,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  icon?: React.ReactNode;
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("col-span-2 grid grid-cols-subgrid items-start", className)} data-slot="property" {...props}>
      <dt className="flex min-h-7 items-center gap-2 text-muted-foreground text-sm [&_svg]:size-3.5 [&_svg]:shrink-0">
        {icon}
        <span className="truncate">{label}</span>
      </dt>
      <dd className="flex min-h-7 min-w-0 items-center gap-1.5 text-foreground text-sm [overflow-wrap:anywhere]">
        {children}
      </dd>
    </div>
  );
}

/** The quiet dash for a missing value, so empty rows still read as rows. */
export function PropertyEmpty({ children = "—" }: { children?: React.ReactNode }) {
  return <span className="text-muted-foreground">{children}</span>;
}
