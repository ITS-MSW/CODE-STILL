"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CalendarDaysIcon, FileTextIcon, ReceiptIcon, SearchIcon, UsersIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ResultKind = "member" | "booking" | "invoice" | "doc";

export interface SearchItem {
  id: string;
  kind: ResultKind;
  title: string;
  meta: string;
  location: string;
  body: string;
  status?: { label: string; tone: StatusTone };
  facts?: [string, string][];
}

export interface SearchResultsProps {
  items: SearchItem[];
  initialQuery?: string;
  className?: string;
}

const KIND: Record<ResultKind, { name: string; Icon: typeof UsersIcon }> = {
  booking: { Icon: CalendarDaysIcon, name: "Bookings" },
  doc: { Icon: FileTextIcon, name: "Docs" },
  invoice: { Icon: ReceiptIcon, name: "Invoices" },
  member: { Icon: UsersIcon, name: "Members" },
};

const KINDS: ResultKind[] = ["member", "booking", "invoice", "doc"];

function Mark({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "i"));
  return (
    <>
      {parts.map((p, i) =>
        p.toLowerCase() === q.toLowerCase() ? (
          // oxlint-disable-next-line react/no-array-index-key -- parts of one fixed string
          <mark className="rounded-sm bg-primary/15 text-foreground" key={i}>
            {p}
          </mark>
        ) : (
          p
        ),
      )}
    </>
  );
}

/**
 * Search across members, bookings, invoices and docs. Facets count what
 * the query matches as you type, results group by kind with the match
 * marked, and ↑ ↓ walk the list while the preview follows. / focuses search.
 */
export function SearchResults({ items, initialQuery = "", className }: SearchResultsProps) {
  const [query, setQuery] = React.useState(initialQuery);
  const [kinds, setKinds] = React.useState<ResultKind[]>([]);
  const [place, setPlace] = React.useState<string | null>(null);
  const [active, setActive] = React.useState<string | null>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  const q = query.trim().toLowerCase();
  const matching = items.filter((i) => !q || `${i.title} ${i.meta} ${i.body}`.toLowerCase().includes(q));
  const results = matching.filter((i) => (kinds.length === 0 || kinds.includes(i.kind)) && (!place || i.location === place));
  const order = KINDS.filter((k) => results.some((r) => r.kind === k));
  const flat = order.flatMap((k) => results.filter((r) => r.kind === k));
  const current = flat.find((r) => r.id === active) ?? flat[0];
  const places = [...new Set(items.map((i) => i.location))];

  const move = (step: number) => {
    const at = flat.findIndex((r) => r.id === current?.id);
    const next = flat[Math.max(0, Math.min(flat.length - 1, at + step))];
    if (next) setActive(next.id);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- / focuses the search box
    <div
      className={cn("flex h-[34rem] flex-col overflow-hidden rounded-2xl border bg-background", className)}
      onKeyDown={(event) => {
        if (event.key === "/" && document.activeElement !== input.current) {
          event.preventDefault();
          input.current?.focus();
        }
      }}
    >
      <header className="flex items-center gap-2 border-b px-4">
        <SearchIcon className="size-4 text-muted-foreground" variant="stroke" />
        <input
          aria-activedescendant={current ? `result-${current.id}` : undefined}
          aria-controls="search-results"
          aria-label="Search"
          className="h-12 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              move(event.key === "ArrowDown" ? 1 : -1);
            }
          }}
          placeholder="Search members, bookings, invoices and docs"
          ref={input}
          role="combobox"
          aria-expanded
          value={query}
        />
        <span className="font-mono text-muted-foreground text-xs tabular-nums">{results.length}</span>
        <Kbd>/</Kbd>
      </header>

      <div className="grid min-h-0 flex-1 md:grid-cols-[11rem_1fr_18rem]">
        <aside aria-label="Filters" className="flex flex-col gap-4 border-r p-3 max-md:hidden">
          <div className="flex flex-col gap-0.5">
            {KINDS.map((k) => {
              const n = matching.filter((i) => i.kind === k && (!place || i.location === place)).length;
              const on = kinds.includes(k);
              const { Icon, name } = KIND[k];
              return (
                <button
                  aria-pressed={on}
                  className={cn("focus-ring flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition-colors", on ? "bg-selected/60 text-foreground" : "text-muted-foreground hover:text-foreground", n === 0 && !on && "opacity-40")}
                  key={k}
                  onClick={() => setKinds((all) => (on ? all.filter((x) => x !== k) : [...all, k]))}
                  type="button"
                >
                  <Icon className="size-3.5" />
                  {name}
                  <motion.span className="ml-auto font-mono text-xs tabular-nums" key={n} animate={{ opacity: 1 }} initial={reduce ? false : { opacity: 0.3 }}>
                    {n}
                  </motion.span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-0.5 border-t pt-3">
            {places.map((p) => {
              const n = matching.filter((i) => i.location === p && (kinds.length === 0 || kinds.includes(i.kind))).length;
              return (
                <button
                  aria-pressed={place === p}
                  className={cn("focus-ring flex items-center rounded-md px-2 py-1 text-left text-sm", place === p ? "bg-selected/60" : "text-muted-foreground hover:text-foreground")}
                  key={p}
                  onClick={() => setPlace(place === p ? null : p)}
                  type="button"
                >
                  {p}
                  <span className="ml-auto font-mono text-xs tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>
        </aside>

        <div className="min-h-0 overflow-y-auto" id="search-results" role="listbox" aria-label="Results">
          {flat.length === 0 ? (
            <p className="p-8 text-center text-muted-foreground text-sm">Nothing matches “{query}”.</p>
          ) : (
            <LayoutGroup>
              {order.map((k) => (
                <section key={k}>
                  <h2 className="sticky top-0 z-10 bg-background/95 px-4 py-1.5 font-medium text-muted-foreground text-xs backdrop-blur">{KIND[k].name}</h2>
                  <AnimatePresence initial={false} mode="popLayout">
                    {results
                      .filter((r) => r.kind === k)
                      .map((r) => (
                        <motion.div
                          animate={{ opacity: 1 }}
                          aria-selected={current?.id === r.id}
                          className={cn("relative mx-2 flex cursor-default items-center gap-3 rounded-lg px-2.5 py-2", current?.id !== r.id && "hover:bg-accent/40")}
                          exit={{ opacity: 0 }}
                          id={`result-${r.id}`}
                          initial={reduce ? false : { opacity: 0 }}
                          key={r.id}
                          layout={!reduce}
                          onClick={() => setActive(r.id)}
                          role="option"
                          transition={spring.snappy}
                        >
                          {current?.id === r.id && <motion.span className="absolute inset-0 rounded-lg bg-selected/60" layoutId="search-active" transition={reduce ? { duration: 0 } : spring.snappy} />}
                          <span className="relative">{r.kind === "member" ? <GradientAvatar name={r.title} size="md" /> : <ResultIcon kind={r.kind} />}</span>
                          <span className="relative min-w-0 flex-1">
                            <span className="block truncate text-sm">
                              <Mark query={query} text={r.title} />
                            </span>
                            <span className="block truncate text-muted-foreground text-xs">
                              <Mark query={query} text={r.meta} />
                            </span>
                          </span>
                          {r.status && <StatusPill className="relative" tone={r.status.tone}>{r.status.label}</StatusPill>}
                        </motion.div>
                      ))}
                  </AnimatePresence>
                </section>
              ))}
            </LayoutGroup>
          )}
        </div>

        <aside aria-label="Preview" className="flex flex-col gap-3 border-l bg-sunken p-4 max-md:hidden">
          {current && (
            <AnimatePresence initial={false} mode="wait">
              <motion.div animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-3" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0, x: 6 }} key={current.id} transition={{ duration: 0.15 }}>
                <div className="flex items-center gap-2.5">
                  {current.kind === "member" ? <GradientAvatar name={current.title} size="lg" /> : <ResultIcon kind={current.kind} />}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-sm">{current.title}</p>
                    <p className="text-muted-foreground text-xs">{current.location}</p>
                  </div>
                </div>
                <p className="text-pretty text-sm leading-relaxed">
                  <Mark query={query} text={current.body} />
                </p>
                {current.facts && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t pt-3 text-xs">
                    {current.facts.map(([key, value]) => (
                      <React.Fragment key={key}>
                        <dt className="text-muted-foreground">{key}</dt>
                        <dd className="text-right tabular-nums">{value}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                )}
              </motion.div>
            </AnimatePresence>
          )}
          <p className="mt-auto flex items-center gap-1 text-muted-foreground text-xs">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> move
          </p>
        </aside>
      </div>
    </div>
  );
}

function ResultIcon({ kind }: { kind: ResultKind }) {
  const { Icon } = KIND[kind];
  return (
    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border bg-card">
      <Icon className="size-3.5" />
    </span>
  );
}
