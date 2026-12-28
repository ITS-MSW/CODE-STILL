import {
  CommandEmpty as CommandEmptyPrimitive,
  CommandGroup,
  CommandGroupLabel as CommandGroupLabelPrimitive,
  CommandInput as CommandInputPrimitive,
  CommandItemIcon,
  CommandItem as CommandItemPrimitive,
  CommandItemText as CommandItemTextPrimitive,
  CommandList as CommandListPrimitive,
  Command as CommandPrimitive,
  CommandSeparator as CommandSeparatorPrimitive,
  CommandShortcut as CommandShortcutPrimitive,
} from "@ui-sdk/react/command";
import {
  DialogBackdrop,
  DialogContent as DialogContentPrimitive,
  Dialog as DialogPrimitive,
  DialogTitle,
} from "@ui-sdk/react/dialog";
import type * as React from "react";
import { SearchIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/** A search field over a list of actions. Put it in CommandDialog for ⌘K. */
export function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive className={cn("flex h-full w-full flex-col overflow-hidden", className)} {...props} />;
}

export { CommandGroup, CommandItemIcon };

export function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandInputPrimitive>) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3" data-slot="command-input-row">
      <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
      <CommandInputPrimitive
        className={cn("h-full flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground", className)}
        {...props}
      />
    </div>
  );
}

export function CommandList({ className, ...props }: React.ComponentProps<typeof CommandListPrimitive>) {
  return (
    <CommandListPrimitive className={cn("max-h-80 scroll-py-1 overflow-y-auto overscroll-contain p-1", className)} {...props} />
  );
}

export function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandItemPrimitive>) {
  return <CommandItemPrimitive className={cn("item-row h-8", className)} {...props} />;
}

/**
 * An item's label with what the search matched picked out: while something
 * matches, the rest of the label steps back and the matched letters, apart
 * ones included, stay in the foreground. Without string content, it shows
 * the item's `label`.
 */
export function CommandItemText({ className, ...props }: React.ComponentProps<typeof CommandItemTextPrimitive>) {
  return (
    <CommandItemTextPrimitive
      className={(state) =>
        cn(
          "min-w-0 truncate [&_mark]:bg-transparent [&_mark]:text-foreground",
          state.matched && "text-muted-foreground",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...props}
    />
  );
}

export function CommandGroupLabel({ className, ...props }: React.ComponentProps<typeof CommandGroupLabelPrimitive>) {
  return (
    <CommandGroupLabelPrimitive
      className={cn("px-2 pt-2 pb-1 font-medium text-muted-foreground text-xs", className)}
      {...props}
    />
  );
}

export function CommandSeparator({ className, ...props }: React.ComponentProps<typeof CommandSeparatorPrimitive>) {
  return <CommandSeparatorPrimitive className={cn("-mx-1 my-1 h-px bg-border", className)} {...props} />;
}

export function CommandShortcut({ className, ...props }: React.ComponentProps<typeof CommandShortcutPrimitive>) {
  return <CommandShortcutPrimitive className={cn("ms-auto text-muted-foreground text-xs", className)} {...props} />;
}

export function CommandEmpty({ className, ...props }: React.ComponentProps<typeof CommandEmptyPrimitive>) {
  return (
    <CommandEmptyPrimitive className={cn("px-2 py-8 text-center text-muted-foreground text-sm", className)} {...props} />
  );
}

/**
 * The command palette. It opens and closes instantly: it's summoned from
 * the keyboard many times a day, so any animation would only slow it down.
 */
export function CommandDialog({
  title = "Command palette",
  children,
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive> & { title?: string; className?: string }) {
  return (
    <DialogPrimitive {...props}>
      <DialogBackdrop className="fixed inset-0 z-50 bg-overlay" />
      <DialogContentPrimitive
        className={cn(
          "fixed inset-x-0 top-[12vh] z-50 mx-auto w-[min(36rem,calc(100%-2rem))] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl outline-none",
          className,
        )}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContentPrimitive>
    </DialogPrimitive>
  );
}
