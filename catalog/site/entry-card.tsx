import { ArrowUpRightIcon } from "@/components/base/icons";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { entryNumber } from "../registry";
import type { Entry } from "../types";
import { PreviewCanvas } from "./preview-canvas";

const TILE_MAX = 320;

/** A live preview tile with its number, name and one-line description. */
export function EntryCard({ entry, className }: { entry: Entry; className?: string }) {
  const { Preview } = entry;
  const natural = entry.height ?? 260;
  const height = Math.min(natural, TILE_MAX);
  // Tall previews and full screens shrink to fit the tile instead of clipping.
  const zoom = natural > TILE_MAX ? Math.max(0.45, TILE_MAX / natural) : entry.layout === "fill" ? 0.6 : 1;
  return (
    <article className={cn("group flex min-w-0 flex-col gap-2.5", className)}>
      <div
        className="stage relative flex overflow-hidden rounded-xl border transition-[border-color] duration-(--duration-fast) group-hover:border-border-strong"
        style={{ height }}
      >
        {zoom < 1 ? (
          <div className="pointer-events-none absolute inset-0 flex" inert style={{ zoom }}>
            <PreviewCanvas layout={entry.layout}>
              <Preview data="demo" />
            </PreviewCanvas>
          </div>
        ) : (
          <PreviewCanvas layout={entry.layout}>
            <Preview data="demo" />
          </PreviewCanvas>
        )}
        <Link
          aria-label={`Open ${entry.name}`}
          className="focus-ring absolute top-2 right-2 z-10 grid size-7 place-items-center rounded-md border bg-card text-muted-foreground opacity-0 shadow-xs transition-[opacity,color] duration-(--duration-fast) hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
          href={`/${entry.section}/${entry.slug}`}
        >
          <ArrowUpRightIcon className="size-3.5" />
        </Link>
      </div>
      <div className="flex min-w-0 items-baseline gap-2 px-0.5">
        <span className="font-mono text-2xs text-muted-foreground tabular-nums">{entryNumber(entry)}</span>
        <h3 className="shrink-0 font-medium text-sm">
          <Link
            className="focus-ring rounded-sm hover:underline hover:underline-offset-4"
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
