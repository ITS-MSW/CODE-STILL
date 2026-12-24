"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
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
  className?: string;
}

const clock = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/**
 * A live count, a bar a minute, sliding in from the right. Point at it
 * and it holds still so you can read a bar, while a badge counts the
 * minutes that arrived meanwhile; let go and it catches up in one smooth
 * slide. Focus it and press Space to hold it from the keyboard.
 */
export function LiveTraffic({ read, startAt, span = 30, every = 2000, noun, className }: LiveTrafficProps) {
  const [head, setHead] = React.useState(startAt);
  const [held, setHeld] = React.useState<number | null>(null);
  const [hover, setHover] = React.useState<number | null>(null);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    const id = setInterval(() => setHead((h) => h + 1), every);
    return () => clearInterval(id);
  }, [every]);

  const end = held ?? head;
  const minutes = Array.from({ length: span }, (_, i) => end - span + 1 + i);
  const counts = minutes.map(read);
  const tallest = Math.max(...counts, 12);
  const latest = read(head);
  const lastFive = Array.from({ length: 5 }, (_, i) => read(head - i)).reduce((a, b) => a + b, 0);
  const waiting = held !== null ? head - held : 0;
  const shown = hover !== null ? { count: read(hover), minute: hover } : null;

  const hold = () => setHeld((h) => h ?? head);
  const release = () => {
    setHeld(null);
    setHover(null);
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <div aria-live="off" className="flex items-baseline gap-2">
          <span className="font-semibold text-2xl tabular-nums">{shown ? shown.count : latest}</span>
          <span className="text-muted-foreground text-xs">
            {shown ? `${noun} at ${clock(shown.minute)}` : `${noun} this minute · ${lastFive} in the last 5`}
          </span>
        </div>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2 py-0.5 text-2xs transition-colors",
            held !== null ? "bg-muted text-foreground" : "text-muted-foreground",
          )}
        >
          <span className={cn("size-1.5 rounded-full", held !== null ? "bg-muted-foreground" : "animate-pulse bg-success")} />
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
              className={cn(
                "h-full flex-1 origin-bottom",
                hover !== null && hover !== m && "opacity-40",
              )}
              exit={{ opacity: 0, transition: { duration: duration.fast } }}
              initial={{ opacity: 0, scaleY: reduce ? 1 : 0.2 }}
              key={m}
              layout={!reduce}
              onPointerEnter={() => setHover(m)}
              transition={{ duration: duration.slow, ease: ease.out }}
            >
              <div className="flex h-full flex-col justify-end">
                <div
                  className={cn("rounded-t-[3px] transition-[height] duration-(--duration-slow)", m === head ? "bg-chart-1" : "bg-chart-1/45")}
                  style={{ height: `${(counts[i] / tallest) * 100}%` }}
                />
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
