import { ArrowLeftIcon, ArrowRightIcon } from "@/components/base/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allEntries, getEntry, neighbors } from "@/catalog/registry";
import { highlightFile } from "@/catalog/site/highlight";
import { PreviewFrame } from "@/catalog/site/preview-frame";

/** The first sentence: what it is, nothing more. */
const purpose = (text: string) => text.split(/(?<=\.)\s/)[0] ?? text;

export function generateStaticParams() {
  return allEntries.map((e) => ({ section: e.section, slug: e.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[section]/[slug]">): Promise<Metadata> {
  const { section, slug } = await params;
  const entry = getEntry(section, slug);
  return entry ? { description: entry.description, title: entry.name } : {};
}

export default async function EntryPage({ params }: PageProps<"/[section]/[slug]">) {
  const { section, slug } = await params;
  const entry = getEntry(section, slug);
  if (!entry) notFound();

  const previewFile = `catalog/previews/${entry.section}/${entry.slug}.tsx`;
  const files = await Promise.all([previewFile, ...entry.files].map(highlightFile));
  const { previous, next } = neighbors(entry);

  return (
    <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
      <header className="flex flex-col gap-1.5 py-10">
        <h1 className="font-semibold text-3xl tracking-tighter">{entry.name}</h1>
        <p className="max-w-2xl text-muted-foreground">{purpose(entry.description)}</p>
      </header>

      <PreviewFrame app={entry.section === "screens"} files={files} height={entry.height ?? (entry.section === "blocks" ? 560 : 420)} noWorstCase={entry.noWorstCase} slug={entry.slug} />

      <p className="flex flex-wrap gap-x-4 gap-y-1 py-6 font-mono text-muted-foreground text-xs">
        {entry.files.map((f) => (
          <span key={f}>{f}</span>
        ))}
        {entry.dependencies?.length ? <span className="text-subtle-foreground">{entry.dependencies.join(" · ")}</span> : null}
      </p>

      <nav aria-label="More items" className="grid gap-3 border-t py-8 sm:grid-cols-2">
        {previous ? (
          <Link
            className="flex items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-accent"
            href={`/${previous.section}/${previous.slug}`}
          >
            <ArrowLeftIcon className="size-4 text-muted-foreground" />
            <span>
                            {previous.name}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link
            className="flex items-center justify-end gap-3 rounded-lg border p-3 text-right text-sm transition-colors hover:bg-accent"
            href={`/${next.section}/${next.slug}`}
          >
            <span>
                            {next.name}
            </span>
            <ArrowRightIcon className="size-4 text-muted-foreground" />
          </Link>
        )}
      </nav>
    </div>
  );
}
