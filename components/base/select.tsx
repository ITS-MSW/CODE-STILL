import {
  SelectContent as SelectContentPrimitive,
  SelectEmpty as SelectEmptyPrimitive,
  SelectGroup,
  SelectGroupLabel as SelectGroupLabelPrimitive,
  SelectInput as SelectInputPrimitive,
  SelectItemIcon,
  SelectItemIndicator,
  SelectItem as SelectItemPrimitive,
  SelectItemText,
  SelectList,
  Select as SelectPrimitive,
  SelectSeparator as SelectSeparatorPrimitive,
  SelectTrigger as SelectTriggerPrimitive,
  SelectValue as SelectValuePrimitive,
} from "@ui-sdk/react/select";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { CheckIcon, ChevronsUpDownIcon } from "@/components/base/icons";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Pick one or several from a popup list. Add SelectInput to search it. */
export function Select<T>(props: React.ComponentProps<typeof SelectPrimitive<T>>) {
  return <SelectPrimitive<T> {...props} />;
}

export { SelectGroup, SelectItemIcon, SelectList };

export const selectTriggerVariants = cva(
  "field-control inline-flex w-full min-w-36 cursor-pointer select-none items-center justify-between gap-2 px-2.5 text-start text-sm dark:bg-input/30 data-open:border-ring [&_svg]:size-4 [&_svg]:shrink-0",
  {
    defaultVariants: { size: "default" },
    variants: { size: { sm: "h-6 px-2 text-xs", default: "h-7", lg: "h-8 px-3" } },
  },
);

export function SelectTrigger({
  className,
  children,
  size,
  ...props
}: WithChildren<typeof SelectTriggerPrimitive> & VariantProps<typeof selectTriggerVariants>) {
  return (
    <SelectTriggerPrimitive className={cn(selectTriggerVariants({ size }), className)} {...props}>
      {children}
      <ChevronsUpDownIcon className="-me-1 text-muted-foreground" variant="stroke" />
    </SelectTriggerPrimitive>
  );
}

export function SelectValue({ className, ...props }: React.ComponentProps<typeof SelectValuePrimitive>) {
  return (
    <SelectValuePrimitive
      className={cn("flex min-w-0 items-center gap-2 truncate data-placeholder:text-muted-foreground", className)}
      {...props}
    />
  );
}

export const listContentClass =
  "surface-popup motion-popup flex max-h-[min(var(--available-height),20rem)] min-w-(--anchor-width) flex-col overflow-y-auto p-1 outline-none";

export function SelectContent({
  className,
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof SelectContentPrimitive>) {
  return <SelectContentPrimitive className={cn(listContentClass, className)} sideOffset={sideOffset} {...props} />;
}

export function SelectItem<T>({ className, children, ...props }: WithChildren<typeof SelectItemPrimitive<T>>) {
  return (
    <SelectItemPrimitive<T> className={cn("item-row pe-8 relative", className)} {...props}>
      <SelectItemText className="flex min-w-0 items-center gap-2 truncate">{children}</SelectItemText>
      <SelectItemIndicator className="absolute end-2 flex">
        <CheckIcon className="size-3.5 text-foreground!" variant="stroke" />
      </SelectItemIndicator>
    </SelectItemPrimitive>
  );
}

export function SelectInput({ className, ...props }: React.ComponentProps<typeof SelectInputPrimitive>) {
  return (
    <SelectInputPrimitive
      className={cn("-mx-1 -mt-1 mb-1 h-8 border-b bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground", className)}
      {...props}
    />
  );
}

export function SelectGroupLabel({ className, ...props }: React.ComponentProps<typeof SelectGroupLabelPrimitive>) {
  return (
    <SelectGroupLabelPrimitive
      className={cn("px-2 pt-1.5 pb-1 font-medium text-muted-foreground text-xs", className)}
      {...props}
    />
  );
}

export function SelectSeparator({ className, ...props }: React.ComponentProps<typeof SelectSeparatorPrimitive>) {
  return <SelectSeparatorPrimitive className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export function SelectEmpty({ className, ...props }: React.ComponentProps<typeof SelectEmptyPrimitive>) {
  return (
    <SelectEmptyPrimitive className={cn("px-2 py-4 text-center text-muted-foreground text-sm", className)} {...props} />
  );
}
