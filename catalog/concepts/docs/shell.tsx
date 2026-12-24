"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
import { Button } from "@/components/base/button";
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
import { Drawer, DrawerContent, DrawerTitle } from "@/components/base/drawer";
import { MenuIcon, SearchIcon } from "@/components/base/icons";
import { Kbd, KbdGroup } from "@/components/base/kbd";
import { sectionMeta } from "../../sections";
import { ThemeSwitch } from "../../site/theme-switch";
import type { Item } from "../shared";
import { docsHref } from "./href";
import { Sidebar } from "./sidebar";

/**
 * SKETCH: a calm, professional docs layout. A slim header, a sidebar that
 * groups the whole library, and the page. Below 1024px the sidebar becomes
 * a sheet from the left.
 */
export function DocsShell({ items, children }: { items: Item[]; children: React.ReactNode }) {
  const [searching, setSearching] = React.useState(false);
  const [menu, setMenu] = React.useState(false);
  const router = useRouter();

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setSearching((s) => !s);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="flex h-12 items-center gap-3 px-3 lg:px-4">
          <Button aria-label="Open the navigation" className="lg:hidden" onClick={() => setMenu(true)} size="icon-sm" variant="ghost">
            <MenuIcon variant="stroke" />
          </Button>
          <Link className="focus-ring flex items-baseline gap-2 rounded-sm" href="/concepts/docs">
            <span className="font-semibold text-sm tracking-tight">CODE-STILL</span>
            <span className="text-muted-foreground text-sm">Docs</span>
          </Link>
          <span className="rounded-full border px-1.5 py-px font-mono text-2xs text-muted-foreground">sketch</span>
          <div className="flex-1" />
          <button
            className="focus-ring flex h-8 w-full max-w-64 items-center gap-2 rounded-md border bg-sunken px-2.5 text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:text-foreground max-sm:w-8 max-sm:justify-center max-sm:px-0"
            onClick={() => setSearching(true)}
            type="button"
          >
            <SearchIcon className="size-3.5 shrink-0" variant="stroke" />
            <span className="flex-1 text-left max-sm:hidden">Search the library</span>
            <KbdGroup className="max-sm:hidden">
              <Kbd>⌘</Kbd>
              <Kbd>K</Kbd>
            </KbdGroup>
          </button>
          <ThemeSwitch />
          <Button className="max-md:hidden" render={<Link href="/" />} size="sm" variant="ghost">
            Current docs
          </Button>
        </div>
      </header>

      <div className="lg:grid lg:grid-cols-[16.5rem_minmax(0,1fr)]">
        <aside className="sticky top-12 hidden h-[calc(100svh-3rem)] border-r lg:block">
          <Sidebar items={items} onSearch={() => setSearching(true)} />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>

      <Drawer onOpenChange={setMenu} open={menu} side="left">
        <DrawerContent className="w-80">
          <DrawerTitle className="sr-only">Navigation</DrawerTitle>
          <div className="min-h-0 flex-1 pt-8">
            <Sidebar
              items={items}
              onNavigate={() => setMenu(false)}
              onSearch={() => {
                setMenu(false);
                setSearching(true);
              }}
            />
          </div>
        </DrawerContent>
      </Drawer>

      <CommandDialog onOpenChange={setSearching} open={searching} title="Search the library">
        <Command
          onAction={(href) => {
            setSearching(false);
            router.push(String(href));
          }}
        >
          <CommandInput aria-label="Search the library" placeholder="Search components, charts, blocks and screens…" />
          <CommandEmpty>Nothing matches that.</CommandEmpty>
          <CommandList>
            {Array.from(Map.groupBy(items, (i) => i.section), ([section, list]) => (
              <CommandGroup key={section}>
                <CommandGroupLabel>{sectionMeta[section].title}</CommandGroupLabel>
                {list.map((i) => (
                  <CommandItem key={docsHref(i)} keywords={[i.category, ...(i.aka ?? [])]} label={i.name} value={docsHref(i)}>
                    <span className="flex-1 truncate">{i.name}</span>
                    <span className="text-muted-foreground text-xs">{i.category}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </div>
  );
}
