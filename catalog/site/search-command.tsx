"use client";

import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/base/command";
import { SearchIcon } from "@/components/base/icons";
import { Kbd, KbdGroup } from "@/components/base/kbd";
import { sectionMeta } from "../sections";
import type { Section } from "../types";

export interface SearchItem {
  name: string;
  slug: string;
  section: Section;
  category: string;
}

/** ⌘K search across every catalog item. Opens instantly, no animation. */
export function SearchCommand({ items }: { items: SearchItem[] }) {
  const [open, setOpen] = React.useState(false);
  const router = useRouter();

  const groups = React.useMemo(() => Map.groupBy(items, (item) => item.section), [items]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        aria-keyshortcuts="Meta+K Control+K"
        className="focus-ring flex h-7 w-44 cursor-pointer items-center gap-2 rounded-md border bg-sunken px-2 text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:text-foreground max-md:w-7 max-md:justify-center max-md:px-0"
        onClick={() => setOpen(true)}
        type="button"
      >
        <SearchIcon className="size-3.5 shrink-0" />
        <span className="flex-1 text-start max-md:hidden">Search</span>
        <KbdGroup className="max-md:hidden">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </button>
      <CommandDialog onOpenChange={setOpen} open={open} title="Search the library">
        <Command
          onAction={(path) => {
            setOpen(false);
            router.push(`/${path}`);
          }}
        >
          <CommandInput aria-label="Search the library" placeholder="Search components, charts and blocks…" />
          <CommandEmpty>Nothing matches that.</CommandEmpty>
          <CommandList>
            {Array.from(groups, ([section, list]) => (
              <CommandGroup key={section}>
                <CommandGroupLabel>{sectionMeta[section].title}</CommandGroupLabel>
                {list.map((item) => (
                  <CommandItem
                    key={`${item.section}/${item.slug}`}
                    keywords={[item.category]}
                    label={item.name}
                    value={`${item.section}/${item.slug}`}
                  >
                    <span className="flex-1 truncate">{item.name}</span>
                    <span className="text-muted-foreground text-xs">{item.category}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
