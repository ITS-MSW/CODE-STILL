import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoriesIn, entriesIn, isSection, slugify } from "@/catalog/registry";
import { sectionMeta } from "@/catalog/sections";
import { EntryCard } from "@/catalog/site/entry-card";
import { SECTIONS } from "@/catalog/types";
import { cn } from "@/lib/utils";

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/[section]">): Promise<Metadata> {
  const { section } = await params;
  return isSection(section) ? { description: sectionMeta[section].description, title: sectionMeta[section].title } : {};
}

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  const meta = sectionMeta[section];
  const categories = categoriesIn(section);
  const wide = section === "blocks" || section === "charts";

  return (
    <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
      <header className="flex flex-col gap-6 py-12 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h1 className="font-semibold text-3xl tracking-tighter sm:text-4xl">{meta.title}</h1>
          <p className="mt-3 text-pretty text-base text-muted-foreground">{meta.description}</p>
        </div>
        <dl className="flex gap-8 font-mono text-xs sm:flex-col sm:gap-2 sm:text-right">
          <div>
            <dt className="text-muted-foreground">items</dt>
            <dd className="font-sans font-semibold text-2xl tabular-nums">{entriesIn(section).length}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">categories</dt>
            <dd className="font-sans font-semibold text-2xl tabular-nums">{categories.length}</dd>
          </div>
        </dl>
      </header>

      <nav
        aria-label="Categories"
        className="scrollbar-none sticky top-14 z-30 -mx-4 flex gap-1 overflow-x-auto border-b bg-background/80 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6"
      >
        {categories.map((c) => (
          <a
            className="shrink-0 rounded-md px-2 py-1 text-muted-foreground text-sm transition-colors hover:bg-accent hover:text-foreground"
            href={`#${slugify(c.name)}`}
            key={c.name}
          >
            {c.name}
            <span className="ml-1.5 font-mono text-2xs tabular-nums">{c.entries.length}</span>
          </a>
        ))}
      </nav>

      <div className="flex flex-col gap-14 py-10">
        {categories.map((c) => (
          <section aria-labelledby={slugify(c.name)} className="scroll-mt-28" key={c.name}>
            <h2 className="mb-4 font-mono text-muted-foreground text-xs uppercase tracking-wider" id={slugify(c.name)}>
              {c.name} <span className="tabular-nums">{c.entries.length}</span>
            </h2>
            <div className={cn("grid gap-x-5 gap-y-8 sm:grid-cols-2", wide ? "xl:grid-cols-2" : "lg:grid-cols-3")}>
              {c.entries.map((entry) => (
                <EntryCard entry={entry} key={entry.slug} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
