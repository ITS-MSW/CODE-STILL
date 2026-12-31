"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { ContentSwap } from "@/components/base/content-swap";
import { ArrowUpRightIcon, ChevronsUpDownIcon, CircleDashedIcon, CopyIcon, PencilIcon, Heading2Icon, MaximizeIcon, MinusIcon, PlusIcon, RedoIcon, SquareIcon, SquarePenIcon, Trash2Icon, UndoIcon, WorkflowIcon, XIcon } from "@/components/base/icons";
import { Toggle, ToggleGroup } from "@/components/base/toggle";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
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
  /** The board after a change, once edits settle (not on every pointer move). */
  onBoardChange?: (board: Board) => void;
  /** A new board, or a deleted one brought back with Undo. */
  onBoardCreate?: (board: Board) => void;
  onBoardRename?: (id: string, name: string) => void;
  onBoardDelete?: (id: string) => void;
  /** The board now open, to reopen it next time. */
  onBoardOpen?: (id: string) => void;
  /** Each new value starts one new board, as New board does, so a host can start one from outside (⌘K). The value it mounts with does nothing. */
  newBoardRequest?: number;
  /** For a board inside a scrolling page: a plain wheel scrolls the page, and ⌘ or Ctrl with the wheel still zooms. */
  pageScroll?: boolean;
  className?: string;
}

const NO_ITEMS: BoardItem[] = [];
const NO_LINKS: BoardLink[] = [];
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

export type WhiteboardTool = "select" | "note" | "text" | "rect" | "ellipse" | "link";

const TOOLS: { id: WhiteboardTool; label: string; key: string; icon: React.ReactNode }[] = [
  { icon: <ArrowUpRightIcon className="size-4 -scale-x-100" variant="stroke" />, id: "select", key: "V", label: "Select" },
  { icon: <SquarePenIcon className="size-4" />, id: "note", key: "N", label: "Note" },
  { icon: <Heading2Icon className="size-4" />, id: "text", key: "T", label: "Text" },
  { icon: <SquareIcon className="size-4" />, id: "rect", key: "R", label: "Rectangle" },
  { icon: <CircleDashedIcon className="size-4" />, id: "ellipse", key: "O", label: "Ellipse" },
  { icon: <WorkflowIcon className="size-4" />, id: "link", key: "C", label: "Connector" },
];

/** Size each new item starts at. */
const NEW_SIZE: Record<BoardItemKind, { w: number; h: number }> = {
  ellipse: { h: 140, w: 200 },
  note: { h: 132, w: 168 },
  rect: { h: 160, w: 240 },
  text: { h: 40, w: 240 },
};
const MIN_SIZE: Record<BoardItemKind, { w: number; h: number }> = {
  ellipse: { h: 48, w: 64 },
  note: { h: 72, w: 96 },
  rect: { h: 40, w: 64 },
  text: { h: 32, w: 64 },
};

type Corner = "nw" | "ne" | "sw" | "se";
const CORNERS: Corner[] = ["nw", "ne", "sw", "se"];

let seq = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}${(seq++).toString(36)}`;

/** What undo goes back to: a board's items and arrows. */
type Snap = { items: BoardItem[]; links: BoardLink[] };
type History = { past: Snap[]; future: Snap[] };
const NO_HISTORY: History = { future: [], past: [] };

/** A drag in progress: moving items, resizing one, drawing a box, an arrow or panning. */
type Drag =
  | { kind: "move"; pointer: number; id: string; shift: boolean; sx: number; sy: number; start: Map<string, { x: number; y: number }>; moved: boolean; before: Snap }
  | { kind: "resize"; pointer: number; sx: number; sy: number; corner: Corner; start: BoardItem; before: Snap; moved: boolean }
  | { kind: "marquee"; pointer: number; x: number; y: number; base: Set<string> }
  | { kind: "pan"; pointer: number; x: number; y: number }
  | { kind: "link"; pointer: number; from: string }
  | { kind: "pinch"; pointer: number; dist: number };

/** Narrower than this, the board is for looking, panning and adding notes. */
const PHONE_W = 640;

/** The dot grid moves and scales with the board, doubling or halving so it stays a texture. */
function dotGap(k: number) {
  let g = 16 * k;
  while (g < 12) g *= 2;
  while (g > 32) g /= 2;
  return g;
}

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

/** How far to shift a moving group so one of its edges or its centre lines up with another item's. */
function snapGroup(items: BoardItem[], start: Map<string, { x: number; y: number }>, dx: number, dy: number, tol: number) {
  const moved = items.filter((i) => start.has(i.id)).map((i) => ({ ...i, x: (start.get(i.id)?.x ?? i.x) + dx, y: (start.get(i.id)?.y ?? i.y) + dy }));
  const b = boundsOf(moved);
  if (!b) return null;
  const others = items.filter((i) => !start.has(i.id));
  let bestX = tol;
  let bestY = tol;
  const out: { dx: number; dy: number; x?: number; y?: number } = { dx: 0, dy: 0 };
  for (const o of others) {
    for (const ox of [o.x, o.x + o.w / 2, o.x + o.w]) {
      for (const mx of [b.x, b.x + b.w / 2, b.x + b.w]) {
        if (Math.abs(ox - mx) < bestX) {
          bestX = Math.abs(ox - mx);
          out.dx = ox - mx;
          out.x = ox;
        }
      }
    }
    for (const oy of [o.y, o.y + o.h / 2, o.y + o.h]) {
      for (const my of [b.y, b.y + b.h / 2, b.y + b.h]) {
        if (Math.abs(oy - my) < bestY) {
          bestY = Math.abs(oy - my);
          out.dy = oy - my;
          out.y = oy;
        }
      }
    }
  }
  return out;
}

/**
 * A team whiteboard: an endless canvas of notes, text, shapes and arrows
 * that follow what they join. Scroll or hold Space and drag to pan,
 * Ctrl or ⌘ and scroll to zoom.
 */
export function Whiteboard({
  boards: boardsProp,
  initialBoardId,
  initialViewport,
  onBoardChange,
  onBoardCreate,
  onBoardRename,
  onBoardDelete,
  onBoardOpen,
  newBoardRequest,
  pageScroll = false,
  className,
}: WhiteboardProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const port = React.useRef<HTMLDivElement>(null);
  const [boards, setBoardsRaw] = React.useState(boardsProp);
  const dirty = React.useRef(false);
  /** Changes to a board's content. Renames go through onBoardRename instead. */
  const setBoards = (fn: (all: Board[]) => Board[]) => {
    dirty.current = true;
    setBoardsRaw(fn);
  };
  const [boardId, setBoardId] = React.useState(() => initialBoardId ?? boardsProp[0]?.id ?? "");
  const board = boards.find((b) => b.id === boardId) ?? boards[0];
  const items = board?.items ?? NO_ITEMS;

  const [view, setView] = React.useState<BoardViewport>(initialViewport ?? { k: 1, x: 0, y: 0 });
  const [glide, setGlide] = React.useState(false);
  const [size, setSize] = React.useState({ h: 0, w: 0 });
  const [space, setSpace] = React.useState(false);
  const [panning, setPanning] = React.useState(false);
  const drag = React.useRef<Drag | null>(null);
  const touches = React.useRef(new Map<number, { x: number; y: number }>());
  const placed = React.useRef(!!initialViewport);
  /** Items of the board that opens first, fitted once the canvas has a size. */
  const first = React.useRef(items);
  const [tool, setTool] = React.useState<WhiteboardTool>("select");
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const [editing, setEditing] = React.useState<string | null>(null);
  const [fresh, setFresh] = React.useState<Set<string>>(() => new Set());
  const [moving, setMoving] = React.useState(false);
  /** Alignment lines shown while moving, in board units. */
  const [guides, setGuides] = React.useState<{ x?: number; y?: number }>({});

  const setItems = (fn: (all: BoardItem[]) => BoardItem[]) => setBoards((all) => all.map((b) => (b.id === boardId ? { ...b, items: fn(b.items) } : b)));
  const links = board?.links ?? NO_LINKS;
  const setLinks = (fn: (all: BoardLink[]) => BoardLink[]) => setBoards((all) => all.map((b) => (b.id === boardId ? { ...b, links: fn(b.links) } : b)));
  /** The connector being drawn: from an item to the pointer, and the item it would land on. */
  const [draft, setDraft] = React.useState<{ from: string; x: number; y: number; over: string | null } | null>(null);
  // ---- History ----
  const [hist, setHist] = React.useState<Record<string, History>>({});
  const stack = hist[boardId] ?? NO_HISTORY;
  const snapNow = (): Snap => ({ items, links });
  const record = (before: Snap = snapNow()) => setHist((all) => ({ ...all, [boardId]: { future: [], past: [...(all[boardId]?.past ?? []).slice(-79), before] } }));
  const restore = (snap: Snap) => setBoards((all) => all.map((b) => (b.id === boardId ? { ...b, items: snap.items, links: snap.links } : b)));
  const undo = () => {
    const prev = stack.past.at(-1);
    if (!prev) return;
    setHist((all) => ({ ...all, [boardId]: { future: [snapNow(), ...stack.future], past: stack.past.slice(0, -1) } }));
    restore(prev);
    setSelected((cur) => new Set([...cur].filter((id) => prev.items.some((i) => i.id === id) || prev.links.some((l) => l.id === id))));
  };
  const redo = () => {
    const next = stack.future[0];
    if (!next) return;
    setHist((all) => ({ ...all, [boardId]: { future: stack.future.slice(1), past: [...stack.past, snapNow()] } }));
    restore(next);
  };
  const undoLatest = React.useRef(undo);
  React.useEffect(() => {
    undoLatest.current = undo;
  });
  const [toast, setToast] = React.useState<{ id: number; text: string; undo: () => void } | null>(null);
  React.useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(t);
  }, [toast]);
  const editStart = React.useRef<Snap | null>(null);
  const startEdit = (id: string) => {
    editStart.current = snapNow();
    setEditing(id);
  };
  const nudgedAt = React.useRef(0);
  /** Box being drawn to pick items, in board units. */
  const [marquee, setMarquee] = React.useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  const patchItem = (id: string, patch: Partial<BoardItem>) => setItems((all) => all.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  const phone = size.w > 0 && size.w < PHONE_W;
  const one = selected.size === 1 ? items.find((i) => selected.has(i.id)) : undefined;
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));

  /** Board point under a screen point. */
  const toBoard = (clientX: number, clientY: number) => {
    const r = port.current?.getBoundingClientRect();
    return { x: (clientX - (r?.left ?? 0) - view.x) / view.k, y: (clientY - (r?.top ?? 0) - view.y) / view.k };
  };

  /** Board point at the middle of the view. */
  const centre = () => ({ x: (size.w / 2 - view.x) / view.k, y: (size.h / 2 - view.y) / view.k });

  /** Pans just enough to bring an item into view. */
  const reveal = (i: BoardItem) => {
    const m = 72;
    const sx = i.x * view.k + view.x;
    const sy = i.y * view.k + view.y;
    const dx = sx < m ? m - sx : sx + i.w * view.k > size.w - m ? size.w - m - (sx + i.w * view.k) : 0;
    const dy = sy < m ? m - sy : sy + i.h * view.k > size.h - m ? size.h - m - (sy + i.h * view.k) : 0;
    if (dx || dy) animateView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };

  const create = (kind: BoardItemKind, at: { x: number; y: number }) => {
    const { w, h } = NEW_SIZE[kind];
    const item: BoardItem = { h, id: newId(kind), kind, text: "", tone: kind === "note" ? "paper" : undefined, w, x: Math.round(at.x - w / 2), y: Math.round(at.y - h / 2) };
    setFresh((f) => new Set(f).add(item.id));
    record();
    editStart.current = null;
    setItems((all) => [...all, item]);
    setSelected(new Set([item.id]));
    setEditing(item.id);
    setTool("select");
    return item;
  };

  const removeSelected = () => {
    if (selected.size === 0) return;
    record();
    const n = items.filter((i) => selected.has(i.id)).length || links.filter((l) => selected.has(l.id)).length;
    const what = items.some((i) => selected.has(i.id)) ? (n === 1 ? "item" : "items") : n === 1 ? "arrow" : "arrows";
    setToast({ id: Date.now(), text: `Deleted ${n} ${what}`, undo: () => undoLatest.current() });
    setItems((all) => all.filter((i) => !selected.has(i.id)));
    setLinks((all) => all.filter((l) => !selected.has(l.id) && !selected.has(l.from) && !selected.has(l.to)));
    setSelected(new Set());
  };

  const duplicate = () => {
    const picked = items.filter((i) => selected.has(i.id));
    if (picked.length === 0) return;
    record();
    const ids = new Map(picked.map((i) => [i.id, newId(i.kind)]));
    const copies = picked.map((i) => ({ ...i, id: ids.get(i.id) ?? i.id, x: i.x + 24, y: i.y + 24 }));
    const wires = links.filter((l) => ids.has(l.from) && ids.has(l.to)).map((l) => ({ from: ids.get(l.from) ?? l.from, id: newId("link"), to: ids.get(l.to) ?? l.to }));
    setFresh((f) => new Set([...f, ...ids.values()]));
    setItems((all) => [...all, ...copies]);
    setLinks((all) => [...all, ...wires]);
    setSelected(new Set(ids.values()));
  };

  // ---- Boards ----
  const views = React.useRef(new Map<string, BoardViewport>());
  const [renaming, setRenaming] = React.useState(false);
  const nameField = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    if (renaming) nameField.current?.focus();
  }, [renaming]);
  const [name, setName] = React.useState("");
  const changeLatest = React.useRef(onBoardChange);
  React.useEffect(() => {
    changeLatest.current = onBoardChange;
  });
  React.useEffect(() => {
    if (!dirty.current || moving || !board) return;
    const t = window.setTimeout(() => {
      dirty.current = false;
      changeLatest.current?.(board);
    }, 600);
    return () => window.clearTimeout(t);
  }, [board, moving]);

  const openBoard = (id: string, list = boards) => {
    if (id === boardId) return;
    if (dirty.current && board) {
      dirty.current = false;
      onBoardChange?.(board);
    }
    views.current.set(boardId, view);
    setBoardId(id);
    setSelected(new Set());
    setEditing(null);
    setTool("select");
    setRenaming(false);
    setGlide(false);
    onBoardOpen?.(id);
    const saved = views.current.get(id);
    if (saved) setView(saved);
    else requestAnimationFrame(() => fitLatest.current(list.find((b) => b.id === id)?.items ?? [], false));
  };

  const newBoard = () => {
    const b: Board = { id: newId("board"), items: [], links: [], name: "Untitled board" };
    const list = [...boards, b];
    setBoardsRaw(list);
    onBoardCreate?.(b);
    openBoard(b.id, list);
    setName(b.name);
    setRenaming(true);
  };

  const startRename = () => {
    if (!board) return;
    setName(board.name);
    setRenaming(true);
  };
  const commitRename = () => {
    setRenaming(false);
    const next = name.trim();
    if (board && next && next !== board.name) {
      setBoardsRaw((all) => all.map((b) => (b.id === board.id ? { ...b, name: next } : b)));
      onBoardRename?.(board.id, next);
    }
    refocus();
  };

  const deleteBoard = () => {
    if (!board || boards.length < 2) return;
    const gone = board;
    const at = boards.findIndex((b) => b.id === gone.id);
    const rest = boards.filter((b) => b.id !== gone.id);
    dirty.current = false;
    setBoardsRaw(rest);
    onBoardDelete?.(gone.id);
    openBoard(rest[Math.min(at, rest.length - 1)].id, rest);
    setToast({
      id: Date.now(),
      text: `Deleted ${gone.name}`,
      undo: () => {
        setBoardsRaw((all) => [...all.slice(0, at), gone, ...all.slice(at)]);
        onBoardCreate?.(gone);
        setBoardId(gone.id);
        onBoardOpen?.(gone.id);
        const saved = views.current.get(gone.id);
        if (saved) setView(saved);
      },
    });
  };

  const nudge = (dx: number, dy: number) => {
    if (!items.some((i) => selected.has(i.id))) return;
    const now = Date.now();
    if (now - nudgedAt.current > 800) record();
    nudgedAt.current = now;
    setItems((all) => all.map((i) => (selected.has(i.id) ? { ...i, x: i.x + dx, y: i.y + dy } : i)));
  };

  const setTone = (tone: NoteTone) => {
    record();
    setItems((all) => all.map((i) => (selected.has(i.id) && i.kind !== "text" ? { ...i, tone } : i)));
  };

  const finishEdit = (id: string) => {
    setEditing(null);
    const before = editStart.current;
    editStart.current = null;
    const was = before?.items.find((i) => i.id === id);
    const it = items.find((i) => i.id === id);
    if (before && was && it && was.text !== it.text) record(before);
    if (it && !it.text.trim() && it.kind === "text") setItems((all) => all.filter((i) => i.id !== id));
    refocus();
  };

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

  // A host's ask for a new board, once per new value.
  const boardAsk = React.useRef(newBoardRequest);
  const passWheel = React.useRef(pageScroll);
  const newBoardLatest = React.useRef(newBoard);
  React.useEffect(() => {
    newBoardLatest.current = newBoard;
  });
  React.useEffect(() => {
    if (newBoardRequest === undefined || newBoardRequest === boardAsk.current) return;
    boardAsk.current = newBoardRequest;
    newBoardLatest.current();
    // Runs on a new request only; the latest New board comes through its ref.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [newBoardRequest]);

  React.useEffect(() => {
    const el = port.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ h: r.height, w: r.width });
      if (!placed.current && r.width > 0) {
        placed.current = true;
        fitLatest.current(first.current, false);
      }
    });
    ro.observe(el);
    const onWheel = (e: WheelEvent) => {
      if (passWheel.current && !e.ctrlKey && !e.metaKey) return;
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
  }, [fitLatest]);

  const zoomTo = (k: number) => {
    animateView((v) => {
      const nk = clamp(k, MIN_K, MAX_K);
      const s = nk / v.k;
      return { k: nk, x: size.w / 2 - (size.w / 2 - v.x) * s, y: size.h / 2 - (size.h / 2 - v.y) * s };
    });
  };

  // ---- Pointer ----
  const onPortDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-chrome]")) return;
    if (e.pointerType === "touch") {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.current.size === 2) {
        const [a, b] = [...touches.current.values()];
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), kind: "pinch", pointer: e.pointerId };
        setDraft(null);
        setMarquee(null);
        setPanning(false);
        return;
      }
    }
    const handle = target.closest<HTMLElement>("[data-handle]");
    const knob = target.closest<HTMLElement>("[data-knob]");
    const wire = target.closest<SVGElement>("[data-link]");
    const hit = target.closest<HTMLElement>("[data-item]");
    if (editing && hit?.dataset.item === editing) return;
    // Keep focus on the board (not the text under the pointer) so keys keep working.
    e.preventDefault();
    if (document.activeElement !== root.current) root.current?.focus({ preventScroll: true });
    const panNow = e.button === 1 || (e.button === 0 && (space || (phone && !(editing && hit?.dataset.item === editing))));
    if (!panNow && e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setGlide(false);
    if (panNow) {
      e.preventDefault();
      drag.current = { kind: "pan", pointer: e.pointerId, x: e.clientX, y: e.clientY };
      setPanning(true);
      return;
    }
    if (editing) finishEdit(editing);
    if (handle && one) {
      drag.current = { before: snapNow(), corner: handle.dataset.handle as Corner, kind: "resize", moved: false, pointer: e.pointerId, start: one, sx: e.clientX, sy: e.clientY };
      return;
    }
    if (knob || (tool === "link" && hit)) {
      const from = knob?.dataset.knob ?? hit?.dataset.item ?? "";
      const p = toBoard(e.clientX, e.clientY);
      drag.current = { from, kind: "link", pointer: e.pointerId };
      setDraft({ from, over: null, x: p.x, y: p.y });
      return;
    }
    if (wire && tool === "select") {
      const id = wire.dataset.link ?? "";
      setSelected((cur) => (e.shiftKey ? new Set(cur).add(id) : new Set([id])));
      return;
    }
    if (tool !== "select" && tool !== "link") {
      create(tool, toBoard(e.clientX, e.clientY));
      return;
    }
    if (hit) {
      const id = hit.dataset.item ?? "";
      let next = selected.has(id) ? selected : new Set([id]);
      if (e.shiftKey) {
        next = new Set(selected);
        if (next.has(id)) next.delete(id);
        else next.add(id);
      }
      setSelected(next);
      drag.current = { before: snapNow(), id, kind: "move", moved: false, shift: e.shiftKey, pointer: e.pointerId, start: new Map(items.filter((i) => next.has(i.id)).map((i) => [i.id, { x: i.x, y: i.y }])), sx: e.clientX, sy: e.clientY };
      return;
    }
    const p = toBoard(e.clientX, e.clientY);
    const base = e.shiftKey ? new Set(selected) : new Set<string>();
    setSelected(base);
    drag.current = { base, kind: "marquee", pointer: e.pointerId, x: p.x, y: p.y };
  };
  const onPortMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touches.current.has(e.pointerId)) touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const d = drag.current;
    if (d?.kind === "pinch" && touches.current.size >= 2) {
      const [a, b] = [...touches.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = port.current?.getBoundingClientRect();
      const px = (a.x + b.x) / 2 - (r?.left ?? 0);
      const py = (a.y + b.y) / 2 - (r?.top ?? 0);
      const f = dist / (d.dist || dist);
      d.dist = dist;
      setView((v) => {
        const k = clamp(v.k * f, MIN_K, MAX_K);
        const sc = k / v.k;
        return { k, x: px - (px - v.x) * sc, y: py - (py - v.y) * sc };
      });
      return;
    }
    if (!d || d.pointer !== e.pointerId) return;
    if (d.kind === "pan") {
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      drag.current = { ...d, x: e.clientX, y: e.clientY };
      setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
    } else if (d.kind === "marquee") {
      const p = toBoard(e.clientX, e.clientY);
      const box = { x0: Math.min(d.x, p.x), x1: Math.max(d.x, p.x), y0: Math.min(d.y, p.y), y1: Math.max(d.y, p.y) };
      setMarquee(box);
      const next = new Set(d.base);
      for (const i of items) if (i.x < box.x1 && i.x + i.w > box.x0 && i.y < box.y1 && i.y + i.h > box.y0) next.add(i.id);
      setSelected(next);
    } else if (d.kind === "link") {
      const p = toBoard(e.clientX, e.clientY);
      const over = document
        .elementsFromPoint(e.clientX, e.clientY)
        .map((el) => (el as HTMLElement).dataset?.item)
        .find((id) => id && id !== d.from);
      setDraft({ from: d.from, over: over ?? null, x: p.x, y: p.y });
    } else if (d.kind === "move") {
      let dx = (e.clientX - d.sx) / view.k;
      let dy = (e.clientY - d.sy) / view.k;
      if (!d.moved && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 3) return;
      // Snap the group's edges and centre to other items; hold Alt to move freely.
      const snap = e.altKey ? null : snapGroup(items, d.start, dx, dy, 6 / view.k);
      if (snap) {
        dx += snap.dx;
        dy += snap.dy;
      }
      setGuides({ x: snap?.x, y: snap?.y });
      if (!d.moved) setMoving(true);
      d.moved = true;
      setItems((all) => all.map((i) => {
        const p = d.start.get(i.id);
        return p ? { ...i, x: Math.round(p.x + dx), y: Math.round(p.y + dy) } : i;
      }));
    } else if (d.kind === "resize") {
      const dx = (e.clientX - d.sx) / view.k;
      const dy = (e.clientY - d.sy) / view.k;
      const s0 = d.start;
      const min = MIN_SIZE[s0.kind];
      const west = d.corner === "nw" || d.corner === "sw";
      const north = d.corner === "nw" || d.corner === "ne";
      const w = Math.max(min.w, Math.round(s0.w + (west ? -dx : dx)));
      const h = Math.max(min.h, Math.round(s0.h + (north ? -dy : dy)));
      if (!d.moved) setMoving(true);
      d.moved = true;
      patchItem(s0.id, { h, w, x: west ? s0.x + s0.w - w : s0.x, y: north ? s0.y + s0.h - h : s0.y });
    }
  };
  const onPortUp = (e: React.PointerEvent<HTMLDivElement>) => {
    touches.current.delete(e.pointerId);
    const d = drag.current;
    if (d?.kind === "pinch") {
      if (touches.current.size < 2) drag.current = null;
      return;
    }
    if (!d || d.pointer !== e.pointerId) return;
    drag.current = null;
    setPanning(false);
    setMoving(false);
    setMarquee(null);
    setGuides({});
    if ((d.kind === "move" || d.kind === "resize") && d.moved) record(d.before);
    // A plain click on one of several picked items narrows the pick to it.
    if (d.kind === "move" && !d.moved && !d.shift && d.start.size > 1) setSelected(new Set([d.id]));
    if (d.kind === "link") {
      const to = draft?.over;
      setDraft(null);
      if (to && !links.some((l) => (l.from === d.from && l.to === to) || (l.from === to && l.to === d.from))) {
        const link = { from: d.from, id: newId("link"), to };
        record();
        setLinks((all) => [...all, link]);
        setSelected(new Set([link.id]));
      }
    }
  };
  const onPortDouble = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (phone || target.closest("[data-chrome]")) return;
    const hit = target.closest<HTMLElement>("[data-item]");
    if (hit) {
      setSelected(new Set([hit.dataset.item ?? ""]));
      startEdit(hit.dataset.item ?? "");
    } else create("note", toBoard(e.clientX, e.clientY));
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
    if (mod && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && e.key.toLowerCase() === "y") {
      e.preventDefault();
      redo();
      return;
    }
    if (mod && e.key.toLowerCase() === "d") {
      e.preventDefault();
      duplicate();
      return;
    }
    if (mod && e.key.toLowerCase() === "a") {
      e.preventDefault();
      setSelected(new Set(items.map((i) => i.id)));
      return;
    }
    const arrow = { ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1] }[e.key];
    if (arrow && selected.size > 0) {
      e.preventDefault();
      const step = e.shiftKey ? 10 : 1;
      nudge(arrow[0] * step, arrow[1] * step);
      return;
    }
    if ((e.key === "]" || e.key === "[") && selected.size > 0) {
      e.preventDefault();
      record();
      const front = e.key === "]";
      setItems((all) => {
        const picked = all.filter((i) => selected.has(i.id));
        const rest = all.filter((i) => !selected.has(i.id));
        return front ? [...rest, ...picked] : [...picked, ...rest];
      });
      return;
    }
    if (e.key === "Tab" && selected.size > 0 && items.length > 0 && t === root.current) {
      e.preventDefault();
      const order = items.toSorted((a, b) => a.y - b.y || a.x - b.x);
      const at = order.findIndex((i) => selected.has(i.id));
      const next = order[(at + (e.shiftKey ? -1 : 1) + order.length) % order.length];
      setSelected(new Set([next.id]));
      reveal(next);
      return;
    }
    if (e.key === "F2") {
      e.preventDefault();
      startRename();
      return;
    }
    const pick = !mod && !e.altKey ? TOOLS.find((x) => x.key === e.key.toUpperCase()) : undefined;
    if (pick) {
      e.preventDefault();
      setTool(pick.id);
    } else if (e.key === "Escape") {
      if (tool !== "select") setTool("select");
      else setSelected(new Set());
    } else if (e.key === "Backspace" || e.key === "Delete") {
      e.preventDefault();
      removeSelected();
    } else if (e.key === "Enter" && one) {
      e.preventDefault();
      startEdit(one.id);
    } else if (e.key === "=" || e.key === "+") {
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
    <div className={cn("relative flex h-full min-h-[32rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setSpace(false)} onKeyDown={onKeyDown} onKeyUp={onKeyUp} ref={root} tabIndex={-1}>
      {/* Header */}
      <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
        {renaming ? (
          <Input
            aria-label="Board name"
            className="w-64 max-w-[60%]"
            onBlur={commitRename}
            onChange={(e) => setName(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
            ref={nameField}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") {
                setRenaming(false);
                refocus();
              }
            }}
            size="sm"
            value={name}
          />
        ) : (
          <Menu>
            <MenuTrigger render={<Button className="min-w-0 max-w-[60%] justify-start" size="sm" variant="ghost" />}>
              <span className="truncate" title={board?.name}>
                {board?.name}
              </span>
              <ChevronsUpDownIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </MenuTrigger>
            <MenuContent align="start" className="w-72">
              <MenuRadioGroup onValueChange={(v) => openBoard(String(v))} value={boardId}>
                {boards.map((b) => (
                  <MenuRadioItem key={b.id} value={b.id}>
                    <BoardThumb board={b} />
                    <span className="min-w-0 flex-1 truncate">{b.name}</span>
                    <span className="text-muted-foreground text-xs tabular-nums">{b.items.length}</span>
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
              <MenuSeparator />
              <MenuItem onSelect={startRename}>
                <PencilIcon className="size-3.5" /> Rename
                <Kbd className="ml-auto">F2</Kbd>
              </MenuItem>
              <MenuItem disabled={boards.length < 2} onSelect={deleteBoard}>
                <Trash2Icon className="size-3.5" /> Delete board
              </MenuItem>
            </MenuContent>
          </Menu>
        )}
        <div className="ml-auto flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger render={<Button aria-keyshortcuts="Meta+Z" aria-label="Undo" disabled={stack.past.length === 0} onClick={undo} size="icon-sm" variant="ghost" />}>
              <UndoIcon className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>
              Undo <TooltipShortcut>⌘Z</TooltipShortcut>
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger render={<Button aria-keyshortcuts="Shift+Meta+Z" aria-label="Redo" disabled={stack.future.length === 0} onClick={redo} size="icon-sm" variant="ghost" />}>
              <RedoIcon className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>
              Redo <TooltipShortcut>⇧⌘Z</TooltipShortcut>
            </TooltipContent>
          </Tooltip>
          <Button className="ml-1.5" onClick={newBoard} size="sm">
            <PlusIcon variant="stroke" /> <span className="max-sm:sr-only">New board</span>
          </Button>
        </div>
      </header>

      {/* Canvas */}
      <div className="relative min-h-0 flex-1">
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <div
          aria-label={board?.name}
          className={cn("absolute inset-0 touch-none select-none overflow-hidden bg-dots bg-sunken", panning ? "cursor-grabbing" : space ? "cursor-grab" : tool !== "select" && "cursor-crosshair")}
          onDoubleClick={onPortDouble}
          onPointerCancel={onPortUp}
          onPointerDown={onPortDown}
          onPointerMove={onPortMove}
          onPointerUp={onPortUp}
          ref={port}
          role="application"
          style={{ backgroundPosition: `${view.x}px ${view.y}px`, backgroundSize: `${dotGap(view.k)}px ${dotGap(view.k)}px` }}
        >
          <ContentSwap className="absolute inset-0" id={boardId}>
            <div
              className={cn("absolute top-0 left-0 origin-top-left", glide && "transition-transform duration-(--duration-base) ease-out")}
              onTransitionEnd={() => setGlide(false)}
              style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}
            >
              <svg aria-hidden className="pointer-events-none absolute top-0 left-0 overflow-visible" height="1" width="1">
                {links.map((l) => {
                  const a = items.find((i) => i.id === l.from);
                  const b = items.find((i) => i.id === l.to);
                  if (!a || !b) return null;
                  const g = linkGeometry(a, b);
                  const on = selected.has(l.id);
                  return (
                    <g className={cn("transition-colors duration-(--duration-fast)", on ? "text-primary" : "text-foreground/45")} key={l.id}>
                      <path className="cursor-pointer [pointer-events:stroke]" d={g.d} data-link={l.id} fill="none" stroke="transparent" strokeWidth={14 / view.k} />
                      <path d={g.d} fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth={on ? 2 : 1.5} />
                      <path d={g.head} fill="currentColor" />
                    </g>
                  );
                })}
                {draft &&
                  (() => {
                    const a = items.find((i) => i.id === draft.from);
                    const b = draft.over ? items.find((i) => i.id === draft.over) : undefined;
                    if (!a) return null;
                    const g = b ? linkGeometry(a, b) : null;
                    const p = edgePoint(a, draft.x, draft.y);
                    return (
                      <g className="text-primary">
                        <path d={g?.d ?? `M${p.x} ${p.y}L${draft.x} ${draft.y}`} fill="none" stroke="currentColor" strokeDasharray={b ? undefined : "5 5"} strokeLinecap="round" strokeWidth={1.75} />
                        {g && <path d={g.head} fill="currentColor" />}
                      </g>
                    );
                  })()}
              </svg>
              {items.map((i) => (
                <ItemView
                  editing={editing === i.id}
                  fresh={fresh.has(i.id)}
                  item={i}
                  key={i.id}
                  onDone={() => finishEdit(i.id)}
                  onText={(text) => patchItem(i.id, { text })}
                  reduce={!!reduce}
                />
              ))}
            </div>
          </ContentSwap>

          {guides.x !== undefined && <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-px bg-primary/50" style={{ transform: `translateX(${guides.x * view.k + view.x}px)` }} />}
          {guides.y !== undefined && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-primary/50" style={{ transform: `translateY(${guides.y * view.k + view.y}px)` }} />}

          {marquee && (
            <div
              className="pointer-events-none absolute top-0 left-0 rounded-[3px] border border-primary/60 bg-primary/6"
              style={{ height: (marquee.y1 - marquee.y0) * view.k, transform: `translate(${marquee.x0 * view.k + view.x}px, ${marquee.y0 * view.k + view.y}px)`, width: (marquee.x1 - marquee.x0) * view.k }}
            />
          )}

          {/* Connector target */}
          {(() => {
            const t = draft?.over ? items.find((i) => i.id === draft.over) : undefined;
            if (!t) return null;
            return (
              <div
                className={cn("pointer-events-none absolute top-0 left-0 bg-primary/6 ring-2 ring-primary/50", t.kind === "ellipse" ? "rounded-[50%]" : "rounded-md")}
                style={{ height: t.h * view.k + 8, transform: `translate(${t.x * view.k + view.x - 4}px, ${t.y * view.k + view.y - 4}px)`, width: t.w * view.k + 8 }}
              />
            );
          })()}

          {/* Selection, drawn in screen space so outlines and handles stay crisp at any zoom */}
          {items
            .filter((i) => !phone && selected.has(i.id))
            .map((i) => (
              <div
                className={cn("pointer-events-none absolute top-0 left-0 ring-[1.5px] ring-primary", i.kind === "ellipse" ? "rounded-[50%]" : "rounded-md")}
                key={i.id}
                style={{ height: i.h * view.k + 4, transform: `translate(${i.x * view.k + view.x - 2}px, ${i.y * view.k + view.y - 2}px)`, width: i.w * view.k + 4 }}
              >
                {one?.id === i.id &&
                  editing !== i.id &&
                  CORNERS.map((c) => (
                    <span
                      className={cn(
                        "pointer-events-auto absolute size-2.5 rounded-[3px] border-[1.5px] border-primary bg-card",
                        c === "nw" && "-top-1.5 -left-1.5 cursor-nwse-resize",
                        c === "ne" && "-top-1.5 -right-1.5 cursor-nesw-resize",
                        c === "sw" && "-bottom-1.5 -left-1.5 cursor-nesw-resize",
                        c === "se" && "-right-1.5 -bottom-1.5 cursor-nwse-resize",
                      )}
                      data-handle={c}
                      key={c}
                    />
                  ))}
                {one?.id === i.id && editing !== i.id && !moving && !draft && (
                  <span
                    aria-hidden
                    className="pointer-events-auto absolute top-1/2 -right-5 grid size-4 -translate-y-1/2 cursor-crosshair place-items-center rounded-full border-[1.5px] border-primary bg-card transition-[scale] duration-(--duration-fast) ease-out hover:scale-125 motion-reduce:hover:scale-100"
                    data-knob={i.id}
                  >
                    <span className="size-1 rounded-full bg-primary" />
                  </span>
                )}
              </div>
            ))}

          {/* Selection bar */}
          {(() => {
            const sel = items.filter((i) => selected.has(i.id));
            const wires = links
              .filter((l) => selected.has(l.id))
              .flatMap((l) => {
                const a = items.find((i) => i.id === l.from);
                const z = items.find((i) => i.id === l.to);
                return a && z ? [{ h: 0, id: l.id, kind: "text" as const, text: "", w: 0, x: (a.x + a.w / 2 + z.x + z.w / 2) / 2, y: (a.y + a.h / 2 + z.y + z.h / 2) / 2 }] : [];
              });
            const b = boundsOf([...sel, ...wires]);
            if (!b || editing || moving || phone) return null;
            const toned = sel.some((i) => i.kind !== "text");
            const left = clamp((b.x + b.w / 2) * view.k + view.x, 120, size.w - 120);
            const above = b.y * view.k + view.y - 48;
            // Below the selection when there is no room above it under the tool bar.
            const top = above < 60 ? (b.y + b.h) * view.k + view.y + 12 : above;
            return (
              <div
                className="absolute top-0 left-0 z-30 flex items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-md"
                data-chrome
                style={{ transform: `translate(calc(${left}px - 50%), ${clamp(top, 8, size.h - 48)}px)` }}
              >
                {toned &&
                  NOTE_TONES.map((t) => (
                    <button
                      aria-label={t.label}
                      aria-pressed={sel.every((i) => (i.tone ?? "paper") === t.id)}
                      className="focus-ring grid size-6.5 place-items-center rounded-md transition-colors duration-(--duration-fast) hover:bg-accent"
                      key={t.id}
                      onClick={() => setTone(t.id)}
                      type="button"
                    >
                      <Swatch on={sel.every((i) => (i.tone ?? "paper") === t.id)} tone={t.id} />
                    </button>
                  ))}
                {toned && <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />}
                {sel.length > 0 && (
                  <Tooltip>
                    <TooltipTrigger render={<Button aria-keyshortcuts="Meta+D" aria-label="Duplicate" onClick={duplicate} size="icon-sm" variant="ghost" />}>
                      <CopyIcon className="size-3.5" />
                    </TooltipTrigger>
                    <TooltipContent>
                      Duplicate <TooltipShortcut>⌘D</TooltipShortcut>
                    </TooltipContent>
                  </Tooltip>
                )}
                <Button aria-keyshortcuts="Delete" aria-label="Delete" onClick={removeSelected} size="icon-sm" variant="ghost">
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            );
          })()}
        </div>

        {items.length === 0 && !editing && (
          <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="pointer-events-auto flex flex-col items-center gap-3 text-muted-foreground text-sm"
              initial={reduce ? false : { opacity: 0, y: 4 }}
              key={boardId}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              Empty board
              <Button onClick={() => create("note", centre())} size="sm" variant="outline">
                <SquarePenIcon className="size-3.5" /> Add a note
              </Button>
            </motion.div>
          </div>
        )}

        {/* Tools */}
        {!phone && (
          <div className="absolute top-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-md" data-chrome>
            <ToggleGroup aria-label="Tool" onValueChange={(v) => v[0] && setTool(v[0] as WhiteboardTool)} value={[tool]}>
              {TOOLS.map((t) => (
                <Tooltip key={t.id}>
                  <TooltipTrigger render={<Toggle aria-keyshortcuts={t.key} aria-label={t.label} value={t.id} />}>{t.icon}</TooltipTrigger>
                  <TooltipContent>
                    {t.label} <TooltipShortcut>{t.key}</TooltipShortcut>
                  </TooltipContent>
                </Tooltip>
              ))}
            </ToggleGroup>
          </div>
        )}

        {/* Minimap */}
        {phone ? (
          <Button aria-label="Add a note" className="absolute right-3 bottom-3 z-20 shadow-md" onClick={() => create("note", centre())} size="lg" variant="outline">
            <SquarePenIcon className="size-4" /> Note
          </Button>
        ) : (
          <div className="absolute right-3 bottom-3 z-20 overflow-hidden rounded-xl border bg-popover/95 shadow-md backdrop-blur">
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
        )}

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

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-16 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            <button
              className="font-medium text-primary hover:underline"
              onClick={() => {
                toast.undo();
                setToast(null);
                refocus();
              }}
              type="button"
            >
              Undo
            </button>
            <button aria-label="Dismiss" className="text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3.5" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface ItemViewProps {
  item: BoardItem;
  reduce: boolean;
  fresh: boolean;
  editing: boolean;
  onText: (text: string) => void;
  onDone: () => void;
}

/** One item. Only items made in this session grow in; a board opens still. */
function ItemView({ item: i, reduce, fresh, editing, onText, onDone }: ItemViewProps) {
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
        (i.kind === "note" || i.kind === "rect" || i.kind === "ellipse") && "overflow-hidden",
        editing && "cursor-text",
      )}
      data-item={i.id}
      initial={reduce || !fresh ? false : { opacity: 0, scale: 0.96 }}
      style={{ height: i.h, width: i.w, x: i.x, y: i.y }}
      transition={{ duration: duration.fast, ease: ease.out }}
    >
      {tone.fill && i.kind !== "text" && <span aria-hidden className={cn("pointer-events-none absolute inset-0 rounded-[inherit]", tone.fill)} />}
      {editing ? <ItemEditor item={i} onDone={onDone} onText={onText} /> : <ItemText item={i} />}
    </motion.div>
  );
}

const TEXT_LOOK: Record<BoardItemKind, string> = {
  ellipse: "p-3 text-center font-medium text-sm",
  note: "p-3 text-sm leading-snug",
  rect: "p-3 font-medium text-muted-foreground text-sm",
  text: "font-semibold text-xl tracking-tight",
};

function ItemEditor({ item: i, onText, onDone }: { item: BoardItem; onText: (t: string) => void; onDone: () => void }) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    el.setSelectionRange(el.value.length, el.value.length);
  }, []);
  return (
    <textarea
      aria-label="Text"
      className={cn("relative block size-full resize-none bg-transparent outline-none placeholder:text-current/40", TEXT_LOOK[i.kind])}
      onBlur={onDone}
      onChange={(e) => onText(e.target.value)}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey || i.kind === "text"))) {
          e.preventDefault();
          onDone();
        }
      }}
      onPointerDown={(e) => e.stopPropagation()}
      placeholder={i.kind === "text" ? "Heading" : "Write"}
      ref={ref}
      value={i.text}
    />
  );
}

function ItemText({ item: i }: { item: BoardItem }) {
  if (i.kind === "text") return <p className={cn("relative truncate", TEXT_LOOK.text)}>{i.text}</p>;
  if (i.kind === "note") return <p className={cn("relative text-pretty break-words", TEXT_LOOK.note)}>{i.text}</p>;
  return (
    <p className={cn("relative grid size-full", i.kind === "rect" ? "place-items-start" : "place-items-center", TEXT_LOOK[i.kind])}>
      <span className="line-clamp-3 break-words">{i.text}</span>
    </p>
  );
}

const THUMB_W = 44;
const THUMB_H = 30;

/** A tiny live drawing of a board, so boards are told apart by shape as well as name. */
function BoardThumb({ board }: { board: Board }) {
  const b = boundsOf(board.items);
  const s = b ? Math.min((THUMB_W - 6) / (b.w || 1), (THUMB_H - 6) / (b.h || 1)) : 1;
  const ox = b ? (THUMB_W - b.w * s) / 2 - b.x * s : 0;
  const oy = b ? (THUMB_H - b.h * s) / 2 - b.y * s : 0;
  return (
    <svg aria-hidden className="shrink-0 rounded-[5px] border bg-sunken" height={THUMB_H} width={THUMB_W}>
      {board.items.map((i) => (
        <rect
          className={i.kind === "text" ? "fill-muted-foreground/60" : i.kind === "note" ? toneOf(i.tone).mini : "fill-none stroke-muted-foreground/60"}
          height={Math.max(1.5, i.kind === "text" ? 2 : i.h * s)}
          key={i.id}
          rx={i.kind === "ellipse" ? (i.h * s) / 2 : 0.75}
          strokeWidth={0.75}
          width={Math.max(1.5, i.w * s)}
          x={ox + i.x * s}
          y={oy + i.y * s}
        />
      ))}
    </svg>
  );
}

function Swatch({ tone, on }: { tone: NoteTone; on?: boolean }) {
  const t = toneOf(tone);
  return (
    <span className={cn("relative block size-4 overflow-hidden rounded-full border", tone === "ink" ? "border-foreground bg-foreground" : "border-foreground/15 bg-card", on && "ring-2 ring-primary ring-offset-1 ring-offset-popover")}>
      {t.fill && <span className={cn("absolute inset-0", t.fill)} />}
    </span>
  );
}
