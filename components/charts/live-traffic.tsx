"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { rise } from "@/components/charts/caesura-layer";
import type { FocusEvent } from "@/components/charts/focus-layer";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface LiveTrafficProps {
  /** The count for a minute of the day. */
  read: (minute: number) => number;
  /** The minute of the day the chart opens on. */
  startAt: number;
  /** How many minutes to show. */
  span?: number;
  /** Milliseconds between new minutes. Real data would tick every 60 000. */
  every?: number;
  /** What is being counted, like "people through the doors". */
  noun: string;
  /** Moments worth a mark under their minute; `at` is the minute of the day. Shown in the readout on hover. */
  events?: FocusEvent[];
  className?: string;
}

const NO_EVENTS: FocusEvent[] = [];
const NO_RISE = {};
/** How far the bars beside the hovered one step aside, in px. */
const GAP = 2;

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/**
 * A live count, a bar a minute, sliding in from the right. Point at it
 * and it holds still so you can read a bar, while a badge counts the
 * minutes that arrived meanwhile; let go and it catches up in one smooth
 * slide. Focus it and press Space to hold it from the keyboard. The
 * newest bar in view is violet and the rest ink; the bar you point at
 * stays as it is while the bars beside it step aside (the Caesura cut).
 * The first bars rise flat, hold a beat and settle; while live, a ‖
 * breathes beside the count, and comes to rest when held.
 */
export function LiveTraffic({ read, startAt, span = 30, every = 2000, noun, events = NO_EVENTS, className }: LiveTrafficProps) {
  const [head, setHead] = React.useState(startAt);
  const [held, setHeld] = React.useState<number | null>(null);
  const [hover, setHover] = React.useState<number | null>(null);
  const reduce = useReducedMotion();
  // The bars in the first window rise with the load beat, each keyed by its minute so a slide never restarts it.
  const [opening] = React.useState(() => ({ first: startAt - Math.max(1, span) + 1, last: startAt }));
  const count = Math.max(1, span);
  const rises = React.useMemo(() => Array.from({ length: count }, (_, i) => rise(i, count, reduce)), [count, reduce]);

  React.useEffect(() => {
    const id = setInterval(() => setHead((h) => h + 1), every);
    return () => clearInterval(id);
  }, [every]);

  const end = held ?? head;
  const minutes = Array.from({ length: Math.max(1, span) }, (_, i) => end - Math.max(1, span) + 1 + i);
  const counts = minutes.map(read);
  const tallest = Math.max(...counts, 12);
  const latest = read(head);
  const lastFive = Array.from({ length: 5 }, (_, i) => read(head - i)).reduce((a, b) => a + b, 0);
  const waiting = held !== null ? head - held : 0;
  const shown = hover !== null ? { count: read(hover), minute: hover } : null;
  const notes = hover !== null ? events.filter((e) => e.at === hover) : NO_EVENTS;
  const marked = new Set(events.map((e) => e.at));

  const hold = () => setHeld((h) => h ?? head);
  const release = () => {
    setHeld(null);
    setHover(null);
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <div aria-live="off" className="flex min-w-0 items-baseline gap-2">
          <span className="font-semibold text-2xl tabular-nums">{shown ? shown.count : latest}</span>
          <span className="min-w-0 truncate text-muted-foreground text-xs">
            {shown ? `${noun} at ${clock(shown.minute)}` : `${noun} this minute · ${lastFive} in the last 5`}
          </span>
          {notes.map((e) => (
            <span className="flex min-w-0 items-baseline gap-1.5 text-xs" key={e.title}>
              <span aria-hidden className="size-1.5 shrink-0 -translate-y-px rotate-45 rounded-[1px] bg-(--chart-focus)" />
              <span className="truncate" title={e.title}>
                {e.title}
              </span>
            </span>
          ))}
        </div>
        <span className={cn("flex shrink-0 items-center gap-1.5 text-2xs transition-colors", held !== null ? "text-foreground" : "text-muted-foreground")}>
          <BreathingMark breathing={held === null} className={cn("size-3 transition-colors", held !== null ? "text-muted-foreground" : "text-success")} />
          {held !== null ? `Held · ${waiting} new` : "Live"}
        </span>
      </div>

      <div
        aria-label={`${noun}, a bar per minute, ${held !== null ? "held" : "live"}. Press Space to ${held !== null ? "release" : "hold"}.`}
        aria-pressed={held !== null}
        className="flex h-28 items-end gap-[3px] overflow-hidden rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        onBlur={release}
        onKeyDown={(event) => {
          if (event.key !== " " && event.key !== "Enter") return;
          event.preventDefault();
          if (held !== null) release();
          else hold();
        }}
        onPointerEnter={hold}
        onPointerLeave={release}
        role="button"
        tabIndex={0}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {minutes.map((m, i) => (
            <motion.div
              animate={{ opacity: 1, scaleY: 1 }}
              className="h-full flex-1 origin-bottom"
              exit={{ opacity: 0, transition: { duration: duration.fast } }}
              initial={{ opacity: 0, scaleY: reduce ? 1 : 0.2 }}
              key={m}
              layout={!reduce}
              onPointerEnter={() => setHover(m)}
              transition={{ duration: duration.slow, ease: ease.out }}
            >
              {/* The gap and the dim live on the inner column: the outer one belongs to the layout animation. */}
              <div
                className="flex h-full flex-col gap-1"
                style={{
                  transform: hover !== null && !reduce ? `translateX(${Math.sign(m - hover) * GAP}px)` : undefined,
                  transition: "transform var(--duration-fast) var(--ease-out)",
                }}
              >
                <div className="relative min-h-0 flex-1 overflow-hidden">
                  <motion.div className="absolute inset-0 origin-bottom" {...(m >= opening.first && m <= opening.last ? rises[m - opening.first] : NO_RISE)}>
                    {/* A full-height bar slid down to its count, so a new tallest bar rescales the rest by transform. */}
                    <div
                      className={cn(
                        "absolute inset-0 rounded-t-[3px] transition-[translate,background-color] duration-(--duration-slow) ease-out motion-reduce:transition-none",
                        m === end ? "bg-(--chart-focus)" : "bg-(--chart-ink-1)",
                      )}
                      style={{ translate: `0 ${(1 - counts[i] / tallest) * 100}%` }}
                    />
                  </motion.div>
                </div>
                {events.length > 0 && (
                  <span className="flex h-2 shrink-0 justify-center">
                    {marked.has(m) && (
                      <span
                        className="size-[7px] rounded-[1.5px] border"
                        style={{
                          backgroundColor: hover === m ? "var(--chart-focus)" : "var(--background)",
                          borderColor: hover === m ? "var(--chart-focus)" : "var(--muted-foreground)",
                          transform: `rotate(45deg) scale(${hover === m ? 1.2 : 1})`,
                          transition: "background-color var(--duration-base) var(--ease-out), border-color var(--duration-base) var(--ease-out), transform var(--duration-base) var(--ease-out)",
                        }}
                      />
                    )}
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div aria-hidden className="flex justify-between font-mono text-2xs text-muted-foreground">
        <span>{clock(minutes[0])}</span>
        <span>{clock(end)}</span>
      </div>
    </div>
  );
}
