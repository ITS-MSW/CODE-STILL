import { InputClear as InputClearPrimitive, InputGroup as InputGroupPrimitive, Input as InputPrimitive } from "@ui-sdk/react/input";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { XIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export const inputVariants = cva(
  "field-control w-full min-w-0 px-2.5 text-foreground text-sm placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none",
  {
    defaultVariants: { size: "default" },
    variants: {
      size: { sm: "h-6 px-2 text-xs", default: "h-7", lg: "h-8 px-3" },
    },
  },
);

export type InputProps = Omit<React.ComponentProps<typeof InputPrimitive>, "size"> & VariantProps<typeof inputVariants>;

/** One line of text. Put it in a Field to give it a label and errors. */
export function Input({ className, size, ...props }: InputProps) {
  return <InputPrimitive className={cn(inputVariants({ size }), className)} {...props} />;
}

/**
 * An input with things inside its border: an icon, a unit, a shortcut or
 * a clear button. The group draws the border; the input inside is bare.
 */
export function InputGroup({ className, ...props }: React.ComponentProps<typeof InputGroupPrimitive>) {
  return (
    <InputGroupPrimitive
      className={cn(
        "field-control flex h-7 w-full min-w-0 items-center gap-2 px-2.5 text-sm",
        "has-[textarea]:h-auto has-[textarea]:items-start has-[textarea]:py-2",
        "*:data-[slot=input]:h-full *:data-[slot=input]:border-0 *:data-[slot=input]:bg-transparent *:data-[slot=input]:px-0 *:data-[slot=input]:shadow-none *:data-[slot=input]:focus-visible:shadow-none",
        "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

/** Text or a Kbd beside the input, like a currency or a shortcut. */
export function InputGroupText({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span className={cn("shrink-0 text-muted-foreground text-sm", className)} data-slot="input-group-text" {...props} />
  );
}

/** Clears the input. Shows only while it holds text. */
export function InputClear({ className, ...props }: React.ComponentProps<typeof InputClearPrimitive>) {
  return (
    <InputClearPrimitive
      aria-label="Clear"
      className={cn(
        "focus-ring relative -me-1 flex size-5 shrink-0 after:absolute after:-inset-0.5 items-center justify-center rounded-sm text-muted-foreground transition-[opacity,color] duration-(--duration-fast) hover:text-foreground not-data-filled:pointer-events-none not-data-filled:opacity-0 [&_svg]:size-3.5",
        className,
      )}
      {...props}
    >
      <XIcon />
    </InputClearPrimitive>
  );
}
