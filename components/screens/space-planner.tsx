"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BanIcon, CheckIcon, GripVerticalIcon, MaximizeIcon, MinusIcon, PlusIcon, UserMinusIcon, UserPlusIcon, UsersIcon, WrenchIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { NumberTicker } from "@/components/base/number-ticker";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusDot, StatusPill, type StatusTone, statusTone } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { duration, ease, spring } from "@/lib/motion";
import { initials } from "@/lib/names";
import { cn } from "@/lib/utils";

export interface PlannerDesk {
  id: string;
  floor: string;
  /** The zone it stands in. */
  zone: string;
  label: string;
  /** Top-left corner on the floor, in plan units. */
  x: number;
  y: number;
  /** Which side the chair is on. */
  face: "n" | "s";
  /** Member id of whoever sits here, or is held for. */
  member?: string;
  /** Assigned since, YYYY-MM-DD. */
  since?: string;
  /** Held for a member who has not moved in, or out of order. */
  state?: "reserved" | "out";
  /** Why it is out of order. */
  reason?: string;
  note?: string;
  /** Share of the last 30 working days it was in use, 0 to 1. */
  use: number;
}

export interface PlannerZone {
  id: string;
  floor: string;
  name: string;
  kind: "desks" | "office" | "booth" | "kitchen" | "meeting" | "lounge";
  x: number;
  y: number;
  w: number;
  h: number;
  /** Seats, for private offices. */
  capacity?: number;
  /** Member id, for a let office. */
  member?: string;
}

export interface PlannerFloor {
  id: string;
  /** Short, like "G" or "2". */
  name: string;
  width: number;
  height: number;
}

export interface PlannerLocation {
  id: string;
  name: string;
  /** Lowest first. */
  floors: PlannerFloor[];
}

export interface PlannerMember {
  id: string;
  name: string;
  tone?: StatusTone;
}

/** A member waiting for desks. */
export interface DeskAsk {
  id: string;
  member: string;
  desks: number;
  location: string;
  note?: string;
}

export interface SpacePlannerProps {
  locations: PlannerLocation[];
  zones: PlannerZone[];
  desks: PlannerDesk[];
  members: PlannerMember[];
  asks: DeskAsk[];
  /** Today, YYYY-MM-DD. */
  today: string;
  className?: string;
}

type Mode = "member" | "status" | "use";
type Seat = "free" | "taken" | "reserved" | "out";
type View = { x: number; y: number; k: number };
type Payload = { kind: "ask"; ask: string; member: string } | { kind: "desk"; from: string; member: string };
type Drag = Payload & { x: number; y: number; over: string | null };
type Verdict = { ok: boolean; text: string; good?: boolean; ids: string[] };

const DESK_W = 40;
const DESK_H = 28;
/** One desk along a row, centre to centre. */
const PITCH = 44;
const MIN_K = 0.3;
const MAX_K = 3;
const PALETTE: StatusTone[] = ["blue", "teal", "violet", "orange", "pink", "green", "amber"];
const SEATS: { id: Seat; label: string; tone: StatusTone }[] = [
  { id: "free", label: "Free", tone: "green" },
  { id: "taken", label: "Taken", tone: "gray" },
  { id: "reserved", label: "Held", tone: "amber" },
  { id: "out", label: "Out of order", tone: "red" },
];
const SEAT_LOOK: Record<Seat, string> = {
  free: cn(statusTone.green, "border-(--tone)/60 bg-(--tone)/14 text-(--tone)"),
  out: cn(statusTone.red, "border-(--tone)/55 bg-(--tone)/10 text-(--tone)"),
  reserved: cn(statusTone.amber, "border-dashed border-(--tone)/70 bg-(--tone)/14 text-(--tone)"),
  taken: "border-foreground/20 bg-foreground/8 text-muted-foreground",
};
const HEAT = [
  { label: "Under 20%", look: "border-foreground/10 bg-chart-scale-01 text-muted-foreground" },
  { label: "20 to 40%", look: "border-foreground/10 bg-chart-scale-02 text-foreground" },
  { label: "40 to 60%", look: "border-foreground/10 bg-chart-scale-03 text-foreground" },
  { label: "60 to 80%", look: "border-foreground/10 bg-chart-scale-04 text-primary-foreground" },
  { label: "80% or more", look: "border-foreground/10 bg-chart-scale-05 text-primary-foreground" },
];
const ZONE_LOOK: Record<PlannerZone["kind"], string> = {
  booth: "border-border bg-muted",
  desks: "border-dashed border-border-strong bg-sunken/60",
  kitchen: "border-transparent bg-muted/70",
  lounge: "border-transparent bg-muted/50",
  meeting: "border-border bg-muted/60",
  office: "border-border-strong bg-background",
};
const REASONS = ["Chair broken", "Monitor fault", "Power socket", "Deep clean", "Being refitted"];
const SEAT_TONE: Record<Seat, StatusTone> = { free: "green", out: "red", reserved: "amber", taken: "gray" };
const ARROWS: Record<string, [number, number]> = { ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1] };

const seatOf = (d: PlannerDesk): Seat => (d.state === "out" ? "out" : d.state === "reserved" ? "reserved" : d.member ? "taken" : "free");
const heatOf = (use: number) => Math.min(4, Math.floor(use * 5));
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** The desk a step away in the arrow's direction, favouring the same row or column. */
function step(from: PlannerDesk, all: PlannerDesk[], [dx, dy]: [number, number]) {
  let best: PlannerDesk | undefined;
  let score = Number.POSITIVE_INFINITY;
  for (const d of all) {
    const vx = d.x - from.x;
    const vy = d.y - from.y;
    const along = vx * dx + vy * dy;
    if (along <= 4) continue;
    const s = along + Math.abs(vx * dy - vy * dx) * 3;
    if (s < score) {
      score = s;
      best = d;
    }
  }
  return best;
}

const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });

/** "2 years 3 months", "5 months", "this week". */
function tenure(from: string, to: string) {
  const [fy, fm, fd] = from.split("-").map(Number);
  const [ty, tm, td] = to.split("-").map(Number);
  const months = (ty - fy) * 12 + (tm - fm) - (td < fd ? 1 : 0);
  if (months <= 0) {
    const days = Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
    return days <= 7 ? "this week" : `${days} days`;
  }
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y && `${y} ${y === 1 ? "year" : "years"}`, m && `${m} ${m === 1 ? "month" : "months"}`].filter(Boolean).join(" ");
}

/** The desk under the pointer, through anything that does not take pointer events. */
const deskAt = (x: number, y: number) => document.elementsFromPoint(x, y).find((el) => el instanceof HTMLElement && el.dataset.desk)?.getAttribute("data-desk") ?? null;

/** Desks in use or held, out of the ones that can be used. */
function countSeats(list: PlannerDesk[]) {
  const n = { free: 0, out: 0, reserved: 0, taken: 0 };
  for (const d of list) n[seatOf(d)]++;
  const usable = list.length - n.out;
  return { ...n, pct: usable ? Math.round(((n.taken + n.reserved) / usable) * 100) : 0 };
}

/**
 * The floor itself: every desk, office and booth drawn from data. Pan by
 * dragging, zoom with Ctrl or Cmd and the wheel, switch building and
 * floor from the lift panel, and colour the plan by member, by
 * availability or by how much each desk is actually used. The legend
 * filters as well as explains.
 */
export function SpacePlanner({ locations, zones, desks: start, members, asks: startAsks, today, className }: SpacePlannerProps) {
  const reduce = useReducedMotion();
  const [desks, setDesks] = React.useState(start);
  const [asks, setAsks] = React.useState(startAsks);
  const [past, setPast] = React.useState<{ desks: PlannerDesk[]; asks: DeskAsk[] }[]>([]);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo: boolean } | null>(null);
  const [panel, setPanel] = React.useState(false);
  const [chosen, setChosen] = React.useState<Set<string>>(new Set());
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [lasso, setLasso] = React.useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [spot, setSpot] = React.useState<string | null>(null);
  const [locId, setLocId] = React.useState(locations[0]?.id ?? "");
  const [floorBy, setFloorBy] = React.useState<Record<string, string>>({});
  const [mode, setMode] = React.useState<Mode>("member");
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  const [view, setView] = React.useState<View>({ k: 0.6, x: 0, y: 0 });
  const [glide, setGlide] = React.useState(false);
  const [panning, setPanning] = React.useState(false);
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [hover, setHover] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const port = React.useRef<HTMLDivElement>(null);
  const touched = React.useRef(false);
  const pan = React.useRef<{ id: number; sx: number; sy: number; x: number; y: number } | null>(null);
  const grab = React.useRef<{ id: number; sx: number; sy: number; started: boolean; payload: Payload } | null>(null);
  const roped = React.useRef<number | null>(null);
  const dragged = React.useRef(false);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const loc = locations.find((l) => l.id === locId) ?? locations[0];
  const floor = loc?.floors.find((f) => f.id === floorBy[loc.id]) ?? loc?.floors[0];
  const floorId = floor?.id ?? "";
  const here = desks.filter((d) => d.floor === floorId);
  const rooms = zones.filter((z) => z.floor === floorId);
  const offices = rooms.filter((z) => z.kind === "office");
  const counts = countSeats(here);

  const memberOf = (id?: string) => members.find((m) => m.id === id);
  const toneOf = (id: string): StatusTone => {
    const i = members.findIndex((m) => m.id === id);
    return members[i]?.tone ?? PALETTE[Math.max(0, i) % PALETTE.length];
  };
  const keyOf = (d: PlannerDesk) => (mode === "use" ? String(heatOf(d.use)) : mode === "status" ? seatOf(d) : d.state === "out" ? "out" : (d.member ?? "free"));

  const lookOf = (d: PlannerDesk) => {
    const seat = seatOf(d);
    if (mode === "use") return HEAT[heatOf(d.use)].look;
    if (mode === "status" || seat === "out" || !d.member) return mode === "member" && seat === "free" ? "border-dashed border-border-strong bg-background text-muted-foreground" : SEAT_LOOK[seat];
    return cn(statusTone[toneOf(d.member)], "border-(--tone)/60 bg-(--tone)/18 text-(--tone)", seat === "reserved" && "border-dashed bg-(--tone)/6");
  };

  // Legend entries for the current colouring, with counts on this floor.
  const legend: { key: string; label: string; count: number; swatch: React.ReactNode }[] = (() => {
    if (mode === "status")
      return SEATS.map((s) => ({ count: counts[s.id], key: s.id, label: s.label, swatch: <span className={cn("size-2.5 rounded-[3px] border", SEAT_LOOK[s.id])} /> })).filter((e) => e.count > 0);
    if (mode === "use")
      return HEAT.map((h, i) => ({ count: here.filter((d) => heatOf(d.use) === i).length, key: String(i), label: h.label, swatch: <span className={cn("size-2.5 rounded-[3px] border", h.look)} /> })).filter((e) => e.count > 0);
    const ids = [...new Set(here.filter((d) => d.member && d.state !== "out").map((d) => d.member as string))];
    return [
      ...ids
        .map((id) => ({ count: here.filter((d) => d.member === id && d.state !== "out").length, key: id, label: memberOf(id)?.name ?? id, swatch: <span className={cn("size-2.5 rounded-[3px] border border-(--tone)/60 bg-(--tone)/30", statusTone[toneOf(id)])} /> }))
        .toSorted((a, b) => b.count - a.count),
      { count: counts.free, key: "free", label: "Free", swatch: <span className="size-2.5 rounded-[3px] border border-dashed border-border-strong bg-background" /> },
      { count: counts.out, key: "out", label: "Out of order", swatch: <span className={cn("size-2.5 rounded-[3px] border", SEAT_LOOK.out)} /> },
    ].filter((e) => e.count > 0);
  })();

  // ---- Changes, all undoable ----
  const say = (text: string, undo = false) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const commit = (text: string, next: (all: PlannerDesk[]) => PlannerDesk[], nextAsks?: (all: DeskAsk[]) => DeskAsk[]) => {
    setPast((p) => [...p.slice(-49), { asks, desks }]);
    setDesks(next);
    if (nextAsks) setAsks(nextAsks);
    say(text, true);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast((p) => p.slice(0, -1));
    setDesks(last.desks);
    setAsks(last.asks);
    say("Undone");
  };
  const edit = (ids: Iterable<string>, fn: (d: PlannerDesk) => PlannerDesk) => {
    const set = new Set(ids);
    return (all: PlannerDesk[]) => all.map((d) => (set.has(d.id) ? fn(d) : d));
  };
  const release = (ids: string[]) => {
    const list = desks.filter((d) => ids.includes(d.id) && d.member);
    if (!list.length) return;
    const who = memberOf(list[0].member)?.name ?? "member";
    commit(list.length === 1 ? `${list[0].label} released from ${who}` : `${list.length} desks released`, edit(ids, ({ member: _m, since: _s, state, ...d }) => ({ ...d, state: state === "out" ? "out" : undefined })));
  };
  /** Gives desks to a member, and counts them off any ask that member has open here. */
  const assign = (ids: string[], member: string, hold = false) => {
    if (!ids.length) return;
    const ask = asks.find((a) => a.member === member && a.location === loc?.id && a.desks > 0);
    const who = memberOf(member)?.name ?? "member";
    const what = ids.length === 1 ? (desks.find((d) => d.id === ids[0])?.label ?? "Desk") : `${ids.length} desks`;
    commit(
      ask && ask.desks <= ids.length ? `${who} placed, ${ask.desks === 1 ? "1 desk" : `${ask.desks} desks`}` : `${what} ${hold ? "held for" : "assigned to"} ${who}`,
      edit(ids, (d) => ({ ...d, member, since: hold ? undefined : today, state: hold ? "reserved" : undefined })),
      ask ? (all) => all.map((a) => (a.id === ask.id ? { ...a, desks: Math.max(0, a.desks - ids.length) } : a)) : undefined,
    );
  };

  // ---- View: fit, zoom, pan ----
  const fit = (animate: boolean, to = floor) => {
    const el = port.current;
    if (!el || !to) return;
    const { width, height } = el.getBoundingClientRect();
    const k = clamp(Math.min((width - 96) / to.width, (height - 96) / to.height), MIN_K, MAX_K);
    setGlide(animate && !reduce);
    setView({ k, x: (width - to.width * k) / 2, y: (height - to.height * k) / 2 });
  };
  const fitLatest = React.useRef(fit);
  React.useEffect(() => {
    fitLatest.current = fit;
  });
  React.useEffect(() => {
    const el = port.current;
    if (!el) return;
    const ro = new ResizeObserver(() => !touched.current && fitLatest.current(false));
    ro.observe(el);
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      touched.current = true;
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
  }, []);

  const zoomBy = (f: number) => {
    const el = port.current;
    if (!el) return;
    touched.current = true;
    const { width, height } = el.getBoundingClientRect();
    setGlide(!reduce);
    setView((v) => {
      const k = clamp(v.k * f, MIN_K, MAX_K);
      const s = k / v.k;
      return { k, x: width / 2 - (width / 2 - v.x) * s, y: height / 2 - (height / 2 - v.y) * s };
    });
  };

  /** Pans just enough to bring a desk into view. */
  const reveal = (d: PlannerDesk) => {
    const el = port.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const sx = view.x + d.x * view.k;
    const sy = view.y + d.y * view.k;
    const m = 64;
    const dx = sx < m ? m - sx : sx + DESK_W * view.k > width - m ? width - m - (sx + DESK_W * view.k) : 0;
    const dy = sy < m ? m - sy : sy + DESK_H * view.k > height - m ? height - m - (sy + DESK_H * view.k) : 0;
    if (!dx && !dy) return;
    touched.current = true;
    setGlide(!reduce);
    setView((v) => ({ ...v, x: v.x + dx, y: v.y + dy }));
  };

  const onPortDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest("[data-desk]")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (e.shiftKey) {
      const r = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      roped.current = e.pointerId;
      setLasso({ x0: x, x1: x, y0: y, y1: y });
      return;
    }
    pan.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: view.x, y: view.y };
    setGlide(false);
    setPanning(true);
  };
  const onPortMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (roped.current === e.pointerId) {
      const r = e.currentTarget.getBoundingClientRect();
      setLasso((l) => l && { ...l, x1: e.clientX - r.left, y1: e.clientY - r.top });
      return;
    }
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    touched.current = true;
    setView((v) => ({ ...v, x: p.x + e.clientX - p.sx, y: p.y + e.clientY - p.sy }));
  };
  const onPortUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (roped.current === e.pointerId) {
      roped.current = null;
      if (lasso && Math.abs(lasso.x1 - lasso.x0) + Math.abs(lasso.y1 - lasso.y0) > 6) {
        const ids = inLasso(lasso);
        setChosen((c) => new Set([...c, ...ids]));
      }
      setLasso(null);
      return;
    }
    if (!pan.current || pan.current.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - pan.current.sx, e.clientY - pan.current.sy) > 3;
    pan.current = null;
    setPanning(false);
    if (!moved) {
      setCursor(null);
      setChosen(new Set());
    }
  };

  // ---- Drag to assign, move or swap ----
  /** Desks whose centre is inside the lasso. */
  const inLasso = (l: { x0: number; y0: number; x1: number; y1: number }) => {
    const ax = (Math.min(l.x0, l.x1) - view.x) / view.k;
    const bx = (Math.max(l.x0, l.x1) - view.x) / view.k;
    const ay = (Math.min(l.y0, l.y1) - view.y) / view.k;
    const by = (Math.max(l.y0, l.y1) - view.y) / view.k;
    return here.filter((d) => d.x + DESK_W / 2 >= ax && d.x + DESK_W / 2 <= bx && d.y + DESK_H / 2 >= ay && d.y + DESK_H / 2 <= by).map((d) => d.id);
  };
  /** Whether a member sitting here stays next to their team. */
  const teamNote = (member: string, t: PlannerDesk, skip?: string): { text: string; good?: boolean } => {
    const mates = here.filter((d) => d.member === member && d.id !== skip && d.state !== "out");
    if (!mates.length) {
      const away = desks.find((d) => d.member === member && d.floor !== floorId && loc?.floors.some((f) => f.id === d.floor));
      const f = loc?.floors.find((x) => x.id === away?.floor);
      return f ? { good: false, text: `Team sits on floor ${f.name}` } : { text: "First desk on this floor" };
    }
    const dist = Math.min(...mates.map((d) => Math.hypot(d.x - t.x, d.y - t.y)));
    return dist <= 100 ? { good: true, text: "Keeps the team together" } : { good: false, text: `${Math.max(2, Math.round(dist / PITCH))} desks from the team` };
  };
  const judge = (p: Payload, id: string): Verdict | null => {
    const t = here.find((d) => d.id === id);
    if (!t || (p.kind === "desk" && p.from === id)) return null;
    const seat = seatOf(t);
    const other = memberOf(t.member)?.name ?? "a member";
    if (seat === "out") return { ids: [id], ok: false, text: t.reason ?? "Out of order" };
    if (p.kind === "ask") {
      if (seat !== "free") return { ids: [id], ok: false, text: `Taken by ${other}` };
      const left = Math.max(1, asks.find((a) => a.id === p.ask)?.desks ?? 1);
      const rest = chosen.has(id)
        ? here.filter((d) => chosen.has(d.id) && d.id !== id && seatOf(d) === "free").toSorted((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y))
        : [];
      const ids = [t, ...rest].slice(0, left).map((d) => d.id);
      const note = teamNote(p.member, t);
      return { ...note, ids, ok: true, text: ids.length > 1 ? `${ids.length} desks · ${note.text}` : note.text };
    }
    if (seat !== "free") return { ids: [id], ok: true, text: `Swap with ${other}` };
    return { ...teamNote(p.member, t, p.from), ids: [id], ok: true };
  };
  const drop = (p: Payload, id: string) => {
    const v = judge(p, id);
    if (!v?.ok) return;
    if (p.kind === "ask") {
      assign(v.ids, p.member);
      setChosen((c) => new Set([...c].filter((x) => !v.ids.includes(x))));
      return;
    }
    const from = desks.find((d) => d.id === p.from);
    const to = desks.find((d) => d.id === id);
    if (!from || !to) return;
    const who = memberOf(p.member)?.name ?? "Member";
    const swap = !!to.member;
    commit(swap ? `${who} swapped with ${memberOf(to.member)?.name ?? "a member"}` : `${who} moved ${from.label} → ${to.label}`, (all) =>
      all.map((d) => (d.id === from.id ? (swap ? carry(d, to) : vacate(d)) : d.id === to.id ? carry(d, from) : d)),
    );
    if (cursor === from.id) setCursor(to.id);
  };
  const beginDrag = (e: React.PointerEvent<HTMLElement>, payload: Payload) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { id: e.pointerId, payload, started: false, sx: e.clientX, sy: e.clientY };
  };
  const moveDrag = (e: React.PointerEvent<HTMLElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.started) {
      if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 5) return;
      g.started = true;
      setPanel(false);
    }
    const r = root.current?.getBoundingClientRect();
    if (!r) return;
    setDrag({ ...g.payload, over: deskAt(e.clientX, e.clientY), x: e.clientX - r.left, y: e.clientY - r.top });
  };
  const endDrag = (e: React.PointerEvent<HTMLElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    grab.current = null;
    if (!g.started) return;
    dragged.current = true;
    requestAnimationFrame(() => {
      dragged.current = false;
    });
    setDrag(null);
    const over = e.type === "pointerup" ? deskAt(e.clientX, e.clientY) : null;
    if (over) drop(g.payload, over);
  };


  // ---- Floors ----
  const goFloor = (id: string) => {
    if (!loc || id === floorId) return;
    setFloorBy((all) => ({ ...all, [loc.id]: id }));
    setCursor(null);
    setChosen(new Set());
    setHover(null);
    touched.current = false;
    fit(false, loc.floors.find((f) => f.id === id));
  };
  const goLocation = (id: string) => {
    const next = locations.find((l) => l.id === id);
    if (!next) return;
    setLocId(id);
    setCursor(null);
    setChosen(new Set());
    setHover(null);
    touched.current = false;
    fit(false, next.floors.find((f) => f.id === floorBy[id]) ?? next.floors[0]);
  };
  const shiftFloor = (by: number) => {
    if (!loc) return;
    const i = loc.floors.findIndex((f) => f.id === floorId);
    const next = loc.floors[clamp(i + by, 0, loc.floors.length - 1)];
    if (next) goFloor(next.id);
  };
  const pickMode = (m: Mode) => {
    setMode(m);
    setHidden(new Set());
  };

  const focusDesk = (id: string) => {
    setCursor(id);
    requestAnimationFrame(() => port.current?.querySelector<HTMLElement>(`[data-desk="${id}"]`)?.focus({ preventScroll: true }));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable]");
    if (typing || e.altKey) return;
    if (e.metaKey || e.ctrlKey) {
      if (e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key.toLowerCase() === "a") {
        e.preventDefault();
        setChosen(new Set(here.map((d) => d.id)));
      } else if (e.key === "=" || e.key === "+" || e.key === "-") {
        e.preventDefault();
        zoomBy(e.key === "-" ? 1 / 1.25 : 1.25);
      }
      return;
    }
    const dir = ARROWS[e.key];
    if (dir) {
      e.preventDefault();
      const from = here.find((d) => d.id === cursor);
      const next = from ? step(from, here, dir) : here.toSorted((a, b) => a.y - b.y || a.x - b.x)[0];
      if (next) {
        if (e.shiftKey) setChosen((c) => new Set([...c, ...(from ? [from.id] : []), next.id]));
        focusDesk(next.id);
        reveal(next);
      }
    } else if (e.key === "f" || e.key === "F") {
      touched.current = false;
      fit(true);
    } else if (e.key === "=" || e.key === "+") {
      zoomBy(1.25);
    } else if (e.key === "-") {
      zoomBy(1 / 1.25);
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      pickMode((["member", "status", "use"] as const)[Number(e.key) - 1]);
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      shiftFloor(e.key === "PageUp" ? 1 : -1);
    } else if (e.key === "Enter" && cursor && (e.target as HTMLElement).dataset.desk) {
      e.preventDefault();
      setPanel((p) => !p);
    } else if (e.key === " " && cursor && (e.target as HTMLElement).dataset.desk) {
      e.preventDefault();
      setChosen((c) => toggleKey(c, cursor));
    } else if ((e.key === "Delete" || e.key === "Backspace") && (chosen.size || cursor)) {
      e.preventDefault();
      release(chosen.size ? [...chosen] : cursor ? [cursor] : []);
    } else if (e.key === "Escape") {
      if (drag) {
        grab.current = null;
        dragged.current = true;
        setDrag(null);
        return;
      }
      if (chosen.size) setChosen(new Set());
      else if (panel && cursor) {
        setPanel(false);
        focusDesk(cursor);
      } else if (hidden.size) setHidden(new Set());
      else if (cursor) {
        setCursor(null);
        root.current?.focus({ preventScroll: true });
      }
    }
  };

  const hovered = drag ? undefined : here.find((d) => d.id === hover);
  const verdict = drag?.over ? judge(drag, drag.over) : null;
  const lit = new Set(verdict?.ok ? verdict.ids : []);
  const roping = lasso ? new Set(inLasso(lasso)) : null;
  const picked = here.filter((d) => chosen.has(d.id));
  const pickedFree = picked.filter((d) => seatOf(d) === "free");
  const pickedHeld = picked.filter((d) => d.member && seatOf(d) !== "out");
  const waitingHere = asks.filter((a) => a.location === loc?.id);
  const spotlight = drag?.member ?? spot;
  const openDesk = panel ? here.find((d) => d.id === cursor) : undefined;
  const closePanel = () => {
    setPanel(false);
    if (cursor) focusDesk(cursor);
    else root.current?.focus({ preventScroll: true });
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      {/* Top bar */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5">
        <SegmentedControl aria-label="Location" onValueChange={(v) => v && goLocation(v)} value={loc?.id ?? null}>
          {locations.map((l) => (
            <SegmentedControlItem key={l.id} size="sm" value={l.id}>
              {l.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Occupancy counts={counts} offices={[offices.filter((o) => o.member).length, offices.length]} reduce={!!reduce} />
        <SegmentedControl aria-label="Colour by" className="ml-auto" onValueChange={(v) => v && pickMode(v as Mode)} value={mode}>
          <SegmentedControlItem size="sm" value="member">
            Member
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="status">
            Availability
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="use">
            Usage
          </SegmentedControlItem>
        </SegmentedControl>
      </header>

      <div className="relative flex min-h-0 flex-1">
        {/* Needs desks */}
        <aside aria-label="Needs desks" className="hidden w-64 shrink-0 flex-col border-r lg:flex">
          <div className="flex h-11 shrink-0 items-center justify-between border-b px-4">
            <span className="font-semibold text-sm">Needs desks</span>
            <span className="text-muted-foreground text-xs tabular-nums">{waitingHere.reduce((n, a) => n + a.desks, 0)}</span>
          </div>
          <ContentSwap className="min-h-0 flex-1 overflow-y-auto p-2" id={loc?.id ?? ""}>
            {waitingHere.length === 0 ? (
              <p className="px-2 py-10 text-center text-muted-foreground text-sm">Nobody is waiting here.</p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {waitingHere.map((a) => {
                  const m = memberOf(a.member);
                  const total = Math.max(a.desks, startAsks.find((x) => x.id === a.id)?.desks ?? a.desks);
                  const done = a.desks === 0;
                  const n = Math.min(a.desks, pickedFree.length);
                  const place = () => {
                    assign(pickedFree.slice(0, n).map((d) => d.id), a.member);
                    setChosen(new Set());
                  };
                  return (
                    <li className={cn("flex flex-col gap-1", statusTone[toneOf(a.member)])} key={a.id}>
                      <div
                        aria-disabled={done}
                        aria-label={`${m?.name ?? "Member"}, ${done ? "placed" : `${a.desks} to place`}`}
                        className={cn(
                          "group focus-ring relative flex touch-none select-none flex-col gap-2 rounded-lg border bg-card p-2.5 transition-[opacity,box-shadow,border-color,background-color] duration-(--duration-base)",
                          done ? "opacity-55" : "cursor-grab hover:border-(--tone)/45 hover:shadow-sm active:cursor-grabbing",
                          drag?.kind === "ask" && drag.ask === a.id && "border-(--tone)/60 bg-(--tone)/6",
                        )}
                        onBlur={() => setSpot(null)}
                        onFocus={() => setSpot(a.member)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && n && !done) {
                            e.preventDefault();
                            place();
                          }
                        }}
                        onPointerCancel={endDrag}
                        onPointerDown={(e) => !done && beginDrag(e, { ask: a.id, kind: "ask", member: a.member })}
                        onPointerEnter={() => setSpot(a.member)}
                        onPointerLeave={() => setSpot((s) => (s === a.member ? null : s))}
                        onPointerMove={moveDrag}
                        onPointerUp={endDrag}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="flex items-center gap-2">
                          <GradientAvatar name={m?.name ?? a.member} shape="square" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-sm">{m?.name ?? a.member}</p>
                            {a.note && <p className="truncate text-muted-foreground text-xs">{a.note}</p>}
                          </div>
                          {done ? <CheckIcon className="size-4 shrink-0 text-success" variant="stroke" /> : <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />}
                        </div>
                        <div className="flex items-center gap-1">
                          {DAYS.slice(0, Math.min(total, 12)).map((i) => (
                            <span className={cn("h-2 w-3 rounded-[3px] border transition-colors duration-(--duration-slow)", i < total - a.desks ? "border-(--tone) bg-(--tone)" : "border-dashed border-(--tone)/50")} key={i} />
                          ))}
                          <span className="ml-auto text-muted-foreground text-xs tabular-nums">{done ? "Placed" : `${a.desks} to place`}</span>
                        </div>
                      </div>
                      <AnimatePresence initial={false}>
                        {n > 0 && !done && (
                          <motion.div animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: duration.fast } }} initial={reduce ? false : { opacity: 0, y: -4 }} transition={{ duration: duration.base, ease: ease.out }}>
                            <Button className="w-full" onClick={place} size="xs" variant="secondary">
                              Assign {n} selected
                            </Button>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            )}
          </ContentSwap>
        </aside>

        {/* Plan */}
        <div className="relative min-w-0 flex-1">
          <div
            aria-label={`${loc?.name}, floor ${floor?.name}`}
            className={cn("absolute inset-0 touch-none select-none overflow-hidden bg-dots bg-sunken", panning ? "cursor-grabbing" : "cursor-grab")}
            onPointerCancel={onPortUp}
            onPointerDown={onPortDown}
            onPointerMove={onPortMove}
            onPointerUp={onPortUp}
            ref={port}
            role="application"
          >
            <ContentSwap className="absolute inset-0" id={floorId}>
              {floor && (
                <div
                  className={cn("absolute top-0 left-0 origin-top-left", glide && "transition-transform duration-(--duration-slow) ease-out")}
                  onTransitionEnd={() => setGlide(false)}
                  style={{ height: floor.height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, width: floor.width }}
                >
                  <div className="absolute inset-0 rounded-3xl border-2 border-border-strong bg-card shadow-sm" />
                  {rooms.map((z) => (
                    <Room hidden={mode === "member" && !!z.member && hidden.has(z.member)} key={z.id} member={memberOf(z.member)} mode={mode} tone={z.member ? toneOf(z.member) : undefined} zone={z} />
                  ))}
                  {here.map((d) => {
                    const seat = seatOf(d);
                    const m = memberOf(d.member);
                    const dim = hidden.has(keyOf(d)) || (!!spotlight && !!d.member && d.member !== spotlight);
                    const isPicked = chosen.has(d.id) || !!roping?.has(d.id);
                    const target = drag?.over === d.id || lit.has(d.id);
                    return (
                      <button
                        aria-label={`${d.label}, ${seat === "free" ? "free" : seat === "out" ? "out of order" : `${seat === "reserved" ? "held for" : ""} ${m?.name ?? "member"}`}`}
                        className={cn(
                          "focus-ring absolute grid place-items-center rounded-[5px] border font-medium text-2xs tabular-nums transition-[opacity,box-shadow,background-color,border-color,color,scale] duration-(--duration-base)",
                          lookOf(d),
                          dim && "opacity-15",
                          drag?.kind === "ask" && seat === "free" && !target && "ring-1 ring-success/50",
                          isPicked && "z-10 ring-2 ring-primary",
                          cursor === d.id && "z-10 ring-2 ring-foreground/70 ring-offset-2 ring-offset-card",
                          drag?.kind === "desk" && drag.from === d.id && "opacity-40",
                          target && cn("z-20 scale-110", verdict?.ok ? "ring-2 ring-success" : "ring-2 ring-destructive"),
                          d.member && seat !== "out" ? "cursor-grab" : "cursor-pointer",
                        )}
                        data-desk={d.id}
                        key={d.id}
                        onClick={(e) => {
                          if (dragged.current) {
                            dragged.current = false;
                            return;
                          }
                          if (e.shiftKey) {
                            setChosen((c) => toggleKey(c, d.id));
                            focusDesk(d.id);
                            return;
                          }
                          setChosen(new Set());
                          focusDesk(d.id);
                          setPanel(true);
                        }}
                        onPointerCancel={endDrag}
                        onPointerDown={(e) => d.member && seat !== "out" && !e.shiftKey && beginDrag(e, { from: d.id, kind: "desk", member: d.member })}
                        onPointerMove={moveDrag}
                        onPointerUp={endDrag}
                        onPointerEnter={() => setHover(d.id)}
                        onPointerLeave={() => setHover((h) => (h === d.id ? null : h))}
                        style={{ height: DESK_H, left: d.x, top: d.y, width: DESK_W }}
                        tabIndex={cursor === d.id || (!cursor && d === here[0]) ? 0 : -1}
                        type="button"
                      >
                        <span aria-hidden className={cn("absolute left-1/2 h-1.5 w-4 -translate-x-1/2 rounded-full bg-border-strong", d.face === "n" ? "-top-2" : "-bottom-2")} />
                        {seat === "out" ? <BanIcon className="size-3.5" variant="stroke" /> : mode === "member" && m ? initials(m.name) : d.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </ContentSwap>
            {lasso && (
              <div
                className="pointer-events-none absolute z-20 rounded-sm border border-primary bg-primary/8"
                style={{ height: Math.abs(lasso.y1 - lasso.y0), left: Math.min(lasso.x0, lasso.x1), top: Math.min(lasso.y0, lasso.y1), width: Math.abs(lasso.x1 - lasso.x0) }}
              />
            )}
            {!here.length && !rooms.length && <p className="absolute inset-0 grid place-items-center text-muted-foreground text-sm">Nothing drawn on this floor yet.</p>}
          </div>

          {/* Hover tag, in screen space so it stays readable at any zoom */}
          <AnimatePresence>
            {hovered && !panning && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="pointer-events-none absolute z-30 flex max-w-60 -translate-x-1/2 -translate-y-full items-center gap-2 rounded-md bg-foreground px-2 py-1 text-background text-xs shadow-md"
                exit={{ opacity: 0, transition: { duration: duration.instant } }}
                initial={reduce ? false : { opacity: 0, y: 3 }}
                key={hovered.id}
                style={{ left: view.x + (hovered.x + DESK_W / 2) * view.k, top: view.y + hovered.y * view.k - 10 }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <span className="font-medium tabular-nums">{hovered.label}</span>
                <span className="truncate opacity-80">{seatOf(hovered) === "out" ? (hovered.reason ?? "Out of order") : (memberOf(hovered.member)?.name ?? "Free")}</span>
                {mode === "use" && <span className="tabular-nums opacity-80">{Math.round(hovered.use * 100)}%</span>}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Lift panel */}
          {loc && loc.floors.length > 1 && (
            <nav aria-label="Floors" className="absolute top-3 left-3 z-20 flex flex-col-reverse gap-0.5 rounded-xl border bg-popover p-1 shadow-md">
              {loc.floors.map((f) => {
                const c = countSeats(desks.filter((d) => d.floor === f.id));
                const on = f.id === floorId;
                return (
                  <button
                    aria-label={`Floor ${f.name}, ${c.pct}% in use`}
                    aria-pressed={on}
                    className={cn("focus-ring relative grid size-9 place-items-center rounded-lg font-semibold text-sm transition-colors", on ? "text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                    key={f.id}
                    onClick={() => goFloor(f.id)}
                    type="button"
                  >
                    {on && <motion.span className="absolute inset-0 rounded-lg bg-accent" layoutId={`lift-${loc.id}`} transition={reduce ? { duration: 0 } : spring.snappy} />}
                    <span className="relative">{f.name}</span>
                    <span className="absolute inset-x-2 bottom-1.5 h-0.5 overflow-hidden rounded-full bg-muted">
                      <span className={cn("block h-full origin-left rounded-full transition-transform duration-(--duration-slow)", c.pct >= 90 ? "bg-warning" : "bg-foreground/40")} style={{ transform: `scaleX(${c.pct / 100})` }} />
                    </span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Legend */}
          <div className={cn("absolute bottom-3 left-3 z-20 flex max-h-[45%] w-56 flex-col rounded-xl border bg-popover p-1.5 shadow-md transition-[opacity,translate] duration-(--duration-base) ease-out", chosen.size > 0 && "pointer-events-none translate-y-2 opacity-0")}>
            <div className="flex h-6 items-center justify-between px-1.5">
              <span className="font-medium text-muted-foreground text-xs">{mode === "use" ? "Used, last 30 days" : mode === "status" ? "Availability" : "Members"}</span>
              {hidden.size > 0 && (
                <button className="focus-ring rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setHidden(new Set())} type="button">
                  Show all
                </button>
              )}
            </div>
            <ContentSwap className="min-h-0 overflow-y-auto" id={mode}>
              <ul className="flex flex-col">
                {legend.map((e) => {
                  const off = hidden.has(e.key);
                  return (
                    <li key={e.key}>
                      <button
                        aria-pressed={!off}
                        className={cn("focus-ring flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left text-xs transition-[opacity,background-color] hover:bg-accent", off && "opacity-45")}
                        onClick={(ev) => setHidden((h) => toggleKey(h, e.key, ev.shiftKey ? legend.map((x) => x.key) : undefined))}
                        type="button"
                      >
                        {e.swatch}
                        <span className={cn("min-w-0 flex-1 truncate", off && "line-through")}>{e.label}</span>
                        <span className="text-muted-foreground tabular-nums">{e.count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </ContentSwap>
          </div>

          {/* Zoom */}
          <div className={cn("absolute bottom-3 z-20 flex items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-md transition-[right] duration-(--duration-slow) ease-out", openDesk ? "right-[19.75rem]" : "right-3")}>
            <Button aria-label="Zoom out" disabled={view.k <= MIN_K} onClick={() => zoomBy(1 / 1.25)} size="icon-sm" variant="ghost">
              <MinusIcon className="size-3.5" variant="stroke" />
            </Button>
            <span className="w-11 text-center text-muted-foreground text-xs tabular-nums">{Math.round(view.k * 100)}%</span>
            <Button aria-label="Zoom in" disabled={view.k >= MAX_K} onClick={() => zoomBy(1.25)} size="icon-sm" variant="ghost">
              <PlusIcon className="size-3.5" variant="stroke" />
            </Button>
            <Button
              aria-label="Fit to screen"
              onClick={() => {
                touched.current = false;
                fit(true);
              }}
              size="icon-sm"
              variant="ghost"
            >
              <MaximizeIcon className="size-3.5" />
            </Button>
          </div>

          {/* Desk details */}
          <AnimatePresence>
            {openDesk && (
              <motion.aside
                animate={{ opacity: 1, x: 0 }}
                aria-label={`Desk ${openDesk.label}`}
                className="absolute inset-y-3 right-3 z-30 flex w-76 flex-col overflow-y-auto rounded-xl border bg-popover shadow-lg"
                exit={{ opacity: 0, transition: { duration: duration.fast }, x: 12 }}
                initial={reduce ? false : { opacity: 0, x: 12 }}
                transition={{ duration: duration.slow, ease: ease.out }}
              >
                <ContentSwap className="flex flex-col" id={openDesk.id}>
                  <DeskPanel
                    desk={openDesk}
                    floorName={floor?.name ?? ""}
                    member={memberOf(openDesk.member)}
                    members={members}
                    near={nearby(openDesk, here)}
                    onAssign={(m, hold) => assign([openDesk.id], m, hold)}
                    onClose={closePanel}
                    onFix={() => commit(`${openDesk.label} back in service`, edit([openDesk.id], ({ reason: _r, ...d }) => ({ ...d, state: undefined })))}
                    onMoveIn={() => commit(`${memberOf(openDesk.member)?.name ?? "Member"} moved in at ${openDesk.label}`, edit([openDesk.id], (d) => ({ ...d, since: today, state: undefined })))}
                    onNote={(note) => commit(`Note saved on ${openDesk.label}`, edit([openDesk.id], (d) => ({ ...d, note: note || undefined })))}
                    onOut={(reason) => commit(`${openDesk.label} marked out of order`, edit([openDesk.id], (d) => ({ ...d, reason, state: "out" })))}
                    onRelease={() => release([openDesk.id])}
                    today={today}
                    tone={openDesk.member ? toneOf(openDesk.member) : undefined}
                    toneOf={toneOf}
                    waiting={asks.filter((a) => a.location === loc?.id && a.desks > 0).map((a) => a.member)}
                    zone={rooms.find((z) => z.id === openDesk.zone)?.name}
                  />
                </ContentSwap>
              </motion.aside>
            )}
          </AnimatePresence>

          <SelectionBar
            className="absolute inset-x-0 bottom-3 z-30 mx-auto w-[min(38rem,calc(100%-2rem))] md:w-[min(38rem,calc(100%-22rem))]"
            count={chosen.size}
            noun="desk"
            onClear={() => setChosen(new Set())}
            summary={[pickedFree.length > 0 && `${pickedFree.length} free`, pickedHeld.length > 0 && `${pickedHeld.length} taken`].filter(Boolean).join(" · ")}
          >
            {pickedFree.length > 0 && (
              <Menu>
                <MenuTrigger render={<Button size="sm" />}>
                  <UserPlusIcon className="size-3.5" /> Assign
                </MenuTrigger>
                <MemberList
                  members={members}
                  onPick={(m) => {
                    assign(pickedFree.map((d) => d.id), m);
                    setChosen(new Set());
                  }}
                  waiting={waitingHere.filter((a) => a.desks > 0).map((a) => a.member)}
                />
              </Menu>
            )}
            {pickedHeld.length > 0 && (
              <Button
                onClick={() => {
                  release(pickedHeld.map((d) => d.id));
                  setChosen(new Set());
                }}
                size="sm"
                variant="secondary"
              >
                <UserMinusIcon className="size-3.5" /> Release
              </Button>
            )}
            <Menu>
              <MenuTrigger render={<Button aria-label="Out of order" size="icon-sm" variant="secondary" />}>
                <BanIcon className="size-3.5" variant="stroke" />
              </MenuTrigger>
              <MenuContent align="end">
                <MenuGroup>
                  <MenuGroupLabel>Out of order</MenuGroupLabel>
                  {REASONS.map((r) => (
                    <MenuItem
                      key={r}
                      onSelect={() => {
                        commit(`${chosen.size === 1 ? "1 desk" : `${chosen.size} desks`} out of order`, edit(chosen, (d) => ({ ...d, reason: r, state: "out" })));
                        setChosen(new Set());
                      }}
                    >
                      {r}
                    </MenuItem>
                  ))}
                </MenuGroup>
              </MenuContent>
            </Menu>
          </SelectionBar>

          {/* Undo */}
          <AnimatePresence>
            {toast && (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="absolute top-3 left-1/2 z-40 flex max-w-[min(28rem,calc(100%-8rem))] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
                exit={{ opacity: 0, transition: { duration: duration.fast }, y: -6 }}
                initial={reduce ? false : { opacity: 0, y: -6 }}
                key={toast.id}
                role="status"
                transition={{ duration: duration.base, ease: ease.out }}
              >
                <span className="truncate">{toast.text}</span>
                {toast.undo && past.length > 0 && (
                  <button
                    className="focus-ring flex shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline"
                    onClick={() => {
                      undo();
                      root.current?.focus({ preventScroll: true });
                    }}
                    type="button"
                  >
                    Undo <Kbd>⌘Z</Kbd>
                  </button>
                )}
                <button aria-label="Dismiss" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
                  <XIcon className="size-3" variant="stroke" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <footer className="hidden items-center gap-3 border-t px-4 py-1.5 text-muted-foreground text-xs sm:flex">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          <Kbd>←</Kbd>
          <Kbd>→</Kbd> desks
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd> details
        </span>
        <span className="flex items-center gap-1">
          <Kbd>Del</Kbd> release
        </span>
        <span className="flex items-center gap-1">
          <Kbd>⇧</Kbd> click or drag to select
        </span>
        <span className="flex items-center gap-1">
          <Kbd>F</Kbd> fit
        </span>
        <span className="flex items-center gap-1">
          <Kbd>1</Kbd>
          <Kbd>2</Kbd>
          <Kbd>3</Kbd> colour
        </span>
        <span className="flex items-center gap-1">
          <Kbd>PgUp</Kbd>
          <Kbd>PgDn</Kbd> floors
        </span>
        <span className="ml-auto hidden xl:inline">Drag to pan · Ctrl or ⌘ and scroll to zoom</span>
      </footer>

      {/* What is being dragged, and what dropping it here would mean */}
      <AnimatePresence>
        {drag && (
          <motion.div
            animate={{ opacity: 1, scale: 1 }}
            className="pointer-events-none absolute z-50 flex -translate-x-1/2 -translate-y-[calc(100%+14px)] flex-col items-center gap-1"
            exit={{ opacity: 0, scale: 0.96, transition: { duration: duration.fast } }}
            initial={reduce ? false : { opacity: 0, scale: 0.96 }}
            style={{ left: drag.x, top: drag.y }}
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            <span className={cn("flex max-w-56 items-center gap-2 rounded-lg border bg-popover py-1 pr-2.5 pl-1 text-sm shadow-lg", statusTone[toneOf(drag.member)], "border-(--tone)/40")}>
              <GradientAvatar name={memberOf(drag.member)?.name ?? drag.member} shape="square" size="sm" />
              <span className="truncate font-medium">{memberOf(drag.member)?.name}</span>
              {drag.kind === "desk" && <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{desks.find((d) => d.id === drag.from)?.label}</span>}
            </span>
            <AnimatePresence initial={false} mode="popLayout">
              {verdict && (
                <motion.span
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 font-medium text-xs shadow-sm",
                    !verdict.ok ? cn(statusTone.red, "bg-(--tone) text-primary-foreground") : verdict.good ? cn(statusTone.green, "bg-(--tone) text-primary-foreground") : verdict.good === false ? cn(statusTone.amber, "bg-(--tone) text-brand-ink") : "bg-foreground text-background",
                  )}
                  exit={{ opacity: 0, transition: { duration: duration.instant } }}
                  initial={reduce ? false : { opacity: 0, y: -3 }}
                  key={verdict.text}
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  {verdict.good && <UsersIcon className="size-3" />}
                  {verdict.text}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Toggles one legend key; with `solo`, shows only that key (or everything again). */
function toggleKey(h: Set<string>, key: string, solo?: string[]) {
  if (solo) {
    const only = solo.filter((k) => k !== key);
    return only.every((k) => h.has(k)) && !h.has(key) ? new Set<string>() : new Set(only);
  }
  const next = new Set(h);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

function Room({ zone: z, member, tone, mode, hidden }: { zone: PlannerZone; member?: PlannerMember; tone?: StatusTone; mode: Mode; hidden: boolean }) {
  const office = z.kind === "office";
  const look = office && mode === "member" && member && tone ? cn(statusTone[tone], "border-(--tone)/50 bg-(--tone)/8") : office && mode === "status" ? (member ? SEAT_LOOK.taken : SEAT_LOOK.free) : ZONE_LOOK[z.kind];
  return (
    <div className={cn("absolute rounded-xl border transition-[opacity,background-color,border-color] duration-(--duration-base)", look, hidden && "opacity-20")} style={{ height: z.h, left: z.x, top: z.y, width: z.w }}>
      <span className="absolute top-2.5 left-3 font-medium text-2xs text-muted-foreground uppercase tracking-wide">{z.name}</span>
      {office && (
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
          {member ? (
            <>
              <GradientAvatar name={member.name} shape="square" size="lg" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-foreground text-sm">{member.name}</span>
                <span className="block text-muted-foreground text-xs">{z.capacity} seats</span>
              </span>
            </>
          ) : (
            <span className="flex items-center gap-1.5 text-xs">
              <StatusDot tone="green" />
              <span className="text-foreground">Available</span>
              <span className="text-muted-foreground">· {z.capacity} seats</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function Occupancy({ counts, offices: [let_, total], reduce }: { counts: ReturnType<typeof countSeats>; offices: [number, number]; reduce: boolean }) {
  const all = counts.taken + counts.reserved + counts.free + counts.out || 1;
  const parts: { key: Seat; n: number; look: string }[] = [
    { key: "taken", look: "bg-foreground/45", n: counts.taken },
    { key: "reserved", look: cn(statusTone.amber, "bg-(--tone)"), n: counts.reserved },
    { key: "free", look: cn(statusTone.green, "bg-(--tone)/70"), n: counts.free },
    { key: "out", look: cn(statusTone.red, "bg-(--tone)/70"), n: counts.out },
  ];
  let at = 0;
  return (
    <div aria-label="Floor occupancy" className="flex items-center gap-3" role="group">
      <span className="flex items-baseline gap-0.5 font-semibold text-lg tabular-nums leading-none">
        <NumberTicker value={counts.pct} />
        <span className="text-muted-foreground text-xs">%</span>
      </span>
      <div className="relative h-1.5 w-28 overflow-hidden rounded-full bg-muted lg:w-40">
        {parts.map((p) => {
          const from = at;
          at += p.n / all;
          return (
            <motion.span
              animate={{ scaleX: p.n / all, x: `${from * 100}%` }}
              className={cn("absolute inset-0 origin-left", p.look)}
              initial={false}
              key={p.key}
              transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
            />
          );
        })}
      </div>
      <dl className="hidden items-center gap-3 text-xs md:flex">
        {SEATS.map((s) => (
          <div className={cn("flex items-center gap-1.5", !counts[s.id] && s.id !== "free" && "hidden")} key={s.id}>
            <StatusDot tone={s.tone} />
            <dt className="text-muted-foreground">{s.label}</dt>
            <dd className="font-medium tabular-nums">{counts[s.id]}</dd>
          </div>
        ))}
        {total > 0 && (
          <div className="flex items-center gap-1.5 border-l pl-3">
            <dt className="text-muted-foreground">Offices</dt>
            <dd className="font-medium tabular-nums">
              {let_}/{total}
            </dd>
          </div>
        )}
      </dl>
    </div>
  );
}

/** Who sits within a couple of desks in the same bay, most first. */
function nearby(d: PlannerDesk, all: PlannerDesk[]) {
  const counts = new Map<string, number>();
  for (const o of all) {
    if (o.id === d.id || !o.member || o.state === "out" || o.zone !== d.zone) continue;
    if (Math.hypot(o.x - d.x, o.y - d.y) <= 100) counts.set(o.member, (counts.get(o.member) ?? 0) + 1);
  }
  return [...counts].toSorted((a, b) => b[1] - a[1]);
}

interface DeskPanelProps {
  desk: PlannerDesk;
  member?: PlannerMember;
  members: PlannerMember[];
  tone?: StatusTone;
  toneOf: (id: string) => StatusTone;
  zone?: string;
  floorName: string;
  today: string;
  near: [string, number][];
  /** Members still waiting for desks here, first in the assign menu. */
  waiting: string[];
  onClose: () => void;
  onAssign: (member: string, hold: boolean) => void;
  onRelease: () => void;
  onMoveIn: () => void;
  onOut: (reason: string) => void;
  onFix: () => void;
  onNote: (note: string) => void;
}

function DeskPanel({ desk: d, member, members, tone, toneOf, zone, floorName, today, near, waiting, onClose, onAssign, onRelease, onMoveIn, onOut, onFix, onNote }: DeskPanelProps) {
  const reduce = useReducedMotion();
  const seat = seatOf(d);
  const [note, setNote] = React.useState(d.note ?? "");
  const [breaking, setBreaking] = React.useState(false);
  const [reason, setReason] = React.useState(REASONS[0]);
  const [other, setOther] = React.useState("");
  const days = Math.round(d.use * 22);
  const byName = (id: string) => members.find((m) => m.id === id)?.name ?? id;
  const assignMenu = (hold: boolean, label: React.ReactNode, variant: "default" | "outline") => (
    <Menu>
      <MenuTrigger render={<Button className="flex-1" size="sm" variant={variant} />}>{label}</MenuTrigger>
      <MemberList members={members} onPick={(m) => onAssign(m, hold)} waiting={waiting} />
    </Menu>
  );

  return (
    <>
      <div className="flex items-start gap-3 border-b p-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-xl tabular-nums tracking-tight">{d.label}</p>
          <p className="truncate text-muted-foreground text-xs">
            {zone ?? "Desk"} · Floor {floorName}
          </p>
        </div>
        <StatusPill tone={SEAT_TONE[seat]}>{SEATS.find((x) => x.id === seat)?.label}</StatusPill>
        <button aria-label="Close" className="focus-ring rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={onClose} type="button">
          <XIcon className="size-3.5" variant="stroke" />
        </button>
      </div>

      <div className="flex flex-col gap-5 p-4">
        {member && seat !== "out" ? (
          <div className="flex flex-col gap-2.5">
            <div className={cn("flex items-center gap-3 rounded-lg border border-(--tone)/30 bg-(--tone)/6 p-2.5", tone && statusTone[tone])}>
              <GradientAvatar name={member.name} shape="square" size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-sm">{member.name}</p>
                <p className="text-muted-foreground text-xs">{seat === "reserved" ? "Held, not moved in" : d.since ? `Since ${day(d.since)} · ${tenure(d.since, today)}` : "Assigned"}</p>
              </div>
            </div>
            <div className="flex gap-2">
              {seat === "reserved" && (
                <Button className="flex-1" onClick={onMoveIn} size="sm">
                  <CheckIcon className="size-3.5" variant="stroke" /> Moved in
                </Button>
              )}
              <Button className="flex-1" onClick={onRelease} size="sm" variant="outline">
                <UserMinusIcon className="size-3.5" /> {seat === "reserved" ? "Drop hold" : "Release"}
              </Button>
            </div>
          </div>
        ) : seat === "free" ? (
          <div className="flex gap-2">
            {assignMenu(
              false,
              <>
                <UserPlusIcon className="size-3.5" /> Assign
              </>,
              "default",
            )}
            {assignMenu(true, "Hold for…", "outline")}
          </div>
        ) : null}

        {seat === "out" ? (
          <div className={cn("flex flex-col gap-2 rounded-lg border border-(--tone)/30 bg-(--tone)/6 p-3", statusTone.red)}>
            <p className="flex items-center gap-2 font-medium text-sm">
              <WrenchIcon className="size-3.5 text-(--tone)" /> {d.reason ?? "Out of order"}
            </p>
            {d.member && <p className="text-muted-foreground text-xs">{byName(d.member)} gets it back once fixed.</p>}
            <Button onClick={onFix} size="sm" variant="outline">
              <CheckIcon className="size-3.5" variant="stroke" /> Back in service
            </Button>
          </div>
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            {breaking ? (
              <motion.form
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-col gap-2.5 rounded-lg border p-3"
                exit={{ opacity: 0, transition: { duration: duration.fast } }}
                initial={reduce ? false : { opacity: 0, y: -4 }}
                key="form"
                onSubmit={(e) => {
                  e.preventDefault();
                  onOut(reason === "Other" ? other.trim() || "Out of order" : reason);
                  setBreaking(false);
                }}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                <span className="font-medium text-xs">Reason</span>
                <div className="flex flex-wrap gap-1">
                  {[...REASONS, "Other"].map((r) => (
                    <button
                      aria-pressed={reason === r}
                      className={cn("focus-ring rounded-full border px-2 py-0.5 text-xs transition-colors", reason === r ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                      key={r}
                      onClick={() => setReason(r)}
                      type="button"
                    >
                      {r}
                    </button>
                  ))}
                </div>
                {reason === "Other" && <Input aria-label="Reason" onChange={(e) => setOther(e.target.value)} placeholder="What is wrong?" ref={focusOnMount} size="sm" value={other} />}
                <div className="flex gap-2">
                  <Button className="flex-1" size="sm" type="submit" variant="destructive">
                    Mark out of order
                  </Button>
                  <Button onClick={() => setBreaking(false)} size="sm" variant="ghost">
                    Cancel
                  </Button>
                </div>
              </motion.form>
            ) : (
              <motion.div animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: duration.fast } }} initial={reduce ? false : { opacity: 0 }} key="ask">
                <Button className="w-full" onClick={() => setBreaking(true)} size="sm" variant="ghost">
                  <BanIcon className="size-3.5" variant="stroke" /> Out of order…
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-muted-foreground text-xs">Used, last 30 days</span>
            <span className="font-semibold text-sm tabular-nums">{Math.round(d.use * 100)}%</span>
          </div>
          <div aria-hidden className="flex gap-0.5">
            {DAYS.map((i) => (
              <span className={cn("h-4 flex-1 rounded-[2px] transition-colors duration-(--duration-base)", i < days ? "bg-chart-scale-04" : "bg-muted")} key={i} />
            ))}
          </div>
          <span className="text-muted-foreground text-xs tabular-nums">
            {days} of 22 working days{d.use < 0.25 && seat === "taken" ? " · rarely used" : ""}
          </span>
        </div>

        {near.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground text-xs">Nearby</span>
            <ul className="flex flex-col gap-1">
              {near.slice(0, 4).map(([id, n]) => (
                <li className="flex items-center gap-2 text-xs" key={id}>
                  <span className={cn("size-2 shrink-0 rounded-full bg-(--tone)", statusTone[toneOf(id)])} />
                  <span className="min-w-0 flex-1 truncate">{byName(id)}</span>
                  <span className="text-muted-foreground tabular-nums">{n}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <label className="text-muted-foreground text-xs" htmlFor={`note-${d.id}`}>
            Note
          </label>
          <Textarea
            id={`note-${d.id}`}
            onBlur={() => note.trim() !== (d.note ?? "") && onNote(note.trim())}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") (e.target as HTMLTextAreaElement).blur();
            }}
            placeholder="Standing desk, dual monitors…"
            value={note}
          />
        </div>
      </div>
    </>
  );
}

const DAYS = Array.from({ length: 22 }, (_, i) => i);

function focusOnMount(el: HTMLInputElement | null) {
  el?.focus();
}

function carry(d: PlannerDesk, from: PlannerDesk): PlannerDesk {
  return { ...d, member: from.member, since: from.since, state: from.state === "reserved" ? "reserved" : undefined };
}

function vacate({ member: _m, since: _s, ...d }: PlannerDesk): PlannerDesk {
  return { ...d, state: undefined };
}

/** Members to pick from, the ones waiting for desks first. */
function MemberList({ members, waiting, onPick }: { members: PlannerMember[]; waiting: string[]; onPick: (id: string) => void }) {
  const sorted = members.toSorted((a, b) => a.name.localeCompare(b.name));
  const first = sorted.filter((m) => waiting.includes(m.id));
  const row = (m: PlannerMember) => (
    <MenuItem key={m.id} onSelect={() => onPick(m.id)}>
      <GradientAvatar name={m.name} shape="square" size="xs" /> <span className="truncate">{m.name}</span>
    </MenuItem>
  );
  return (
    <MenuContent className="max-h-72 w-64 overflow-y-auto">
      {first.length > 0 && (
        <MenuGroup>
          <MenuGroupLabel>Waiting for desks</MenuGroupLabel>
          {first.map(row)}
          <MenuSeparator />
        </MenuGroup>
      )}
      <MenuGroup>
        <MenuGroupLabel>All members</MenuGroupLabel>
        {sorted.filter((m) => !waiting.includes(m.id)).map(row)}
      </MenuGroup>
    </MenuContent>
  );
}
