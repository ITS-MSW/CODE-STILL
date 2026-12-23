import {
  OTPInputGroup as OTPInputGroupPrimitive,
  OTPInput as OTPInputPrimitive,
  OTPInputSeparator as OTPInputSeparatorPrimitive,
  OTPInputSlot as OTPInputSlotPrimitive,
} from "@ui-sdk/react/otp-input";
import type * as React from "react";
import { MinusIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/** A one-time code, one character per slot. Pasting fills every slot. */
export function OTPInput({ className, ...props }: React.ComponentProps<typeof OTPInputPrimitive>) {
  return <OTPInputPrimitive className={cn("flex items-center gap-2 data-disabled:opacity-50", className)} {...props} />;
}

export function OTPInputGroup({ className, ...props }: React.ComponentProps<typeof OTPInputGroupPrimitive>) {
  return <OTPInputGroupPrimitive className={cn("flex items-center", className)} {...props} />;
}

export function OTPInputSlot({ className, ...props }: React.ComponentProps<typeof OTPInputSlotPrimitive>) {
  return (
    <OTPInputSlotPrimitive
      className={cn(
        "relative flex size-9 items-center justify-center border-input border-y border-e bg-background font-medium text-base tabular-nums shadow-xs first:rounded-s-md first:border-s last:rounded-e-md dark:bg-input/30",
        "transition-[box-shadow,border-color] duration-(--duration-fast) data-active:z-10 data-active:border-ring data-active:ring-3 data-active:ring-ring/22",
        "data-fake-caret:after:absolute data-fake-caret:after:h-4 data-fake-caret:after:w-px data-fake-caret:after:animate-caret-blink data-fake-caret:after:bg-foreground",
        className,
      )}
      {...props}
    />
  );
}

export function OTPInputSeparator({ className, ...props }: React.ComponentProps<typeof OTPInputSeparatorPrimitive>) {
  return (
    <OTPInputSeparatorPrimitive className={cn("text-muted-foreground", className)} {...props}>
      <MinusIcon className="size-4" variant="stroke" />
    </OTPInputSeparatorPrimitive>
  );
}
