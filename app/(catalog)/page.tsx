import { ArrowRightIcon } from "@/components/base/icons";
import Link from "next/link";
import { entriesIn } from "@/catalog/registry";
import { sectionMeta } from "@/catalog/sections";
import { SECTIONS } from "@/catalog/types";
import { PreviewCanvas } from "@/catalog/site/preview-canvas";

export default function OverviewPage() {
  const total = SECTIONS.reduce((n, s) => n + entriesIn(s).length, 0);
  return (
    <div className="mx-auto max-w-[90rem] px-4 sm:px-6">
      <section className="flex flex-col gap-6 py-16 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl animate-enter">
          <p className="mb-4 font-mono text-muted-foreground text-xs">v0.1 · {total} items</p>
          <h1 className="text-balance font-semibold text-4xl tracking-tighter sm:text-5xl">
            A calm design system for back-office apps.
          </h1>
          <p className="mt-4 max-w-xl text-pretty text-base text-muted-foreground">
            Tokens in one CSS file, accessible primitives on Base UI, charts by bklit and blocks for the screens
            client apps keep needing: records, pipelines, inboxes, calendars and billing.
          </p>
          <div className="mt-6 flex gap-2">
            <Link
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 font-medium text-primary-foreground text-sm transition-transform duration-(--duration-fast) active:scale-[0.97]"
              href="/components"
            >
              Browse components
              <ArrowRightIcon className="size-3.5" />
            </Link>
            <Link
              className="inline-flex h-8 items-center rounded-lg border bg-background px-3 font-medium text-sm shadow-xs transition-[background-color,scale] duration-(--duration-fast) hover:bg-accent active:scale-[0.97]"
              href="/foundations"
            >
              See the tokens
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 pb-20 sm:grid-cols-2 xl:grid-cols-4">
        {SECTIONS.map((id) => {
          const entries = entriesIn(id);
          const first = entries[0];
          const meta = sectionMeta[id];
          return (
            <Link
              className="group flex flex-col overflow-hidden rounded-xl border bg-background outline-none transition-[border-color,box-shadow] duration-(--duration-fast) hover:border-border-strong hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
              href={`/${id}`}
              key={id}
            >
              <div className="pointer-events-none relative flex h-48 overflow-hidden border-b bg-dots bg-canvas" inert>
                {first && (
                  <PreviewCanvas layout="center">
                    <first.Preview data="demo" />
                  </PreviewCanvas>
                )}
              </div>
              <div className="flex flex-col gap-1 p-4">
                <div className="flex items-baseline justify-between">
                  <h2 className="font-medium">{meta.title}</h2>
                  <span className="font-mono text-muted-foreground text-xs tabular-nums">{entries.length}</span>
                </div>
                <p className="text-muted-foreground text-sm">{meta.tagline}</p>
              </div>
            </Link>
          );
        })}
      </section>
    </div>
  );
}
