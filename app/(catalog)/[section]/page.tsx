import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { entriesIn, isSection } from "@/catalog/registry";
import { sectionMeta } from "@/catalog/sections";
import { EntryCard } from "@/catalog/site/entry-card";
import { SECTIONS } from "@/catalog/types";

export function generateStaticParams() {
  return SECTIONS.map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/[section]">): Promise<Metadata> {
  const { section } = await params;
  return isSection(section) ? { title: sectionMeta[section].title } : {};
}

export default async function SectionPage({ params }: PageProps<"/[section]">) {
  const { section } = await params;
  if (!isSection(section)) notFound();
  const meta = sectionMeta[section];
  const entries = entriesIn(section);

  return (
    <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
      <h1 className="flex items-baseline gap-2 py-10 font-semibold text-3xl tracking-tighter">
        {meta.title}
        <span className="font-mono font-normal text-muted-foreground text-sm tabular-nums">{entries.length}</span>
      </h1>
      <div className="grid grid-flow-dense grid-cols-1 gap-x-5 gap-y-8 pb-16 md:grid-cols-2 xl:grid-cols-3">
        {entries.map((entry) => (
          <EntryCard entry={entry} key={entry.slug} />
        ))}
      </div>
    </div>
  );
}
