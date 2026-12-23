import { ArrowUpRightIcon } from "@/components/base/icons";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { entryNumber } from "../registry";
import type { Entry } from "../types";
import { PreviewCanvas } from "./preview-canvas";

/** A live preview tile with its number, name and one-line description. */
export function EntryCard({ entry, className }: { entry: Entry; className?: string }) {
  const { Preview } = entry;
  const height = Math.min(entry.height ?? 260, 320);
  const scaled = entry.layout === "fill" || entry.section === "blocks";
  return (
    <article className={cn("group flex min-w-0 flex-col gap-2.5", className)}>
      <div
        className="relative flex overflow-hidden rounded-xl border bg-dots bg-canvas transition-[border-color,box-shadow] duration-(--duration-fast) group-hover:border-border-strong group-hover:shadow-sm"
        style={{ height }}
      >
        {scaled ? (
          <div className="pointer-events-none absolute inset-0 origin-top-left [zoom:0.6]">
            <div className="flex h-[calc(100%/0.6)] w-[calc(100%/0.6)] bg-background">
              <PreviewCanvas layout={entry.layout}>
                <Preview data="demo" />
              </PreviewCanvas>
            </div>
          </div>
        ) : (
          <PreviewCanvas layout={entry.layout}>
            <Preview data="demo" />
          </PreviewCanvas>
        )}
        <Link
          aria-label={`Open ${entry.name}`}
          className="absolute top-2 right-2 z-10 grid size-7 place-items-center rounded-md border bg-background text-muted-foreground opacity-0 shadow-xs outline-none transition-[opacity,color] duration-(--duration-fast) hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
          href={`/${entry.section}/${entry.slug}`}
        >
          <ArrowUpRightIcon className="size-3.5" />
        </Link>
      </div>
      <div className="flex min-w-0 items-baseline gap-2 px-0.5">
        <span className="font-mono text-2xs text-muted-foreground tabular-nums">{entryNumber(entry)}</span>
        <h3 className="shrink-0 font-medium text-sm">
          <Link
            className="rounded-sm outline-none hover:underline hover:underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
            href={`/${entry.section}/${entry.slug}`}
          >
            {entry.name}
          </Link>
        </h3>
        <p className="truncate text-muted-foreground text-xs">{entry.description}</p>
      </div>
    </article>
  );
}
