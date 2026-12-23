import { Label as LabelPrimitive } from "@ui-sdk/react/label";
import type * as React from "react";
import { cn } from "@/lib/utils";

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive>) {
  return (
    <LabelPrimitive
      className={cn(
        "inline-flex items-center gap-1.5 font-medium text-sm leading-none data-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}
