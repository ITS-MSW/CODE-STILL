"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BanIcon, Building2Icon, CheckIcon, GripVerticalIcon, MaximizeIcon, MinusIcon, PlusIcon, SearchIcon, SparklesIcon, UserMinusIcon, UserPlusIcon, UsersIcon, WrenchIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { NumberInput } from "@/components/base/number-input";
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
  /** Building showing on first render. */
  initialLocationId?: string;
  /** Floor showing on first render, in that building. */
  initialFloorId?: string;
  /** Desk colouring on first render. */
  initialColour?: PlannerColour;
  /** Fires when another building is opened. */
  onLocationChange?: (locationId: string) => void;
  /** Fires when another floor is opened. */
  onFloorChange?: (locationId: string, floorId: string) => void;
  /** Fires when the desk colouring changes. */
  onColourChange?: (colour: PlannerColour) => void;
  /** Fires after any desk change (assign, hold, move in, release, move, swap, out of order, back in service, note, and their undo) with every desk that changed, in full. */
  onDesksChange?: (desks: PlannerDesk[]) => void;
  /** Fires when placing desks or letting an office counts desks off a waiting member, or an undo puts them back, with the asks that changed. */
  onAsksChange?: (asks: DeskAsk[]) => void;
  /** Fires when an office is let (member id) or freed (null), and when an undo reverses that. */
  onOfficeLet?: (officeId: string, member: string | null) => void;
  className?: string;
}

/** How desks are coloured: by member, by availability or by usage. */
export type PlannerColour = "member" | "status" | "use";
type Mode = PlannerColour;
type Snapshot = { desks: PlannerDesk[]; asks: DeskAsk[]; lets: Lets };
type Seat = "free" | "taken" | "reserved" | "out";
type View = { x: number; y: number; k: number };
type Payload = { kind: "ask"; ask: string; member: string } | { kind: "desk"; from: string; member: string };
type Drag = Payload & { x: number; y: number; over: string | null };
type Verdict = { ok: boolean; text: string; good?: boolean; ids: string[] };
type Lets = Record<string, string | null>;
/** A block of free desks that fits a request, with how well it fits. */
type Spot = { id: string; floor: string; zone: string; ids: string[]; score: number; reasons: string[]; box: { x: number; y: number; w: number; h: number } };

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

/** Changes just these desks, leaving every other desk object as it was. */
function edit(ids: Iterable<string>, fn: (d: PlannerDesk) => PlannerDesk) {
  const set = new Set(ids);
  return (all: PlannerDesk[]) => all.map((d) => (set.has(d.id) ? fn(d) : d));
}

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

/** The desk or office under the pointer, through anything that does not take pointer events. */
function targetAt(x: number, y: number) {
  const el = document.elementsFromPoint(x, y).find((e) => e instanceof HTMLElement && (e.dataset.desk || e.dataset.office)) as HTMLElement | undefined;
  return el?.dataset.desk ?? el?.dataset.office ?? null;
}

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
export function SpacePlanner({
  locations,
  zones,
  desks: start,
  members,
  asks: startAsks,
  today,
  initialLocationId,
  initialFloorId,
  initialColour = "member",
  onLocationChange,
  onFloorChange,
  onColourChange,
  onDesksChange,
  onAsksChange,
  onOfficeLet,
  className,
}: SpacePlannerProps) {
  const reduce = useReducedMotion();
  const [desks, setDesks] = React.useState(start);
  const [asks, setAsks] = React.useState(startAsks);
  const [lets, setLets] = React.useState<Lets>({});
  const [past, setPast] = React.useState<Snapshot[]>([]);
  const [officeId, setOfficeId] = React.useState<string | null>(null);
  const [finder, setFinder] = React.useState<{ n: number; member: string | null } | null>(null);
  const [hot, setHot] = React.useState<string | null>(null);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo: boolean } | null>(null);
  const [panel, setPanel] = React.useState(false);
  const [chosen, setChosen] = React.useState<Set<string>>(new Set());
  const [drag, setDrag] = React.useState<Drag | null>(null);
  const [lasso, setLasso] = React.useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const [spot, setSpot] = React.useState<string | null>(null);
  const [locId, setLocId] = React.useState(initialLocationId ?? locations[0]?.id ?? "");
  const [floorBy, setFloorBy] = React.useState<Record<string, string>>(() => {
    const at = initialLocationId ?? locations[0]?.id;
    return at && initialFloorId ? { [at]: initialFloorId } : {};
  });
  const [mode, setMode] = React.useState<Mode>(initialColour);
  const [hidden, setHidden] = React.useState<Set<string>>(new Set());
  const [view, setView] = React.useState<View>({ k: 0.6, x: 0, y: 0 });
  const [glide, setGlide] = React.useState(false);
  const [panning, setPanning] = React.useState(false);
  const [cursor, setCursor] = React.useState<string | null>(null);
  const [hover, setHover] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const port = React.useRef<HTMLDivElement>(null);
  const touched = React.useRef(false);
  const pan = React.useRef<{ id: number; sx: number; sy: number; x: number; y: number; office?: string } | null>(null);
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
  const rooms = zones.filter((z) => z.floor === floorId).map((z) => (z.kind === "office" && z.id in lets ? { ...z, member: lets[z.id] ?? undefined } : z));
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
  const holder = (l: Lets, id: string) => (id in l ? (l[id] ?? null) : (zones.find((z) => z.id === id)?.member ?? null));
  /** Tells the host what moved between two states: untouched desks and asks keep their objects. */
  const report = (from: Snapshot, to: Snapshot) => {
    const was = new Map(from.desks.map((d) => [d.id, d]));
    const changed = to.desks.filter((d) => was.get(d.id) !== d);
    if (changed.length) onDesksChange?.(changed);
    const asked = new Map(from.asks.map((a) => [a.id, a]));
    const counted = to.asks.filter((a) => asked.get(a.id) !== a);
    if (counted.length) onAsksChange?.(counted);
    for (const id of new Set([...Object.keys(from.lets), ...Object.keys(to.lets)])) {
      const after = holder(to.lets, id);
      if (holder(from.lets, id) !== after) onOfficeLet?.(id, after);
    }
  };
  const commit = (text: string, next?: (all: PlannerDesk[]) => PlannerDesk[], nextAsks?: (all: DeskAsk[]) => DeskAsk[], nextLets?: (all: Lets) => Lets) => {
    const before: Snapshot = { asks, desks, lets };
    const after: Snapshot = { asks: nextAsks ? nextAsks(asks) : asks, desks: next ? next(desks) : desks, lets: nextLets ? nextLets(lets) : lets };
    setPast((p) => [...p.slice(-49), before]);
    setDesks(after.desks);
    setAsks(after.asks);
    setLets(after.lets);
    report(before, after);
    say(text, true);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast((p) => p.slice(0, -1));
    setDesks(last.desks);
    setAsks(last.asks);
    setLets(last.lets);
    report({ asks, desks, lets }, last);
    say("Undone");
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

  // ---- Offices ----
  const openOffice = (id: string) => {
    setOfficeId(id);
    setPanel(false);
  };
  /** Lets a whole office, counting its seats off the member's ask here. */
  const letOffice = (office: PlannerZone, member: string, askId?: string) => {
    const ask = asks.find((a) => (askId ? a.id === askId : a.member === member && a.location === loc?.id && a.desks > 0));
    const take = Math.min(ask?.desks ?? 0, office.capacity ?? 0);
    commit(
      `${office.name} let to ${memberOf(member)?.name ?? "member"}`,
      undefined,
      ask ? (all) => all.map((a) => (a.id === ask.id ? { ...a, desks: a.desks - take } : a)) : undefined,
      (l) => ({ ...l, [office.id]: member }),
    );
  };

  // ---- Find space ----
  const toggleFinder = () => {
    setFinder((f) => (f ? null : { member: null, n: asks.find((a) => a.location === loc?.id && a.desks > 0)?.desks ?? 2 }));
    setHot(null);
  };
  /** Goes to a block of desks and picks them, ready to assign. */
  const pickSpot = (sp: Spot) => {
    const el = port.current;
    if (!el) return;
    const same = sp.floor === floorId;
    if (!same) goFloor(sp.floor);
    const { width, height } = el.getBoundingClientRect();
    const k = clamp(Math.min(width / (sp.box.w + 480), height / (sp.box.h + 360), 1.6), 0.6, MAX_K);
    touched.current = true;
    setGlide(same && !reduce);
    setView({ k, x: width / 2 - (sp.box.x + sp.box.w / 2) * k, y: height / 2 - (sp.box.y + sp.box.h / 2) * k });
    setChosen(new Set(sp.ids));
    setCursor(sp.ids[0] ?? null);
    setPanel(false);
    setOfficeId(null);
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
    pan.current = { id: e.pointerId, office: (e.target as HTMLElement).closest<HTMLElement>("[data-office]")?.dataset.office, sx: e.clientX, sy: e.clientY, x: view.x, y: view.y };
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
    const office = pan.current.office;
    pan.current = null;
    setPanning(false);
    if (!moved) {
      setCursor(null);
      setChosen(new Set());
      if (office) openOffice(office);
      else setOfficeId(null);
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
    const office = rooms.find((z) => z.id === id && z.kind === "office");
    if (office) {
      if (p.kind === "desk") return { ids: [], ok: false, text: "Offices are let whole" };
      if (office.member) return { ids: [], ok: false, text: `Let to ${memberOf(office.member)?.name ?? "a member"}` };
      const left = asks.find((a) => a.id === p.ask)?.desks ?? 1;
      const cap = office.capacity ?? 1;
      return { good: cap >= left ? true : undefined, ids: [], ok: true, text: cap >= left ? `${cap} seats, room for all ${left}` : `${cap} seats · ${left - cap} still to place` };
    }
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
    const office = rooms.find((z) => z.id === id && z.kind === "office");
    if (office && p.kind === "ask") {
      letOffice(office, p.member, p.ask);
      return;
    }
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
    setDrag({ ...g.payload, over: targetAt(e.clientX, e.clientY), x: e.clientX - r.left, y: e.clientY - r.top });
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
    const over = e.type === "pointerup" ? targetAt(e.clientX, e.clientY) : null;
    if (over) drop(g.payload, over);
  };


  // ---- Floors ----
  const goFloor = (id: string) => {
    if (!loc || id === floorId) return;
    setFloorBy((all) => ({ ...all, [loc.id]: id }));
    onFloorChange?.(loc.id, id);
    setCursor(null);
    setChosen(new Set());
    setOfficeId(null);
    setHover(null);
    touched.current = false;
    fit(false, loc.floors.find((f) => f.id === id));
  };
  const goLocation = (id: string) => {
    const next = locations.find((l) => l.id === id);
    if (!next) return;
    if (id !== loc?.id) onLocationChange?.(id);
    setLocId(id);
    setCursor(null);
    setChosen(new Set());
    setOfficeId(null);
    setHot(null);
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
    if (m !== mode) onColourChange?.(m);
    setMode(m);
    setHidden(new Set());
  };

  const focusDesk = (id: string) => {
    setCursor(id);
    requestAnimationFrame(() => port.current?.querySelector<HTMLElement>(`[data-desk="${id}"]`)?.focus({ preventScroll: true }));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, [contenteditable], [role=menu], [role=listbox]");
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
    } else if (e.key === "s" || e.key === "S") {
      e.preventDefault();
      toggleFinder();
    } else if (e.key === "f" || e.key === "F") {
      e.preventDefault();
      touched.current = false;
      fit(true);
    } else if (e.key === "=" || e.key === "+") {
      e.preventDefault();
      zoomBy(1.25);
    } else if (e.key === "-") {
      e.preventDefault();
      zoomBy(1 / 1.25);
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      e.preventDefault();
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
      // Something below always closes or clears; when nothing is left, Esc goes on to the page.
      if (drag || chosen.size || officeId || (panel && cursor) || finder || hidden.size || cursor) e.preventDefault();
      if (drag) {
        grab.current = null;
        dragged.current = true;
        setDrag(null);
        return;
      }
      if (chosen.size) setChosen(new Set());
      else if (officeId) {
        setOfficeId(null);
        root.current?.focus({ preventScroll: true });
      } else if (panel && cursor) {
        setPanel(false);
        focusDesk(cursor);
      } else if (finder) {
        setFinder(null);
        setHot(null);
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
  const openRoom = openDesk ? undefined : rooms.find((z) => z.id === officeId);
  const spots = finder ? findSpace(desks, loc?.floors ?? [], finder.n, finder.member) : [];
  const floorSpots = spots.filter((sp) => sp.floor === floorId).slice(0, 3);
  const biggest = finder && !spots.length ? largestBlock(desks, loc?.floors ?? []) : { size: 0 };
  const elsewhere = finder ? locations.filter((l) => l.id !== loc?.id).map((l) => ({ best: findSpace(desks, l.floors, finder.n, finder.member)[0], l })) : [];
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
        <Button aria-pressed={!!finder} className="ml-auto hidden lg:inline-flex" onClick={toggleFinder} size="sm" variant={finder ? "secondary" : "default"}>
          <SearchIcon className="size-3.5" /> Find space <Kbd className="ml-0.5">S</Kbd>
        </Button>
        <SegmentedControl aria-label="Colour by" onValueChange={(v) => v && pickMode(v as Mode)} value={mode}>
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
          <ContentSwap className="flex min-h-0 flex-1 flex-col" id={finder ? "finder" : "asks"}>
            {finder ? (
              <>
                <div className="flex h-11 shrink-0 items-center justify-between border-b px-4">
                  <span className="flex items-center gap-2 font-semibold text-sm">
                    <SparklesIcon className="size-3.5 text-primary" /> Find space
                  </span>
                  <button aria-label="Close find space" className="focus-ring rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={toggleFinder} type="button">
                    <XIcon className="size-3.5" variant="stroke" />
                  </button>
                </div>
                <div className="flex shrink-0 flex-col gap-2.5 border-b p-3">
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-muted-foreground text-xs">Desks together</span>
                    <NumberInput aria-label="Desks together" className="w-24" max={24} min={1} onValueChange={(v) => setFinder((f) => f && { ...f, n: v ?? 1 })} value={finder.n} />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-muted-foreground text-xs">Near</span>
                    <Menu>
                      <MenuTrigger render={<Button className="max-w-36 justify-start" size="sm" variant="outline" />}>
                        {finder.member ? (
                          <>
                            <GradientAvatar name={memberOf(finder.member)?.name ?? finder.member} shape="square" size="xs" />
                            <span className="truncate">{memberOf(finder.member)?.name}</span>
                          </>
                        ) : (
                          "Any team"
                        )}
                      </MenuTrigger>
                      <MemberList members={members} onPick={(m) => setFinder((f) => f && { ...f, member: m })} waiting={waitingHere.filter((a) => a.desks > 0).map((a) => a.member)} />
                    </Menu>
                    {finder.member && (
                      <Button aria-label="Any team" onClick={() => setFinder((f) => f && { ...f, member: null })} size="icon-xs" variant="ghost">
                        <XIcon className="size-3" variant="stroke" />
                      </Button>
                    )}
                  </div>
                  {waitingHere.some((a) => a.desks > 0) && (
                    <div className="scrollbar-none -mx-3 flex gap-1 overflow-x-auto overflow-y-hidden px-3">
                      {waitingHere
                        .filter((a) => a.desks > 0)
                        .map((a) => {
                          const on = finder.member === a.member && finder.n === a.desks;
                          return (
                            <button
                              aria-pressed={on}
                              className={cn("focus-ring shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs transition-colors", on ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                              key={a.id}
                              onClick={() => setFinder({ member: a.member, n: a.desks })}
                              type="button"
                            >
                              {memberOf(a.member)?.name.split(" ")[0]} · {a.desks}
                            </button>
                          );
                        })}
                    </div>
                  )}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto p-2">
                  <ContentSwap className="flex flex-col gap-4" id={`${finder.n}-${finder.member}-${loc?.id}`}>
                    {spots.length ? (
                      <ol aria-label="Best blocks" className="flex flex-col gap-1.5">
                        {spots.slice(0, 6).map((sp, i) => {
                          const fl = loc?.floors.find((f) => f.id === sp.floor);
                          const labels = sp.ids.map((id) => desks.find((d) => d.id === id)?.label ?? "").toSorted();
                          return (
                            <li
                              className={cn("flex flex-col gap-1.5 rounded-lg border p-2.5 transition-colors duration-(--duration-fast)", hot === sp.id ? "border-primary/50 bg-primary/5" : "bg-card hover:border-foreground/20")}
                              key={sp.id}
                              onPointerEnter={() => setHot(sp.id)}
                              onPointerLeave={() => setHot((h) => (h === sp.id ? null : h))}
                            >
                              <button className="focus-ring flex items-start gap-2.5 rounded text-left" onBlur={() => setHot(null)} onClick={() => pickSpot(sp)} onFocus={() => setHot(sp.id)} type="button">
                                <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full font-semibold text-2xs tabular-nums", i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{i + 1}</span>
                                <span className="min-w-0 flex-1">
                                  <span className="block truncate font-medium text-sm">
                                    Floor {fl?.name} · {zones.find((z) => z.id === sp.zone)?.name}
                                  </span>
                                  <span className="block truncate text-muted-foreground text-xs tabular-nums">{labels.length <= 3 ? labels.join(", ") : `${labels[0]} to ${labels.at(-1)}`}</span>
                                </span>
                                <span className={cn("font-semibold text-sm tabular-nums", sp.score >= 80 ? "text-success" : sp.score >= 60 ? "text-foreground" : "text-muted-foreground")}>{sp.score}</span>
                              </button>
                              {sp.reasons.length > 0 && (
                                <div className="flex flex-wrap gap-1 pl-7.5">
                                  {sp.reasons.map((r) => (
                                    <span className="rounded-full bg-muted px-1.5 text-2xs text-muted-foreground" key={r}>
                                      {r}
                                    </span>
                                  ))}
                                </div>
                              )}
                              {finder.member && (
                                <Button className="ml-7.5" onClick={() => finder.member && assign(sp.ids, finder.member)} size="xs" variant="secondary">
                                  <UserPlusIcon className="size-3" /> Assign to {memberOf(finder.member)?.name.split(" ")[0]}
                                </Button>
                              )}
                            </li>
                          );
                        })}
                      </ol>
                    ) : (
                      <div className="flex flex-col items-center gap-2 px-2 py-8 text-center text-sm">
                        <span className="text-muted-foreground">
                          No {finder.n} free desks together at {loc?.name}.
                        </span>
                        {biggest.size > 0 && (
                          <Button onClick={() => setFinder((f) => f && { ...f, n: biggest.size })} size="sm" variant="outline">
                            Show the block of {biggest.size}
                          </Button>
                        )}
                      </div>
                    )}
                    {elsewhere.length > 0 && (
                      <div className="flex flex-col gap-1">
                        <span className="px-1 text-muted-foreground text-xs">Other buildings</span>
                        {elsewhere.map(({ l, best }) => (
                          <button
                            className="focus-ring flex items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-xs hover:bg-accent disabled:pointer-events-none disabled:opacity-50"
                            disabled={!best}
                            key={l.id}
                            onClick={() => goLocation(l.id)}
                            type="button"
                          >
                            <Building2Icon className="size-3.5 text-muted-foreground" />
                            <span className="min-w-0 flex-1 truncate">{l.name}</span>
                            <span className="text-muted-foreground tabular-nums">{best ? `Floor ${l.floors.find((f) => f.id === best.floor)?.name} · ${best.score}` : "No room"}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </ContentSwap>
                </div>
              </>
            ) : (
              <>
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
                                if (e.key === "Enter" && !done) {
                                  e.preventDefault();
                                  if (n) place();
                                  else setFinder({ member: a.member, n: a.desks });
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
                                <motion.div animate={{ opacity: 1, y: 0 }} key="assign" exit={{ opacity: 0, transition: { duration: duration.fast } }} initial={reduce ? false : { opacity: 0, y: -4 }} transition={{ duration: duration.base, ease: ease.out }}>
                                  <Button className="w-full" onClick={place} size="xs" variant="secondary">
                                    Assign {n} selected
                                  </Button>
                                </motion.div>
                              )}
                              {n === 0 && !done && (
                                <motion.div animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: duration.fast } }} initial={reduce ? false : { opacity: 0, y: -4 }} key="find" transition={{ duration: duration.base, ease: ease.out }}>
                                  <Button className="w-full text-muted-foreground" onClick={() => setFinder({ member: a.member, n: a.desks })} size="xs" variant="ghost">
                                    <SparklesIcon className="size-3" /> Find {a.desks === 1 ? "a desk" : `${a.desks} together`}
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
              </>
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
                    <Room
                      active={officeId === z.id}
                      hidden={(mode === "member" && !!z.member && hidden.has(z.member)) || (!!spotlight && !!z.member && z.member !== spotlight)}
                      key={z.id}
                      member={memberOf(z.member)}
                      mode={mode}
                      onOpen={() => openOffice(z.id)}
                      target={drag?.over === z.id ? (verdict?.ok ? "ok" : "no") : drag?.kind === "ask" && z.kind === "office" && !z.member ? "maybe" : undefined}
                      tone={z.member ? toneOf(z.member) : undefined}
                      zone={z}
                    />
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
                          setOfficeId(null);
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
                  <AnimatePresence>
                    {floorSpots.map((sp) => {
                      const on = hot === sp.id;
                      return (
                        <motion.div
                          animate={{ opacity: 1, scale: 1 }}
                          className={cn("pointer-events-none absolute z-20 rounded-2xl border-2 border-primary/60 border-dashed transition-[background-color,border-color] duration-(--duration-base)", on && "border-primary border-solid bg-primary/6")}
                          exit={{ opacity: 0, transition: { duration: duration.fast } }}
                          initial={reduce ? false : { opacity: 0, scale: 0.97 }}
                          key={sp.id}
                          style={{ height: sp.box.h + 28, left: sp.box.x - 10, top: sp.box.y - 14, width: sp.box.w + 20 }}
                          transition={{ duration: duration.slow, ease: ease.out }}
                        >
                          <span className="absolute -top-3 left-3 flex h-5 items-center rounded-full bg-primary px-2 font-semibold text-2xs text-primary-foreground tabular-nums shadow-sm">
                            {spots.indexOf(sp) + 1} · {sp.score}
                          </span>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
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
          <div className={cn("absolute bottom-3 z-20 flex items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-md transition-[right] duration-(--duration-slow) ease-out", openDesk || openRoom ? "right-[19.75rem]" : "right-3")}>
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
            {(openDesk || openRoom) && (
              <motion.aside
                animate={{ opacity: 1, x: 0 }}
                aria-label={openDesk ? `Desk ${openDesk.label}` : openRoom?.name}
                className="absolute inset-y-3 right-3 z-30 flex w-76 flex-col overflow-y-auto rounded-xl border bg-popover shadow-lg"
                exit={{ opacity: 0, transition: { duration: duration.fast }, x: 12 }}
                initial={reduce ? false : { opacity: 0, x: 12 }}
                transition={{ duration: duration.slow, ease: ease.out }}
              >
                <ContentSwap className="flex flex-col" id={openDesk?.id ?? openRoom?.id ?? ""}>
                  {openRoom && (
                    <OfficePanel
                      floorName={floor?.name ?? ""}
                      member={memberOf(openRoom.member)}
                      members={members}
                      onClose={() => {
                        setOfficeId(null);
                        root.current?.focus({ preventScroll: true });
                      }}
                      onEnd={() => commit(`${openRoom.name} is free again`, undefined, undefined, (l) => ({ ...l, [openRoom.id]: null }))}
                      onLet={(m) => letOffice(openRoom, m)}
                      tone={openRoom.member ? toneOf(openRoom.member) : undefined}
                      waiting={waitingHere.filter((a) => a.desks > 0)}
                      zone={openRoom}
                    />
                  )}
                  {openDesk && (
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
                  )}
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

      <footer className="scrollbar-none hidden items-center gap-3 overflow-x-auto overflow-y-hidden whitespace-nowrap border-t px-4 py-1.5 text-muted-foreground text-xs sm:flex [&>span]:shrink-0">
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
          <Kbd>S</Kbd> find space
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

function Room({
  zone: z,
  member,
  tone,
  mode,
  hidden,
  active,
  target,
  onOpen,
}: {
  zone: PlannerZone;
  member?: PlannerMember;
  tone?: StatusTone;
  mode: Mode;
  hidden: boolean;
  active: boolean;
  target?: "ok" | "no" | "maybe";
  onOpen: () => void;
}) {
  const office = z.kind === "office";
  const look = office && mode === "member" && member && tone ? cn(statusTone[tone], "border-(--tone)/50 bg-(--tone)/8") : office && mode === "status" ? (member ? SEAT_LOOK.taken : SEAT_LOOK.free) : ZONE_LOOK[z.kind];
  const ring = target === "ok" ? "ring-2 ring-success" : target === "no" ? "ring-2 ring-destructive" : target === "maybe" ? "ring-1 ring-success/50" : active ? "ring-2 ring-foreground/70" : "";
  const className = cn("absolute rounded-xl border text-left transition-[opacity,background-color,border-color,box-shadow] duration-(--duration-base)", look, ring, hidden && "opacity-20", office && "focus-ring hover:border-foreground/30");
  const style = { height: z.h, left: z.x, top: z.y, width: z.w };
  if (office)
    return (
      <button aria-label={`${z.name}, ${member ? `let to ${member.name}` : "available"}, ${z.capacity ?? 0} seats`} className={className} data-office={z.id} onClick={onOpen} style={style} type="button">
        <RoomInside member={member} zone={z} />
      </button>
    );
  return (
    <div className={className} style={style}>
      <RoomInside member={member} zone={z} />
    </div>
  );
}

function RoomInside({ zone: z, member }: { zone: PlannerZone; member?: PlannerMember }) {
  const office = z.kind === "office";
  return (
    <>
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
    </>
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

/** Two free desks are neighbours when they share a bay and sit side by side, opposite or diagonal. */
const touching = (a: PlannerDesk, b: PlannerDesk) => a.zone === b.zone && Math.abs(a.x - b.x) <= PITCH + 2 && Math.abs(a.y - b.y) <= DESK_H + 4;

/** How spread out a set of desks is: the sum of distances to their middle. */
function spread(list: { x: number; y: number }[]) {
  const cx = list.reduce((n, d) => n + d.x, 0) / list.length;
  const cy = list.reduce((n, d) => n + d.y, 0) / list.length;
  return list.reduce((n, d) => n + Math.hypot(d.x - cx, d.y - cy), 0);
}

/** The spread of a perfect block of n desks in facing pairs. */
function ideal(n: number) {
  return spread(Array.from({ length: n }, (_, i) => ({ x: Math.floor(i / 2) * PITCH, y: (i % 2) * (DESK_H + 2) })));
}

/** Free desks split into touching groups. */
function groups(free: PlannerDesk[]) {
  const seen = new Set<string>();
  const out: PlannerDesk[][] = [];
  for (const s of free) {
    if (seen.has(s.id)) continue;
    seen.add(s.id);
    const group: PlannerDesk[] = [];
    const queue = [s];
    for (let d = queue.pop(); d; d = queue.pop()) {
      group.push(d);
      for (const o of free) {
        if (seen.has(o.id) || !touching(d, o)) continue;
        seen.add(o.id);
        queue.push(o);
      }
    }
    out.push(group);
  }
  return out;
}

/** Grows a block of n desks from a seed, always taking the touching desk nearest its middle. */
function grow(seed: PlannerDesk, group: PlannerDesk[], n: number) {
  const block = [seed];
  const rest = group.filter((d) => d !== seed);
  while (block.length < n) {
    const cx = block.reduce((t, d) => t + d.x, 0) / block.length;
    const cy = block.reduce((t, d) => t + d.y, 0) / block.length;
    let best: PlannerDesk | undefined;
    let gap = Number.POSITIVE_INFINITY;
    for (const d of rest) {
      if (!block.some((b) => touching(b, d))) continue;
      const g = Math.hypot(d.x - cx, (d.y - cy) * 1.2);
      if (g < gap) {
        gap = g;
        best = d;
      }
    }
    if (!best) return null;
    block.push(best);
    rest.splice(rest.indexOf(best), 1);
  }
  return block;
}

/**
 * The best blocks of n free desks in a building, scored out of 100:
 * how tight the block is, how close it sits to the member's team (when
 * there is one), how few other teams it borders, and how much room it
 * leaves to grow.
 */
function findSpace(all: PlannerDesk[], floors: PlannerFloor[], n: number, member: string | null): Spot[] {
  const out: Spot[] = [];
  const best = ideal(n);
  const teamAnywhere = !!member && all.some((d) => d.member === member && floors.some((f) => f.id === d.floor));
  for (const f of floors) {
    const free = all.filter((d) => d.floor === f.id && seatOf(d) === "free");
    const team = member ? all.filter((d) => d.floor === f.id && d.member === member && d.state !== "out") : [];
    const others = all.filter((d) => d.floor === f.id && d.member && d.member !== member && d.state !== "out");
    for (const group of groups(free)) {
      if (group.length < n) continue;
      const scored = new Map<string, Spot>();
      for (const seed of group) {
        const block = grow(seed, group, n);
        if (!block) continue;
        const ids = block.map((d) => d.id).toSorted();
        const key = ids.join(",");
        if (scored.has(key)) continue;
        const tight = n === 1 ? 1 : Math.min(1, best / spread(block));
        const near = team.length ? Math.min(...team.flatMap((t) => block.map((d) => Math.hypot(d.x - t.x, d.y - t.y)))) : Number.POSITIVE_INFINITY;
        const teamFit = !member ? 0 : team.length ? (near <= 60 ? 1 : near <= 120 ? 0.8 : Math.max(0, 0.8 - (near - 120) / 500)) : teamAnywhere ? 0.15 : 0.5;
        const left = group.length - n;
        const room = Math.min(1, left / (n * 3));
        const strangers = others.filter((o) => block.some((b) => touching(b, o))).length;
        const calm = 1 - Math.min(1, strangers / (n + 2));
        const score = Math.round((member ? 0.45 * tight + 0.35 * teamFit + 0.1 * room + 0.1 * calm : 0.6 * tight + 0.2 * room + 0.2 * calm) * 100);
        const reasons = [
          member && near <= 60 && "Next to the team",
          member && near > 60 && near <= 120 && "Across from the team",
          member && !team.length && teamAnywhere && "Team on another floor",
          tight >= 0.95 && n > 1 && "Tight block",
          strangers === 0 && "No other teams beside it",
          left >= n && `Room for ${left} more`,
        ].filter((r): r is string => !!r);
        const xs = block.map((d) => d.x);
        const ys = block.map((d) => d.y);
        const box = { h: Math.max(...ys) - Math.min(...ys) + DESK_H, w: Math.max(...xs) - Math.min(...xs) + DESK_W, x: Math.min(...xs), y: Math.min(...ys) };
        scored.set(key, { box, floor: f.id, id: `${f.id}:${key}`, ids, reasons, score, zone: block[0].zone });
      }
      // Up to two blocks per group that do not share a desk.
      const taken = new Set<string>();
      let kept = 0;
      for (const sp of [...scored.values()].toSorted((a, b) => b.score - a.score)) {
        if (kept === 2) break;
        if (sp.ids.some((id) => taken.has(id))) continue;
        for (const id of sp.ids) taken.add(id);
        out.push(sp);
        kept++;
      }
    }
  }
  return out.toSorted((a, b) => b.score - a.score);
}

/** The largest group of touching free desks in a building. */
function largestBlock(all: PlannerDesk[], floors: PlannerFloor[]) {
  let size = 0;
  for (const f of floors) for (const g of groups(all.filter((d) => d.floor === f.id && seatOf(d) === "free"))) size = Math.max(size, g.length);
  return { size };
}

interface OfficePanelProps {
  zone: PlannerZone;
  member?: PlannerMember;
  members: PlannerMember[];
  tone?: StatusTone;
  floorName: string;
  /** Asks open at this building. */
  waiting: DeskAsk[];
  onClose: () => void;
  onLet: (member: string) => void;
  onEnd: () => void;
}

function OfficePanel({ zone: z, member, members, tone, floorName, waiting, onClose, onLet, onEnd }: OfficePanelProps) {
  const cap = z.capacity ?? 0;
  const fits = waiting.filter((a) => a.desks <= cap).toSorted((a, b) => b.desks - a.desks);
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name ?? id;
  return (
    <>
      <div className="flex items-start gap-3 border-b p-4">
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-xl tracking-tight">{z.name}</p>
          <p className="truncate text-muted-foreground text-xs">Private office · Floor {floorName}</p>
        </div>
        <StatusPill tone={member ? "gray" : "green"}>{member ? "Let" : "Available"}</StatusPill>
        <button aria-label="Close" className="focus-ring rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={onClose} type="button">
          <XIcon className="size-3.5" variant="stroke" />
        </button>
      </div>
      <div className={cn("flex flex-col gap-5 p-4", tone && statusTone[tone])}>
        <div className="flex flex-col gap-2">
          <p className="flex items-baseline gap-1.5">
            <span className="font-semibold text-2xl tabular-nums">{cap}</span>
            <span className="text-muted-foreground text-sm">{cap === 1 ? "seat" : "seats"}</span>
          </p>
          <div aria-hidden className="flex flex-wrap gap-1">
            {DAYS.slice(0, Math.min(cap, 22)).map((i) => (
              <span className={cn("h-2.5 w-4 rounded-full transition-colors duration-(--duration-slow)", member ? "bg-(--tone)/60" : "border border-border-strong border-dashed")} key={i} />
            ))}
          </div>
        </div>
        {member ? (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center gap-3 rounded-lg border border-(--tone)/30 bg-(--tone)/6 p-2.5">
              <GradientAvatar name={member.name} shape="square" size="lg" />
              <p className="min-w-0 flex-1 truncate font-medium text-sm">{member.name}</p>
            </div>
            <Button onClick={onEnd} size="sm" variant="destructive-outline">
              <UserMinusIcon className="size-3.5" /> End the let
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <Menu>
              <MenuTrigger render={<Button size="sm" />}>
                <UserPlusIcon className="size-3.5" /> Let to…
              </MenuTrigger>
              <MemberList members={members} onPick={onLet} waiting={fits.map((a) => a.member)} />
            </Menu>
            {fits.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground text-xs">Waiting, would fit</span>
                <ul className="flex flex-col gap-1">
                  {fits.map((a) => (
                    <li className="flex items-center gap-2 text-sm" key={a.id}>
                      <GradientAvatar name={nameOf(a.member)} shape="square" size="sm" />
                      <span className="min-w-0 flex-1 truncate">{nameOf(a.member)}</span>
                      <span className="text-muted-foreground text-xs tabular-nums">{a.desks}</span>
                      <Button onClick={() => onLet(a.member)} size="xs" variant="ghost">
                        Let
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
