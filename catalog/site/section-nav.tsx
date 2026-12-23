"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Section } from "../types";

/** The section switcher in the header, with item counts. */
export function SectionNav({ sections }: { sections: { id: Section; title: string; count: number }[] }) {
  const current = usePathname().split("/")[1];
  return (
    <nav aria-label="Sections" className="scrollbar-none min-w-0 overflow-x-auto">
      <ul className="flex w-fit items-center gap-0.5 rounded-lg bg-muted p-0.5">
        {sections.map((s) => (
          <li key={s.id}>
            <Link
              aria-current={current === s.id ? "page" : undefined}
              className="focus-ring flex h-6.5 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 font-medium text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:bg-input"
              href={`/${s.id}`}
            >
              {s.title}
              <span className="font-normal text-2xs text-muted-foreground tabular-nums">{s.count}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
