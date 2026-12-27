"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { BookOpenIcon, InfoIcon, SearchIcon, ThumbsUpIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type HelpBlock = { type: "text"; text: string } | { type: "note"; text: string } | { type: "steps"; items: string[] };

export interface HelpArticle {
  id: string;
  title: string;
  collection: string;
  status: "published" | "draft" | "scheduled";
  blocks: HelpBlock[];
  /** Last change, YYYY-MM-DD. */
  updated: string;
  /** Goes live on this day, when scheduled. */
  publishAt?: string;
  /** Readers who found it helpful, and who didn't. */
  helpful: [number, number];
  /** Reads over the last seven days. */
  views: number[];
  /** What readers searched before opening it. */
  searches: string[];
  /** Why the article may be out of date. */
  stale?: string;
  comments?: { by: string; text: string; when: string }[];
}

export interface HelpCenterProps {
  articles: HelpArticle[];
  collections: { id: string; name: string }[];
  /** Searches that found nothing. */
  gaps: { term: string; count: number }[];
  /** Today, YYYY-MM-DD. */
  today: string;
  /** Who is signed in. */
  you: string;
  className?: string;
}

type Filter = "published" | "draft" | "scheduled" | "stale";

const LOOK: Record<HelpArticle["status"], { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "gray" },
  published: { label: "Live", tone: "green" },
  scheduled: { label: "Scheduled", tone: "blue" },
};
const fmt = (d: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const rate = (a: HelpArticle) => (a.helpful[0] + a.helpful[1] ? a.helpful[0] / (a.helpful[0] + a.helpful[1]) : null);

/**
 * The help articles members read. Browse by collection, search, and
 * filter by what is live, drafted, scheduled or out of date. Each
 * article shows exactly as a member sees it.
 */
export function HelpCenter({ articles: start, collections, today, className }: HelpCenterProps) {
  const reduce = useReducedMotion();
  const [list] = React.useState(start);
  const [collection, setCollection] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<Filter | null>(null);
  const [query, setQuery] = React.useState("");
  const [openId, setOpenId] = React.useState(start[0]?.id ?? "");
  const search = React.useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const matches = (a: HelpArticle) => !q || `${a.title} ${a.searches.join(" ")} ${a.blocks.map((b) => (b.type === "steps" ? b.items.join(" ") : b.text)).join(" ")}`.toLowerCase().includes(q);
  const inFilter = (a: HelpArticle, f: Filter | null) => !f || (f === "stale" ? !!a.stale : a.status === f);
  const shown = list.filter((a) => (!collection || a.collection === collection) && inFilter(a, filter) && matches(a));
  const open = shown.find((a) => a.id === openId) ?? shown[0];

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) {
      if (e.key === "Escape") (e.target as HTMLElement).blur();
      return;
    }
    const i = shown.findIndex((a) => a.id === open?.id);
    if (e.key === "/") {
      e.preventDefault();
      search.current?.focus();
    } else if (e.key === "j" || e.key === "k") setOpenId(shown[Math.max(0, Math.min(shown.length - 1, i + (e.key === "j" ? 1 : -1)))]?.id ?? openId);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative grid min-h-0 overflow-hidden rounded-2xl border bg-background outline-none md:grid-cols-[13rem_18rem_1fr]", className)} onKeyDown={onKey} tabIndex={-1}>
      {/* Collections */}
      <nav aria-label="Collections" className="hidden flex-col gap-0.5 border-r p-3 md:flex">
        <p className="mb-2 flex items-center gap-2 px-2 font-semibold text-sm">
          <BookOpenIcon className="size-4" /> Help Center
        </p>
        {[{ id: null, name: "All articles" }, ...collections].map((c) => {
          const n = list.filter((a) => !c.id || a.collection === c.id).length;
          const on = collection === c.id;
          return (
            <button
              aria-current={on ? "page" : undefined}
              className={cn("focus-ring relative flex items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors", on ? "text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
              key={c.id ?? "all"}
              onClick={() => setCollection(c.id)}
              type="button"
            >
              {on && <motion.span className="absolute inset-0 rounded-md bg-accent" layoutId="help-collection" transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }} />}
              <span className="relative truncate">{c.name}</span>
              <span className="relative text-muted-foreground text-xs tabular-nums">{n}</span>
            </button>
          );
        })}
      </nav>

      {/* Articles */}
      <section aria-label="Articles" className="flex min-h-0 flex-col border-r">
        <div className="flex flex-col gap-2 border-b p-3">
          <div className="relative">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search articles" className="pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search articles" ref={search} size="sm" value={query} />
            {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
          </div>
          <FilterChips
            aria-label="Status"
            onValueChange={setFilter}
            options={[
              { count: list.filter((a) => inFilter(a, "published")).length, label: "Live", value: "published" },
              { count: list.filter((a) => inFilter(a, "draft")).length, label: "Drafts", value: "draft" },
              { count: list.filter((a) => inFilter(a, "scheduled")).length, label: "Scheduled", value: "scheduled" },
              { count: list.filter((a) => inFilter(a, "stale")).length, label: "Out of date", value: "stale" },
            ]}
            value={filter}
          />
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto p-1.5">
          <AnimatePresence initial={false}>
            {shown.map((a) => {
              const r = rate(a);
              return (
                <motion.li animate={{ opacity: 1 }} exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key={a.id} layout={reduce ? false : "position"} transition={{ duration: duration.base, ease: ease.out }}>
                  <button
                    aria-current={a.id === open?.id}
                    className={cn("focus-ring flex w-full flex-col gap-1 rounded-lg px-2.5 py-2 text-left transition-colors", a.id === open?.id ? "bg-accent" : "hover:bg-accent/50")}
                    onClick={() => setOpenId(a.id)}
                    type="button"
                  >
                    <span className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate font-medium text-sm">{a.title}</span>
                      {a.stale && <span aria-label="Out of date" className="size-1.5 shrink-0 rounded-full bg-warning" />}
                    </span>
                    <span className="flex items-center gap-2 text-muted-foreground text-xs">
                      <StatusPill tone={LOOK[a.status].tone} variant="plain">
                        {a.status === "scheduled" && a.publishAt ? `Goes live ${fmt(a.publishAt)}` : LOOK[a.status].label}
                      </StatusPill>
                      {r !== null && a.status === "published" && (
                        <span className="flex items-center gap-1 tabular-nums">
                          <ThumbsUpIcon className="size-3" /> {Math.round(r * 100)}%
                        </span>
                      )}
                      <span className="ml-auto">{fmt(a.updated)}</span>
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {shown.length === 0 && <li className="p-4 text-center text-muted-foreground text-sm">No articles match.</li>}
        </ul>
      </section>

      {/* The article */}
      <section aria-label="Article" className="hidden min-h-0 flex-col overflow-y-auto md:flex">
        <ContentSwap className="flex min-h-full flex-col" id={open?.id ?? "none"}>
          {open ? <Reader article={open} collection={collections.find((c) => c.id === open.collection)?.name ?? ""} today={today} /> : <p className="p-6 text-muted-foreground text-sm">Pick an article.</p>}
        </ContentSwap>
      </section>
    </div>
  );
}

function Reader({ article: a, collection, today }: { article: HelpArticle; collection: string; today: string }) {
  const [vote, setVote] = React.useState<"yes" | "no" | null>(null);
  return (
    <article className="mx-auto flex w-full max-w-xl flex-col gap-5 px-6 py-8">
      {a.stale && (
        <p className="flex items-start gap-2 rounded-lg border border-warning/40 bg-warning/8 p-3 text-sm">
          <InfoIcon className="mt-0.5 size-4 shrink-0 text-warning" /> {a.stale}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <p className="text-muted-foreground text-xs">{collection}</p>
        <h2 className="font-semibold text-2xl tracking-tight">{a.title}</h2>
        <p className="text-muted-foreground text-xs">Updated {fmt(a.updated, { day: "numeric", month: "long", year: a.updated.slice(0, 4) === today.slice(0, 4) ? undefined : "numeric" })}</p>
      </div>
      <Blocks blocks={a.blocks} />
      <div className="mt-4 flex items-center gap-3 border-t pt-5 text-sm">
        <span className="text-muted-foreground">{vote ? "Thanks for telling us." : "Did this help?"}</span>
        {(["yes", "no"] as const).map((v) => (
          <button
            aria-pressed={vote === v}
            className={cn("focus-ring rounded-md border px-3 py-1 text-sm transition-colors", vote === v ? "border-ring/50 bg-accent" : "hover:bg-accent", vote && vote !== v && "opacity-40")}
            key={v}
            onClick={() => setVote(vote === v ? null : v)}
            type="button"
          >
            {v === "yes" ? "Yes" : "No"}
          </button>
        ))}
      </div>
    </article>
  );
}

function Blocks({ blocks }: { blocks: HelpBlock[] }) {
  return (
    <div className="flex flex-col gap-4 text-[15px] leading-relaxed">
      {blocks.map((b, i) =>
        b.type === "steps" ? (
          // oxlint-disable-next-line react/no-array-index-key
          <ol className="flex flex-col gap-2" key={i}>
            {b.items.map((it, n) => (
              // oxlint-disable-next-line react/no-array-index-key
              <li className="flex gap-3" key={n}>
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-muted font-medium text-xs tabular-nums">{n + 1}</span>
                {it}
              </li>
            ))}
          </ol>
        ) : b.type === "note" ? (
          // oxlint-disable-next-line react/no-array-index-key
          <p className="rounded-lg border-primary/60 border-l-2 bg-primary/5 px-3 py-2 text-sm" key={i}>
            {b.text}
          </p>
        ) : (
          // oxlint-disable-next-line react/no-array-index-key
          <p key={i}>{b.text}</p>
        ),
      )}
    </div>
  );
}
