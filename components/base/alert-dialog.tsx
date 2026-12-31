import {
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent as AlertDialogContentPrimitive,
  AlertDialogDescription as AlertDialogDescriptionPrimitive,
  AlertDialog as AlertDialogPrimitive,
  AlertDialogTitle as AlertDialogTitlePrimitive,
  AlertDialogTrigger,
  confirm,
} from "@ui-sdk/react/alert-dialog";
import type * as React from "react";
import { dialogPanelClass, overlayClass } from "@/components/base/dialog";
import { cn } from "@/lib/utils";

/**
 * Asks before something that can't be undone. `AlertDialogClose
 * value="confirm"` is the agreeing answer. `confirm()` opens one from code.
 */
export function AlertDialog(props: React.ComponentProps<typeof AlertDialogPrimitive>) {
  return <AlertDialogPrimitive {...props} />;
}

export { AlertDialogClose, AlertDialogTrigger, confirm };

export function AlertDialogContent({ className, ...props }: React.ComponentProps<typeof AlertDialogContentPrimitive>) {
  return (
    <>
      <AlertDialogBackdrop className={overlayClass} />
      <AlertDialogContentPrimitive className={cn(dialogPanelClass, "w-[min(26rem,calc(100%-2rem))]", className)} {...props} />
    </>
  );
}

export function AlertDialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5 p-5", className)} data-slot="alert-dialog-header" {...props} />;
}

export function AlertDialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col-reverse gap-2 px-5 pb-5 sm:flex-row sm:justify-end", className)}
      data-slot="alert-dialog-footer"
      {...props}
    />
  );
}

export function AlertDialogTitle({ className, ...props }: React.ComponentProps<typeof AlertDialogTitlePrimitive>) {
  return <AlertDialogTitlePrimitive className={cn("text-balance font-semibold text-base tracking-tight", className)} {...props} />;
}

export function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogDescriptionPrimitive>) {
  return <AlertDialogDescriptionPrimitive className={cn("text-pretty text-muted-foreground text-sm", className)} {...props} />;
}
