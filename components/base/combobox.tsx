"use client";

import {
  ComboboxChip as ComboboxChipPrimitive,
  ComboboxChipRemove,
  ComboboxChips as ComboboxChipsPrimitive,
  ComboboxClear,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxEmpty as ComboboxEmptyPrimitive,
  ComboboxGroup,
  ComboboxGroupLabel as ComboboxGroupLabelPrimitive,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItemIcon,
  ComboboxItemIndicator,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemText,
  ComboboxList,
  Combobox as ComboboxPrimitive,
  ComboboxSeparator as ComboboxSeparatorPrimitive,
  ComboboxTrigger,
  ComboboxValue,
} from "@ui-sdk/react/combobox";
import type * as React from "react";
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "@/components/base/icons";
import { listContentClass } from "@/components/base/select";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Search a list and pick one, or several with `multiple` and chips. For
 * free text with suggestions, use Autocomplete.
 */
export function Combobox<T>(props: React.ComponentProps<typeof ComboboxPrimitive<T>>) {
  return <ComboboxPrimitive<T> {...props} />;
}

export { ComboboxGroup, ComboboxItemIcon, ComboboxList, ComboboxValue };

const controlClass =
  "field-control flex min-h-7 w-full min-w-0 items-center gap-1 px-2.5 text-sm [&_input]:h-6.5 [&_input]:min-w-16 [&_input]:flex-1 [&_input]:bg-transparent [&_input]:outline-none [&_input]:placeholder:text-muted-foreground";

const iconButtonClass =
  "focus-ring relative flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground after:absolute after:-inset-0.5 [&_svg]:size-3.5";

/** The input with its clear and open buttons, for one value. */
export function ComboboxInput({
  className,
  showClear = false,
  ...props
}: React.ComponentProps<typeof ComboboxInputPrimitive> & { showClear?: boolean }) {
  return (
    <div className={cn(controlClass, "pe-1", className)} data-slot="combobox-control">
      <ComboboxInputPrimitive {...props} />
      {showClear && (
        <ComboboxClear aria-label="Clear" className={iconButtonClass}>
          <XIcon variant="stroke" />
        </ComboboxClear>
      )}
      <ComboboxTrigger aria-label="Show options" className={iconButtonClass}>
        <ChevronsUpDownIcon variant="stroke" />
      </ComboboxTrigger>
    </div>
  );
}

/** For `multiple`: the chosen values as chips, with the input after them. */
export function ComboboxChips({
  className,
  placeholder,
  ...props
}: React.ComponentProps<typeof ComboboxChipsPrimitive> & { placeholder?: string }) {
  return (
    <ComboboxChipsPrimitive className={cn(controlClass, "flex-wrap py-0.5", className)} {...props}>
      <ComboboxValue>
        {(state) =>
          (state.value as string[]).map((value, index) => (
            <ComboboxChip key={value} label={state.labels[index] ?? value} value={value} />
          ))
        }
      </ComboboxValue>
      <ComboboxInputPrimitive placeholder={placeholder} />
    </ComboboxChipsPrimitive>
  );
}

function ComboboxChip({ label, value }: { label: string; value: string }) {
  return (
    <ComboboxChipPrimitive
      className="flex h-5 min-w-0 max-w-full items-center gap-0.5 rounded-sm bg-secondary ps-1.5 pe-0.5 text-secondary-foreground text-xs data-highlighted:ring-2 data-highlighted:ring-ring/50"
      title={label}
      value={value}
    >
      <span className="truncate">{label}</span>
      <ComboboxChipRemove aria-label={`Remove ${label}`} className={cn(iconButtonClass, "size-4")}>
        <XIcon className="size-3" variant="stroke" />
      </ComboboxChipRemove>
    </ComboboxChipPrimitive>
  );
}

export function ComboboxContent({
  className,
  sideOffset = 4,
  ...props
}: React.ComponentProps<typeof ComboboxContentPrimitive>) {
  return <ComboboxContentPrimitive className={cn(listContentClass, className)} sideOffset={sideOffset} {...props} />;
}

export function ComboboxItem<T>({ className, children, ...props }: WithChildren<typeof ComboboxItemPrimitive<T>>) {
  return (
    <ComboboxItemPrimitive<T> className={cn("item-row relative pe-8", className)} {...props}>
      <ComboboxItemText className="flex min-w-0 items-center gap-2 truncate [&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-foreground">
        {children}
      </ComboboxItemText>
      <ComboboxItemIndicator className="absolute end-2 flex">
        <CheckIcon className="size-3.5 text-foreground!" variant="stroke" />
      </ComboboxItemIndicator>
    </ComboboxItemPrimitive>
  );
}

export function ComboboxGroupLabel({ className, ...props }: React.ComponentProps<typeof ComboboxGroupLabelPrimitive>) {
  return (
    <ComboboxGroupLabelPrimitive
      className={cn("px-2 pt-1.5 pb-1 font-medium text-muted-foreground text-xs", className)}
      {...props}
    />
  );
}

export function ComboboxSeparator({ className, ...props }: React.ComponentProps<typeof ComboboxSeparatorPrimitive>) {
  return <ComboboxSeparatorPrimitive className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export function ComboboxEmpty({ className, ...props }: React.ComponentProps<typeof ComboboxEmptyPrimitive>) {
  return (
    <ComboboxEmptyPrimitive className={cn("px-2 py-4 text-center text-muted-foreground text-sm", className)} {...props} />
  );
}
