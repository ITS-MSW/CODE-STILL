"use client";

import * as React from "react";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cn } from "@/lib/utils";

/** A range of the day in minutes from midnight, end exclusive. */
export type Slot = { start: number; end: number };

export interface SlotPickerProps {
  value?: Slot | null;
  defaultValue?: Slot | null;
  onValueChange?: (slot: Slot | null) => void;
  /** Times already taken, like other bookings for the same room. */
  booked?: (Slot & { label?: string })[];
  /** Opening hours, in minutes. */
  opens?: number;
  closes?: number;
  /** Size of one step, in minutes. */
  step?: number;
  "aria-label": string;
  className?: string;
}

const NONE: (Slot & { label?: string })[] = [];

const clock = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const length = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(" ");
};

/**
 * A day laid out as a strip, for booking a room or a desk. Drag across
 * the free time to pick a slot; it stops at the edge of the next booking
 * instead of running over it, and the strip nudges to say so. The
 * keyboard moves the slot with the arrows and resizes it with Shift.
 * The slot is a violet tint held between two slim marks, no outline,
 * and it moves and grows by transform alone.
 */
export function SlotPicker({
  value,
  defaultValue = null,
  onValueChange,
  booked = NONE,
  opens = 7 * 60,
  closes = 21 * 60,
  step = 30,
  className,
  ...aria
}: SlotPickerProps) {
  const [slot, setSlot] = useControllableState<Slot | null>({ defaultValue, onChange: onValueChange, value });
  const [blocked, setBlocked] = React.useState(0);
  const stripRef = React.useRef<HTMLDivElement>(null);
  const anchor = React.useRef<number | null>(null);
  const span = closes - opens;
  const steps = span / step;

  const isBooked = (minute: number) => booked.some((b) => minute >= b.start && minute < b.end);
  const pct = (minute: number) => ((minute - opens) / span) * 100;

  const minuteAt = (clientX: number) => {
    const box = stripRef.current?.getBoundingClientRect();
    if (!box) return opens;
    const index = Math.floor(((clientX - box.left) / box.width) * steps);
    return opens + Math.min(steps - 1, Math.max(0, index)) * step;
  };

  // Grow from the anchor toward `to`, stopping before any booked step.
  const extend = (from: number, to: number): Slot => {
    const dir = to >= from ? 1 : -1;
    let edge = from;
    for (let m = from + dir * step; dir > 0 ? m <= to : m >= to; m += dir * step) {
      if (isBooked(m)) {
        setBlocked((n) => n + 1);
        break;
      }
      edge = m;
    }
    return dir > 0 ? { end: edge + step, start: from } : { end: from + step, start: edge };
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const minute = minuteAt(event.clientX);
    if (isBooked(minute)) {
      setBlocked((n) => n + 1);
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    anchor.current = minute;
    setSlot({ end: minute + step, start: minute });
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (anchor.current === null) return;
    const next = extend(anchor.current, minuteAt(event.clientX));
    if (!slot || next.start !== slot.start || next.end !== slot.end) setSlot(next);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const dir = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    event.preventDefault();
    const current = slot ?? { end: opens + 2 * step, start: opens };
    const next = event.shiftKey
      ? { ...current, end: Math.max(current.start + step, current.end + dir * step) }
      : { end: current.end + dir * step, start: current.start + dir * step };
    const fits = next.start >= opens && next.end <= closes && !booked.some((b) => next.start < b.end && b.start < next.end);
    if (fits) setSlot(next);
    else setBlocked((n) => n + 1);
  };

  const hours = Array.from({ length: Math.floor(span / 60) + 1 }, (_, i) => opens + i * 60);

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div
        {...aria}
        aria-valuemax={closes}
        aria-valuemin={opens}
        aria-valuenow={slot?.start ?? opens}
        aria-valuetext={slot ? `${clock(slot.start)} to ${clock(slot.end)}` : "No time picked"}
        className={cn(
          "focus-ring relative h-11 cursor-crosshair touch-none select-none overflow-hidden rounded-md border bg-background",
          blocked > 0 && "animate-nudge motion-reduce:animate-none",
        )}
        key={blocked}
        onKeyDown={onKeyDown}
        onLostPointerCapture={() => {
          anchor.current = null;
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => {
          anchor.current = null;
        }}
        ref={stripRef}
        role="slider"
        tabIndex={0}
      >
        {hours.slice(1, -1).map((h) => (
          <span aria-hidden className="absolute inset-y-0 w-px bg-border/70" key={h} style={{ left: `${pct(h)}%` }} />
        ))}
        {booked.map((b) => (
          <span
            aria-hidden
            className="absolute inset-y-0 flex items-center overflow-hidden border-x bg-[repeating-linear-gradient(135deg,var(--color-muted)_0_5px,transparent_5px_10px)] px-1.5 text-2xs text-muted-foreground"
            key={b.start}
            style={{ left: `${pct(b.start)}%`, width: `${pct(b.end) - pct(b.start)}%` }}
            title={b.label}
          >
            <span className="truncate">{b.label}</span>
          </span>
        ))}
        {slot && (
          // Drawn across the whole strip and moved by transform, so the slot never resizes a box:
          // the tint scales from the start, and each end is a slim mark standing at its edge.
          <span aria-hidden className="pointer-events-none absolute inset-0">
            <span
              className="absolute inset-y-1 left-0 w-full origin-left bg-primary/14 transition-transform duration-(--duration-fast) ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${pct(slot.start)}%) scaleX(${(slot.end - slot.start) / span})` }}
            />
            <span
              className="absolute inset-y-1 left-0 w-full transition-transform duration-(--duration-fast) ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${pct(slot.start)}%)` }}
            >
              <span className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-primary" />
            </span>
            <span
              className="absolute inset-y-1 left-0 w-full transition-transform duration-(--duration-fast) ease-out motion-reduce:transition-none"
              style={{ transform: `translateX(${pct(slot.end)}%)` }}
            >
              <span className="absolute inset-y-0 left-0 w-0.5 -translate-x-full rounded-full bg-primary" />
            </span>
          </span>
        )}
      </div>
      <div aria-hidden className="relative h-3.5 text-2xs text-muted-foreground tabular-nums">
        {hours.filter((_, i) => i % 2 === 0).map((h) => (
          <span className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full" key={h} style={{ left: `${pct(h)}%` }}>
            {clock(h)}
          </span>
        ))}
      </div>
      <p aria-live="polite" className="text-sm">
        {slot ? (
          <>
            <span className="font-medium tabular-nums">
              {clock(slot.start)} – {clock(slot.end)}
            </span>
            <span className="text-muted-foreground"> · {length(slot.end - slot.start)}</span>
          </>
        ) : (
          <span className="text-muted-foreground">Drag across a free stretch to pick a time</span>
        )}
      </p>
    </div>
  );
}
