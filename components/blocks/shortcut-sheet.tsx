"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/base/dialog";
import { SearchIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { cn } from "@/lib/utils";

export interface ShortcutGroup {
  name: string;
  items: { keys: string[]; label: string }[];
}

export interface ShortcutSheetProps {
  groups: ShortcutGroup[];
  className?: string;
}

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

/**
 * Every keyboard shortcut in the app on one sheet. Press ? anywhere outside
 * a text field to open it, type to narrow it down, and the matching keys
 * stay in their groups.
 */
export function ShortcutSheet({ groups, className }: ShortcutSheetProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const q = query.trim().toLowerCase();
  const shown = groups.map((g) => ({ ...g, items: g.items.filter((i) => !q || i.label.toLowerCase().includes(q) || i.keys.join(" ").toLowerCase().includes(q)) })).filter((g) => g.items.length > 0);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "?" && !typing(event.target)) {
        event.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <Button className={className} onClick={() => setOpen(true)} size="sm" variant="outline">
        Shortcuts <Kbd>?</Kbd>
      </Button>
      <Dialog
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery("");
        }}
        open={open}
      >
        <DialogContent className="flex max-h-[min(36rem,85vh)] w-[min(40rem,92vw)] flex-col gap-0 p-0">
          <DialogTitle className="sr-only">Keyboard shortcuts</DialogTitle>
          <label className="flex items-center gap-2 border-b px-4">
            <SearchIcon className="size-4 text-muted-foreground" variant="stroke" />
            <input
              aria-label="Find a shortcut"
              className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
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
                  <p className={cn("flex items-center justify-between gap-3 py-0.5 text-sm")} key={i.label}>
                    {i.label}
                    <span className="flex shrink-0 gap-1">
                      {i.keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </span>
                  </p>
                ))}
              </section>
            ))}
            {shown.length === 0 && <p className="col-span-full py-6 text-center text-muted-foreground text-sm">No shortcut for “{query}”</p>}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
