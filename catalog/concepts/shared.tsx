"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import type { Entry, PreviewData } from "../types";

/** An entry without its Preview, so a server page can hand it to a sketch. */
export type Item = Omit<Entry, "Preview"> & { number: string };

export function neighborsIn(items: Item[], item: Item): { previous?: Item; next?: Item } {
  const list = items.filter((i) => i.section === item.section);
  const at = list.findIndex((i) => i.slug === item.slug);
  return { next: list[at + 1], previous: list[at - 1] };
}

const SKETCHES = [
  { href: "/concepts/index", name: "The Index" },
  { href: "/concepts/desk", name: "The Working Desk" },
  { href: "/concepts/board", name: "The Still Board" },
];

/** A small capsule to hop between the three sketches and back to the library. */
export function SketchSwitch({ className }: { className?: string }) {
  const path = usePathname();
  return (
    <nav
      aria-label="Docs sketches"
      className={cn(
        "flex items-center gap-0.5 rounded-full border bg-popover/90 p-0.5 text-xs shadow-sm backdrop-blur-md",
        className,
      )}
    >
      <span className="px-2.5 font-mono text-2xs text-muted-foreground uppercase tracking-wider">Sketch</span>
      {SKETCHES.map((s) => (
        <Link
          aria-current={path === s.href ? "page" : undefined}
          className="focus-ring rounded-full px-2.5 py-1 text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground aria-[current=page]:bg-foreground aria-[current=page]:text-background"
          href={s.href}
          key={s.href}
        >
          {s.name}
        </Link>
      ))}
      <Link className="focus-ring rounded-full px-2.5 py-1 text-muted-foreground hover:text-foreground" href="/">
        Library
      </Link>
    </nav>
  );
}

/** A live preview in its own frame, exactly as the library renders it. */
export function LivePreview({ slug, data = "demo", className, title }: { slug: string; data?: PreviewData; className?: string; title: string }) {
  return (
    // Our own same-origin preview route; it reads the parent theme, so no sandbox.
    // oxlint-disable-next-line react/iframe-missing-sandbox
    <iframe className={cn("w-full rounded-lg border bg-background", className)} loading="lazy" src={`/preview/${slug}/${data}`} title={title} />
  );
}

/** The import line for an entry, from its first source file. */
export function importLine(entry: Item): string {
  const file = entry.files[0] ?? "";
  const name = entry.name.replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : "")).replace(/^./, (c) => c.toUpperCase());
  return `import { ${name} } from "@/${file.replace(/\.tsx?$/, "")}";`;
}
