import {
  MenuCheckboxItem as MenuCheckboxItemPrimitive,
  MenuContent as MenuContentPrimitive,
  MenuContextTrigger,
  MenuGroup,
  MenuGroupLabel as MenuGroupLabelPrimitive,
  MenuItemIcon,
  MenuItemIndicator,
  MenuItem as MenuItemPrimitive,
  Menu as MenuPrimitive,
  MenuRadioGroup,
  MenuRadioItem as MenuRadioItemPrimitive,
  MenuSeparator as MenuSeparatorPrimitive,
  MenuSub,
  MenuSubContent as MenuSubContentPrimitive,
  MenuSubTrigger as MenuSubTriggerPrimitive,
  MenuTrigger,
} from "@ui-sdk/react/menu";
import type * as React from "react";
import { CheckIcon, ChevronRightIcon } from "@/components/base/icons";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Actions behind a button, or behind a right click with MenuContextTrigger.
 * An item's `shortcut` shows the platform's hint; the app owns the key.
 */
export function Menu(props: React.ComponentProps<typeof MenuPrimitive>) {
  return <MenuPrimitive {...props} />;
}

export { MenuContextTrigger, MenuGroup, MenuItemIcon, MenuRadioGroup, MenuSub, MenuTrigger };

const contentClass =
  "surface-popup motion-popup max-h-(--available-height) min-w-44 max-w-(--available-width) overflow-y-auto p-1 outline-none **:data-[slot=menu-shortcut]:ms-auto **:data-[slot=menu-shortcut]:ps-4 **:data-[slot=menu-shortcut]:text-muted-foreground **:data-[slot=menu-shortcut]:text-xs";

export function MenuContent({
  className,
  sideOffset = 4,
  align = "start",
  ...props
}: React.ComponentProps<typeof MenuContentPrimitive>) {
  return (
    <MenuContentPrimitive align={align} className={cn(contentClass, className)} sideOffset={sideOffset} {...props} />
  );
}

export function MenuItem({ className, ...props }: React.ComponentProps<typeof MenuItemPrimitive>) {
  return (
    <MenuItemPrimitive
      className={cn(
        "item-row data-destructive:text-destructive-foreground data-destructive:data-highlighted:bg-destructive/10 data-destructive:[&_svg]:text-destructive-foreground",
        className,
      )}
      {...props}
    />
  );
}

function ItemCheck() {
  return (
    <MenuItemIndicator className="ms-auto flex size-4 items-center justify-center data-unchecked:invisible">
      <CheckIcon className="size-3.5" variant="stroke" />
    </MenuItemIndicator>
  );
}

export function MenuCheckboxItem({
  className,
  children,
  ...props
}: WithChildren<typeof MenuCheckboxItemPrimitive>) {
  return (
    <MenuCheckboxItemPrimitive className={cn("item-row", className)} {...props}>
      {children}
      <ItemCheck />
    </MenuCheckboxItemPrimitive>
  );
}

export function MenuRadioItem({ className, children, ...props }: WithChildren<typeof MenuRadioItemPrimitive>) {
  return (
    <MenuRadioItemPrimitive className={cn("item-row", className)} {...props}>
      {children}
      <ItemCheck />
    </MenuRadioItemPrimitive>
  );
}

export function MenuGroupLabel({ className, ...props }: React.ComponentProps<typeof MenuGroupLabelPrimitive>) {
  return (
    <MenuGroupLabelPrimitive
      className={cn("px-2 pt-1.5 pb-1 font-medium text-muted-foreground text-xs", className)}
      {...props}
    />
  );
}

export function MenuSeparator({ className, ...props }: React.ComponentProps<typeof MenuSeparatorPrimitive>) {
  return <MenuSeparatorPrimitive className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export function MenuSubTrigger({ className, children, ...props }: WithChildren<typeof MenuSubTriggerPrimitive>) {
  return (
    <MenuSubTriggerPrimitive className={cn("item-row data-open:bg-accent", className)} {...props}>
      {children}
      <ChevronRightIcon className="ms-auto" variant="stroke" />
    </MenuSubTriggerPrimitive>
  );
}

export function MenuSubContent({ className, ...props }: React.ComponentProps<typeof MenuSubContentPrimitive>) {
  return <MenuSubContentPrimitive className={cn(contentClass, className)} {...props} />;
}
