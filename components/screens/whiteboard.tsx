"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { MaximizeIcon, MinusIcon, PlusIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type BoardItemKind = "note" | "text" | "rect" | "ellipse";
export type NoteTone = "paper" | "lavender" | "ink" | "sage" | "sand" | "mist";

export interface BoardItem {
  id: string;
  kind: BoardItemKind;
  /** Top left corner, in board units. */
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  /** Fill for notes and shapes. Text has none. */
  tone?: NoteTone;
}

/** An arrow from one item to another. It follows both ends when they move. */
export interface BoardLink {
  id: string;
  from: string;
  to: string;
}

export interface Board {
  id: string;
  name: string;
  items: BoardItem[];
  links: BoardLink[];
  owner?: string;
}

/** Pan offset in screen pixels and zoom factor (1 = 100%). */
export interface BoardViewport {
  x: number;
  y: number;
  k: number;
}

export interface WhiteboardProps {
  boards: Board[];
  /** Board shown first. Defaults to the first board. */
  initialBoardId?: string;
  /** Where the first board opens. Defaults to fitting its items. */
  initialViewport?: BoardViewport;
  className?: string;
}

const NO_ITEMS: BoardItem[] = [];
const MIN_K = 0.2;
const MAX_K = 3;
const MINI_W = 168;
const MINI_H = 104;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Fill classes per tone. Tints sit on the card so connectors never show through. */
export const NOTE_TONES: { id: NoteTone; label: string; fill: string; mini: string }[] = [
  { fill: "", id: "paper", label: "Paper", mini: "fill-card stroke-border-strong" },
  { fill: "bg-primary/12", id: "lavender", label: "Lavender", mini: "fill-primary/40" },
  { fill: "bg-status-green/14", id: "sage", label: "Sage", mini: "fill-status-green/50" },
  { fill: "bg-status-amber/16", id: "sand", label: "Sand", mini: "fill-status-amber/50" },
  { fill: "bg-status-blue/12", id: "mist", label: "Mist", mini: "fill-status-blue/45" },
  { fill: "", id: "ink", label: "Ink", mini: "fill-foreground" },
];
const toneOf = (t?: NoteTone) => NOTE_TONES.find((x) => x.id === t) ?? NOTE_TONES[0];

/** The box around every item, or null for an empty board. */
function boundsOf(items: BoardItem[]) {
  if (items.length === 0) return null;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const i of items) {
    x0 = Math.min(x0, i.x);
    y0 = Math.min(y0, i.y);
    x1 = Math.max(x1, i.x + i.w);
    y1 = Math.max(y1, i.y + i.h);
  }
  return { h: y1 - y0, w: x1 - x0, x: x0, y: y0 };
}

/** Where the line from an item's centre toward a point leaves its outline. */
function edgePoint(i: BoardItem, tx: number, ty: number) {
  const cx = i.x + i.w / 2;
  const cy = i.y + i.h / 2;
  const dx = tx - cx;
  const dy = ty - cy;
  if (!dx && !dy) return { x: cx, y: cy };
  const hw = i.w / 2 + 6;
  const hh = i.h / 2 + 6;
  const t = i.kind === "ellipse" ? 1 / Math.sqrt((dx / hw) ** 2 + (dy / hh) ** 2) : Math.min(dx ? hw / Math.abs(dx) : Infinity, dy ? hh / Math.abs(dy) : Infinity);
  return { x: cx + dx * t, y: cy + dy * t };
}

/** Straight connector between two items, clipped to their outlines, plus its arrowhead. */
function linkGeometry(a: BoardItem, b: BoardItem) {
  const p = edgePoint(a, b.x + b.w / 2, b.y + b.h / 2);
  const q = edgePoint(b, a.x + a.w / 2, a.y + a.h / 2);
  const ang = Math.atan2(q.y - p.y, q.x - p.x);
  const s = 9;
  const head = [
    [q.x, q.y],
    [q.x - s * Math.cos(ang - 0.42), q.y - s * Math.sin(ang - 0.42)],
    [q.x - s * Math.cos(ang + 0.42), q.y - s * Math.sin(ang + 0.42)],
  ];
  return { d: `M${p.x} ${p.y}L${q.x} ${q.y}`, head: `M${head.map((h) => h.join(" ")).join("L")}Z` };
}

/**
 * A team whiteboard: an endless canvas of notes, text, shapes and arrows
 * that follow what they join. Scroll or hold Space and drag to pan,
 * Ctrl or ⌘ and scroll to zoom.
 */
export function Whiteboard({ boards: boardsProp, initialBoardId, initialViewport, className }: WhiteboardProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const port = React.useRef<HTMLDivElement>(null);
  const [boards] = React.useState(boardsProp);
  const [boardId] = React.useState(() => initialBoardId ?? boardsProp[0]?.id ?? "");
  const board = boards.find((b) => b.id === boardId) ?? boards[0];
  const items = board?.items ?? NO_ITEMS;

  const [view, setView] = React.useState<BoardViewport>(initialViewport ?? { k: 1, x: 0, y: 0 });
  const [glide, setGlide] = React.useState(false);
  const [size, setSize] = React.useState({ h: 0, w: 0 });
  const [space, setSpace] = React.useState(false);
  const [panning, setPanning] = React.useState(false);
  const pan = React.useRef<{ id: number; x: number; y: number } | null>(null);
  const placed = React.useRef(!!initialViewport);

  const animateView = (next: BoardViewport | ((v: BoardViewport) => BoardViewport)) => {
    setGlide(!reduce);
    setView(next);
  };

  const fitTo = (list: BoardItem[], animate: boolean) => {
    const el = port.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const b = boundsOf(list);
    if (!b) {
      const next = { k: 1, x: width / 2, y: height / 2 };
      if (animate) animateView(next);
      else setView(next);
      return;
    }
    const k = clamp(Math.min((width - 120) / b.w, (height - 120) / b.h), MIN_K, 1.25);
    const next = { k, x: (width - b.w * k) / 2 - b.x * k, y: (height - b.h * k) / 2 - b.y * k };
    if (animate) animateView(next);
    else setView(next);
  };
  const fitLatest = React.useRef(fitTo);
  React.useEffect(() => {
    fitLatest.current = fitTo;
  });

  React.useEffect(() => {
    const el = port.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ h: r.height, w: r.width });
      if (!placed.current && r.width > 0) {
        placed.current = true;
        fitLatest.current(boardsProp.find((b) => b.id === boardId)?.items ?? [], false);
      }
    });
    ro.observe(el);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setGlide(false);
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const px = e.clientX - r.left;
        const py = e.clientY - r.top;
        const f = Math.exp(-e.deltaY * 0.01);
        setView((v) => {
          const k = clamp(v.k * f, MIN_K, MAX_K);
          const s = k / v.k;
          return { k, x: px - (px - v.x) * s, y: py - (py - v.y) * s };
        });
      } else {
        setView((v) => ({ ...v, x: v.x - e.deltaX, y: v.y - e.deltaY }));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      ro.disconnect();
      el.removeEventListener("wheel", onWheel);
    };
  }, [boardId, boardsProp]);

  const zoomTo = (k: number) => {
    animateView((v) => {
      const nk = clamp(k, MIN_K, MAX_K);
      const s = nk / v.k;
      return { k: nk, x: size.w / 2 - (size.w / 2 - v.x) * s, y: size.h / 2 - (size.h / 2 - v.y) * s };
    });
  };

  // ---- Pointer ----
  const onPortDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 || (e.button === 0 && (space || !(e.target as HTMLElement).closest("[data-item]")))) {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      pan.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
      setPanning(true);
      setGlide(false);
    }
  };
  const onPortMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    pan.current = { ...p, x: e.clientX, y: e.clientY };
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onPortUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pan.current?.id !== e.pointerId) return;
    pan.current = null;
    setPanning(false);
  };

  // ---- Keys ----
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement;
    if (t.closest("input, textarea, [contenteditable='true']")) return;
    const mod = e.metaKey || e.ctrlKey;
    if (e.key === " ") {
      e.preventDefault();
      setSpace(true);
      return;
    }
    if (e.key === "=" || e.key === "+") {
      e.preventDefault();
      zoomTo(view.k * 1.25);
    } else if (e.key === "-") {
      e.preventDefault();
      zoomTo(view.k / 1.25);
    } else if (e.key === "!" || (e.shiftKey && e.code === "Digit1")) {
      e.preventDefault();
      fitTo(items, true);
    } else if (mod && e.key === "0") {
      e.preventDefault();
      zoomTo(1);
    }
  };
  const onKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === " ") setSpace(false);
  };

  // ---- Minimap ----
  const mini = React.useMemo(() => {
    const b = boundsOf(items);
    const vw = { h: size.h / view.k, w: size.w / view.k, x: -view.x / view.k, y: -view.y / view.k };
    const x0 = Math.min(b?.x ?? vw.x, vw.x);
    const y0 = Math.min(b?.y ?? vw.y, vw.y);
    const x1 = Math.max(b ? b.x + b.w : vw.x + vw.w, vw.x + vw.w);
    const y1 = Math.max(b ? b.y + b.h : vw.y + vw.h, vw.y + vw.h);
    const s = Math.min((MINI_W - 12) / (x1 - x0 || 1), (MINI_H - 12) / (y1 - y0 || 1));
    const ox = (MINI_W - (x1 - x0) * s) / 2 - x0 * s;
    const oy = (MINI_H - (y1 - y0) * s) / 2 - y0 * s;
    return { ox, oy, s, vw };
  }, [items, size, view]);
  const miniDrag = React.useRef(false);
  const miniPan = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const wx = (e.clientX - r.left - mini.ox) / mini.s;
    const wy = (e.clientY - r.top - mini.oy) / mini.s;
    setGlide(false);
    setView((v) => ({ ...v, x: size.w / 2 - wx * v.k, y: size.h / 2 - wy * v.k }));
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex h-full min-h-[32rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} onKeyUp={onKeyUp} ref={root} tabIndex={-1}>
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
        <h2 className="truncate font-medium text-sm" title={board?.name}>
          {board?.name}
        </h2>
      </header>

      {/* Canvas */}
      <div className="relative min-h-0 flex-1">
        <div
          aria-label={board?.name}
          className={cn("absolute inset-0 touch-none select-none overflow-hidden bg-dots bg-sunken", panning ? "cursor-grabbing" : space && "cursor-grab")}
          onPointerCancel={onPortUp}
          onPointerDown={onPortDown}
          onPointerMove={onPortMove}
          onPointerUp={onPortUp}
          ref={port}
          role="application"
          style={{ backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `${20 * view.k}px ${20 * view.k}px` }}
        >
          <ContentSwap className="absolute inset-0" id={boardId}>
            <div
              className={cn("absolute top-0 left-0 origin-top-left", glide && "transition-transform duration-(--duration-base) ease-out")}
              onTransitionEnd={() => setGlide(false)}
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
            >
              <svg aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" height="1" width="1">
                {board?.links.map((l) => {
                  const a = items.find((i) => i.id === l.from);
                  const b = items.find((i) => i.id === l.to);
                  if (!a || !b) return null;
                  const g = linkGeometry(a, b);
                  return (
                    <g className="text-foreground/45" key={l.id}>
                      <path d={g.d} fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={1.5} />
                      <path d={g.head} fill="currentColor" />
                    </g>
                  );
                })}
              </svg>
              {items.map((i) => (
                <ItemView fresh={false} item={i} key={i.id} reduce={!!reduce} />
              ))}
            </div>
          </ContentSwap>
        </div>

        {/* Minimap */}
        <div className="absolute right-3 bottom-3 z-20 overflow-hidden rounded-xl border bg-popover/95 shadow-md backdrop-blur max-sm:hidden">
          <svg
            aria-label="Minimap"
            className="block cursor-pointer touch-none"
            height={MINI_H}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              miniDrag.current = true;
              miniPan(e);
            }}
            onPointerMove={(e) => miniDrag.current && miniPan(e)}
            onPointerUp={() => {
              miniDrag.current = false;
            }}
            role="img"
            width={MINI_W}
          >
            {items.map((i) => (
              <rect
                className={i.kind === "text" ? "fill-muted-foreground/50" : i.kind === "note" ? toneOf(i.tone).mini : "fill-none stroke-muted-foreground/60"}
                height={Math.max(2, i.kind === "text" ? 3 : i.h * mini.s)}
                key={i.id}
                rx={i.kind === "ellipse" ? (i.h * mini.s) / 2 : 1.5}
                width={Math.max(2, i.w * mini.s)}
                x={mini.ox + i.x * mini.s}
                y={mini.oy + i.y * mini.s}
              />
            ))}
            <rect
              className="fill-primary/8 stroke-primary"
              height={mini.vw.h * mini.s}
              rx={3}
              strokeWidth={1.25}
              width={mini.vw.w * mini.s}
              x={mini.ox + mini.vw.x * mini.s}
              y={mini.oy + mini.vw.y * mini.s}
            />
          </svg>
        </div>

        {/* Zoom */}
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-md">
          <Button aria-keyshortcuts="-" aria-label="Zoom out" disabled={view.k <= MIN_K} onClick={() => zoomTo(view.k / 1.25)} size="icon-sm" variant="ghost">
            <MinusIcon className="size-3.5" variant="stroke" />
          </Button>
          <button
            aria-label="Zoom to 100%"
            className="focus-ring h-6.5 w-12 rounded-md text-center text-muted-foreground text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
            onClick={() => zoomTo(1)}
            type="button"
          >
            {Math.round(view.k * 100)}%
          </button>
          <Button aria-keyshortcuts="+" aria-label="Zoom in" disabled={view.k >= MAX_K} onClick={() => zoomTo(view.k * 1.25)} size="icon-sm" variant="ghost">
            <PlusIcon className="size-3.5" variant="stroke" />
          </Button>
          <Button aria-keyshortcuts="Shift+1" aria-label="Fit board" onClick={() => fitTo(items, true)} size="icon-sm" variant="ghost">
            <MaximizeIcon className="size-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

/** One item. Only items made in this session grow in; a board opens still. */
function ItemView({ item: i, reduce, fresh }: { item: BoardItem; reduce: boolean; fresh: boolean }) {
  const tone = toneOf(i.tone);
  const ink = i.tone === "ink";
  return (
    <motion.div
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        "absolute top-0 left-0",
        i.kind === "note" && cn("rounded-md border shadow-sm", ink ? "border-foreground bg-foreground text-background" : "border-foreground/8 bg-card text-card-foreground"),
        (i.kind === "rect" || i.kind === "ellipse") && cn("border-[1.5px] border-foreground/35 bg-card/60", i.kind === "ellipse" ? "rounded-[50%]" : "rounded-lg"),
        i.kind === "text" && "text-foreground",
      )}
      data-item={i.id}
      initial={reduce || !fresh ? false : { opacity: 0, scale: 0.96 }}
      style={{ height: i.h, width: i.w, x: i.x, y: i.y }}
      transition={{ duration: duration.fast, ease: ease.out }}
    >
      {tone.fill && i.kind !== "text" && <span aria-hidden className={cn("pointer-events-none absolute inset-0 rounded-[inherit]", tone.fill)} />}
      <ItemText item={i} />
    </motion.div>
  );
}

function ItemText({ item: i }: { item: BoardItem }) {
  if (i.kind === "text") return <p className="relative truncate font-semibold text-xl tracking-tight">{i.text}</p>;
  if (i.kind === "note") return <p className="relative line-clamp-6 p-3 text-sm leading-snug">{i.text}</p>;
  return (
    <p className={cn("relative grid size-full place-items-center p-3 text-center font-medium text-sm", i.kind === "rect" && "place-items-start text-left text-muted-foreground")}>
      <span className="line-clamp-3">{i.text}</span>
    </p>
  );
}
