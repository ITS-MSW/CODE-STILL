"use client";

import {
  ToastAction as ToastActionPrimitive,
  ToastClose,
  ToastDescription,
  Toast as ToastPrimitive,
  ToastRegion,
  ToastTitle,
  toast,
} from "@ui-sdk/react/toast";
import type * as React from "react";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, Loader2Icon, TriangleAlertIcon, XIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/**
 * Brief news about something that just happened, with an optional undo.
 * Call `toast("Saved")`, `toast.success(...)` or `toast.promise(...)`;
 * mount one Toaster near the root.
 */
export { toast };

const typeIcon = {
  error: <CircleAlertIcon className="text-destructive-foreground" />,
  info: <InfoIcon className="text-info-foreground" />,
  loading: <Loader2Icon className="animate-spin text-muted-foreground" />,
  success: <CircleCheckIcon className="text-success-foreground" />,
  warning: <TriangleAlertIcon className="text-warning-foreground" />,
} as const;

export function Toaster({ className, ...props }: Omit<React.ComponentProps<typeof ToastRegion>, "children">) {
  return (
    <ToastRegion align="end" className={cn("toast-region", className)} side="bottom" {...props}>
      {(state) => (
        <ToastPrimitive
          className="toast-item flex items-center gap-3 overflow-hidden rounded-lg border bg-popover p-3 text-popover-foreground text-sm shadow-lg [&_svg]:size-4 [&_svg]:shrink-0"
        >
          {state.type && state.type in typeIcon ? typeIcon[state.type as keyof typeof typeIcon] : null}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <ToastTitle className="break-words font-medium" />
            <ToastDescription className="break-words text-pretty text-muted-foreground text-xs" />
          </div>
          <ToastActionPrimitive className="focus-ring h-6 shrink-0 cursor-pointer rounded-md border bg-background px-2 font-medium text-xs shadow-xs transition-colors duration-(--duration-fast) hover:bg-accent empty:hidden" />
          <ToastClose
            aria-label="Dismiss"
            className="focus-ring -my-0.5 -me-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
          >
            <XIcon className="size-3.5!" variant="stroke" />
          </ToastClose>
        </ToastPrimitive>
      )}
    </ToastRegion>
  );
}
