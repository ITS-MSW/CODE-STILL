import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";
import { entryNumber } from "../registry";
import type { Entry, EntrySize } from "../types";
import { PreviewCanvas } from "./preview-canvas";

const span: Record<EntrySize, string> = {
  full: "md:col-span-2 xl:col-span-3",
  lg: "md:col-span-2",
  md: "md:col-span-2",
  sm: "",
};

const minHeight: Record<EntrySize, string> = {
  full: "min-h-80",
  lg: "min-h-96",
  md: "min-h-72",
  sm: "min-h-64",
};

/**
 * A live preview tile with its number, name and one-line description. It
 * takes the columns its entry asks for and grows to fit its preview.
 */
export function EntryCard({ entry, className }: { entry: Entry; className?: string }) {
  const { Preview } = entry;
  const size = entry.size ?? "sm";
  return (
    <article className={cn("group flex min-w-0 flex-col gap-2.5", span[size], className)}>
      <div
        className={cn(
          "stage relative flex rounded-xl border transition-[border-color] duration-(--duration-fast) group-hover:border-border-strong",
          minHeight[size],
        )}
      >
        <PreviewCanvas layout={entry.layout}>
          <Preview data="demo" />
        </PreviewCanvas>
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
          <Link className="focus-ring rounded-sm hover:underline hover:underline-offset-4" href={`/${entry.section}/${entry.slug}`}>
            {entry.name}
          </Link>
        </h3>
        <p className="truncate text-muted-foreground text-xs">{entry.description}</p>
      </div>
    </article>
  );
}
