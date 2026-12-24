"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CircleAlertIcon, MinusIcon, PlusIcon, UsersIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface Room {
  id: string;
  name: string;
  floor: string;
  seats: number;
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
}

export interface RoomBoardProps {
  location: string;
  date: string;
  /** Minutes from midnight. */
  opens: number;
  closes: number;
  now: number;
  rooms: Room[];
  bookings: RoomBooking[];
  className?: string;
}

const SNAP = 15;
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const length = (m: number) => (m < 60 ? `${m}m` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`);

interface Draft {
  room: string;
  from: number;
  to: number;
  /** Still dragging, or placed and waiting for a title and a head count. */
  placed: boolean;
}

/**
 * A location's meeting rooms on one board. Drag across a free stretch of a
 * room's row to draft a booking; it snaps to 15 minutes and says when it
 * clashes. Then say what it's for and how many are coming: if they don't
 * fit, the board offers a room that does and is free at that time.
 * From the keyboard, focus a row and press N.
 */
export function RoomBoard({ location, date, opens, closes, now, rooms, bookings: initial, className }: RoomBoardProps) {
  const [bookings, setBookings] = React.useState(initial);
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [title, setTitle] = React.useState("");
  const [people, setPeople] = React.useState(4);
  const [picked, setPicked] = React.useState<string | null>(null);
  const reduce = useReducedMotion();
  const span = closes - opens;
  const pct = (m: number) => `${((m - opens) / span) * 100}%`;
  const hours = Array.from({ length: span / 60 + 1 }, (_, i) => opens + i * 60);

  const clash = (room: string, from: number, to: number) => bookings.find((b) => b.room === room && b.start < to && b.end > from);
  const at = (event: React.PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const m = opens + ((event.clientX - box.left) / box.width) * span;
    return Math.min(closes, Math.max(opens, Math.round(m / SNAP) * SNAP));
  };

  const roomOf = (id: string) => rooms.find((r) => r.id === id);
  const lo = draft ? Math.min(draft.from, draft.to) : 0;
  const hi = draft ? Math.max(draft.from, draft.to) : 0;
  const draftClash = draft && hi > lo ? clash(draft.room, lo, hi) : undefined;
  const draftRoom = draft ? roomOf(draft.room) : undefined;
  const tooSmall = draftRoom && people > draftRoom.seats;
  const better = tooSmall ? rooms.filter((r) => r.seats >= people && !clash(r.id, lo, hi)).toSorted((a, b) => a.seats - b.seats)[0] : undefined;
  const inUse = new Set(bookings.filter((b) => b.start <= now && b.end > now).map((b) => b.room)).size;

  const book = (room: string) => {
    const id = `new-${bookings.length}`;
    setBookings((all) => [...all, { end: hi, id, people, room, start: lo, title: title.trim() || "New booking", who: "You" }]);
    setPicked(id);
    setDraft(null);
    setTitle("");
  };

  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl border bg-background p-5", className)}>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-semibold text-lg tracking-tight">{location} rooms</h1>
          <p className="text-muted-foreground text-sm">
            {date} · {inUse} of {rooms.length} in use now · drag across a free stretch to book
          </p>
        </div>
        <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
          Focus a room and press <Kbd>N</Kbd> to book its next free half hour
        </p>
      </header>

      <div className="overflow-x-auto rounded-xl border bg-card">
        <div className="min-w-[44rem]">
          <div className="grid grid-cols-[11rem_1fr] border-b">
            <span className="px-3 py-2 text-muted-foreground text-xs">Room</span>
            <div className="relative h-8">
              {hours.slice(0, -1).map((h) => (
                <span className="absolute top-2 -translate-x-1/2 font-mono text-2xs text-muted-foreground tabular-nums" key={h} style={{ left: pct(h) }}>
                  {clock(h).slice(0, 2)}
                </span>
              ))}
            </div>
          </div>

          {rooms.map((room) => {
            const mine = draft?.room === room.id;
            return (
              <div className="grid grid-cols-[11rem_1fr] border-b last:border-b-0" key={room.id}>
                <div className="flex flex-col justify-center px-3 py-2">
                  <span className="truncate font-medium text-sm">{room.name}</span>
                  <span className="flex items-center gap-1 text-muted-foreground text-xs">
                    <UsersIcon className="size-3" variant="stroke" /> {room.seats} · {room.floor}
                  </span>
                </div>
                {/* A drawing surface: drag to draft, N to book from the keyboard. */}
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
                <div
                  aria-label={`${room.name} timeline. Press N to book the next free half hour.`}
                  className="relative h-12 cursor-crosshair touch-none outline-none focus-visible:bg-accent/40"
                  onKeyDown={(event) => {
                    if (event.key.toLowerCase() !== "n") return;
                    let from = Math.max(opens, Math.ceil(now / 30) * 30);
                    while (from + 30 <= closes && clash(room.id, from, from + 30)) from += 30;
                    if (from + 30 <= closes) setDraft({ from, placed: true, room: room.id, to: from + 30 });
                  }}
                  onPointerDown={(event) => {
                    if ((event.target as HTMLElement).closest("button")) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    const m = at(event);
                    setDraft({ from: m, placed: false, room: room.id, to: m });
                  }}
                  onPointerMove={(event) => {
                    if (!draft || draft.placed || draft.room !== room.id) return;
                    setDraft({ ...draft, to: at(event) });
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
                  {bookings
                    .filter((b) => b.room === room.id)
                    .map((b) => (
                      <motion.button
                        animate={{ opacity: 1, scale: 1 }}
                        className={cn(
                          "absolute inset-y-1.5 flex min-w-0 flex-col justify-center overflow-hidden rounded-md border px-2 text-left text-xs transition-colors",
                          b.who === "You" ? "border-primary/40 bg-primary/12" : "border-border bg-muted",
                          picked === b.id && "ring-2 ring-ring",
                          b.end <= now && "opacity-60",
                        )}
                        initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                        key={b.id}
                        onClick={() => setPicked(b.id)}
                        style={{ left: pct(b.start), width: `calc(${pct(b.end)} - ${pct(b.start)})` }}
                        title={`${b.title}, ${clock(b.start)} to ${clock(b.end)}, ${b.who}, ${b.people} people`}
                        type="button"
                      >
                        <span className="truncate font-medium">{b.title}</span>
                        <span className="truncate text-muted-foreground">{b.who}</span>
                      </motion.button>
                    ))}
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
                  {now > opens && now < closes && (
                    <span aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary" style={{ left: pct(now) }} />
                  )}
                </div>
              </div>
            );
          })}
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
                value={title}
              />
              <div aria-label="People coming" className="flex items-center gap-1" role="group">
                <Button aria-label="Fewer people" onClick={() => setPeople((p) => Math.max(1, p - 1))} size="icon-sm" type="button" variant="outline">
                  <MinusIcon variant="stroke" />
                </Button>
                <span aria-live="polite" className="w-16 text-center text-sm tabular-nums">
                  {people} people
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
                <p className="flex w-full items-center gap-2 text-warning text-xs">
                  <CircleAlertIcon className="size-3.5" />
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
    </div>
  );
}
