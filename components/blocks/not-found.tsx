"use client";

import { Button } from "@/components/base/button";
import { ArrowLeftIcon, ArrowRightIcon, SearchXIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export interface KnownPage {
  path: string;
  title: string;
}

export interface NotFoundProps {
  /** The address that wasn't found, like "/locations/canal-yrad/rooms". */
  path: string;
  /** Pages that do exist, to measure the broken path against. */
  pages: KnownPage[];
  homeHref?: string;
  className?: string;
}

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

/**
 * A 404 that shows where the address went wrong. The path is laid out
 * part by part: the parts that lead somewhere are links, and the first
 * one that doesn't is marked. Under it, the pages whose addresses are
 * closest to what was typed, so a typo is one click from fixed.
 */
export function NotFound({ path, pages, homeHref = "/", className }: NotFoundProps) {
  const parts = path.split("/").filter(Boolean);
  const known = new Set(pages.map((p) => p.path));
  // The deepest part of the path that still exists.
  const good = parts.findIndex((_, i) => !known.has(`/${parts.slice(0, i + 1).join("/")}`));
  const brokenAt = good === -1 ? parts.length : good;
  const closest = pages
    .map((p) => ({ ...p, score: distance(p.path, path) }))
    .toSorted((a, b) => a.score - b.score)
    .slice(0, 3);

  return (
    <div className={cn("flex flex-col items-center gap-6 rounded-2xl border bg-card px-6 py-10 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <SearchXIcon className="size-5" />
      </span>
      <div className="flex flex-col gap-1.5">
        <h2 className="font-semibold text-xl tracking-tight">This page isn't here</h2>
        <p className="text-muted-foreground text-sm">The address breaks at the marked part.</p>
      </div>

      <nav aria-label="The address you opened" className="flex max-w-full flex-wrap items-center justify-center gap-1 font-mono text-sm">
        <a className="focus-ring rounded px-1 text-muted-foreground transition-colors hover:text-foreground" href={homeHref}>
          meridian.works
        </a>
        {parts.map((part, i) => {
          const href = `/${parts.slice(0, i + 1).join("/")}`;
          const state = i < brokenAt ? "ok" : i === brokenAt ? "broken" : "after";
          return (
            <span className="flex items-center gap-1" key={href}>
              <span className="text-muted-foreground/50">/</span>
              {state === "ok" ? (
                <a className="focus-ring rounded px-1 underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground" href={href}>
                  {part}
                </a>
              ) : (
                <span
                  className={cn(
                    "rounded px-1",
                    state === "broken" ? "bg-destructive/10 text-destructive decoration-wavy underline decoration-destructive/60 underline-offset-4" : "text-muted-foreground/60",
                  )}
                >
                  {part}
                </span>
              )}
            </span>
          );
        })}
      </nav>

      <div className="flex w-full max-w-sm flex-col gap-1.5 text-left">
        <p className="px-1 text-muted-foreground text-xs">Closest pages</p>
        {closest.map((p) => (
          <a
            className="group focus-ring flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-muted"
            href={p.path}
            key={p.path}
          >
            <span className="flex min-w-0 flex-col">
              <span className="truncate" title={p.title}>
                {p.title}
              </span>
              <span className="truncate font-mono text-2xs text-muted-foreground" title={p.path}>
                {p.path}
              </span>
            </span>
            <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) group-hover:translate-x-0.5" variant="stroke" />
          </a>
        ))}
      </div>

      <Button render={<a href={homeHref} />} variant="ghost">
        <ArrowLeftIcon variant="stroke" /> Back to the dashboard
      </Button>
    </div>
  );
}
