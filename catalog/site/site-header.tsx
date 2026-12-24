import Link from "next/link";
import { entriesIn } from "../registry";
import { SECTIONS } from "../types";
import { sectionMeta } from "../sections";
import { AppearanceMenu } from "./appearance-menu";
import { SearchCommand, type SearchItem } from "./search-command";
import { SectionNav } from "./section-nav";
import { ThemeSwitch } from "./theme-switch";

export function SiteHeader() {
  const sections = SECTIONS.map((id) => ({ count: entriesIn(id).length, id, title: sectionMeta[id].title }));
  const items: SearchItem[] = SECTIONS.flatMap((id) =>
    entriesIn(id).map((e) => ({ category: e.category, name: e.name, section: id, slug: e.slug })),
  );

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[90rem] items-center gap-3 px-4 sm:px-6">
        <Link className="flex shrink-0 items-center gap-2 rounded-md font-semibold text-sm tracking-tight outline-none focus-visible:ring-2 focus-visible:ring-ring" href="/">
          <Logo />
          <span className="max-sm:hidden">CODE-STILL</span>
        </Link>
        <SectionNav sections={sections} />
        <div className="flex-1" />
        <Link className="focus-ring rounded-md px-2 py-1 text-muted-foreground text-sm transition-colors hover:text-foreground max-md:hidden" href="/experiments">
          Experiments
        </Link>
        <SearchCommand items={items} />
        <ThemeSwitch />
        <AppearanceMenu />
      </div>
    </header>
  );
}

function Logo() {
  return (
    <span aria-hidden className="grid size-6 place-items-center rounded-md bg-primary text-primary-foreground">
      <svg className="size-3.5" fill="none" viewBox="0 0 16 16">
        <path d="M3 8h10M3 4.5h10M3 11.5h6" stroke="currentColor" strokeLinecap="round" strokeWidth="1.75" />
      </svg>
    </span>
  );
}
