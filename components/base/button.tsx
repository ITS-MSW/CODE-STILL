import { Button as ButtonPrimitive } from "@ui-sdk/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2Icon } from "@/components/base/icons";
import type * as React from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "focus-ring relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md border font-medium text-sm",
    "transition-[background-color,border-color,color,box-shadow,scale] duration-(--duration-fast) ease-out",
    "active:not-data-disabled:scale-[0.97] motion-reduce:active:scale-100",
    "data-disabled:cursor-not-allowed data-disabled:opacity-50 data-pending:cursor-progress",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  ],
  {
    defaultVariants: { size: "default", variant: "default" },
    variants: {
      size: {
        xs: "h-6 gap-1 rounded-sm px-1.5 text-xs [&_svg:not([class*='size-'])]:size-3.5",
        sm: "h-7 px-2",
        default: "h-7 px-2.5",
        lg: "h-8 px-3",
        xl: "h-10 px-4 text-base",
        "icon-xs": "size-6 rounded-sm [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "size-6.5",
        icon: "size-7",
        "icon-lg": "size-8",
      },
      variant: {
        default: "border-primary bg-primary text-primary-foreground shadow-xs hover:not-data-disabled:bg-primary/88",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:not-data-disabled:bg-secondary/80",
        outline:
          "border-input bg-background text-foreground shadow-xs hover:not-data-disabled:bg-accent dark:bg-input/30 dark:hover:not-data-disabled:bg-input/60",
        ghost: "border-transparent text-foreground hover:not-data-disabled:bg-accent data-open:bg-accent",
        destructive: "border-destructive bg-destructive text-white shadow-xs hover:not-data-disabled:bg-destructive/88",
        "destructive-outline":
          "border-input bg-background text-destructive-foreground shadow-xs hover:not-data-disabled:border-destructive/40 hover:not-data-disabled:bg-destructive/6 dark:bg-input/30",
        link: "h-auto border-transparent px-0 text-foreground underline-offset-4 hover:underline active:not-data-disabled:scale-100",
      },
    },
  },
);

export type ButtonProps = Omit<React.ComponentProps<typeof ButtonPrimitive>, "children"> &
  VariantProps<typeof buttonVariants> & { children?: React.ReactNode };

/**
 * Runs an action. Return a Promise from `onClick` and the button keeps its
 * width, swaps its content for a spinner and ignores presses until it
 * settles. Use `render` to make it a link.
 */
export function Button({ className, variant, size, children, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive className={cn(buttonVariants({ size, variant }), "group/button", className)} {...props}>
      <span className="contents group-data-pending/button:invisible">{children}</span>
      <Loader2Icon aria-hidden className="absolute hidden animate-spin group-data-pending/button:block" />
    </ButtonPrimitive>
  );
}
