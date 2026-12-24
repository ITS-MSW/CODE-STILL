"use client";

import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";
import { ChevronRightIcon, SearchIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { sectionMeta } from "../../sections";
import { SECTIONS, type Section } from "../../types";
import type { Item } from "../shared";
import { docsHref } from "./href";

/**
 * The docs navigation: a filter at the top, then each section with its
 * categories. The marker beside the open page glides when the page changes.
 */
export function Sidebar({ items, onSearch, onNavigate }: { items: Item[]; onSearch: () => void; onNavigate?: () => void }) {
  const path = usePathname();
  const [filter, setFilter] = React.useState("");
  const [closed, setClosed] = React.useState<Set<Section>>(() => new Set());
  const reduce = useReducedMotion();
  const scroller = React.useRef<HTMLDivElement>(null);
  const q = filter.trim().toLowerCase();

  // Bring the open page into view in a long list, once, on arrival.
  // Scroll only the list, never the page.
  React.useEffect(() => {
    const list = scroller.current;
    const link = list?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!list || !link) return;
    list.scrollTop = link.offsetTop - list.clientHeight / 2;
  }, []);

  return (
    <nav aria-label="Library" className="flex h-full flex-col">
      <div className="flex flex-col gap-2 p-3">
        <label className="flex h-8 items-center gap-2 rounded-md border bg-sunken px-2.5 text-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/20">
          <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
          <input
            aria-label="Filter the navigation"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            onChange={(event) => setFilter(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setFilter("");
            }}
            placeholder="Filter"
            value={filter}
          />
          <button aria-label="Search everything" className="focus-ring rounded-sm" onClick={onSearch} type="button">
            <Kbd>⌘K</Kbd>
          </button>
        </label>
      </div>

      <div className="relative flex-1 overflow-y-auto overscroll-contain px-3 pb-10" ref={scroller}>
        <Link
          aria-current={path === "/concepts/docs" ? "page" : undefined}
          className="focus-ring relative mb-3 flex h-7 items-center rounded-md px-2.5 text-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
          href="/concepts/docs"
          onClick={onNavigate}
        >
          {path === "/concepts/docs" && <Marker reduce={reduce} />}
          Introduction
        </Link>
        {SECTIONS.map((section) => {
          const list = items.filter((i) => i.section === section && (!q || `${i.name} ${i.category} ${i.aka?.join(" ") ?? ""}`.toLowerCase().includes(q)));
          if (list.length === 0) return null;
          const open = q ? true : !closed.has(section);
          return (
            <section className="mb-2" key={section}>
              <button
                aria-expanded={open}
                className="focus-ring group flex h-7 w-full items-center gap-1.5 rounded-md px-2.5 font-medium text-sm"
                onClick={() =>
                  setClosed((c) => {
                    const next = new Set(c);
                    if (next.has(section)) next.delete(section);
                    else next.add(section);
                    return next;
                  })
                }
                type="button"
              >
                <ChevronRightIcon
                  className={cn("size-3 text-muted-foreground transition-transform duration-(--duration-fast)", open && "rotate-90")}
                  variant="stroke"
                />
                {sectionMeta[section].title}
                <span className="ml-auto font-mono text-2xs text-muted-foreground tabular-nums">{list.length}</span>
              </button>
              <motion.div
                animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
                className="overflow-hidden"
                initial={false}
                transition={reduce ? { duration: 0 } : spring.snappy}
              >
                {Array.from(Map.groupBy(list, (i) => i.category)).map(([category, entries]) => (
                  <div className="mt-2 mb-1 ml-3.5 border-l pl-2" key={category}>
                    <p className="px-2 pb-1 font-mono text-2xs text-muted-foreground/80 uppercase tracking-wider">{category}</p>
                    <ul>
                      {entries.map((i) => {
                        const href = docsHref(i);
                        const current = path === href;
                        return (
                          <li key={`${i.section}-${i.slug}`}>
                            <Link
                              aria-current={current ? "page" : undefined}
                              className="focus-ring relative flex h-7 items-center rounded-md px-2 text-[13px] text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent/60 hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                              href={href}
                              onClick={onNavigate}
                              tabIndex={open ? undefined : -1}
                            >
                              {current && <Marker reduce={reduce} />}
                              <span className="relative truncate">{i.name}</span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </motion.div>
            </section>
          );
        })}
        {q && !items.some((i) => `${i.name} ${i.category}`.toLowerCase().includes(q)) && (
          <p className="px-2.5 text-muted-foreground text-sm">Nothing called “{filter}”.</p>
        )}
      </div>
    </nav>
  );
}

/** The open page's marker: a soft fill with a violet edge, shared across the list so it glides. */
function Marker({ reduce }: { reduce: boolean | null }) {
  return (
    <motion.span
      aria-hidden
      className="absolute inset-0 rounded-md bg-accent before:absolute before:inset-y-1.5 before:-left-[9px] before:w-0.5 before:rounded-full before:bg-primary"
      layoutId="docs-marker"
      transition={reduce ? { duration: 0 } : spring.snappy}
    />
  );
}
