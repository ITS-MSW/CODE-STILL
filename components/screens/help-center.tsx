"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BookOpenIcon,
  CalendarClockIcon,
  CheckIcon,
  ChevronDownIcon,
  InfoIcon,
  ListOrderedIcon,
  MessageSquareQuoteIcon,
  PlusIcon,
  SearchIcon,
  ThumbsUpIcon,
  Trash2Icon,
  FileTypeIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { duration, ease, spring } from "@/lib/motion";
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
  /** What members see, when a live article has edits not yet published. */
  live?: { title: string; blocks: HelpBlock[] };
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
  /** Article open on first render. */
  initialArticleId?: string;
  /** Read, Edit or Insights on first render. */
  initialMode?: HelpMode;
  /** Collection on first render, null for all. */
  initialCollection?: string | null;
  /** Status filter on first render. */
  initialFilter?: HelpFilter | null;
  /** Fires when another article is opened. */
  onSelect?: (articleId: string) => void;
  /** Fires when Read, Edit or Insights changes. */
  onModeChange?: (mode: HelpMode) => void;
  /** Fires when the collection changes (null for all). */
  onCollectionChange?: (collection: string | null) => void;
  /** Fires when the status filter changes (null for none). */
  onFilterChange?: (filter: HelpFilter | null) => void;
  /** Autosave: fires once typing pauses, and on unmount, with the article as edited. A live article carries `live` while its edits wait. */
  onSave?: (article: HelpArticle) => void;
  /** Fires when an article, or its waiting edits, go live. */
  onPublish?: (article: HelpArticle) => void;
  /** Fires when an article is scheduled to go live on `publishAt` (YYYY-MM-DD). */
  onSchedule?: (articleId: string, publishAt: string) => void;
  /** Fires when an article goes back to a draft. */
  onUnpublish?: (articleId: string) => void;
  /** Fires when a new draft is started; `fromSearch` is the failed search it came from, which leaves the gaps list. */
  onCreate?: (article: HelpArticle, fromSearch?: string) => void;
  /** Fires when a reader comment is resolved, by its index in the article's comments. */
  onResolveComment?: (articleId: string, index: number) => void;
  /** Fires when Undo takes back a publish, schedule or unpublish, with the article exactly as restored. */
  onUndo?: (article: HelpArticle) => void;
  /** Starts a new draft article, as C does, each time it changes; the value it opens with starts none. */
  newArticleRequest?: number;
  className?: string;
}

export type HelpFilter = "published" | "draft" | "scheduled" | "stale";
export type HelpMode = "read" | "edit" | "insights";
type Filter = HelpFilter;
type Mode = HelpMode;

const LOOK: Record<HelpArticle["status"], { label: string; tone: StatusTone }> = {
  draft: { label: "Draft", tone: "gray" },
  published: { label: "Live", tone: "green" },
  scheduled: { label: "Scheduled", tone: "blue" },
};
const fmt = (d: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { ...o, timeZone: "UTC" });
const content = (a: HelpArticle) => JSON.stringify([a.title, a.blocks]);
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** The article as a host keeps it: `seen` is what members see, kept on it only when that differs. */
function withLive(a: HelpArticle, seen: string | undefined): HelpArticle {
  if (!seen || seen === content(a)) return { ...a, live: undefined };
  const [title, blocks] = JSON.parse(seen) as [string, HelpBlock[]];
  return { ...a, live: { blocks, title } };
}
const rate = (a: HelpArticle) => (a.helpful[0] + a.helpful[1] ? a.helpful[0] / (a.helpful[0] + a.helpful[1]) : null);

/**
 * The help articles members read. Browse by collection, search, and
 * filter by what is live, drafted, scheduled or out of date. Each
 * article shows exactly as a member sees it. Edit it in place with
 * text, steps and notes that save as you type, then publish now,
 * schedule it, or take it back to a draft. Edits to a live article wait
 * until you publish them. Insights show how many readers it helped,
 * reads by day, what they searched and their comments to resolve, and
 * searches that found nothing become drafts in one click. E edits, I
 * opens insights, C starts a new article.
 */
export function HelpCenter({
  articles: start,
  collections,
  gaps: startGaps,
  today,
  initialArticleId,
  initialMode = "read",
  initialCollection = null,
  initialFilter = null,
  onSelect,
  onModeChange,
  onCollectionChange,
  onFilterChange,
  onSave,
  onPublish,
  onSchedule,
  onUnpublish,
  onCreate,
  onResolveComment,
  onUndo,
  newArticleRequest,
  className,
}: HelpCenterProps) {
  const reduce = useReducedMotion();
  // The screen keeps what members see in `live` below, not on each article.
  const [list, setList] = React.useState<HelpArticle[]>(() => start.map((a) => ({ ...a, live: undefined })));
  const [mode, setMode] = React.useState<Mode>(initialMode);
  // What members see now, to tell edits that aren't live yet.
  const [live, setLive] = React.useState<Record<string, string>>(() =>
    Object.fromEntries(start.filter((a) => a.status === "published").map((a) => [a.id, a.live ? content({ ...a, ...a.live }) : content(a)])),
  );
  const [saving, setSaving] = React.useState(false);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: { article: HelpArticle; live?: string } } | null>(null);
  const [gaps, setGaps] = React.useState(startGaps);
  const saveTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const [collection, setCollection] = React.useState<string | null>(initialCollection);
  const [filter, setFilter] = React.useState<Filter | null>(initialFilter);
  const [query, setQuery] = React.useState("");
  const [openId, setOpenId] = React.useState(initialArticleId ?? start[0]?.id ?? "");
  const search = React.useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const matches = (a: HelpArticle) => !q || `${a.title} ${a.searches.join(" ")} ${a.blocks.map((b) => (b.type === "steps" ? b.items.join(" ") : b.text)).join(" ")}`.toLowerCase().includes(q);
  const inFilter = (a: HelpArticle, f: Filter | null) => !f || (f === "stale" ? !!a.stale : a.status === f);
  const shown = list.filter((a) => (!collection || a.collection === collection) && inFilter(a, filter) && matches(a));
  const open = shown.find((a) => a.id === openId) ?? shown[0];

  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);
  // Autosave reads the latest articles when the timer fires, and once more on unmount.
  const latest = React.useRef({ list, live, onSave });
  const unsaved = React.useRef(new Set<string>());
  React.useEffect(() => {
    latest.current = { list, live, onSave };
  });
  const flush = React.useCallback(() => {
    const { list: all, live: seen, onSave: save } = latest.current;
    for (const id of unsaved.current) {
      const a = all.find((x) => x.id === id);
      if (a && save) save(withLive(a, seen[a.id]));
    }
    unsaved.current.clear();
  }, []);
  React.useEffect(
    () => () => {
      clearTimeout(saveTimer.current);
      flush();
    },
    [flush],
  );

  // The host hears where the view went, not its first state.
  const view = JSON.stringify([openId, mode, collection, filter]);
  const reported = React.useRef(view);
  const viewHooks = React.useRef({ onCollectionChange, onFilterChange, onModeChange, onSelect });
  React.useEffect(() => {
    viewHooks.current = { onCollectionChange, onFilterChange, onModeChange, onSelect };
  });
  React.useEffect(() => {
    const [was, now] = [JSON.parse(reported.current), JSON.parse(view)] as (string | null)[][];
    reported.current = view;
    const h = viewHooks.current;
    if (was[0] !== now[0] && now[0]) h.onSelect?.(now[0]);
    if (was[1] !== now[1]) h.onModeChange?.(now[1] as Mode);
    if (was[2] !== now[2]) h.onCollectionChange?.(now[2]);
    if (was[3] !== now[3]) h.onFilterChange?.(now[3] as Filter | null);
  }, [view]);

  /** Shows a toast; an undoable one keeps this article as it is now, so Undo puts back only it. */
  const say = (text: string, undoOf?: HelpArticle) => {
    const before = undoOf ? (list.find((x) => x.id === undoOf.id) ?? undoOf) : undefined;
    setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo: before ? { article: before, live: live[before.id] } : undefined }));
  };
  const edit = (id: string, fn: (a: HelpArticle) => HelpArticle) => {
    setList((all) => all.map((a) => (a.id === id ? { ...fn(a), updated: today } : a)));
    unsaved.current.add(id);
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      setSaving(false);
      flush();
    }, 700);
  };
  const publish = (a: HelpArticle) => {
    say(a.status === "published" ? `Changes to ${a.title} are live` : `${a.title} is live`, a);
    const next: HelpArticle = { ...a, publishAt: undefined, status: "published" };
    setList((all) => all.map((x) => (x.id === a.id ? next : x)));
    setLive((l) => ({ ...l, [a.id]: content(a) }));
    onPublish?.({ ...next, live: undefined });
  };
  const schedule = (a: HelpArticle, day: string) => {
    say(`${a.title} goes live ${fmt(day, { day: "numeric", month: "short", weekday: "short" })}`, a);
    setList((all) => all.map((x) => (x.id === a.id ? { ...x, publishAt: day, status: "scheduled" } : x)));
    onSchedule?.(a.id, day);
  };
  const unpublish = (a: HelpArticle) => {
    say(`${a.title} is back to a draft`, a);
    setList((all) => all.map((x) => (x.id === a.id ? { ...x, publishAt: undefined, status: "draft" } : x)));
    setLive((l) => Object.fromEntries(Object.entries(l).filter(([k]) => k !== a.id)));
    onUnpublish?.(a.id);
  };
  const create = (title = "", searches: string[] = [], fromSearch?: string) => {
    const id = `new${Date.now()}`;
    const fresh: HelpArticle = { blocks: [{ text: "", type: "text" }], collection: collection ?? collections[0]?.id ?? "", helpful: [0, 0], id, searches, status: "draft", title, updated: today, views: [0, 0, 0, 0, 0, 0, 0] };
    setList((all) => [fresh, ...all]);
    onCreate?.(fresh, fromSearch);
    setFilter(null);
    setQuery("");
    setOpenId(id);
    setMode("edit");
  };
  // A host's New starts the same draft C does, once per new request.
  const createLatest = React.useRef(create);
  React.useEffect(() => {
    createLatest.current = create;
  });
  const asked = React.useRef(newArticleRequest);
  React.useEffect(() => {
    if (newArticleRequest === undefined || newArticleRequest === asked.current) return;
    asked.current = newArticleRequest;
    createLatest.current();
  }, [newArticleRequest]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea")) {
      if (e.key === "Escape") (e.target as HTMLElement).blur();
      return;
    }
    // ⌘C and friends belong to the page; an open menu's typeahead belongs to the menu.
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target instanceof HTMLElement && e.target.closest("[role=menu], [role=listbox]"))) return;
    const i = shown.findIndex((a) => a.id === open?.id);
    if (e.key === "/") search.current?.focus();
    else if (e.key === "e") setMode((m) => (m === "edit" ? "read" : "edit"));
    else if (e.key === "c") create();
    else if (e.key === "i") setMode("insights");
    else if (e.key === "j" || e.key === "k") setOpenId(shown[Math.max(0, Math.min(shown.length - 1, i + (e.key === "j" ? 1 : -1)))]?.id ?? openId);
    else return;
    e.preventDefault();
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
        {gaps.length > 0 && (
          <div className="mt-auto flex flex-col gap-1 border-t pt-3">
            <p className="px-2 text-muted-foreground text-xs">Searched, nothing found</p>
            <AnimatePresence initial={false}>
              {gaps.map((g) => (
                <motion.div animate={{ height: "auto", opacity: 1 }} className="group flex items-center gap-2 overflow-hidden rounded-md px-2 py-1 text-sm hover:bg-accent" exit={{ height: 0, opacity: 0 }} initial={false} key={g.term}>
                  <span className="min-w-0 flex-1 truncate">“{g.term}”</span>
                  <span className="text-muted-foreground text-xs tabular-nums group-hover:hidden">{g.count}</span>
                  <button
                    className="focus-ring hidden rounded text-primary text-xs group-hover:block focus-visible:block"
                    onClick={() => {
                      setGaps((all) => all.filter((x) => x.term !== g.term));
                      create(g.term[0]?.toUpperCase() + g.term.slice(1), [g.term], g.term);
                    }}
                    type="button"
                  >
                    Write it
                  </button>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </nav>

      {/* Articles */}
      <section aria-label="Articles" className="flex min-h-0 flex-col border-r">
        <div className="flex flex-col gap-2 border-b p-3">
          <div className="flex gap-1.5">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label="Search articles" className="pl-7" onChange={(e) => setQuery(e.target.value)} placeholder="Search articles" ref={search} size="sm" value={query} />
            {!query && <Kbd className="pointer-events-none absolute top-1/2 right-1.5 -translate-y-1/2">/</Kbd>}
          </div>
          <Button aria-label="New article" onClick={() => create()} size="icon-sm" variant="outline">
            <PlusIcon className="size-3.5" variant="stroke" />
          </Button>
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
                      <span className={cn("min-w-0 flex-1 truncate font-medium text-sm", !a.title && "text-muted-foreground")}>{a.title || "Untitled"}</span>
                      {live[a.id] && live[a.id] !== content(a) && <span aria-label="Changes not live yet" className="size-1.5 shrink-0 rounded-full bg-primary" />}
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
      <section aria-label="Article" className="hidden min-h-0 flex-col md:flex">
        {open && (
          <div className="flex items-center gap-2 border-b px-4 py-2">
            <SegmentedControl aria-label="Mode" onValueChange={(v) => v && setMode(v as Mode)} value={mode}>
              <SegmentedControlItem size="sm" value="read">
                Read
              </SegmentedControlItem>
              <SegmentedControlItem size="sm" value="edit">
                Edit
              </SegmentedControlItem>
              <SegmentedControlItem size="sm" value="insights">
                Insights
                {(open.comments?.length ?? 0) > 0 && <span className="ml-1 rounded-full bg-primary px-1 text-2xs text-primary-foreground tabular-nums">{open.comments?.length}</span>}
              </SegmentedControlItem>
            </SegmentedControl>
            <AnimatePresence>
              {mode === "edit" && (
                <motion.span animate={{ opacity: 1 }} className="flex items-center gap-1 text-muted-foreground text-xs" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }}>
                  {saving ? "Saving" : <><CheckIcon className="size-3" variant="stroke" /> Saved</>}
                </motion.span>
              )}
            </AnimatePresence>
            <Publish article={open} changed={!!live[open.id] && live[open.id] !== content(open)} onCheck={() => edit(open.id, (a) => ({ ...a, stale: undefined }))} onPublish={() => publish(open)} onSchedule={(d) => schedule(open, d)} onUnpublish={() => unpublish(open)} today={today} />
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ContentSwap className="flex min-h-full flex-col" id={`${open?.id ?? "none"}-${mode}`}>
            {!open ? (
              <p className="p-6 text-muted-foreground text-sm">Pick an article.</p>
            ) : mode === "edit" ? (
              <Editor article={open} collections={collections} onChange={(fn) => edit(open.id, fn)} />
            ) : mode === "insights" ? (
              <Insights
                article={open}
                onEdit={() => setMode("edit")}
                onResolve={(i) => {
                  setList((all) => all.map((a) => (a.id === open.id ? { ...a, comments: a.comments?.filter((_, n) => n !== i) } : a)));
                  onResolveComment?.(open.id, i);
                }}
                today={today}
              />
            ) : (
              <Reader article={open} collection={collections.find((c) => c.id === open.collection)?.name ?? ""} today={today} />
            )}
          </ContentSwap>
        </div>
      </section>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            {toast.undo && (
              <button
                className="focus-ring rounded-sm font-medium text-primary hover:underline"
                onClick={() => {
                  const back = toast.undo;
                  if (back) {
                    const nextLive = { ...live };
                    if (back.live === undefined) delete nextLive[back.article.id];
                    else nextLive[back.article.id] = back.live;
                    setList((all) => all.map((x) => (x.id === back.article.id ? back.article : x)));
                    setLive(nextLive);
                    onUndo?.(withLive(back.article, nextLive[back.article.id]));
                  }
                  setToast(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring -m-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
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

interface PublishProps {
  article: HelpArticle;
  changed: boolean;
  today: string;
  onPublish: () => void;
  onSchedule: (day: string) => void;
  onUnpublish: () => void;
  onCheck: () => void;
}

function Publish({ article: a, changed, today, onPublish, onSchedule, onUnpublish, onCheck }: PublishProps) {
  const monday = addDays(today, ((8 - new Date(`${today}T12:00:00Z`).getUTCDay()) % 7) || 7);
  const days = [
    { day: addDays(today, 1), label: "Tomorrow morning" },
    { day: monday, label: `Monday, ${fmt(monday)}` },
    { day: addDays(today, 7), label: `In a week, ${fmt(addDays(today, 7))}` },
  ].filter((d, i, all) => all.findIndex((x) => x.day === d.day) === i);
  const ready = a.title.trim().length > 0;
  return (
    <div className="ml-auto flex items-center gap-2">
      {a.stale && a.status === "published" && (
        <Button onClick={onCheck} size="sm" variant="ghost">
          <CheckIcon className="size-3.5" variant="stroke" /> Mark as checked
        </Button>
      )}
      {!(a.status === "published" && !changed) && (
        <span className="text-muted-foreground text-xs">
          {a.status === "scheduled" && a.publishAt ? `Goes live ${fmt(a.publishAt, { day: "numeric", month: "short", weekday: "short" })}` : a.status === "published" ? "Changes not live" : "Draft"}
        </span>
      )}
      <div className="flex">
        {(a.status !== "published" || changed) && (
          <Button className={cn(a.status !== "published" && "rounded-r-none")} disabled={!ready} onClick={onPublish} size="sm">
            {a.status === "published" ? "Publish changes" : "Publish"}
          </Button>
        )}
        <Menu>
          <MenuTrigger
            render={
              <Button
                aria-label="More publishing options"
                className={cn(a.status !== "published" && "rounded-l-none border-l border-primary-foreground/20")}
                size={a.status !== "published" ? "icon-sm" : "sm"}
                variant={a.status !== "published" ? "default" : "outline"}
              />
            }
          >
            {a.status === "published" ? "Live" : null}
            <ChevronDownIcon className="size-3.5" variant="stroke" />
          </MenuTrigger>
          <MenuContent align="end" className="w-56">
            {a.status !== "published" &&
              days.map((d) => (
                <MenuItem disabled={!ready} key={d.day} onSelect={() => onSchedule(d.day)}>
                  <CalendarClockIcon className="size-3.5" /> {d.label}
                </MenuItem>
              ))}
            {a.status !== "draft" && (
              <>
                {a.status !== "published" && <MenuSeparator />}
                <MenuItem onSelect={onUnpublish}>Back to draft</MenuItem>
              </>
            )}
          </MenuContent>
        </Menu>
      </div>
    </div>
  );
}

const BLOCKS: { type: HelpBlock["type"]; label: string; Icon: typeof FileTypeIcon }[] = [
  { Icon: FileTypeIcon, label: "Text", type: "text" },
  { Icon: ListOrderedIcon, label: "Steps", type: "steps" },
  { Icon: MessageSquareQuoteIcon, label: "Note", type: "note" },
];
const blank = (type: HelpBlock["type"]): HelpBlock => (type === "steps" ? { items: [""], type } : { text: "", type });

function Editor({ article: a, collections, onChange }: { article: HelpArticle; collections: { id: string; name: string }[]; onChange: (fn: (a: HelpArticle) => HelpArticle) => void }) {
  const reduce = useReducedMotion();
  const setBlock = (i: number, b: HelpBlock) => onChange((x) => ({ ...x, blocks: x.blocks.map((y, n) => (n === i ? b : y)) }));
  const moveBlock = (i: number, to: number) =>
    onChange((x) => {
      const blocks = [...x.blocks];
      const [b] = blocks.splice(i, 1);
      if (b) blocks.splice(to, 0, b);
      return { ...x, blocks };
    });
  const addBlock = (i: number, type: HelpBlock["type"]) => onChange((x) => ({ ...x, blocks: [...x.blocks.slice(0, i + 1), blank(type), ...x.blocks.slice(i + 1)] }));

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-4 px-6 py-8">
      <div className="flex items-center gap-2 text-xs">
        <Menu>
          <MenuTrigger render={<button className="focus-ring flex items-center gap-1 rounded text-muted-foreground hover:text-foreground" type="button" />}>
            {collections.find((c) => c.id === a.collection)?.name}
            <ChevronDownIcon className="size-3" variant="stroke" />
          </MenuTrigger>
          <MenuContent>
            {collections.map((c) => (
              <MenuItem key={c.id} onSelect={() => onChange((x) => ({ ...x, collection: c.id }))}>
                {c.name}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      </div>
      <input
        aria-label="Title"
        className="bg-transparent font-semibold text-2xl tracking-tight outline-none placeholder:text-muted-foreground/60"
        onChange={(e) => onChange((x) => ({ ...x, title: e.target.value }))}
        placeholder="Title"
        ref={a.title ? undefined : focusOnMount}
        value={a.title}
      />
      <ul className="flex flex-col gap-2">
        <AnimatePresence initial={false}>
          {a.blocks.map((b, i) => (
            <motion.li
              animate={{ opacity: 1 }}
              className="group relative -mx-8 flex gap-2 px-8"
              exit={{ opacity: 0 }}
              initial={reduce ? false : { opacity: 0 }}
              // oxlint-disable-next-line react/no-array-index-key
              key={`${i}-${b.type}`}
              layout={reduce ? false : "position"}
              transition={spring.snappy}
            >
              <div className="absolute top-1 left-0 flex flex-col opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                <button aria-label="Move up" className="focus-ring rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-30" disabled={i === 0} onClick={() => moveBlock(i, i - 1)} type="button">
                  <ArrowUpIcon className="size-3" />
                </button>
                <button aria-label="Move down" className="focus-ring rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-30" disabled={i === a.blocks.length - 1} onClick={() => moveBlock(i, i + 1)} type="button">
                  <ArrowDownIcon className="size-3" />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                {b.type === "steps" ? (
                  <ol className="flex flex-col gap-1.5">
                    {b.items.map((it, n) => (
                      // oxlint-disable-next-line react/no-array-index-key
                      <li className="flex items-center gap-3" key={n}>
                        <span className="grid size-5 shrink-0 place-items-center rounded-full bg-muted font-medium text-xs tabular-nums">{n + 1}</span>
                        <input
                          aria-label={`Step ${n + 1}`}
                          className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted-foreground/60"
                          onChange={(e) => setBlock(i, { ...b, items: b.items.map((y, k) => (k === n ? e.target.value : y)) })}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              const list = e.currentTarget.closest("ol");
                              setBlock(i, { ...b, items: [...b.items.slice(0, n + 1), "", ...b.items.slice(n + 1)] });
                              requestAnimationFrame(() => list?.querySelectorAll("input")[n + 1]?.focus());
                            } else if (e.key === "Backspace" && !it && b.items.length > 1) {
                              e.preventDefault();
                              setBlock(i, { ...b, items: b.items.filter((_, k) => k !== n) });
                            }
                          }}
                          placeholder="A step"
                          value={it}
                        />
                      </li>
                    ))}
                  </ol>
                ) : (
                  <textarea
                    aria-label={b.type === "note" ? "Note" : "Text"}
                    className={cn("field-sizing-content w-full resize-none bg-transparent text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground/60", b.type === "note" && "rounded-lg border-primary/60 border-l-2 bg-primary/5 px-3 py-2 text-sm")}
                    onChange={(e) => setBlock(i, { ...b, text: e.target.value })}
                    placeholder={b.type === "note" ? "Something to keep in mind" : "Write something"}
                    rows={1}
                    value={b.text}
                  />
                )}
              </div>
              <button
                aria-label="Remove block"
                className="absolute top-1 right-0 rounded p-0.5 text-muted-foreground opacity-0 transition-opacity hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 disabled:hidden"
                disabled={a.blocks.length === 1}
                onClick={() => onChange((x) => ({ ...x, blocks: x.blocks.filter((_, n) => n !== i) }))}
                type="button"
              >
                <Trash2Icon className="size-3" />
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <div className="flex gap-1">
        {BLOCKS.map((t) => (
          <Button key={t.type} onClick={() => addBlock(a.blocks.length - 1, t.type)} size="xs" variant="ghost">
            <t.Icon className="size-3" /> {t.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

function focusOnMount(el: HTMLInputElement | null) {
  el?.focus({ preventScroll: true });
}

function Insights({ article: a, today, onEdit, onResolve }: { article: HelpArticle; today: string; onEdit: () => void; onResolve: (i: number) => void }) {
  const reduce = useReducedMotion();
  const r = rate(a);
  const max = Math.max(1, ...a.views);
  const total = a.views.reduce((n, v) => n + v, 0);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6 px-6 py-8">
      <div className="grid grid-cols-3 gap-4">
        <div>
          <p className="text-muted-foreground text-xs">Helped</p>
          <p className="font-semibold text-2xl tabular-nums tracking-tight">{r === null ? "—" : `${Math.round(r * 100)}%`}</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            {a.helpful[0]} yes · {a.helpful[1]} no
          </p>
        </div>
        <div className="col-span-2">
          <p className="text-muted-foreground text-xs">Reads this week</p>
          <p className="font-semibold text-2xl tabular-nums tracking-tight">{total}</p>
          <div aria-label={`Reads by day: ${a.views.join(", ")}`} className="mt-2 flex h-14 items-end gap-1.5" role="img">
            {a.views.map((v, i) => {
              const day = addDays(today, i - 6);
              return (
                // oxlint-disable-next-line react/no-array-index-key
                <div className="group relative flex h-full flex-1 flex-col justify-end" key={i}>
                  <motion.div
                    animate={{ scaleY: 1 }}
                    className={cn("origin-bottom rounded-sm", i === 6 ? "bg-primary" : "bg-foreground/15 group-hover:bg-foreground/30")}
                    initial={reduce ? false : { scaleY: 0 }}
                    style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
                    transition={{ delay: i * 0.03, duration: duration.slow, ease: ease.out }}
                  />
                  <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-popover px-1 text-2xs tabular-nums opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                    {v} · {fmt(day, { weekday: "short" })}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {a.searches.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-muted-foreground text-xs">Searched before reading</p>
          <div className="flex flex-wrap gap-1.5">
            {a.searches.map((t) => (
              <span className="rounded-full border px-2 py-0.5 text-xs" key={t}>
                {t}
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground text-xs">From readers</p>
        {(a.comments?.length ?? 0) === 0 ? (
          <p className="text-muted-foreground text-sm">Nothing to look at.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {a.comments?.map((c, i) => (
                <motion.li
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={false}
                  key={c.text}
                  transition={{ duration: duration.base, ease: ease.out }}
                >
                  <div className="flex flex-col gap-2 rounded-lg border bg-card p-3 text-sm">
                    <p>{c.text}</p>
                    <div className="flex items-center gap-2 text-muted-foreground text-xs">
                      {c.by} · {c.when}
                      <button className="focus-ring ml-auto rounded hover:text-foreground" onClick={onEdit} type="button">
                        Edit article
                      </button>
                      <button className="focus-ring rounded font-medium text-foreground hover:text-primary" onClick={() => onResolve(i)} type="button">
                        Resolve
                      </button>
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </div>
  );
}
