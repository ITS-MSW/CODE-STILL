"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { CheckIcon, CircleAlertIcon, ClockIcon, MinusIcon, PlusIcon, UsersIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface Room {
  id: string;
  name: string;
  floor: string;
  seats: number;
  /** Equipment in the room. */
  has: string[];
}

export interface RoomBooking {
  id: string;
  room: string;
  /** Minutes from midnight. */
  start: number;
  end: number;
  title: string;
  who: string;
  people: number;
  /** Someone checked in at the door. Unclaimed bookings release 10 minutes in. */
  checkedIn?: boolean;
}

export interface RoomLocation {
  id: string;
  name: string;
  rooms: Room[];
  bookings: RoomBooking[];
}

export interface RoomBoardProps {
  locations: RoomLocation[];
  date: string;
  /** Minutes from midnight. */
  opens: number;
  closes: number;
  now: number;
  /** Location shown first, for restoring the view after a remount. */
  initialLocationId?: string;
  /** Another location was opened. */
  onLocationChange?: (locationId: string) => void;
  /** A booking was made from a drafted stretch. */
  onCreate?: (booking: RoomBooking, locationId: string) => void | Promise<void>;
  /** A booking moved in time or to another room, at the same length; undo fires it again with the old place. */
  onMove?: (bookingId: string, place: Pick<RoomBooking, "room" | "start" | "end">) => void | Promise<void>;
  /** A booking's length changed: edge drag, extend or end now; undo fires it again with the old times. */
  onResize?: (bookingId: string, times: Pick<RoomBooking, "start" | "end">) => void | Promise<void>;
  /** Someone checked in at the door. */
  onCheckIn?: (bookingId: string) => void | Promise<void>;
  /** A booking was cancelled. */
  onCancel?: (bookingId: string) => void | Promise<void>;
  /** Undo took away a booking that was just made. */
  onCreateUndo?: (bookingId: string) => void | Promise<void>;
  /** Undo brought a cancelled booking back. */
  onCancelUndo?: (booking: RoomBooking, locationId: string) => void | Promise<void>;
  /** Undo took back a check-in. */
  onCheckInUndo?: (bookingId: string) => void | Promise<void>;
  className?: string;
}

type Draft = { room: string; from: number; to: number; placed: boolean };
type Drag = { id: string; mode: "move" | "start" | "end"; x: number; box: DOMRect; start: number; end: number; room: string; moved: boolean };
type Panel = { kind: "booking" | "room"; id: string } | null;

const SNAP = 15;
const GRACE = 10;
const KIT = ["Screen", "Video", "Whiteboard", "Mics"];
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const length = (m: number) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`);
const snapTo = (m: number) => Math.round(m / SNAP) * SNAP;

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

/**
 * A location's meeting rooms on one board. Drag across a free stretch to
 * draft a booking; if the group won't fit, it offers a room that does.
 * Drag a booking to move it, to another room too, or pull its edges to
 * change its length; it snaps to 15 minutes and refuses clashes. Click a
 * booking to check in, extend, end or cancel it; click a room for its
 * day. Filter by size, equipment and what's free now. From the keyboard:
 * N books a row's next free half hour, arrows move a booking, Delete
 * cancels it, and every change can be undone.
 */
export function RoomBoard({
  locations,
  date,
  opens,
  closes,
  now,
  initialLocationId,
  onLocationChange,
  onCreate,
  onMove,
  onResize,
  onCheckIn,
  onCancel,
  onCreateUndo,
  onCancelUndo,
  onCheckInUndo,
  className,
}: RoomBoardProps) {
  const reduce = useReducedMotion();
  const [locId, setLocId] = React.useState(() => (locations.some((l) => l.id === initialLocationId) ? (initialLocationId as string) : (locations[0]?.id ?? "")));
  const [all, setAll] = React.useState(() => Object.fromEntries(locations.map((l) => [l.id, l.bookings])) as Record<string, RoomBooking[]>);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [title, setTitle] = React.useState("");
  const [people, setPeople] = React.useState(4);
  const [panel, setPanel] = React.useState<Panel>(null);
  const [ghost, setGhost] = React.useState<{ id: string; room: string; start: number; end: number } | null>(null);
  const [seats, setSeats] = React.useState(0);
  const [needs, setNeeds] = React.useState<string[]>([]);
  const [freeNow, setFreeNow] = React.useState(false);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: Record<string, RoomBooking[]> } | null>(null);
  const drag = React.useRef<Drag | null>(null);
  const counter = React.useRef(0);
  const boardRef = React.useRef<HTMLDivElement>(null);
  const asideRef = React.useRef<HTMLElement>(null);
  // Opens the details; when they stack under the board (narrow widths), brings them into view.
  const show = (next: Panel) => {
    setPanel(next);
    requestAnimationFrame(() => {
      const aside = asideRef.current;
      const board = boardRef.current;
      if (aside && board && aside.getBoundingClientRect().top >= board.getBoundingClientRect().bottom) aside.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" });
    });
  };

  const loc = locations.find((l) => l.id === locId) ?? locations[0];
  const bookings = all[loc?.id ?? ""] ?? [];
  const span = closes - opens;
  const pct = (m: number) => `${((m - opens) / span) * 100}%`;
  const hours = Array.from({ length: span / 60 + 1 }, (_, i) => opens + i * 60);
  const roomOf = (id: string) => loc?.rooms.find((r) => r.id === id);
  const clash = (room: string, from: number, to: number, except?: string) => bookings.find((b) => b.id !== except && b.room === room && b.start < to && b.end > from);
  const busyNow = (room: string) => bookings.some((b) => b.room === room && b.start <= now && b.end > now && !released(b));
  const released = (b: RoomBooking) => !b.checkedIn && b.start <= now - GRACE && b.end > now;
  const releasing = (b: RoomBooking) => !b.checkedIn && b.start <= now && now < b.start + GRACE;
  const rooms = (loc?.rooms ?? []).filter((r) => r.seats >= seats && needs.every((n) => r.has.includes(n)) && (!freeNow || !busyNow(r.id)));

  const lo = draft ? Math.min(draft.from, draft.to) : 0;
  const hi = draft ? Math.max(draft.from, draft.to) : 0;
  const draftClash = draft && hi > lo ? clash(draft.room, lo, hi) : undefined;
  const draftRoom = draft ? roomOf(draft.room) : undefined;
  const tooSmall = draftRoom && people > draftRoom.seats;
  const better = tooSmall ? loc?.rooms.filter((r) => r.seats >= people && !clash(r.id, lo, hi)).toSorted((a, b) => a.seats - b.seats)[0] : undefined;

  const say = (text: string, undo?: Record<string, RoomBooking[]>) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  /** Tells the host what changed between two versions of one location's bookings. */
  const report = (from: RoomBooking[], to: RoomBooking[], locationId: string, undo: boolean) => {
    const old = new Map(from.map((b) => [b.id, b]));
    const kept = new Set(to.map((b) => b.id));
    for (const b of from) if (!kept.has(b.id)) emit(undo ? onCreateUndo : onCancel, b.id);
    for (const b of to) {
      const was = old.get(b.id);
      if (!was) {
        if (undo) emit(onCancelUndo, b, locationId);
        else emit(onCreate, b, locationId);
        continue;
      }
      if (was.room !== b.room || (was.start !== b.start && was.end - was.start === b.end - b.start)) emit(onMove, b.id, { end: b.end, room: b.room, start: b.start });
      else if (was.start !== b.start || was.end !== b.end) emit(onResize, b.id, { end: b.end, start: b.start });
      if (!was.checkedIn && b.checkedIn) emit(onCheckIn, b.id);
      else if (was.checkedIn && !b.checkedIn) emit(onCheckInUndo, b.id);
    }
  };
  const change = (fn: (list: RoomBooking[]) => RoomBooking[], text: string) => {
    const before = all;
    const id = loc?.id ?? "";
    const next = fn(all[id] ?? []);
    setAll((a) => ({ ...a, [id]: next }));
    report(all[id] ?? [], next, id, false);
    say(text, before);
  };
  const undo = (back: Record<string, RoomBooking[]>) => {
    for (const id of Object.keys(back)) if (back[id] !== all[id]) report(all[id] ?? [], back[id] ?? [], id, true);
    setAll(back);
  };
  const patch = (id: string, p: Partial<RoomBooking>, text: string) => change((list) => list.map((b) => (b.id === id ? { ...b, ...p } : b)), text);
  const book = (room: string) => {
    const taken = new Set(Object.values(all).flatMap((list) => list.map((b) => b.id)));
    while (taken.has(`new-${counter.current}`)) counter.current++;
    const id = `new-${counter.current++}`;
    change((list) => [...list, { checkedIn: lo <= now, end: hi, id, people, room, start: lo, title: title.trim() || "New booking", who: "You" }], `Booked ${roomOf(room)?.name}, ${clock(lo)} to ${clock(hi)}`);
    show({ id, kind: "booking" });
    setDraft(null);
    setTitle("");
  };
  const nextFree = (room: string) => {
    let from = Math.max(opens, Math.ceil(now / 30) * 30);
    while (from + 30 <= closes && clash(room, from, from + 30)) from += 30;
    if (from + 30 <= closes) setDraft({ from, placed: true, room, to: from + 30 });
  };
  const timeAt = (clientX: number, box: DOMRect) => opens + ((clientX - box.left) / box.width) * span;
  const tryMove = (b: RoomBooking, room: string, start: number, end: number) => {
    if (start < opens || end > closes || end - start < SNAP) return;
    const hit = clash(room, start, end, b.id);
    const to = roomOf(room);
    if (hit) say(`That clashes with ${hit.title}`);
    else if (to && b.people > to.seats) say(`${to.name} seats ${to.seats}, and ${b.title} is for ${b.people}`);
    else if (room !== b.room || start !== b.start || end !== b.end) patch(b.id, { end, room, start }, `${b.title}: ${roomOf(room)?.name}, ${clock(start)} to ${clock(end)}`);
  };

  const picked = panel?.kind === "booking" ? bookings.find((b) => b.id === panel.id) : undefined;
  const pickedRoom = panel?.kind === "room" ? roomOf(panel.id) : picked ? roomOf(picked.room) : undefined;
  const ghostClash = ghost ? clash(ghost.room, ghost.start, ghost.end, ghost.id) : undefined;

  return (
    <div className={cn("relative flex flex-col gap-4 rounded-2xl border bg-background p-5", className)}>
      <header className="flex flex-wrap items-center gap-3">
        <div className="mr-auto">
          <h1 className="font-semibold text-lg tracking-tight">Rooms</h1>
          <p className="text-muted-foreground text-sm">
            {date} · {loc?.rooms.filter((r) => busyNow(r.id)).length} of {loc?.rooms.length} in use now
          </p>
        </div>
        <SegmentedControl
          aria-label="Location"
          onValueChange={(v) => {
            if (!v) return;
            setLocId(v);
            if (v !== loc?.id) emit(onLocationChange, v);
            setPanel(null);
            setDraft(null);
          }}
          value={loc?.id ?? ""}
        >
          {locations.map((l) => (
            <SegmentedControlItem key={l.id} size="sm" value={l.id}>
              {l.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl aria-label="Seats" onValueChange={(v) => v && setSeats(Number(v))} value={String(seats)}>
          {[0, 4, 8, 12].map((n) => (
            <SegmentedControlItem key={n} size="sm" value={String(n)}>
              {n ? `${n}+ seats` : "Any size"}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <div className="flex gap-1">
          {KIT.map((k) => (
            <button
              aria-pressed={needs.includes(k)}
              className={cn(
                "focus-ring rounded-full border px-2.5 py-1 text-xs transition-colors duration-(--duration-fast)",
                needs.includes(k) ? "border-primary/40 bg-primary/10" : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
              key={k}
              onClick={() => setNeeds((n) => (n.includes(k) ? n.filter((x) => x !== k) : [...n, k]))}
              type="button"
            >
              {k}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 text-muted-foreground text-xs">
          <span aria-hidden>Free now</span>
          <Switch aria-label="Only rooms free now" checked={freeNow} onCheckedChange={setFreeNow} />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 items-start gap-4 xl:grid-cols-[1fr_18rem]">
        <ContentSwap className="flex min-w-0 flex-col gap-3" id={loc?.id ?? ""}>
          <div className="scrollbar-none overflow-x-auto overflow-y-hidden rounded-xl border bg-card" ref={boardRef}>
            <div className="min-w-[46rem]">
              {/* Under 640px the room column narrows and stays put while the hours scroll. */}
              <div className="grid grid-cols-[12rem_1fr] border-b max-sm:grid-cols-[9rem_1fr]">
                <span className="px-3 py-2 text-muted-foreground text-xs max-sm:sticky max-sm:left-0 max-sm:z-20 max-sm:bg-card">Room</span>
                <div className="relative h-8">
                  {hours.slice(0, -1).map((h) => (
                    <span className="absolute top-2 -translate-x-1/2 font-mono text-2xs text-muted-foreground tabular-nums" key={h} style={{ left: pct(h) }}>
                      {clock(h).slice(0, 2)}
                    </span>
                  ))}
                </div>
              </div>

              <AnimatePresence initial={false}>
                {rooms.map((room) => {
                  const mine = draft?.room === room.id;
                  const used = bookings.filter((b) => b.room === room.id).reduce((s, b) => s + b.end - b.start, 0);
                  const next = bookings.filter((b) => b.room === room.id && b.start > now).toSorted((a, b) => a.start - b.start)[0];
                  return (
                    <motion.div
                      animate={{ height: "auto", opacity: 1 }}
                      className="grid grid-cols-[12rem_1fr] border-b last:border-b-0 max-sm:grid-cols-[9rem_1fr]"
                      data-room={room.id}
                      exit={{ height: 0, opacity: 0 }}
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      key={room.id}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <div className="max-sm:sticky max-sm:left-0 max-sm:z-20 max-sm:bg-card">
                        <button
                          className={cn("focus-ring flex size-full flex-col justify-center gap-0.5 px-3 py-2 text-left hover:bg-accent/40", panel?.kind === "room" && panel.id === room.id && "bg-accent/60")}
                          onClick={() => show({ id: room.id, kind: "room" })}
                          type="button"
                        >
                          <span className="flex items-center gap-2 truncate font-medium text-sm">
                            <span className={cn("size-1.5 shrink-0 rounded-full", busyNow(room.id) ? "bg-warning" : "bg-success")} />
                            {room.name}
                          </span>
                          <span className="flex items-center gap-1 text-muted-foreground text-xs">
                            <UsersIcon className="size-3" variant="stroke" /> {room.seats} · {busyNow(room.id) ? "In use" : next ? `Free until ${clock(next.start)}` : "Free all day"}
                          </span>
                          <span aria-hidden className="mt-0.5 h-0.5 w-full overflow-hidden rounded-full bg-muted">
                            <span className="block h-full rounded-full bg-primary/50" style={{ width: `${(used / span) * 100}%` }} />
                          </span>
                        </button>
                      </div>
                      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a drawing surface: drag to draft, N books from the keyboard */}
                      <div
                        aria-label={`${room.name} timeline. Press N to book the next free half hour.`}
                        className="relative h-14 cursor-crosshair touch-none outline-none focus-visible:bg-accent/40"
                        data-track
                        onKeyDown={(event) => {
                          if (event.key.toLowerCase() === "n" && event.target === event.currentTarget) nextFree(room.id);
                        }}
                        onPointerDown={(event) => {
                          if ((event.target as HTMLElement).closest("[data-booking]")) return;
                          event.currentTarget.setPointerCapture(event.pointerId);
                          const m = Math.min(closes, Math.max(opens, snapTo(timeAt(event.clientX, event.currentTarget.getBoundingClientRect()))));
                          setDraft({ from: m, placed: false, room: room.id, to: m });
                          setPanel(null);
                        }}
                        onPointerMove={(event) => {
                          if (!draft || draft.placed || draft.room !== room.id) return;
                          setDraft({ ...draft, to: Math.min(closes, Math.max(opens, snapTo(timeAt(event.clientX, event.currentTarget.getBoundingClientRect())))) });
                        }}
                        onPointerUp={() => {
                          if (!draft || draft.placed) return;
                          setDraft(hi - lo >= SNAP && !draftClash ? { ...draft, placed: true } : null);
                        }}
                        role="group"
                        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
                        tabIndex={0}
                      >
                        {hours.map((h) => (
                          <span aria-hidden className="absolute inset-y-0 w-px bg-border/60" key={h} style={{ left: pct(h) }} />
                        ))}
                        <span aria-hidden className="absolute inset-y-0 left-0 bg-muted/40" style={{ width: pct(Math.max(opens, now)) }} />
                        {bookings
                          .filter((b) => (ghost?.id === b.id ? ghost.room : b.room) === room.id)
                          .map((b) => {
                            const g = ghost?.id === b.id ? ghost : null;
                            const start = g?.start ?? b.start;
                            const end = g?.end ?? b.end;
                            const gone = released(b);
                            const soon = releasing(b);
                            return (
                              <motion.div
                                animate={{ opacity: 1, scale: 1 }}
                                className={cn(
                                  "group absolute inset-y-1.5 flex min-w-0 rounded-md border text-left text-xs transition-[background-color,border-color,box-shadow,opacity] duration-(--duration-fast)",
                                  b.who === "You" ? "border-primary/40 bg-primary/12" : "border-border bg-muted",
                                  soon && "border-warning/60 bg-warning/10",
                                  gone && "border-dashed bg-transparent opacity-60",
                                  panel?.kind === "booking" && panel.id === b.id && "ring-2 ring-ring",
                                  g && (ghostClash ? "border-destructive bg-destructive/10" : "shadow-md ring-2 ring-primary/40"),
                                  b.end <= now && !g && "opacity-55",
                                )}
                                data-booking
                                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                                key={b.id}
                                layout={!reduce && !g ? "position" : false}
                                style={{ left: pct(start), width: `calc(${pct(end)} - ${pct(start)})` }}
                                transition={spring.snappy}
                              >
                                {(["start", "move", "end"] as const).map((mode) =>
                                  mode === "move" ? (
                                    <button
                                      aria-label={`${b.title}, ${roomOf(b.room)?.name}, ${clock(b.start)} to ${clock(b.end)}, ${b.who}`}
                                      className="focus-ring flex min-w-0 flex-1 cursor-grab flex-col justify-center overflow-hidden rounded-md px-2 text-left active:cursor-grabbing"
                                      key={mode}
                                      onClick={() => {
                                        if (drag.current?.moved) return;
                                        show({ id: b.id, kind: "booking" });
                                      }}
                                      onKeyDown={(event) => {
                                        const ids = rooms.map((r) => r.id);
                                        const at = ids.indexOf(b.room);
                                        if (event.key === "ArrowLeft") tryMove(b, b.room, b.start - SNAP, b.end - SNAP);
                                        else if (event.key === "ArrowRight") tryMove(b, b.room, b.start + SNAP, b.end + SNAP);
                                        else if (event.key === "ArrowUp" && ids[at - 1]) tryMove(b, ids[at - 1] ?? b.room, b.start, b.end);
                                        else if (event.key === "ArrowDown" && ids[at + 1]) tryMove(b, ids[at + 1] ?? b.room, b.start, b.end);
                                        else if (event.key === "Delete" || event.key === "Backspace") {
                                          change((list) => list.filter((x) => x.id !== b.id), `Cancelled ${b.title}`);
                                          setPanel(null);
                                        } else return;
                                        event.preventDefault();
                                      }}
                                      {...grab(b, "move")}
                                      type="button"
                                    >
                                      <span className="truncate font-medium">{gone ? "Released" : b.title}</span>
                                      <span className="truncate text-muted-foreground">{g ? `${clock(start)}–${clock(end)}` : gone ? "No one checked in" : soon ? `Releases at ${clock(b.start + GRACE)}` : b.who}</span>
                                    </button>
                                  ) : (
                                    <span
                                      aria-hidden
                                      className={cn("absolute inset-y-0 z-10 w-2 cursor-ew-resize rounded-md opacity-0 transition-opacity group-hover:opacity-100", mode === "start" ? "left-0" : "right-0")}
                                      key={mode}
                                      {...grab(b, mode)}
                                    >
                                      <span className="absolute inset-y-2 left-1/2 w-0.5 -translate-x-1/2 rounded-full bg-foreground/40" />
                                    </span>
                                  ),
                                )}
                              </motion.div>
                            );
                          })}
                        {mine && hi > lo && (
                          <div
                            className={cn(
                              "pointer-events-none absolute inset-y-1 flex items-center justify-center rounded-md border-2 border-dashed font-mono text-2xs",
                              draftClash ? "border-destructive/60 bg-destructive/8 text-destructive" : "border-primary/60 bg-primary/8 text-primary",
                            )}
                            style={{ left: pct(lo), width: `calc(${pct(hi)} - ${pct(lo)})` }}
                          >
                            <span className="truncate px-1">{draftClash ? `Clashes with ${draftClash.title}` : `${clock(lo)}–${clock(hi)} · ${length(hi - lo)}`}</span>
                          </div>
                        )}
                        {now > opens && now < closes && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" style={{ left: pct(now) }} />}
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {rooms.length === 0 && (
                <div className="flex flex-col items-center gap-2 py-10 text-center text-muted-foreground text-sm">
                  No room here matches those filters.
                  <Button
                    onClick={() => {
                      setSeats(0);
                      setNeeds([]);
                      setFreeNow(false);
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Clear filters
                  </Button>
                </div>
              )}
            </div>
          </div>

          <AnimatePresence initial={false}>
            {draft?.placed && draftRoom && (
              <motion.form
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                onSubmit={(event) => {
                  event.preventDefault();
                  book(draft.room);
                }}
                transition={reduce ? { duration: 0 } : spring.snappy}
              >
                <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card p-3">
                  <p className="text-sm">
                    <span className="font-medium">{draftRoom.name}</span>{" "}
                    <span className="text-muted-foreground">
                      {clock(lo)} to {clock(hi)}
                    </span>
                  </p>
                  <input
                    aria-label="What it's for"
                    className="h-8 min-w-40 flex-1 rounded-md border bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="What's it for?"
                    ref={(el) => el?.focus({ preventScroll: true })}
                    value={title}
                  />
                  <div aria-label="People coming" className="flex items-center gap-1" role="group">
                    <Button aria-label="Fewer people" onClick={() => setPeople((p) => Math.max(1, p - 1))} size="icon-sm" type="button" variant="outline">
                      <MinusIcon variant="stroke" />
                    </Button>
                    <span aria-live="polite" className="w-16 text-center text-sm tabular-nums">
                      {people} {people === 1 ? "person" : "people"}
                    </span>
                    <Button aria-label="More people" onClick={() => setPeople((p) => p + 1)} size="icon-sm" type="button" variant="outline">
                      <PlusIcon variant="stroke" />
                    </Button>
                  </div>
                  <Button onClick={() => setDraft(null)} size="sm" type="button" variant="ghost">
                    Cancel
                  </Button>
                  <Button disabled={Boolean(tooSmall)} size="sm" type="submit">
                    Book
                  </Button>
                  {tooSmall && (
                    <p className="flex w-full items-center gap-2 text-warning-foreground text-xs">
                      <CircleAlertIcon className="size-3.5 text-warning" />
                      {draftRoom.name} seats {draftRoom.seats}.
                      {better ? (
                        <>
                          {" "}
                          {better.name} seats {better.seats} and is free then.
                          <Button className="ml-auto" onClick={() => book(better.id)} size="sm" type="button" variant="outline">
                            Book {better.name}
                          </Button>
                        </>
                      ) : (
                        " No room that size is free then."
                      )}
                    </p>
                  )}
                </div>
              </motion.form>
            )}
          </AnimatePresence>
          <p className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
            Drag across a row to book, drag a booking to move it, pull its edges to resize. <Kbd>N</Kbd> books a row's next half hour, <Kbd>←</Kbd>
            <Kbd>→</Kbd>
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> move a booking.
          </p>
        </ContentSwap>

        {/* Details */}
        <aside aria-label="Details" className="rounded-xl border bg-card" ref={asideRef}>
          <ContentSwap className="flex flex-col gap-3 p-4" id={panel ? `${panel.kind}-${panel.id}` : "none"}>
            {picked && pickedRoom ? (
              <>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-muted-foreground text-xs">
                      {pickedRoom.name} · {pickedRoom.floor}
                    </p>
                    <h2 className="font-semibold">{picked.title}</h2>
                  </div>
                  <Button aria-label="Close" onClick={() => setPanel(null)} size="icon-xs" variant="ghost">
                    <XIcon className="size-3" variant="stroke" />
                  </Button>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm tabular-nums">
                  <div>
                    <dt className="text-muted-foreground text-xs">When</dt>
                    <dd>
                      {clock(picked.start)}–{clock(picked.end)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-xs">Booked by</dt>
                    <dd className="truncate">{picked.who}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-xs">People</dt>
                    <dd className={cn(picked.people > pickedRoom.seats && "text-destructive")}>
                      {picked.people} of {pickedRoom.seats} seats
                    </dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground text-xs">Check-in</dt>
                    <dd>{picked.checkedIn ? "Checked in" : released(picked) ? "Released" : picked.start > now ? "Not yet" : `By ${clock(picked.start + GRACE)}`}</dd>
                  </div>
                </dl>
                {(releasing(picked) || released(picked)) && (
                  <p className="flex items-start gap-2 rounded-lg bg-warning/10 p-2.5 text-xs">
                    <ClockIcon className="mt-0.5 size-3.5 shrink-0 text-warning" />
                    {released(picked) ? "Nobody checked in, so the room went back on the board." : `Nobody has checked in. The room goes back on the board at ${clock(picked.start + GRACE)}.`}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5">
                  {!picked.checkedIn && picked.start <= now && picked.end > now && (
                    <Button onClick={() => patch(picked.id, { checkedIn: true }, `Checked in to ${pickedRoom.name}`)} size="sm">
                      <CheckIcon className="size-3.5" variant="stroke" /> Check in
                    </Button>
                  )}
                  <Button
                    disabled={picked.end + SNAP > closes || !!clash(picked.room, picked.end, picked.end + SNAP, picked.id)}
                    onClick={() => patch(picked.id, { end: picked.end + SNAP }, `${picked.title} now ends at ${clock(picked.end + SNAP)}`)}
                    size="sm"
                    variant="outline"
                  >
                    Extend 15 min
                  </Button>
                  {picked.start < now && picked.end > now && (
                    <Button onClick={() => patch(picked.id, { end: Math.max(picked.start + SNAP, snapTo(now)) }, `Ended ${picked.title}`)} size="sm" variant="outline">
                      End now
                    </Button>
                  )}
                  <Menu>
                    <MenuTrigger render={<Button size="sm" variant="outline" />}>Move to</MenuTrigger>
                    <MenuContent className="w-56">
                      <MenuGroup>
                        <MenuGroupLabel>Free then, fits {picked.people}</MenuGroupLabel>
                        {(loc?.rooms ?? [])
                          .filter((r) => r.id !== picked.room && r.seats >= picked.people && !clash(r.id, picked.start, picked.end, picked.id))
                          .map((r) => (
                            <MenuItem key={r.id} onSelect={() => tryMove(picked, r.id, picked.start, picked.end)}>
                              <span className="flex-1">{r.name}</span>
                              <span className="text-muted-foreground text-xs">{r.seats} seats</span>
                            </MenuItem>
                          ))}
                      </MenuGroup>
                    </MenuContent>
                  </Menu>
                  <Button
                    className="text-destructive"
                    onClick={() => {
                      change((list) => list.filter((x) => x.id !== picked.id), `Cancelled ${picked.title}`);
                      setPanel(null);
                    }}
                    size="sm"
                    variant="ghost"
                  >
                    Cancel booking
                  </Button>
                </div>
              </>
            ) : pickedRoom ? (
              <>
                <div className="flex items-start gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-muted-foreground text-xs">{pickedRoom.floor}</p>
                    <h2 className="font-semibold">{pickedRoom.name}</h2>
                  </div>
                  <Button aria-label="Close" onClick={() => setPanel(null)} size="icon-xs" variant="ghost">
                    <XIcon className="size-3" variant="stroke" />
                  </Button>
                </div>
                <p className="flex flex-wrap gap-1.5 text-xs">
                  <span className="rounded-full border px-2 py-0.5">{pickedRoom.seats} seats</span>
                  {pickedRoom.has.map((h) => (
                    <span className="rounded-full border px-2 py-0.5" key={h}>
                      {h}
                    </span>
                  ))}
                </p>
                <ol className="flex flex-col gap-1">
                  {bookings
                    .filter((b) => b.room === pickedRoom.id)
                    .toSorted((a, b) => a.start - b.start)
                    .map((b) => (
                      <li key={b.id}>
                        <button className={cn("focus-ring flex w-full items-baseline gap-3 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent", b.end <= now && "opacity-55")} onClick={() => setPanel({ id: b.id, kind: "booking" })} type="button">
                          <span className="w-20 shrink-0 font-mono text-muted-foreground text-xs tabular-nums">
                            {clock(b.start)}–{clock(b.end)}
                          </span>
                          <span className="min-w-0 truncate">{b.title}</span>
                        </button>
                      </li>
                    ))}
                </ol>
                <Button className="self-start" onClick={() => nextFree(pickedRoom.id)} size="sm">
                  <PlusIcon className="size-3.5" variant="stroke" /> Book the next free half hour
                </Button>
              </>
            ) : (
              <p className="py-8 text-center text-muted-foreground text-sm">Click a booking or a room to see it here.</p>
            )}
          </ContentSwap>
        </aside>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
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
                  if (back) undo(back);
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

  /** Pointer handlers that move a booking or pull one of its edges. */
  function grab(b: RoomBooking, mode: Drag["mode"]) {
    return {
      onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
        event.stopPropagation();
        const track = event.currentTarget.closest("[data-track]");
        if (!track) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        drag.current = { box: track.getBoundingClientRect(), end: b.end, id: b.id, mode, moved: false, room: b.room, start: b.start, x: event.clientX };
      },
      onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
        const d = drag.current;
        if (!d || d.id !== b.id) return;
        const dm = snapTo(((event.clientX - d.x) / d.box.width) * span);
        if (!d.moved && Math.abs(event.clientX - d.x) < 4 && mode !== "move") return;
        const over = document.elementsFromPoint(event.clientX, event.clientY).find((el) => el instanceof HTMLElement && el.dataset.room)?.getAttribute("data-room");
        if (!d.moved && Math.abs(event.clientX - d.x) < 4 && (!over || over === d.room)) return;
        d.moved = true;
        let start = d.start;
        let end = d.end;
        if (mode === "move") {
          start = Math.min(closes - (d.end - d.start), Math.max(opens, d.start + dm));
          end = start + (d.end - d.start);
        } else if (mode === "start") start = Math.min(d.end - SNAP, Math.max(opens, d.start + dm));
        else end = Math.max(d.start + SNAP, Math.min(closes, d.end + dm));
        setGhost({ end, id: b.id, room: mode === "move" && over ? over : d.room, start });
      },
      onPointerUp: () => {
        const d = drag.current;
        if (d?.moved && ghost) tryMove(b, ghost.room, ghost.start, ghost.end);
        setGhost(null);
        requestAnimationFrame(() => {
          drag.current = null;
        });
      },
    };
  }
}
