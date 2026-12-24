"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { ArrowLeftIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { sectionMeta } from "../sections";
import { SECTIONS, type Section } from "../types";
import { importLine, type Item, LivePreview, neighborsIn, SketchSwitch } from "./shared";

/** Words that narrow the index to one section, like "chart donut". */
function sectionFor(word: string): Section | undefined {
  if (word.length < 3) return undefined;
  return SECTIONS.find((s) => s.startsWith(word) || word.startsWith(s.slice(0, -1)));
}

function search(allEntries: Item[], query: string): { section?: Section; words: string[]; hits: Item[] } {
  const raw = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const section = raw[0] ? sectionFor(raw[0]) : undefined;
  const words = section ? raw.slice(1) : raw;
  const hits = allEntries.filter((e) => {
    if (section && e.section !== section) return false;
    const hay = `${e.name} ${e.category} ${e.aka?.join(" ") ?? ""} ${e.slug}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  return { hits, section, words };
}

/**
 * SKETCH, direction 1: the Index. No sidebar, no tab bar: one line you type
 * into, and the whole library laid out like the index at the back of a book.
 * Opening an item shows one specimen sheet with every state side by side.
 */
export function IndexSketch({ items: allEntries }: { items: Item[] }) {
  const [query, setQuery] = React.useState("");
  const [active, setActive] = React.useState(0);
  const [open, setOpen] = React.useState<Item | null>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();
  const { hits, section, words } = search(allEntries, query);
  const current = hits[Math.min(active, hits.length - 1)];

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea");
      if (event.key === "/" && !typing) {
        event.preventDefault();
        setOpen(null);
        input.current?.focus();
      }
      if (event.key === "Escape" && open) setOpen(null);
      if (open && !typing && (event.key === "[" || event.key === "]")) {
        const { previous, next } = neighborsIn(allEntries, open);
        const to = event.key === "[" ? previous : next;
        if (to) setOpen(to);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, allEntries]);

  const choose = (entry: Item) => {
    input.current?.blur();
    setOpen(entry);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="mx-auto flex min-h-svh max-w-[84rem] flex-col px-5 pb-24 sm:px-8">
      <header className="flex items-center justify-between gap-4 py-5">
        <button className="focus-ring rounded-sm font-mono text-sm tracking-tight" onClick={() => setOpen(null)} type="button">
          code-still<span className="text-muted-foreground">/index</span>
        </button>
        <SketchSwitch className="max-md:hidden" />
      </header>

      <label className="group mt-6 flex items-baseline gap-3 border-b pb-3 focus-within:border-foreground/60">
        <span aria-hidden className="font-mono text-2xl text-muted-foreground sm:text-3xl">
          ›
        </span>
        <input
          aria-label="Find in the library"
          className="min-w-0 flex-1 bg-transparent font-mono text-2xl tracking-tight outline-none placeholder:text-muted-foreground/50 sm:text-3xl"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((i) => Math.min(i + 1, hits.length - 1));
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((i) => Math.max(i - 1, 0));
            }
            if (event.key === "Enter" && current && query) choose(current);
          }}
          placeholder='try "tabs", "chart donut" or "blocks sign"'
          ref={input}
          spellCheck={false}
          value={query}
        />
        <span className="hidden items-center gap-1.5 text-muted-foreground text-xs sm:flex">
          <Kbd>/</Kbd> to type · <Kbd>↵</Kbd> to open
        </span>
      </label>
      <p className="mt-2 h-4 font-mono text-2xs text-muted-foreground">
        {query
          ? `${hits.length} ${hits.length === 1 ? "match" : "matches"}${section ? ` in ${section}` : ""}`
          : `${allEntries.length} pieces · ${SECTIONS.map((s) => `${allEntries.filter((e) => e.section === s).length} ${s}`).join(" · ")}`}
      </p>

      <AnimatePresence initial={false} mode="wait">
        {open ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            key={open.slug}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <Specimen entry={open} items={allEntries} onBack={() => setOpen(null)} />
          </motion.div>
        ) : (
          <motion.div
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            initial={reduce ? false : { opacity: 0 }}
            key="index"
            transition={{ duration: duration.fast }}
          >
            {query ? (
              <ul className="mt-8 columns-1 gap-10 sm:columns-2 lg:columns-3">
                {hits.map((e, i) => (
                  <IndexRow active={i === active} entry={e} key={`${e.section}-${e.slug}`} onOpen={choose} showSection words={words} />
                ))}
                {hits.length === 0 && <li className="text-muted-foreground text-sm">Nothing by that name. Try a shorter word.</li>}
              </ul>
            ) : (
              <div className="mt-10 flex flex-col gap-14">
                {SECTIONS.map((s) => (
                  <section key={s}>
                    <h2 className="mb-5 flex items-baseline gap-3 border-b pb-2">
                      <span className="font-semibold text-lg tracking-tight">{sectionMeta[s].title}</span>
                      <span className="text-muted-foreground text-sm">{sectionMeta[s].tagline}</span>
                    </h2>
                    <div className="columns-1 gap-10 sm:columns-2 lg:columns-4">
                      {Array.from(Map.groupBy(allEntries.filter((e) => e.section === s), (e) => e.category)).map(([category, list]) => (
                        <div className="mb-6 break-inside-avoid" key={category}>
                          <h3 className="mb-1.5 font-mono text-2xs text-muted-foreground uppercase tracking-wider">{category}</h3>
                          <ul>
                            {list.map((e) => (
                              <IndexRow entry={e} key={e.slug} onOpen={choose} />
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const NO_WORDS: string[] = [];

function IndexRow({
  entry,
  onOpen,
  active,
  showSection,
  words = NO_WORDS,
}: {
  entry: Item;
  onOpen: (e: Item) => void;
  active?: boolean;
  showSection?: boolean;
  words?: string[];
}) {
  return (
    <li className="break-inside-avoid">
      <button
        className={cn(
          "focus-ring group flex w-full items-baseline gap-2 rounded-sm py-[3px] text-left text-sm transition-colors duration-(--duration-fast)",
          active ? "text-foreground" : "text-foreground/80 hover:text-foreground",
        )}
        onClick={() => onOpen(entry)}
        type="button"
      >
        <span className={cn("font-mono text-2xs tabular-nums", active ? "text-primary" : "text-muted-foreground")}>
          {active ? "›" : ""}
          {entry.number}
        </span>
        <span className={cn("underline-offset-4 group-hover:underline", active && "underline")}>
          <Marked text={entry.name} words={words} />
        </span>
        <span aria-hidden className="mx-1 min-w-4 flex-1 translate-y-[-3px] border-muted-foreground/25 border-b border-dotted" />
        {showSection && <span className="font-mono text-2xs text-muted-foreground">{entry.section}</span>}
      </button>
    </li>
  );
}

function Marked({ text, words }: { text: string; words: string[] }) {
  const word = words.find((w) => text.toLowerCase().includes(w));
  if (!word) return <>{text}</>;
  const at = text.toLowerCase().indexOf(word);
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[2px] bg-primary/15 text-foreground">{text.slice(at, at + word.length)}</mark>
      {text.slice(at + word.length)}
    </>
  );
}

/** One piece on one sheet: the live example, then every state side by side. */
function Specimen({ entry, items, onBack }: { entry: Item; items: Item[]; onBack: () => void }) {
  const { previous, next } = neighborsIn(items, entry);
  return (
    <article className="mt-8 flex flex-col gap-10">
      <nav className="flex items-center gap-2 font-mono text-muted-foreground text-xs">
        <button className="focus-ring flex items-center gap-1 rounded-sm hover:text-foreground" onClick={onBack} type="button">
          <ArrowLeftIcon className="size-3" variant="stroke" /> index
        </button>
        <span>/</span>
        <span>{entry.section}</span>
        <span>/</span>
        <span>{entry.category.toLowerCase()}</span>
        <span>/</span>
        <span>#{entry.number}</span>
        <span className="ml-auto hidden gap-3 sm:flex">
          <span>
            <Kbd>[</Kbd> {previous?.name ?? "—"}
          </span>
          <span>
            {next?.name ?? "—"} <Kbd>]</Kbd>
          </span>
        </span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[19rem_1fr]">
        <aside className="flex flex-col gap-5 lg:sticky lg:top-6 lg:self-start">
          <h1 className="font-semibold text-4xl tracking-tighter">{entry.name}</h1>
          <p className="text-pretty text-muted-foreground">{entry.description}</p>
          {entry.aka && <p className="font-mono text-muted-foreground text-xs">also called {entry.aka.join(", ")}</p>}
          <dl className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-2 border-t pt-4 font-mono text-xs">
            <dt className="text-muted-foreground">import</dt>
            <dd className="break-all">{importLine(entry)}</dd>
            <dt className="text-muted-foreground">files</dt>
            <dd className="flex flex-col">{entry.files.map((f) => <span key={f}>{f}</span>)}</dd>
            <dt className="text-muted-foreground">needs</dt>
            <dd>{entry.dependencies?.length ? entry.dependencies.join(", ") : "React and Tailwind"}</dd>
          </dl>
        </aside>
        <LivePreview className="h-[30rem] stage" slug={entry.slug} title={`${entry.name}, live`} />
      </div>

      {!entry.noWorstCase && (
        <section className="flex flex-col gap-3">
          <h2 className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">States, side by side</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <figure className="flex flex-col gap-2">
              <LivePreview className="h-80" slug={entry.slug} title={`${entry.name}, everyday data`} />
              <figcaption className="text-muted-foreground text-xs">Everyday: the Meridian Works data.</figcaption>
            </figure>
            <figure className="flex flex-col gap-2">
              <LivePreview className="h-80" data="worst" slug={entry.slug} title={`${entry.name}, worst case`} />
              <figcaption className="text-muted-foreground text-xs">Worst case: long names, empty values, huge numbers.</figcaption>
            </figure>
          </div>
        </section>
      )}
    </article>
  );
}
