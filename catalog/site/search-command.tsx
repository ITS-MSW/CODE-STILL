"use client";

import { SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Command,
  CommandCollection,
  CommandDialog,
  CommandDialogPopup,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
  CommandPanel,
} from "@/components/base/command";
import { Kbd, KbdGroup } from "@/components/base/kbd";
import type { Section } from "../types";

export interface SearchItem {
  name: string;
  slug: string;
  section: Section;
  category: string;
}

interface Group {
  value: string;
  items: (SearchItem & { value: string })[];
}

/** ⌘K search across every catalog item. Opens instantly, no animation. */
export function SearchCommand({ items }: { items: SearchItem[] }) {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  const groups = React.useMemo<Group[]>(() => {
    const map = new Map<string, Group["items"]>();
    for (const item of items) {
      const label = item.section[0].toUpperCase() + item.section.slice(1);
      map.set(label, [...(map.get(label) ?? []), { ...item, value: `${item.name} ${item.category}` }]);
    }
    return Array.from(map, ([value, list]) => ({ items: list, value }));
  }, [items]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <CommandDialog onOpenChange={setOpen} open={open}>
      <button
        className="flex h-7 w-44 cursor-pointer items-center gap-2 rounded-lg border bg-background px-2 text-muted-foreground text-sm shadow-xs outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring max-md:w-7 max-md:justify-center max-md:px-0"
        onClick={() => setOpen(true)}
        type="button"
      >
        <SearchIcon className="size-3.5 shrink-0" />
        <span className="flex-1 text-left max-md:hidden">Search</span>
        <KbdGroup className="max-md:hidden">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </button>
      <CommandDialogPopup aria-label="Search the library">
        <Command items={groups}>
          <CommandInput placeholder="Search components, charts and blocks…" />
          <CommandPanel>
            <CommandEmpty>Nothing matches that.</CommandEmpty>
            <CommandList>
              {(group: Group) => (
                <CommandGroup items={group.items} key={group.value}>
                  <CommandGroupLabel>{group.value}</CommandGroupLabel>
                  <CommandCollection>
                    {(item: Group["items"][number]) => (
                      <CommandItem
                        key={`${item.section}/${item.slug}`}
                        onClick={() => {
                          setOpen(false);
                          router.push(`/${item.section}/${item.slug}`);
                        }}
                        value={item.value}
                      >
                        <span className="flex-1 truncate">{item.name}</span>
                        <span className="text-muted-foreground text-xs">{item.category}</span>
                      </CommandItem>
                    )}
                  </CommandCollection>
                </CommandGroup>
              )}
            </CommandList>
          </CommandPanel>
        </Command>
      </CommandDialogPopup>
    </CommandDialog>
  );
}
