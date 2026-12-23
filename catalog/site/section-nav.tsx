"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import type { Section } from "../types";

/** The section switcher in the header, with item counts. */
export function SectionNav({ sections }: { sections: { id: Section; title: string; count: number }[] }) {
  const pathname = usePathname();
  const current = pathname.split("/")[1];
  return (
    <nav aria-label="Sections" className="scrollbar-none min-w-0 overflow-x-auto">
      <SegmentedControl size="sm">
        {sections.map((s) => (
          <SegmentedControlItem
            aria-current={current === s.id ? "page" : undefined}
            key={s.id}
            render={<Link href={`/${s.id}`} />}
          >
            {s.title}
            <span className="font-normal text-2xs text-muted-foreground tabular-nums">{s.count}</span>
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </nav>
  );
}
