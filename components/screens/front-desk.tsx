"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CalendarDaysIcon, PackageIcon, PartyPopperIcon, RotateCcwIcon, UserIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ArrivalKind = "tour" | "guest" | "delivery" | "event";

export interface Arrival {
  minute: number;
  kind: ArrivalKind;
  who: string;
  note: string;
  host: string;
}

export interface FrontDeskProps {
  location: string;
  date: string;
  /** Minutes from midnight right now. */
  now: number;
  /** Minutes from midnight of the first hour in `hourly`. */
  opens: number;
  capacity: number;
  /** People in the building at the top of each hour. */
  hourly: number[];
  rooms: { total: number; inUse: number[] };
  arrivals: Arrival[];
  className?: string;
}

const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;
const icon = { delivery: PackageIcon, event: PartyPopperIcon, guest: UserIcon, tour: CalendarDaysIcon };
const tint = { delivery: "bg-chart-3", event: "bg-chart-4", guest: "bg-chart-2", tour: "bg-chart-1" };
const label = { delivery: "Delivery", event: "Event", guest: "Guest", tour: "Tour" };
const plural = { delivery: "Deliveries", event: "Events", guest: "Guests", tour: "Tours" };

/**
 * A front desk's day in one screen, with time you can drag. Pull the
 * marker along the day and the whole screen moves with it: how full the
 * building was, which rooms were taken, who had arrived and who was still
 * to come. "Back to now" snaps everything to the present.
 */
export function FrontDesk({ location, date, now, opens, capacity, hourly, rooms, arrivals, className }: FrontDeskProps) {
  const [at, setAt] = React.useState(now);
  const [filter, setFilter] = React.useState<ArrivalKind | null>(null);
  const stripRef = React.useRef<HTMLDivElement>(null);
  const dragging = React.useRef(false);
  const reduce = useReducedMotion();
  const closes = opens + (hourly.length - 1) * 60;
  const span = closes - opens;
  const live = Math.abs(at - now) < 5;

  // People in at any minute, read between the hourly counts.
  const read = (series: number[], minute: number) => {
    const h = Math.max(0, Math.min(series.length - 1, (minute - opens) / 60));
    const lo = Math.floor(h);
    const hi = Math.min(series.length - 1, lo + 1);
    return Math.round(series[lo] + (series[hi] - series[lo]) * (h - lo));
  };
  const people = read(hourly, at);
  const roomsUsed = read(rooms.inUse, at);
  const shown = arrivals.filter((a) => !filter || a.kind === filter);
  const done = shown.filter((a) => a.minute <= at);
  const next = shown.filter((a) => a.minute > at);
  const pct = (m: number) => `${((m - opens) / span) * 100}%`;

  const fromPointer = (clientX: number) => {
    const box = stripRef.current?.getBoundingClientRect();
    if (!box) return;
    const minute = opens + ((clientX - box.left) / box.width) * span;
    setAt(Math.round(Math.max(opens, Math.min(closes, minute)) / 5) * 5);
  };

  return (
    <div className={cn("flex flex-col gap-5 rounded-2xl border bg-background p-5", className)}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <h1 className="font-semibold text-lg tracking-tight">{location} front desk</h1>
          <p className="text-muted-foreground text-sm">{date}</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            aria-live="polite"
            className={cn("rounded-full px-2.5 py-1 font-mono text-xs tabular-nums transition-colors", live ? "bg-success/15 text-success" : "bg-chart-1/10 text-chart-1")}
          >
            {live ? `Now ${clock(now)}` : `Looking at ${clock(at)}`}
          </span>
          {!live && (
            <Button onClick={() => setAt(now)} size="sm" variant="outline">
              <RotateCcwIcon variant="stroke" /> Back to now
            </Button>
          )}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Tile hint={`${capacity - people} desks free`} title="In the building" value={people}>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full rounded-full transition-[width,background-color] duration-(--duration-base) ease-out", people / capacity > 0.85 ? "bg-warning" : "bg-chart-1")}
              style={{ width: `${(people / capacity) * 100}%` }}
            />
          </div>
        </Tile>
        <Tile hint={`of ${rooms.total} meeting rooms`} title="Rooms in use" value={roomsUsed}>
          <div className="mt-2 flex gap-0.5">
            {Array.from({ length: rooms.total }, (_, i) => (
              // Room squares are positional.
              // oxlint-disable-next-line react/no-array-index-key
              <span className={cn("h-1.5 flex-1 rounded-[2px] transition-colors duration-(--duration-base)", i < roomsUsed ? "bg-chart-2" : "bg-muted")} key={i} />
            ))}
          </div>
        </Tile>
        <Tile
          hint={next[0] ? `${next[0].who} · ${label[next[0].kind].toLowerCase()}` : "Nothing else today"}
          title="Next arrival"
          value={next[0] ? (next[0].minute - at < 60 ? `in ${next[0].minute - at} min` : clock(next[0].minute)) : "—"}
        />
      </div>

      <section aria-label="The day" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="font-medium text-sm">The day</p>
          <div className="flex gap-1" role="radiogroup" aria-label="Show">
            {([null, "tour", "guest", "delivery", "event"] as const).map((k) => (
              <button
                aria-checked={filter === k}
                className={cn("flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs transition-colors", filter === k ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
                key={k ?? "all"}
                onClick={() => setFilter(k)}
                role="radio"
                type="button"
              >
                {k && <span className={cn("size-1.5 rounded-full", tint[k])} />}
                {k ? plural[k] : "All"}
              </button>
            ))}
          </div>
        </div>
        {/* Drag anywhere on the day to move the whole screen in time; the marker is the keyboard path. */}
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div
          className="relative h-28 cursor-ew-resize touch-none select-none"
          onLostPointerCapture={() => {
            dragging.current = false;
          }}
          onPointerDown={(event) => {
            dragging.current = true;
            event.currentTarget.setPointerCapture(event.pointerId);
            fromPointer(event.clientX);
          }}
          onPointerMove={(event) => dragging.current && fromPointer(event.clientX)}
          onPointerUp={() => {
            dragging.current = false;
          }}
          ref={stripRef}
        >
          <div aria-hidden className="absolute inset-x-0 bottom-5 flex h-16 items-end gap-px">
            {hourly.slice(0, -1).map((n, i) => {
              const hour = opens + i * 60;
              return (
                <div
                  className={cn("flex-1 rounded-t-[3px] transition-colors duration-(--duration-base)", hour + 60 <= at ? "bg-chart-1/45" : hour <= at ? "bg-chart-1/70" : "bg-muted")}
                  key={hour}
                  style={{ height: `${(Math.max(n, hourly[i + 1]) / capacity) * 100}%` }}
                />
              );
            })}
          </div>
          {shown.map((a) => {
            const Icon = icon[a.kind];
            return (
              <span
                className={cn(
                  "absolute top-0 flex size-6 -translate-x-1/2 items-center justify-center rounded-full text-background ring-2 ring-card transition-opacity duration-(--duration-base)",
                  tint[a.kind],
                  a.minute > at && "opacity-40",
                )}
                key={`${a.minute}-${a.who}`}
                style={{ left: pct(a.minute) }}
                title={`${clock(a.minute)} · ${a.who}`}
              >
                <Icon className="size-3.5" />
              </span>
            );
          })}
          <div
            aria-label="Time"
            aria-valuemax={closes}
            aria-valuemin={opens}
            aria-valuenow={at}
            aria-valuetext={clock(at)}
            className="absolute top-7 bottom-4 w-px -translate-x-1/2 bg-foreground outline-none transition-[left] duration-75 ease-out before:absolute before:-top-1 before:left-1/2 before:size-2.5 before:-translate-x-1/2 before:rounded-full before:bg-foreground focus-visible:ring-2 focus-visible:ring-ring"
            onKeyDown={(event) => {
              const step = event.shiftKey ? 60 : 15;
              const d = event.key === "ArrowRight" ? step : event.key === "ArrowLeft" ? -step : 0;
              if (event.key === "Home") setAt(opens);
              if (event.key === "End") setAt(closes);
              if (!d) return;
              event.preventDefault();
              setAt(Math.max(opens, Math.min(closes, at + d)));
            }}
            role="slider"
            style={{ left: pct(at) }}
            tabIndex={0}
          />
          {!live && <div aria-hidden className="absolute top-7 bottom-4 w-px border-success/70 border-l border-dashed" style={{ left: pct(now) }} />}
          <div aria-hidden className="absolute inset-x-0 bottom-0 flex justify-between font-mono text-2xs text-muted-foreground">
            {hourly.flatMap((_, i) => (i % 2 === 0 ? [opens + i * 60] : [])).map((m) => (
              <span key={m}>{clock(m).slice(0, 2)}</span>
            ))}
          </div>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2">
        <ArrivalList empty="Nobody else is due" items={next} reduce={reduce} title={`Coming up · ${next.length}`} />
        <ArrivalList dim empty="Nobody yet" reduce={reduce} items={done.toReversed()} title={`Already here · ${done.length}`} />
      </div>
    </div>
  );
}

function ArrivalList({ title, items, empty, dim, reduce }: { title: string; items: Arrival[]; empty: string; dim?: boolean; reduce: boolean | null }) {
  return (
    <section className="flex flex-col gap-1 rounded-xl border bg-card p-3">
      <p className="px-1 pb-1 font-medium text-muted-foreground text-xs">{title}</p>
      {items.length === 0 && <p className="px-1 py-3 text-muted-foreground text-sm">{empty}</p>}
      <ul className="flex flex-col">
        <AnimatePresence initial={false} mode="popLayout">
          {items.map((a) => (
            <motion.li
              animate={{ opacity: dim ? 0.7 : 1 }}
              className="flex items-center gap-3 rounded-lg px-1 py-1.5"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key={`${a.minute}-${a.who}`}
              layout={!reduce}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <span className="w-11 shrink-0 font-mono text-muted-foreground text-xs tabular-nums">{clock(a.minute)}</span>
              <span className={cn("size-2 shrink-0 rounded-full", tint[a.kind])} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm">{a.who}</span>
                <span className="truncate text-muted-foreground text-xs">{a.note}</span>
              </span>
              <GradientAvatar className="shrink-0" name={a.host} size="md" variant="initials" />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </section>
  );
}

function Tile({ title, value, hint, children }: { title: string; value: React.ReactNode; hint: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col rounded-xl border bg-card p-4">
      <span className="text-muted-foreground text-xs">{title}</span>
      <span className="font-semibold text-2xl tabular-nums tracking-tight">{value}</span>
      <span className="truncate text-muted-foreground text-xs">{hint}</span>
      {children}
    </div>
  );
}
