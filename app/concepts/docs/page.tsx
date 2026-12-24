import type { Metadata } from "next";
import Link from "next/link";
import { docsHref } from "@/catalog/concepts/docs/href";
import { toItems } from "@/catalog/concepts/items";
import { sectionMeta } from "@/catalog/sections";
import { SECTIONS } from "@/catalog/types";
import { ArrowRightIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";

export const metadata: Metadata = { title: "Docs sketch" };

const TREE = `app/global.css          every token, both themes
components/base/        primitives on UI SDK
components/charts/      bklit charts, colored by tokens
components/blocks/      whole sections, built from the above
components/screens/     full back-office screens
demo/                   Meridian Works data for previews`;

export default function DocsSketchHome() {
  const items = toItems();
  return (
    <div className="mx-auto flex max-w-[60rem] flex-col gap-14 px-5 py-12 sm:px-8">
      <header className="flex flex-col gap-4">
        <p className="font-mono text-muted-foreground text-xs">Introduction</p>
        <h1 className="font-semibold text-4xl tracking-tight">A calm design system for back-office apps</h1>
        <p className="max-w-2xl text-pretty text-lg text-muted-foreground">
          {items.length} pieces you copy into a Next.js app: tokens, components, charts, blocks and whole screens. Every piece is
          shown with real data and with the worst case, in light and dark.
        </p>
        <ul className="flex flex-wrap gap-x-5 gap-y-2 pt-1 text-muted-foreground text-sm">
          <li className="flex items-center gap-1.5">
            <Kbd>⌘K</Kbd> search everything
          </li>
          <li className="flex items-center gap-1.5">
            <Kbd>D</Kbd> light or dark
          </li>
          <li className="flex items-center gap-1.5">
            <Kbd>I</Kbd> name the parts of a block
          </li>
        </ul>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((section) => {
          const list = items.filter((i) => i.section === section);
          const first = list[0];
          if (!first) return null;
          return (
            <Link
              className="focus-ring group flex flex-col gap-2 rounded-xl border bg-card p-5 transition-[border-color,background-color] duration-(--duration-fast) hover:border-border-strong"
              href={docsHref(first)}
              key={section}
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{sectionMeta[section].title}</span>
                <span className="font-mono text-muted-foreground text-xs tabular-nums">{list.length}</span>
              </span>
              <span className="text-muted-foreground text-sm">{sectionMeta[section].description}</span>
              <span className="mt-auto flex items-center gap-1 pt-2 text-sm">
                Start with {first.name}
                <ArrowRightIcon className="size-3.5 transition-transform duration-(--duration-fast) group-hover:translate-x-0.5" variant="stroke" />
              </span>
            </Link>
          );
        })}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-semibold text-xl tracking-tight">Where things live</h2>
        <p className="max-w-2xl text-muted-foreground text-sm">One folder per kind of piece, and one stylesheet for every token. Nothing overrides a component from outside.</p>
        <pre className="overflow-x-auto rounded-lg border bg-code p-4 font-mono text-xs leading-6">{TREE}</pre>
      </section>
    </div>
  );
}
