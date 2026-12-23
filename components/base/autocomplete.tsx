import {
  AutocompleteContent as AutocompleteContentPrimitive,
  AutocompleteEmpty as AutocompleteEmptyPrimitive,
  AutocompleteGroup,
  AutocompleteGroupLabel as AutocompleteGroupLabelPrimitive,
  AutocompleteInput as AutocompleteInputPrimitive,
  AutocompleteItemIcon,
  AutocompleteItem as AutocompleteItemPrimitive,
  AutocompleteItemText,
  AutocompleteList,
  Autocomplete as AutocompletePrimitive,
} from "@ui-sdk/react/autocomplete";
import type * as React from "react";
import { inputVariants } from "@/components/base/input";
import { listContentClass } from "@/components/base/select";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Free text with suggestions, like a search box or an address. */
export function Autocomplete(props: React.ComponentProps<typeof AutocompletePrimitive>) {
  return <AutocompletePrimitive {...props} />;
}

export { AutocompleteGroup, AutocompleteItemIcon, AutocompleteList };

export function AutocompleteInput({ className, ...props }: React.ComponentProps<typeof AutocompleteInputPrimitive>) {
  return <AutocompleteInputPrimitive className={cn(inputVariants(), className)} {...props} />;
}

export function AutocompleteContent({
  className,
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof AutocompleteContentPrimitive>) {
  return <AutocompleteContentPrimitive className={cn(listContentClass, className)} sideOffset={sideOffset} {...props} />;
}

export function AutocompleteItem({
  className,
  children,
  ...props
}: WithChildren<typeof AutocompleteItemPrimitive>) {
  return (
    <AutocompleteItemPrimitive className={cn("item-row", className)} {...props}>
      <AutocompleteItemText className="flex min-w-0 items-center gap-2 truncate [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-foreground">
        {children}
      </AutocompleteItemText>
    </AutocompleteItemPrimitive>
  );
}

export function AutocompleteGroupLabel({
  className,
  ...props
}: React.ComponentProps<typeof AutocompleteGroupLabelPrimitive>) {
  return (
    <AutocompleteGroupLabelPrimitive
      className={cn("px-2 pt-1.5 pb-1 font-medium text-muted-foreground text-xs", className)}
      {...props}
    />
  );
}

export function AutocompleteEmpty({ className, ...props }: React.ComponentProps<typeof AutocompleteEmptyPrimitive>) {
  return (
    <AutocompleteEmptyPrimitive
      className={cn("px-2 py-4 text-center text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}
