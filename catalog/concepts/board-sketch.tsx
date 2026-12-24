"use client";

import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import Link from "next/link";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ArrowUpRightIcon, MinusIcon, PlusIcon, SearchIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { sectionMeta } from "../sections";
import { SECTIONS, type Section } from "../types";
import { type Item, LivePreview, SketchSwitch } from "./shared";

const TILE_W = 156;
const TILE_H = 68;
const GAP = 12;
const ROOM = 150;
const PANEL = 440;

/** Where each district sits around the centre: foundations in the middle. */
const PLACE: Record<Section, [number, number]> = {
  foundations: [0, 0],
  components: [-1, 0],
  charts: [0, -1],
  blocks: [1, 0],
  screens: [0, 1],
};

interface Tile {
  item: Item;
  x: number;
  y: number;
}
interface District {
  section: Section;
  x: number;
  y: number;
  w: number;
  h: number;
  tiles: Tile[];
}

function layout(items: Item[]): { districts: District[]; bounds: { x: number; y: number; w: number; h: number } } {
  const sized = SECTIONS.map((section) => {
    const list = items.filter((i) => i.section === section);
    const cols = Math.max(2, Math.ceil(Math.sqrt(list.length * 1.8)));
    const rows = Math.ceil(list.length / cols);
    return { cols, list, section, w: cols * (TILE_W + GAP) - GAP, h: rows * (TILE_H + GAP) - GAP };
  });
  const centre = sized.find((d) => d.section === "foundations") ?? sized[0];
  const districts = sized.map(({ section, list, cols, w, h }) => {
    const [px, py] = PLACE[section];
    const x = px === 0 ? -w / 2 : px < 0 ? -centre.w / 2 - ROOM - w : centre.w / 2 + ROOM;
    const y = py === 0 ? -h / 2 : py < 0 ? -centre.h / 2 - ROOM - h : centre.h / 2 + ROOM;
    const tiles = list.map((item, i) => ({ item, x: x + (i % cols) * (TILE_W + GAP), y: y + Math.floor(i / cols) * (TILE_H + GAP) }));
    return { h, section, tiles, w, x, y };
  });
  const minX = Math.min(...districts.map((d) => d.x));
  const minY = Math.min(...districts.map((d) => d.y)) - 120;
  const maxX = Math.max(...districts.map((d) => d.x + d.w));
  const maxY = Math.max(...districts.map((d) => d.y + d.h));
  return { bounds: { h: maxY - minY, w: maxX - minX, x: minX, y: minY }, districts };
}

/**
 * SKETCH, direction 3: the Still Board. The whole library on one canvas,
 * laid out like a map: foundations in the middle, each section a district
 * around it. Drag to pan, scroll or pinch to zoom, type to fly. The piece in
 * focus comes forward and the rest steps back.
 */
export function BoardSketch({ items }: { items: Item[] }) {
  const { districts, bounds } = React.useMemo(() => layout(items), [items]);
  const tiles = districts.flatMap((d) => d.tiles);
  const view = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const s = useMotionValue(0.5);
  const transform = useTransform(() => `translate(${x.get()}px, ${y.get()}px) scale(${s.get()})`);
  const labelOpacity = useTransform(s, [0.35, 0.9], [1, 0]);
  const [focus, setFocus] = React.useState<Item | null>(null);
  const [query, setQuery] = React.useState("");
  const [searching, setSearching] = React.useState(false);
  const [list, setList] = React.useState(false);
  const reduce = useReducedMotion();
  const search = React.useRef<HTMLInputElement>(null);
  const drag = React.useRef<{ px: number; py: number; x: number; y: number; moved: boolean } | null>(null);

  const fly = React.useCallback(
    (to: { x: number; y: number; s: number }, instant = false) => {
      const t = reduce || instant ? { duration: 0 } : spring.smooth;
      animate(x, to.x, t);
      animate(y, to.y, t);
      animate(s, to.s, t);
    },
    [reduce, s, x, y],
  );

  const fit = React.useCallback((instant = false) => {
    const el = view.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const scale = Math.min(width / bounds.w, (height - 80) / bounds.h) * 0.92;
    fly({ s: scale, x: width / 2 - (bounds.x + bounds.w / 2) * scale, y: height / 2 + 20 - (bounds.y + bounds.h / 2) * scale }, instant);
  }, [bounds, fly]);

  const flyTo = React.useCallback(
    (item: Item) => {
      const el = view.current;
      const tile = tiles.find((t) => t.item.slug === item.slug && t.item.section === item.section);
      if (!el || !tile) return;
      const { width, height } = el.getBoundingClientRect();
      const room = width > 900 ? width - PANEL : width;
      const scale = 1.5;
      setFocus(item);
      fly({ s: scale, x: room / 2 - (tile.x + TILE_W / 2) * scale, y: height / 2 - (tile.y + TILE_H / 2) * scale });
    },
    [fly, tiles],
  );

  /** Zoom around the middle of the view. */
  const zoomBy = React.useCallback(
    (k: number) => {
      const el = view.current;
      if (!el) return;
      const { width, height } = el.getBoundingClientRect();
      const next = Math.min(2.5, Math.max(0.15, s.get() * k));
      fly({ s: next, x: width / 2 - ((width / 2 - x.get()) / s.get()) * next, y: height / 2 - ((height / 2 - y.get()) / s.get()) * next });
    },
    [fly, s, x, y],
  );

  React.useEffect(() => {
    fit(true);
  }, [fit]);

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea");
      if (typing) return;
      if (event.key === "/") {
        event.preventDefault();
        setSearching(true);
      } else if (event.key === "Escape") {
        setFocus(null);
        fit();
      } else if (event.key === "0") fit();
      else if (event.key === "+" || event.key === "=") zoomBy(1.25);
      else if (event.key === "-") zoomBy(0.8);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [fit, zoomBy]);

  React.useEffect(() => {
    if (searching) search.current?.focus();
  }, [searching]);

  // Scroll pans, pinch (or ctrl + scroll) zooms around the pointer.
  React.useEffect(() => {
    const el = view.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) {
        const box = el.getBoundingClientRect();
        const px = event.clientX - box.left;
        const py = event.clientY - box.top;
        const next = Math.min(2.5, Math.max(0.15, s.get() * Math.exp(-event.deltaY * 0.01)));
        x.set(px - ((px - x.get()) / s.get()) * next);
        y.set(py - ((py - y.get()) / s.get()) * next);
        s.set(next);
      } else {
        x.set(x.get() - event.deltaX);
        y.set(y.get() - event.deltaY);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [s, x, y]);

  const hits = query.trim()
    ? items.filter((i) => `${i.name} ${i.category} ${i.aka?.join(" ") ?? ""}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 8)
    : [];

  return (
    <div className="relative h-svh overflow-hidden bg-background">
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- dragging the canvas is a pointer extra; the list view and keys cover the rest */}
      <div
        className="absolute inset-0 cursor-grab touch-none bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:22px_22px] active:cursor-grabbing"
        onPointerDown={(event) => {
          if ((event.target as HTMLElement).closest("button")) return;
          drag.current = { moved: false, px: event.clientX, py: event.clientY, x: x.get(), y: y.get() };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const d = drag.current;
          if (!d) return;
          const dx = event.clientX - d.px;
          const dy = event.clientY - d.py;
          if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true;
          x.set(d.x + dx);
          y.set(d.y + dy);
        }}
        onPointerUp={() => {
          if (drag.current && !drag.current.moved && focus) setFocus(null);
          drag.current = null;
        }}
        ref={view}
      >
        <motion.div className="absolute top-0 left-0 origin-top-left" style={{ transform }}>
          {districts.map((d) => (
            <div key={d.section}>
              <div aria-hidden className="absolute rounded-3xl border border-dashed bg-muted/40" style={{ height: d.h + 64, left: d.x - 32, top: d.y - 32, width: d.w + 64 }} />
              <motion.p
                className="absolute whitespace-nowrap font-semibold tracking-tight"
                style={{ fontSize: 56, left: d.x, opacity: labelOpacity, top: d.y - 118 }}
              >
                {sectionMeta[d.section].title}
              </motion.p>
              <p className="absolute whitespace-nowrap font-mono text-muted-foreground text-xs" style={{ left: d.x, top: d.y - 22 }}>
                {sectionMeta[d.section].title.toLowerCase()} · {d.tiles.length}
              </p>
              {d.tiles.map(({ item, x: tx, y: ty }) => {
                const chosen = focus?.slug === item.slug && focus.section === item.section;
                return (
                  <button
                    className={cn(
                      "focus-ring absolute flex flex-col justify-between rounded-lg border bg-card p-2.5 text-left shadow-xs transition-[opacity,border-color,box-shadow] duration-(--duration-slow)",
                      focus && !chosen && "opacity-30",
                      chosen && "border-primary shadow-md ring-4 ring-primary/15",
                      !focus && "hover:border-border-strong",
                    )}
                    key={`${item.section}-${item.slug}`}
                    onClick={() => flyTo(item)}
                    style={{ height: TILE_H, left: tx, top: ty, width: TILE_W }}
                    type="button"
                  >
                    <span className="truncate font-medium text-sm">{item.name}</span>
                    <span className="flex items-center justify-between gap-2 text-2xs text-muted-foreground">
                      <span className="truncate">{item.category}</span>
                      <span className="font-mono tabular-nums">{item.number}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </motion.div>
      </div>

      <header className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4">
        <span className="pointer-events-auto rounded-full border bg-popover/90 px-3 py-1.5 font-mono text-xs shadow-sm backdrop-blur-md">
          code-still · board
        </span>
        <div className="pointer-events-auto relative w-full max-w-sm">
          <label className="flex h-9 items-center gap-2 rounded-full border bg-popover/90 px-3 shadow-sm backdrop-blur-md">
            <SearchIcon className="size-3.5 text-muted-foreground" variant="stroke" />
            <input
              aria-label="Fly to a piece"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              onBlur={() => setTimeout(() => setSearching(false), 150)}
              onChange={(event) => setQuery(event.target.value)}
              onFocus={() => setSearching(true)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && hits[0]) {
                  flyTo(hits[0]);
                  setQuery("");
                  event.currentTarget.blur();
                }
                if (event.key === "Escape") event.currentTarget.blur();
              }}
              placeholder="Fly to…"
              ref={search}
              value={query}
            />
            <Kbd>/</Kbd>
          </label>
          {searching && hits.length > 0 && (
            <ul className="absolute inset-x-0 top-11 overflow-hidden rounded-xl border bg-popover p-1 shadow-lg">
              {hits.map((h) => (
                <li key={`${h.section}-${h.slug}`}>
                  <button
                    className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      flyTo(h);
                      setQuery("");
                    }}
                    onMouseDown={(event) => event.preventDefault()}
                    type="button"
                  >
                    {h.name}
                    <span className="text-muted-foreground text-xs">{h.section}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <SketchSwitch className="pointer-events-auto max-lg:hidden" />
      </header>

      <div className="absolute bottom-4 left-4 flex items-center gap-1 rounded-full border bg-popover/90 p-1 shadow-sm backdrop-blur-md">
        <Button aria-label="Zoom out" onClick={() => zoomBy(0.8)} size="icon-sm" variant="ghost">
          <MinusIcon variant="stroke" />
        </Button>
        <Button onClick={() => fit()} size="sm" variant="ghost">
          Whole board <Kbd>0</Kbd>
        </Button>
        <Button aria-label="Zoom in" onClick={() => zoomBy(1.25)} size="icon-sm" variant="ghost">
          <PlusIcon variant="stroke" />
        </Button>
        <Button aria-pressed={list} onClick={() => setList((v) => !v)} size="sm" variant="ghost">
          List view
        </Button>
      </div>

      <AnimatePresence>
        {focus && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label={focus.name}
            className="absolute top-16 right-4 bottom-4 flex w-[26rem] max-w-[calc(100vw-2rem)] flex-col gap-4 overflow-y-auto rounded-2xl border bg-popover p-5 shadow-xl"
            exit={{ opacity: 0, x: 24 }}
            initial={reduce ? false : { opacity: 0, x: 24 }}
            key="panel"
            transition={spring.snappy}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-1">
                <p className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">
                  {focus.section} · {focus.category} · #{focus.number}
                </p>
                <h1 className="font-semibold text-2xl tracking-tight">{focus.name}</h1>
              </div>
              <Button aria-label="Back to the board" onClick={() => setFocus(null)} size="icon-sm" variant="ghost">
                <XIcon variant="stroke" />
              </Button>
            </div>
            <p className="text-muted-foreground text-sm">{focus.description}</p>
            <LivePreview className="h-80 shrink-0 stage" key={focus.slug} slug={focus.slug} title={`${focus.name}, live`} />
            <Button className="self-start" render={<Link href={`/${focus.section}/${focus.slug}`} />} size="sm" variant="outline">
              Open the full page <ArrowUpRightIcon className="size-3.5" />
            </Button>
          </motion.aside>
        )}
      </AnimatePresence>

      {list && (
        <div className="absolute inset-0 z-30 overflow-y-auto bg-background p-6 pt-20">
          <Button className="mb-6" onClick={() => setList(false)} size="sm" variant="outline">
            Back to the board
          </Button>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
            {SECTIONS.map((section) => (
              <section key={section}>
                <h2 className="mb-2 font-medium text-sm">{sectionMeta[section].title}</h2>
                <ul className="flex flex-col gap-0.5 text-sm">
                  {items
                    .filter((i) => i.section === section)
                    .map((i) => (
                      <li key={i.slug}>
                        <button
                          className="focus-ring rounded-sm text-muted-foreground hover:text-foreground"
                          onClick={() => {
                            setList(false);
                            flyTo(i);
                          }}
                          type="button"
                        >
                          {i.name}
                        </button>
                      </li>
                    ))}
                </ul>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
