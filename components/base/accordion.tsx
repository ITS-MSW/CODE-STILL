import {
  AccordionHeader,
  AccordionItem as AccordionItemPrimitive,
  AccordionPanel as AccordionPanelPrimitive,
  Accordion as AccordionPrimitive,
  AccordionTrigger as AccordionTriggerPrimitive,
} from "@ui-sdk/react/accordion";
import type * as React from "react";
import { ChevronDownIcon } from "@/components/base/icons";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Stacked sections that open and close, like an FAQ or settings groups.
 * The panel opens to its measured height on the house curve; its content
 * fades on a shorter clock, so closing never shows half-cut text.
 */
export function Accordion({ className, ...props }: React.ComponentProps<typeof AccordionPrimitive>) {
  return <AccordionPrimitive className={cn("flex w-full flex-col", className)} {...props} />;
}

export function AccordionItem({ className, ...props }: React.ComponentProps<typeof AccordionItemPrimitive>) {
  return <AccordionItemPrimitive className={cn("border-b last:border-b-0", className)} {...props} />;
}

export function AccordionTrigger({
  className,
  children,
  ...props
}: WithChildren<typeof AccordionTriggerPrimitive>) {
  return (
    <AccordionHeader className="flex">
      <AccordionTriggerPrimitive
        className={cn(
          "focus-ring group/accordion-trigger flex flex-1 cursor-pointer items-center justify-between gap-3 rounded-md py-3 text-start font-medium text-sm transition-colors duration-(--duration-fast) hover:not-data-disabled:text-foreground/80 data-disabled:cursor-not-allowed data-disabled:opacity-50",
          className,
        )}
        {...props}
      >
        {children}
        <ChevronDownIcon
          className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-base) ease-out group-data-open/accordion-trigger:rotate-180 motion-reduce:transition-none"
          variant="stroke"
        />
      </AccordionTriggerPrimitive>
    </AccordionHeader>
  );
}

export function AccordionPanel({
  className,
  children,
  ...props
}: WithChildren<typeof AccordionPanelPrimitive>) {
  return (
    <AccordionPanelPrimitive
      className="h-(--accordion-panel-height) overflow-hidden text-muted-foreground text-sm [transition:height_var(--duration-base)_var(--ease-out),opacity_var(--duration-fast)_var(--ease-out)] data-ending-style:h-0 data-starting-style:h-0 data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:[transition:opacity_var(--duration-fast)_var(--ease-out)]"
      {...props}
    >
      <div className={cn("pb-3", className)}>{children}</div>
    </AccordionPanelPrimitive>
  );
}
