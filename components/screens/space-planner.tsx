"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BanIcon, MaximizeIcon, MinusIcon, PlusIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { NumberTicker } from "@/components/base/number-ticker";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusDot, type StatusTone, statusTone } from "@/components/base/status-pill";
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

const DESK_W = 40;
const DESK_H = 28;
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
export function SpacePlanner({ locations, zones, desks: start, members, asks: _asks, today: _today, className }: SpacePlannerProps) {
  const reduce = useReducedMotion();
  const [desks] = React.useState(start);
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
    pan.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: view.x, y: view.y };
    setGlide(false);
    setPanning(true);
  };
  const onPortMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pan.current;
    if (!p || p.id !== e.pointerId) return;
    touched.current = true;
    setView((v) => ({ ...v, x: p.x + e.clientX - p.sx, y: p.y + e.clientY - p.sy }));
  };
  const onPortUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pan.current || pan.current.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - pan.current.sx, e.clientY - pan.current.sy) > 3;
    pan.current = null;
    setPanning(false);
    if (!moved) setCursor(null);
  };

  // ---- Floors ----
  const goFloor = (id: string) => {
    if (!loc || id === floorId) return;
    setFloorBy((all) => ({ ...all, [loc.id]: id }));
    setCursor(null);
    setHover(null);
    touched.current = false;
    fit(false, loc.floors.find((f) => f.id === id));
  };
  const goLocation = (id: string) => {
    const next = locations.find((l) => l.id === id);
    if (!next) return;
    setLocId(id);
    setCursor(null);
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
      if (e.key === "=" || e.key === "+" || e.key === "-") {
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
    } else if (e.key === "Escape") {
      if (hidden.size) setHidden(new Set());
      else if (cursor) {
        setCursor(null);
        root.current?.focus({ preventScroll: true });
      }
    }
  };

  const hovered = here.find((d) => d.id === hover);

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
                    const dim = hidden.has(keyOf(d));
                    return (
                      <button
                        aria-label={`${d.label}, ${seat === "free" ? "free" : seat === "out" ? "out of order" : `${seat === "reserved" ? "held for" : ""} ${m?.name ?? "member"}`}`}
                        className={cn(
                          "focus-ring absolute grid place-items-center rounded-[5px] border font-medium text-2xs tabular-nums transition-[opacity,box-shadow,background-color,border-color,color] duration-(--duration-base)",
                          lookOf(d),
                          dim && "opacity-15",
                          cursor === d.id && "z-10 ring-2 ring-ring ring-offset-1 ring-offset-card",
                        )}
                        data-desk={d.id}
                        key={d.id}
                        onClick={() => focusDesk(d.id)}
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
          <div className="absolute bottom-3 left-3 z-20 flex max-h-[45%] w-56 flex-col rounded-xl border bg-popover p-1.5 shadow-md">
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
          <div className="absolute right-3 bottom-3 z-20 flex items-center gap-0.5 rounded-xl border bg-popover p-1 shadow-md">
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
        <span className="ml-auto">Drag to pan · Ctrl or ⌘ and scroll to zoom</span>
      </footer>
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
