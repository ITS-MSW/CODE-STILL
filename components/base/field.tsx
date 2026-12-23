import {
  FieldDescription as FieldDescriptionPrimitive,
  FieldError as FieldErrorPrimitive,
  FieldLabel as FieldLabelPrimitive,
  FieldLegend as FieldLegendPrimitive,
  Field as FieldPrimitive,
  FieldSet as FieldSetPrimitive,
} from "@ui-sdk/react/field";
import type * as React from "react";
import { cn } from "@/lib/utils";

/** Labels a control and shows its hint and errors. One control per field. */
export function Field({ className, ...props }: React.ComponentProps<typeof FieldPrimitive>) {
  return (
    <FieldPrimitive
      className={cn(
        "group/field flex flex-col gap-1.5 has-data-[slot=switch]:flex-row has-data-[slot=switch]:items-center has-data-[slot=checkbox]:flex-row has-data-[slot=checkbox]:items-center",
        className,
      )}
      {...props}
    />
  );
}

export function FieldLabel({ className, ...props }: React.ComponentProps<typeof FieldLabelPrimitive>) {
  return (
    <FieldLabelPrimitive
      className={cn("font-medium text-sm leading-none data-disabled:opacity-50", className)}
      {...props}
    />
  );
}

export function FieldDescription({ className, ...props }: React.ComponentProps<typeof FieldDescriptionPrimitive>) {
  return <FieldDescriptionPrimitive className={cn("text-muted-foreground text-xs", className)} {...props} />;
}

export function FieldError({ className, ...props }: React.ComponentProps<typeof FieldErrorPrimitive>) {
  return (
    <FieldErrorPrimitive
      className={cn("text-destructive-foreground text-xs motion-safe:animate-enter", className)}
      {...props}
    />
  );
}

/** Groups related fields under one legend, like an address. */
export function FieldSet({ className, ...props }: React.ComponentProps<typeof FieldSetPrimitive>) {
  return <FieldSetPrimitive className={cn("flex flex-col gap-4", className)} {...props} />;
}

export function FieldLegend({ className, ...props }: React.ComponentProps<typeof FieldLegendPrimitive>) {
  return <FieldLegendPrimitive className={cn("mb-1 font-semibold text-sm", className)} {...props} />;
}
