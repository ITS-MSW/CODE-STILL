import {
  DialogBackdrop,
  DialogClose,
  DialogContent as DialogContentPrimitive,
  DialogDescription as DialogDescriptionPrimitive,
  Dialog as DialogPrimitive,
  DialogTitle as DialogTitlePrimitive,
  DialogTrigger,
} from "@ui-sdk/react/dialog";
import type * as React from "react";
import { XIcon } from "@/components/base/icons";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/** A focused task over the page. For a yes or no, use AlertDialog. */
export function Dialog(props: React.ComponentProps<typeof DialogPrimitive>) {
  return <DialogPrimitive {...props} />;
}

export { DialogClose, DialogTrigger };

export const overlayClass = "motion-backdrop fixed inset-0 z-50 backdrop-blur-[2px]";

export const dialogPanelClass = [
  "fixed inset-0 z-50 m-auto flex h-fit max-h-[calc(100dvh-2rem)] w-[min(30rem,calc(100%-2rem))] flex-col",
  "rounded-xl border bg-popover text-popover-foreground shadow-xl outline-none",
  "transition-[opacity,scale,translate] duration-(--duration-base) ease-out",
  "data-ending-style:translate-y-1 data-starting-style:translate-y-2 data-ending-style:scale-[0.98] data-starting-style:scale-[0.98] data-ending-style:opacity-0 data-starting-style:opacity-0",
  "data-ending-style:duration-(--duration-fast) motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-starting-style:scale-100",
].join(" ");

export function DialogContent({
  className,
  children,
  showClose = true,
  ...props
}: WithChildren<typeof DialogContentPrimitive> & { showClose?: boolean }) {
  return (
    <>
      <DialogBackdrop className={overlayClass} />
      <DialogContentPrimitive className={cn(dialogPanelClass, className)} {...props}>
        {children}
        {showClose && (
          <DialogClose
            aria-label="Close"
            className="focus-ring absolute end-3 top-3 flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
          >
            <XIcon className="size-4" variant="stroke" />
          </DialogClose>
        )}
      </DialogContentPrimitive>
    </>
  );
}

export function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 p-5 pb-3 pe-10", className)} data-slot="dialog-header" {...props} />;
}

export function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto px-5 pb-5", className)} data-slot="dialog-body" {...props} />;
}

export function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col-reverse gap-2 border-t bg-muted/40 px-5 py-3 sm:flex-row sm:justify-end", "rounded-b-xl", className)}
      data-slot="dialog-footer"
      {...props}
    />
  );
}

export function DialogTitle({ className, ...props }: React.ComponentProps<typeof DialogTitlePrimitive>) {
  return <DialogTitlePrimitive className={cn("text-balance font-semibold text-base tracking-tight", className)} {...props} />;
}

export function DialogDescription({ className, ...props }: React.ComponentProps<typeof DialogDescriptionPrimitive>) {
  return <DialogDescriptionPrimitive className={cn("text-pretty text-muted-foreground text-sm", className)} {...props} />;
}
