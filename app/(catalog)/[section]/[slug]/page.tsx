import { ArrowLeftIcon, ArrowRightIcon } from "@/components/base/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { allEntries, entryNumber, getEntry, neighbors, slugify } from "@/catalog/registry";
import { highlightFile } from "@/catalog/site/highlight";
import { PreviewFrame } from "@/catalog/site/preview-frame";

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
      <header className="flex flex-col gap-3 py-10">
        <nav aria-label="Breadcrumb" className="flex gap-2 font-mono text-muted-foreground text-xs">
          <Link className="hover:text-foreground" href={`/${entry.section}`}>
            {entry.section}
          </Link>
          <span aria-hidden>/</span>
          <Link className="hover:text-foreground" href={`/${entry.section}#${slugify(entry.category)}`}>
            {entry.category.toLowerCase()}
          </Link>
          <span aria-hidden>/</span>
          <span>#{entryNumber(entry)}</span>
        </nav>
        <h1 className="font-semibold text-3xl tracking-tighter sm:text-4xl">{entry.name}</h1>
        <p className="max-w-2xl text-pretty text-base text-muted-foreground">{entry.description}</p>
        {entry.aka && (
          <p className="font-mono text-muted-foreground text-xs">
            aka <span className="text-subtle-foreground">{entry.aka.join(" · ")}</span>
          </p>
        )}
      </header>

      <PreviewFrame files={files} height={entry.height ?? 420} noWorstCase={entry.noWorstCase} slug={entry.slug} />

      <section className="grid gap-8 py-12 md:grid-cols-3">
        <div>
          <h2 className="mb-2 font-medium text-sm">Files</h2>
          <ul className="flex flex-col gap-1 font-mono text-muted-foreground text-xs">
            {entry.files.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="mb-2 font-medium text-sm">Dependencies</h2>
          <p className="font-mono text-muted-foreground text-xs">
            {entry.dependencies?.length ? entry.dependencies.join(", ") : "Only React and Tailwind"}
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-medium text-sm">Usage</h2>
          <p className="text-muted-foreground text-sm">
            The Code tab opens on the preview file, which shows the component used with real props. The other tabs
            hold the component source.
          </p>
        </div>
      </section>

      <nav aria-label="More items" className="grid gap-3 border-t py-8 sm:grid-cols-2">
        {previous ? (
          <Link
            className="flex items-center gap-3 rounded-lg border p-3 text-sm transition-colors hover:bg-accent"
            href={`/${previous.section}/${previous.slug}`}
          >
            <ArrowLeftIcon className="size-4 text-muted-foreground" />
            <span>
              <span className="block text-muted-foreground text-xs">Previous</span>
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
              <span className="block text-muted-foreground text-xs">Next</span>
              {next.name}
            </span>
            <ArrowRightIcon className="size-4 text-muted-foreground" />
          </Link>
        )}
      </nav>
    </div>
  );
}
