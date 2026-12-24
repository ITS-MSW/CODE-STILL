import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { apiFor } from "@/catalog/concepts/docs/api";
import { DocPage } from "@/catalog/concepts/docs/doc-page";
import { neighborsIn, toItems } from "@/catalog/concepts/items";
import { allEntries, getEntry } from "@/catalog/registry";
import { highlightFile } from "@/catalog/site/highlight";

export function generateStaticParams() {
  return allEntries.map((e) => ({ section: e.section, slug: e.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string; slug: string }> }): Promise<Metadata> {
  const { section, slug } = await params;
  const entry = getEntry(section, slug);
  return entry ? { description: entry.description, title: `${entry.name} · Docs sketch` } : {};
}

export default async function DocsSketchEntry({ params }: { params: Promise<{ section: string; slug: string }> }) {
  const { section, slug } = await params;
  const entry = getEntry(section, slug);
  if (!entry) notFound();
  const items = toItems();
  const item = items.find((i) => i.section === section && i.slug === slug);
  if (!item) notFound();
  const files = await Promise.all([`catalog/previews/${entry.section}/${entry.slug}.tsx`, ...entry.files].map(highlightFile));
  const api = entry.files[0]?.startsWith("components/") ? apiFor(entry.files[0]) : [];
  const parts = items.filter((i) => i.section === "components").map((i) => ({ name: i.name, slug: i.slug }));
  const { previous, next } = neighborsIn(items, item);
  return <DocPage api={api} files={files} item={item} next={next} parts={parts} previous={previous} />;
}
