"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowUpRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  CopyIcon,
  FileTextIcon,
  ListFilterIcon,
  MailIcon,
  ReceiptIcon,
  SearchIcon,
  SearchXIcon,
  StarIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ResultKind = "member" | "booking" | "invoice" | "doc";

export interface SearchItem {
  id: string;
  kind: ResultKind;
  title: string;
  meta: string;
  location: string;
  body: string;
  /** Last change, as shown. */
  updated: string;
  /** Last change in minutes, for sorting. */
  minutesAgo: number;
  status?: { label: string; tone: StatusTone };
  facts?: [string, string][];
}

export interface SearchResultsProps {
  items: SearchItem[];
  initialQuery?: string;
  /** Recent searches, newest first. */
  recent?: string[];
  saved?: { name: string; query: string }[];
  className?: string;
}

type Sort = "best" | "recent" | "az";
type Action = { id: string; label: string; Icon: typeof MailIcon; primary?: boolean };

const KIND: Record<ResultKind, { name: string; Icon: typeof UsersIcon }> = {
  booking: { Icon: CalendarDaysIcon, name: "Bookings" },
  doc: { Icon: FileTextIcon, name: "Docs" },
  invoice: { Icon: ReceiptIcon, name: "Invoices" },
  member: { Icon: UsersIcon, name: "Members" },
};
const KINDS: ResultKind[] = ["member", "booking", "invoice", "doc"];
const PER_GROUP = 4;
const NO_RECENT: string[] = [];
const NO_SAVED: { name: string; query: string }[] = [];
const OPERATORS = ["type", "in", "is"] as const;
type Operator = (typeof OPERATORS)[number];
const OPERATOR_HINT: Record<Operator, string> = { in: "location", is: "status", type: "kind" };

const slug = (text: string) => text.toLowerCase().replace(/\s+/g, "-");
const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TOKEN = /\b(type|in|is):(\S+)/gi;

/** Splits a query into its filters (type:, in:, is:) and the words left over. */
function parse(query: string) {
  const filters: { op: Operator; value: string; raw: string }[] = [];
  for (const m of query.matchAll(TOKEN)) filters.push({ op: (m[1] ?? "").toLowerCase() as Operator, raw: m[0], value: (m[2] ?? "").toLowerCase() });
  const words = query
    .replace(TOKEN, " ")
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  return { filters, words };
}

/** How well an item fits: title hits beat meta, which beat body. 0 means no match. */
function score(item: SearchItem, words: string[]) {
  if (words.length === 0) return 1;
  let total = 0;
  const title = item.title.toLowerCase();
  for (const w of words) {
    const hit = title.startsWith(w) ? 6 : title.includes(w) ? 4 : item.meta.toLowerCase().includes(w) ? 2 : item.body.toLowerCase().includes(w) ? 1 : 0;
    if (hit === 0) return 0;
    total += hit;
  }
  return total;
}

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j] ?? 0;
      row[j] = Math.min((row[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length] ?? 0;
}

function actionsFor(item: SearchItem): Action[] {
  switch (item.kind) {
    case "member":
      return [
        { Icon: ArrowUpRightIcon, id: "open", label: "Open profile", primary: true },
        { Icon: MailIcon, id: "message", label: "Message" },
      ];
    case "booking":
      return [
        { Icon: ArrowUpRightIcon, id: "open", label: "Open booking", primary: true },
        { Icon: CalendarDaysIcon, id: "move", label: "Move" },
      ];
    case "invoice":
      return item.status && item.status.label !== "Paid"
        ? [
            { Icon: MailIcon, id: "remind", label: "Send reminder", primary: true },
            { Icon: CheckIcon, id: "paid", label: "Mark as paid" },
            { Icon: ArrowUpRightIcon, id: "open", label: "Open invoice" },
          ]
        : [{ Icon: ArrowUpRightIcon, id: "open", label: "Open invoice", primary: true }];
    default:
      return [{ Icon: ArrowUpRightIcon, id: "open", label: "Open doc", primary: true }];
  }
}

function Mark({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return <>{text}</>;
  const parts = text.split(new RegExp(`(${words.map(escape).join("|")})`, "i"));
  return (
    <>
      {parts.map((p, i) =>
        words.includes(p.toLowerCase()) ? (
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
 * Search across members, bookings, invoices and docs. Type words or filters
 * (type:, in:, is:) with suggestions as you go; facets count live and add
 * filters for you; results group by kind, sort three ways and act from the
 * preview. Searches can be saved, and recent ones come back when empty.
 */
export function SearchResults({ items: initialItems, initialQuery = "", recent: initialRecent = NO_RECENT, saved: initialSaved = NO_SAVED, className }: SearchResultsProps) {
  const reduce = useReducedMotion();
  const [items, setItems] = React.useState(initialItems);
  const [query, setQuery] = React.useState(initialQuery);
  const [sort, setSort] = React.useState<Sort>("best");
  const [active, setActive] = React.useState<string | null>(null);
  const [expanded, setExpanded] = React.useState<ResultKind[]>([]);
  const [recent, setRecent] = React.useState(initialRecent);
  const [saved, setSaved] = React.useState(initialSaved);
  const [suggestAt, setSuggestAt] = React.useState(0);
  const [caret, setCaret] = React.useState(initialQuery.length);
  const [focused, setFocused] = React.useState(false);
  const [busy, setBusy] = React.useState(0);
  const [done, setDone] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ id: number; text: string } | null>(null);
  const ids = React.useRef(0);
  const input = React.useRef<HTMLInputElement>(null);
  const previewRef = React.useRef<HTMLElement>(null);

  const places = [...new Set(initialItems.map((i) => i.location))];
  const statuses = [...new Set(initialItems.flatMap((i) => (i.status ? [i.status.label.toLowerCase()] : [])))];
  const { filters, words: typed } = parse(query);
  const types = filters.filter((f) => f.op === "type").map((f) => f.value);
  const ins = filters.filter((f) => f.op === "in").map((f) => f.value);
  const iss = filters.filter((f) => f.op === "is").map((f) => f.value);

  // The word under the caret, to suggest filters for.
  const before = query.slice(0, caret);
  const word = before.split(/\s/).pop() ?? "";
  const opMatch = /^(type|in|is):(\S*)$/i.exec(word);
  const op = opMatch?.[1]?.toLowerCase() as Operator | undefined;
  const suggestions: { label: string; insert: string; hint?: string }[] = op
    ? (op === "type"
        ? KINDS.map((k) => ({ hint: KIND[k].name, insert: `type:${k}`, label: `type:${k}` }))
        : op === "in"
          ? places.map((p) => ({ hint: p, insert: `in:${slug(p)}`, label: `in:${slug(p)}` }))
          : statuses.map((s) => ({ insert: `is:${s}`, label: `is:${s}` }))
      ).filter((s) => s.insert.startsWith(word.toLowerCase()) && s.insert !== word.toLowerCase())
    : word.length > 0 && !word.includes(":")
      ? OPERATORS.filter((o) => o.startsWith(word.toLowerCase()) && o !== word.toLowerCase()).map((o) => ({ hint: OPERATOR_HINT[o], insert: `${o}:`, label: `${o}:` }))
      : [];
  const suggesting = suggestions.length > 0 && focused;
  // A filter still being typed doesn't count as a search word yet.
  const words = typed.filter((w) => !/^(type|in|is):$/.test(w) && !(suggesting && w === word.toLowerCase()));

  const fits = (i: SearchItem, skip?: Operator) =>
    (skip === "type" || types.length === 0 || types.some((t) => i.kind.startsWith(t))) &&
    (skip === "in" || ins.length === 0 || ins.some((p) => slug(i.location).startsWith(p))) &&
    (skip === "is" || iss.length === 0 || iss.some((s) => i.status?.label.toLowerCase().startsWith(s)));

  const scored = items.map((i) => ({ item: i, score: score(i, words) })).filter((x) => x.score > 0);
  const results = scored
    .filter((x) => fits(x.item))
    .toSorted((a, b) =>
      sort === "best" ? b.score - a.score || a.item.minutesAgo - b.item.minutesAgo : sort === "recent" ? a.item.minutesAgo - b.item.minutesAgo : a.item.title.localeCompare(b.item.title),
    )
    .map((x) => x.item);
  const order = KINDS.filter((k) => results.some((r) => r.kind === k));
  const shownOf = (k: ResultKind) => {
    const all = results.filter((r) => r.kind === k);
    return types.length || expanded.includes(k) ? all : all.slice(0, PER_GROUP);
  };
  const flat = order.flatMap((k) => shownOf(k));
  const current = flat.find((r) => r.id === active) ?? flat[0];
  const empty = query.trim() === "";
  const lastWord = words.at(-1) ?? "";

  // A closest title word for queries that find nothing.
  const didYouMean =
    results.length === 0 && lastWord
      ? initialItems
          .flatMap((i) => i.title.toLowerCase().split(/[^a-z0-9]+/))
          .filter((w) => w.length > 2)
          .map((w) => ({ d: distance(lastWord, w), w }))
          .filter((x) => x.d > 0 && x.d <= 2)
          .toSorted((a, b) => a.d - b.d)[0]?.w
      : undefined;


  const say = (text: string) => setNotice({ id: ++ids.current, text });
  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(id);
  }, [notice]);

  // A thin progress line while results settle after typing.
  React.useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setBusy(0), 260);
    return () => clearTimeout(id);
  }, [busy]);

  const change = (next: string, at = next.length) => {
    setQuery(next);
    setCaret(at);
    setActive(null);
    setSuggestAt(0);
    setBusy(++ids.current);
  };

  const accept = (s: { insert: string }) => {
    const start = before.length - word.length;
    const rest = query.slice(caret).replace(/^\S*/, "");
    const glue = s.insert.endsWith(":") ? "" : " ";
    const next = `${query.slice(0, start)}${s.insert}${glue}${rest.trimStart()}`;
    const at = start + s.insert.length + glue.length;
    change(next, at);
    requestAnimationFrame(() => input.current?.setSelectionRange(at, at));
  };

  const toggleToken = (token: string) => {
    const has = query.toLowerCase().split(/\s+/).includes(token);
    change(has ? query.replace(new RegExp(`\\s*${escape(token)}(?=\\s|$)`, "i"), "").trim() : `${query.trim()} ${token}`.trim());
  };

  const remember = () => {
    const q = query.trim();
    if (q) setRecent((list) => [q, ...list.filter((x) => x !== q)].slice(0, 5));
  };

  const move = (step: number) => {
    const at = flat.findIndex((r) => r.id === current?.id);
    const next = flat[Math.max(0, Math.min(flat.length - 1, at + step))];
    if (next) {
      setActive(next.id);
      document.getElementById(`result-${next.id}`)?.scrollIntoView({ block: "nearest" });
    }
  };

  const isSaved = saved.some((s) => s.query === query.trim());

  const act = (item: SearchItem, action: string) => {
    remember();
    setDone(`${item.id}:${action}`);
    setTimeout(() => setDone(null), 1600);
    const name = item.title.split(" · ")[0];
    if (action === "paid") {
      setItems((list) => list.map((i) => (i.id === item.id ? { ...i, status: { label: "Paid", tone: "green" } } : i)));
      say(`${name} marked as paid`);
    } else if (action === "remind") say(`Reminder sent for ${name}`);
    else if (action === "copy") {
      navigator.clipboard?.writeText(`https://meridian.app/${item.kind}s/${item.id}`).catch(() => {});
      say("Link copied");
    } else if (action === "message") say(`New message to ${name}`);
    else if (action === "move") say(`Pick a new time for ${name}`);
    else say(`Opening ${name}`);
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- / focuses the search box anywhere inside
    <div
      className={cn("relative flex h-[38rem] flex-col overflow-hidden rounded-2xl border bg-background", className)}
      onKeyDown={(event) => {
        if (event.key === "/" && document.activeElement !== input.current) {
          event.preventDefault();
          input.current?.focus();
        }
      }}
    >
      <header className="relative flex shrink-0 items-center gap-2 border-b px-4">
        <SearchIcon className="size-4 shrink-0 text-muted-foreground" variant="stroke" />
        <input
          aria-activedescendant={current ? `result-${current.id}` : undefined}
          aria-autocomplete="list"
          aria-controls="search-results"
          aria-expanded={!empty}
          aria-label="Search"
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          onBlur={() => {
            setFocused(false);
            remember();
          }}
          onChange={(event) => change(event.target.value, event.target.selectionStart ?? event.target.value.length)}
          onFocus={() => setFocused(true)}
          onKeyDown={(event) => {
            if (suggesting) {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                setSuggestAt((i) => (i + (event.key === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length);
                return;
              }
              const s = suggestions[suggestAt];
              if ((event.key === "Tab" || event.key === "Enter") && s) {
                event.preventDefault();
                accept(s);
                return;
              }
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              move(event.key === "ArrowDown" ? 1 : -1);
            } else if (event.key === "Enter" && current) {
              event.preventDefault();
              remember();
              if (event.metaKey || event.ctrlKey) {
                const primary = actionsFor(current).find((a) => a.primary);
                if (primary) act(current, primary.id);
              } else previewRef.current?.querySelector<HTMLButtonElement>("[data-action]")?.focus();
            } else if (event.key === "Escape" && query) {
              event.preventDefault();
              change("");
            }
          }}
          onSelect={(event) => setCaret(event.currentTarget.selectionStart ?? 0)}
          placeholder="Search, or filter with type: in: is:"
          ref={input}
          role="combobox"
          spellCheck={false}
          value={query}
        />
        {query && (
          <Button aria-label="Clear" onClick={() => change("")} size="icon-xs" variant="ghost">
            <XIcon className="size-3" variant="stroke" />
          </Button>
        )}
        {!empty && (
          <Button
            aria-label={isSaved ? "Remove saved search" : "Save search"}
            aria-pressed={isSaved}
            onClick={() => {
              const q = query.trim();
              if (isSaved) setSaved((list) => list.filter((s) => s.query !== q));
              else {
                setSaved((list) => [...list, { name: q, query: q }]);
                say("Search saved");
              }
            }}
            size="icon-xs"
            title={isSaved ? "Saved" : "Save search"}
            variant="ghost"
          >
            <StarIcon className={cn("size-3.5", isSaved ? "text-status-amber" : "text-muted-foreground")} variant={isSaved ? "fill" : "duotone"} />
          </Button>
        )}
        <Menu>
          <MenuTrigger render={<Button className="shrink-0 gap-1.5 text-muted-foreground" size="xs" variant="ghost" />}>
            <ListFilterIcon className="size-3.5" />
            <span className="max-sm:hidden">{sort === "best" ? "Best match" : sort === "recent" ? "Recent" : "A to Z"}</span>
            <ChevronDownIcon className="size-3" variant="stroke" />
          </MenuTrigger>
          <MenuContent align="end" className="w-44">
            <MenuGroup>
              <MenuGroupLabel>Sort by</MenuGroupLabel>
              <MenuRadioGroup onValueChange={(v) => setSort(v as Sort)} value={sort}>
                <MenuRadioItem value="best">Best match</MenuRadioItem>
                <MenuRadioItem value="recent">Recently updated</MenuRadioItem>
                <MenuRadioItem value="az">A to Z</MenuRadioItem>
              </MenuRadioGroup>
            </MenuGroup>
          </MenuContent>
        </Menu>
        <span className="w-6 shrink-0 text-right font-mono text-muted-foreground text-xs tabular-nums">{empty ? "" : results.length}</span>

        <AnimatePresence>
          {busy > 0 && (
            <motion.span
              animate={{ opacity: 1, scaleX: 0.85 }}
              className="absolute inset-x-0 -bottom-px h-px origin-left bg-primary"
              exit={{ opacity: 0, scaleX: 1, transition: { duration: duration.fast } }}
              initial={{ opacity: 1, scaleX: 0 }}
              transition={{ duration: 0.25, ease: ease.out }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {suggesting && (
            <motion.ul
              animate={{ opacity: 1, y: 0 }}
              aria-label="Suggestions"
              className="absolute top-full left-10 z-30 mt-1 w-64 rounded-xl border bg-popover p-1 shadow-lg"
              exit={{ opacity: 0, y: -2, transition: { duration: duration.fast } }}
              initial={reduce ? false : { opacity: 0, y: -2 }}
              role="listbox"
              style={{ transformOrigin: "0 0" }}
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {suggestions.map((s, i) => (
                <li key={s.insert}>
                  <button
                    aria-selected={i === suggestAt}
                    className={cn("flex h-8 w-full items-center gap-2 rounded-lg px-2 text-left text-sm", i === suggestAt ? "bg-accent" : "hover:bg-accent/60")}
                    onClick={() => accept(s)}
                    onMouseDown={(event) => event.preventDefault()}
                    onMouseEnter={() => setSuggestAt(i)}
                    role="option"
                    type="button"
                  >
                    <span className="font-mono text-xs">{s.label}</span>
                    {s.hint && <span className="ml-auto truncate text-muted-foreground text-xs">{s.hint}</span>}
                  </button>
                </li>
              ))}
              <li className="flex items-center gap-1 px-2 pt-1 pb-0.5 text-muted-foreground text-xs">
                <Kbd>Tab</Kbd> to add
              </li>
            </motion.ul>
          )}
        </AnimatePresence>
      </header>

      <AnimatePresence initial={false}>
        {filters.length > 0 && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="shrink-0 overflow-hidden border-b"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            <div className="scrollbar-none flex items-center gap-1.5 overflow-x-auto overflow-y-hidden px-4 py-1.5">
              <AnimatePresence initial={false} mode="popLayout">
                {filters.map((f) => (
                  <motion.span
                    animate={{ opacity: 1, scale: 1 }}
                    className="flex h-6 shrink-0 items-center gap-1 rounded-full border bg-card pr-1 pl-2.5 text-xs"
                    exit={{ opacity: 0, scale: 0.9 }}
                    initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                    key={f.raw}
                    layout={!reduce}
                    transition={spring.snappy}
                  >
                    <span className="text-muted-foreground">{f.op === "type" ? "Kind" : f.op === "in" ? "Location" : "Status"}</span>
                    <span className="capitalize">{f.op === "in" ? (places.find((p) => slug(p).startsWith(f.value)) ?? f.value) : f.value}</span>
                    <button aria-label={`Remove ${f.raw}`} className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => toggleToken(f.raw.toLowerCase())} type="button">
                      <XIcon className="size-2.5" variant="stroke" />
                    </button>
                  </motion.span>
                ))}
              </AnimatePresence>
              <button className="ml-1 shrink-0 text-muted-foreground text-xs hover:text-foreground" onClick={() => change(words.join(" "))} type="button">
                Clear filters
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid min-h-0 flex-1 md:grid-cols-[12rem_1fr_19rem]">
        {/* Facets */}
        <aside aria-label="Filters" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-r p-3 max-md:hidden">
          <div className="flex flex-col gap-0.5">
            <p className="px-2 pb-1 text-muted-foreground text-xs">Kind</p>
            {KINDS.map((k) => {
              const n = scored.filter((x) => x.item.kind === k && fits(x.item, "type")).length;
              const on = types.some((t) => k.startsWith(t));
              const { Icon, name } = KIND[k];
              return (
                <button
                  aria-pressed={on}
                  className={cn(
                    "focus-ring flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition-colors",
                    on ? "bg-selected/60 text-foreground" : "text-muted-foreground hover:text-foreground",
                    n === 0 && !on && "opacity-40",
                  )}
                  key={k}
                  onClick={() => toggleToken(`type:${k}`)}
                  type="button"
                >
                  <Icon className="size-3.5" />
                  {name}
                  <motion.span animate={{ opacity: 1 }} className="ml-auto font-mono text-xs tabular-nums" initial={reduce ? false : { opacity: 0.3 }} key={n}>
                    {n}
                  </motion.span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-col gap-0.5">
            <p className="px-2 pb-1 text-muted-foreground text-xs">Location</p>
            {places.map((p) => {
              const n = scored.filter((x) => x.item.location === p && fits(x.item, "in")).length;
              const on = ins.some((v) => slug(p).startsWith(v));
              return (
                <button
                  aria-pressed={on}
                  className={cn("focus-ring flex items-center rounded-md px-2 py-1 text-left text-sm", on ? "bg-selected/60" : "text-muted-foreground hover:text-foreground", n === 0 && !on && "opacity-40")}
                  key={p}
                  onClick={() => toggleToken(`in:${slug(p)}`)}
                  type="button"
                >
                  {p}
                  <span className="ml-auto font-mono text-xs tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>
          {saved.length > 0 && (
            <div className="flex flex-col gap-0.5">
              <p className="px-2 pb-1 text-muted-foreground text-xs">Saved</p>
              {saved.map((s) => (
                <button
                  className={cn("focus-ring flex items-center gap-2 rounded-md px-2 py-1 text-left text-sm", s.query === query.trim() ? "bg-selected/60" : "text-muted-foreground hover:text-foreground")}
                  key={s.query}
                  onClick={() => change(s.query)}
                  title={s.query}
                  type="button"
                >
                  <StarIcon className="size-3.5 shrink-0 text-status-amber" variant="fill" />
                  <span className="truncate">{s.name}</span>
                </button>
              ))}
            </div>
          )}
        </aside>

        {/* Results */}
        <div aria-label="Results" className="min-h-0 overflow-y-auto pb-2" id="search-results" role="listbox">
          {empty ? (
            <div className="flex flex-col gap-5 p-4">
              {recent.length > 0 && (
                <section className="flex flex-col gap-0.5">
                  <h2 className="flex items-center justify-between px-2 pb-1 text-muted-foreground text-xs">
                    Recent
                    <button className="hover:text-foreground" onClick={() => setRecent([])} type="button">
                      Clear
                    </button>
                  </h2>
                  <AnimatePresence initial={false}>
                    {recent.map((r) => (
                      <motion.div animate={{ height: "auto", opacity: 1 }} className="group flex items-center gap-1 overflow-hidden" exit={{ height: 0, opacity: 0 }} key={r} transition={spring.snappy}>
                        <button className="flex min-w-0 flex-1 items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent/50" onClick={() => change(r)} type="button">
                          <ClockIcon className="size-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">{r}</span>
                        </button>
                        <Button
                          aria-label={`Forget ${r}`}
                          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                          onClick={() => setRecent((list) => list.filter((x) => x !== r))}
                          size="icon-xs"
                          variant="ghost"
                        >
                          <XIcon className="size-3" variant="stroke" />
                        </Button>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </section>
              )}
              <section className="flex flex-col gap-2 px-2">
                <h2 className="text-muted-foreground text-xs">Filters</h2>
                {[
                  ["type:invoice", "only invoices"],
                  ["in:riverside", "only Riverside"],
                  ["is:overdue", "by status"],
                ].map(([token, hint]) => (
                  <button className="flex items-center gap-2 text-left text-sm" key={token} onClick={() => change(`${token} `)} type="button">
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{token}</code>
                    <span className="text-muted-foreground">{hint}</span>
                  </button>
                ))}
              </section>
            </div>
          ) : flat.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
              <SearchXIcon className="size-6 text-muted-foreground" />
              <p className="text-sm">Nothing matches “{query.trim()}”</p>
              {didYouMean && (
                <button className="text-sm" onClick={() => change(query.replace(new RegExp(`${escape(lastWord)}(?!.*${escape(lastWord)})`, "i"), didYouMean))} type="button">
                  Did you mean <span className="font-medium text-primary underline-offset-2 hover:underline">{didYouMean}</span>?
                </button>
              )}
              {filters.length > 0 && (
                <Button onClick={() => change(words.join(" "))} size="xs" variant="outline">
                  Search without filters
                </Button>
              )}
            </div>
          ) : (
            <LayoutGroup>
              {order.map((k) => {
                const all = results.filter((r) => r.kind === k);
                const shown = shownOf(k);
                return (
                  <section key={k}>
                    <h2 className="sticky top-0 z-10 flex items-center bg-background/95 px-4 py-1.5 font-medium text-muted-foreground text-xs backdrop-blur">
                      {KIND[k].name}
                      <span className="ml-1.5 font-normal tabular-nums">{all.length}</span>
                    </h2>
                    <AnimatePresence initial={false} mode="popLayout">
                      {shown.map((r) => (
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
                          onDoubleClick={() => act(r, "open")}
                          role="option"
                          transition={spring.snappy}
                        >
                          {current?.id === r.id && <motion.span className="absolute inset-0 rounded-lg bg-selected/60" layoutId="search-active" transition={reduce ? { duration: 0 } : spring.snappy} />}
                          <span className="relative">{r.kind === "member" ? <GradientAvatar name={r.title} size="md" /> : <ResultIcon kind={r.kind} />}</span>
                          <span className="relative min-w-0 flex-1">
                            <span className="block truncate text-sm">
                              <Mark text={r.title} words={words} />
                            </span>
                            <span className="block truncate text-muted-foreground text-xs">
                              <Mark text={r.meta} words={words} /> · {r.location}
                            </span>
                          </span>
                          <span className="relative w-16 shrink-0 text-right text-muted-foreground text-xs max-lg:hidden">{r.updated}</span>
                          {r.status && (
                            <StatusPill className="relative" tone={r.status.tone}>
                              {r.status.label}
                            </StatusPill>
                          )}
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {all.length > shown.length && (
                      <button
                        className="mx-2 mb-1 flex w-[calc(100%-1rem)] items-center gap-1 rounded-lg px-2.5 py-1.5 text-left text-muted-foreground text-xs hover:bg-accent/40 hover:text-foreground"
                        onClick={() => setExpanded((e) => [...e, k])}
                        type="button"
                      >
                        Show {all.length - shown.length} more
                        <ChevronDownIcon className="size-3" variant="stroke" />
                      </button>
                    )}
                  </section>
                );
              })}
            </LayoutGroup>
          )}
        </div>

        {/* Preview */}
        <aside aria-label="Preview" className="flex min-h-0 flex-col gap-3 overflow-y-auto border-l bg-sunken p-4 max-md:hidden" ref={previewRef}>
          {current && !empty && (
            <AnimatePresence initial={false} mode="wait">
              <motion.div
                animate={{ opacity: 1, x: 0 }}
                className="flex flex-col gap-4"
                exit={{ opacity: 0 }}
                initial={reduce ? false : { opacity: 0, x: 6 }}
                key={current.id}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <div className="flex items-center gap-2.5">
                  {current.kind === "member" ? <GradientAvatar name={current.title} size="lg" /> : <ResultIcon kind={current.kind} />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-sm">{current.title}</p>
                    <p className="text-muted-foreground text-xs">
                      {current.location} · {current.updated}
                    </p>
                  </div>
                  {current.status && <StatusPill tone={current.status.tone}>{current.status.label}</StatusPill>}
                </div>
                <p className="text-pretty text-sm leading-relaxed">
                  <Mark text={current.body} words={words} />
                </p>
                {current.facts && (
                  <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t pt-3 text-xs">
                    {current.facts.map(([key, value]) => (
                      <React.Fragment key={key}>
                        <dt className="text-muted-foreground">{key}</dt>
                        <dd className="text-right tabular-nums">{value}</dd>
                      </React.Fragment>
                    ))}
                  </dl>
                )}
                <div className="flex flex-col gap-1.5 border-t pt-3">
                  {actionsFor(current).map((a) => {
                    const ok = done === `${current.id}:${a.id}`;
                    return (
                      <Button className="justify-start gap-2" data-action key={a.id} onClick={() => act(current, a.id)} size="sm" variant={a.primary ? "default" : "outline"}>
                        {ok ? <CheckIcon className="size-3.5" variant="stroke" /> : <a.Icon className="size-3.5" />}
                        {a.label}
                        {a.primary && <Kbd className="ml-auto border-primary-foreground/20 bg-primary-foreground/10 text-primary-foreground">⌘↵</Kbd>}
                      </Button>
                    );
                  })}
                  <Button className="justify-start gap-2 text-muted-foreground" onClick={() => act(current, "copy")} size="sm" variant="ghost">
                    {done === `${current.id}:copy` ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <CopyIcon className="size-3.5" />}
                    Copy link
                  </Button>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
          <p className="mt-auto flex flex-wrap items-center gap-1 text-muted-foreground text-xs">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> move <Kbd className="ml-2">↵</Kbd> actions
          </p>
        </aside>
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-1/2 z-30 -translate-x-1/2 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
            exit={{ opacity: 0, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={notice.id}
            role="status"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            {notice.text}
          </motion.div>
        )}
      </AnimatePresence>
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
