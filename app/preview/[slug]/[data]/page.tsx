import { notFound } from "next/navigation";
import { allEntries, findEntry } from "@/catalog/registry";
import { PreviewCanvas } from "@/catalog/site/preview-canvas";
import type { PreviewData } from "@/catalog/types";

const DATA: PreviewData[] = ["demo", "worst"];

export function generateStaticParams() {
  return allEntries.flatMap((entry) => DATA.map((data) => ({ data, slug: entry.slug })));
}

export async function generateMetadata({ params }: PageProps<"/preview/[slug]/[data]">) {
  const { slug } = await params;
  return { robots: { index: false }, title: findEntry(slug)?.name ?? "Preview" };
}

export default async function PreviewPage({ params }: PageProps<"/preview/[slug]/[data]">) {
  const { slug, data } = await params;
  const entry = findEntry(slug);
  if (!entry || !DATA.includes(data as PreviewData)) notFound();
  const { Preview } = entry;
  return (
    <PreviewCanvas layout={entry.layout}>
      <Preview data={data as PreviewData} />
    </PreviewCanvas>
  );
}
