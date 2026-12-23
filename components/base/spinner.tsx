import { Loader2Icon } from "@/components/base/icons";
import type * as React from "react";
import { cn } from "@/lib/utils";

export function Spinner({ className, label = "Loading", ...props }: React.ComponentProps<"svg"> & { label?: string }) {
  return (
    <Loader2Icon aria-label={label} className={cn("size-4 animate-spin", className)} role="status" {...props} />
  );
}
