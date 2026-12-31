"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/base/dialog";
import { SearchIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";

export interface ShortcutGroup {
  name: string;
  items: { keys: string[]; label: string }[];
}

export interface ShortcutSheetProps {
  groups: ShortcutGroup[];
  /** Controlled: whether the sheet is open. Leave it out and the sheet keeps its own. */
  open?: boolean;
  /** The sheet opened or closed, from ?, the trigger, Escape or outside. */
  onOpenChange?: (open: boolean) => void;
  /** Render the Shortcuts button. Turn it off when the host opens the sheet from its own control. */
  trigger?: boolean;
  /** Open with ? outside text fields. Turn it off when the host binds ? itself. */
  hotkey?: boolean;
  /** For the trigger button. */
  className?: string;
}

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));
/** Another dialog or alert is on screen: ? belongs to it, not to this sheet. */
const otherDialog = () => [...document.querySelectorAll<HTMLElement>('[role="dialog"], [role="alertdialog"]')].some((el) => el.checkVisibility?.() ?? el.offsetParent !== null);

/**
 * Every keyboard shortcut in the app on one sheet. Press ? anywhere outside
 * a text field to open it, type to narrow it down, and the matching keys
 * stay in their groups.
 */
export function ShortcutSheet({ groups, open: openProp, onOpenChange, trigger = true, hotkey = true, className }: ShortcutSheetProps) {
  const [own, setOwn] = React.useState(false);
  const open = openProp ?? own;
  const setOpen = (next: boolean) => {
    if (openProp === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  const openFromKey = React.useEffectEvent(() => setOpen(true));
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = groups.map((g) => ({ ...g, items: g.items.filter((i) => !q || i.label.toLowerCase().includes(q) || i.keys.join(" ").toLowerCase().includes(q)) })).filter((g) => g.items.length > 0);

  React.useEffect(() => {
    if (!hotkey || open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "?" || event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || typing(event.target) || otherDialog()) return;
      event.preventDefault();
      openFromKey();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [hotkey, open]);

  return (
    <>
      {trigger && (
        <Button className={className} onClick={() => setOpen(true)} size="sm" variant="outline">
          Shortcuts <Kbd>?</Kbd>
        </Button>
      )}
      <Dialog
        onOpenChange={setOpen}
        onOpenChangeComplete={(next) => {
          // Cleared once it has closed, however it closed, so the list doesn't jump while it leaves.
          if (!next) setQuery("");
        }}
        open={open}
      >
        <DialogContent className="flex max-h-[min(36rem,85vh)] w-[min(40rem,92vw)] flex-col gap-0 p-0">
          <DialogTitle className="sr-only">Keyboard shortcuts</DialogTitle>
          <label className="flex items-center gap-2 border-b px-4">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" variant="stroke" />
            <input
              aria-label="Find a shortcut"
              className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a shortcut"
              value={query}
            />
          </label>
          <div className="grid gap-x-8 gap-y-5 overflow-y-auto p-5 sm:grid-cols-2">
            {shown.map((g) => (
              <section className="flex flex-col gap-1" key={g.name}>
                <h3 className="mb-1 text-muted-foreground text-xs">{g.name}</h3>
                {g.items.map((i) => (
                  <p className="flex items-center justify-between gap-3 py-0.5 text-sm" key={i.label}>
                    <span className="min-w-0 text-pretty">{i.label}</span>
                    <span className="flex shrink-0 gap-1">
                      {i.keys.map((k, index) => {
                        // A key can repeat in one shortcut (G then G), so its place keys it.
                        // oxlint-disable-next-line react/no-array-index-key
                        return <Kbd key={`${index}-${k}`}>{k}</Kbd>;
                      })}
                    </span>
                  </p>
                ))}
              </section>
            ))}
            {shown.length === 0 && <p className="col-span-full py-6 text-center text-muted-foreground text-sm [overflow-wrap:anywhere]">No shortcut for “{query.trim()}”</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
