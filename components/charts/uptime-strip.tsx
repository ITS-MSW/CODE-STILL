"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { PinIcon, XIcon } from "@/components/base/icons";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { settleCss } from "@/components/charts/caesura-shapes";
import { caesura } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type DayHealth = "up" | "slow" | "down";

export interface UptimeDay {
  date: string;
  status: DayHealth;
  /** Minutes affected that day. */
  minutes: number;
  note?: string;
}

export interface UptimeStripProps {
  days: UptimeDay[];
  /** What is being watched, like "Door access". */
  service: string;
  className?: string;
}

const tone: Record<DayHealth, string> = {
  down: "bg-destructive",
  slow: "bg-warning",
  up: "bg-success/70",
};
const word: Record<DayHealth, string> = { down: "Outage", slow: "Slow", up: "No issues" };
/** How far the days beside the one you're on step aside, in px: the cut. */
const GAP = caesura.cut;
/** How much of the draw one bar takes to rise; the rest is the stagger. */
const RISE = 0.4;

/**
 * A day per bar, for a service people rely on. Hover or arrow along the
 * strip to read each day; ] and [ jump straight to the next or previous
 * day that had trouble. Press Enter, or click, to pin a day's note under
 * the strip, so you can compare incidents side by side. Colour stays
 * for health; the day you're on is marked by the cut, the days either
 * side of it stepping aside, and pinned days carry the one violet mark.
 * On load the bars rise in ink, hold a beat, then their health settles in.
 */
export function UptimeStrip({ days, service, className }: UptimeStripProps) {
  const [active, setActive] = React.useState<number | null>(null);
  // Arrowing along the strip snaps; only the pointer gets the eased gap.
  const [keyed, setKeyed] = React.useState(false);
  const [pinned, setPinned] = React.useState<number[]>([]);
  const barsRef = React.useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  const { begun, settled } = useLoadBeat();

  const affected = days.reduce((n, d) => n + d.minutes, 0);
  const uptime = days.length ? 100 - (affected / (days.length * 24 * 60)) * 100 : 100;
  const outages = days.filter((d) => d.status === "down").length;
  const slow = days.filter((d) => d.status === "slow").length;
  const troubled = days.flatMap((d, i) => (d.status === "up" ? [] : [i]));

  const move = (to: number) => {
    const next = Math.max(0, Math.min(days.length - 1, to));
    setActive(next);
    barsRef.current[next]?.focus();
  };
  const pin = (i: number) => {
    if (days[i].status === "up") return;
    setPinned((list) => (list.includes(i) ? list.filter((p) => p !== i) : [...list, i].toSorted((a, b) => a - b)));
  };

  const onKeyDown = (event: React.KeyboardEvent, i: number) => {
    const jump = (dir: 1 | -1) => (dir > 0 ? troubled.find((t) => t > i) : troubled.findLast((t) => t < i));
    const to =
      event.key === "ArrowRight" ? i + 1
      : event.key === "ArrowLeft" ? i - 1
      : event.key === "Home" ? 0
      : event.key === "End" ? days.length - 1
      : event.key === "]" ? jump(1)
      : event.key === "[" ? jump(-1)
      : undefined;
    if (to === undefined) return;
    event.preventDefault();
    move(to);
  };

  const shown = active ?? null;
  const day = shown !== null ? days[shown] : null;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-medium text-sm">{service}</p>
        <p className="text-muted-foreground text-xs tabular-nums">
          <span className="font-medium text-foreground">{uptime.toFixed(2)}%</span> · {outages} {outages === 1 ? "outage" : "outages"}, {slow}{" "}
          slow {slow === 1 ? "day" : "days"}
        </p>
      </div>

      <div
        aria-label={`${service}, one bar a day`}
        className="flex h-8 items-end gap-[2px]"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setActive(null);
        }}
        onPointerLeave={(event) => {
          // A day focused from the keyboard keeps its cut when the pointer leaves.
          if (!event.currentTarget.contains(document.activeElement)) setActive(null);
        }}
        role="toolbar"
      >
        {days.map((d, i) => (
          <button
            aria-label={`${d.date}: ${word[d.status]}${d.minutes ? `, ${d.minutes} minutes` : ""}`}
            aria-pressed={d.status === "up" ? undefined : pinned.includes(i)}
            className={cn(
              "relative h-full min-w-px flex-1 outline-none transition-transform duration-(--duration-fast) ease-out",
              d.status === "up" ? "cursor-default" : "cursor-pointer",
            )}
            // Bars are positional: one per day, never reordered.
            // oxlint-disable-next-line react/no-array-index-key
            key={i}
            onClick={() => pin(i)}
            onFocus={() => {
              setActive(i);
              setKeyed(true);
            }}
            onKeyDown={(event) => onKeyDown(event, i)}
            onPointerEnter={() => {
              setActive(i);
              setKeyed(false);
            }}
            ref={(el) => {
              barsRef.current[i] = el;
            }}
            style={{
              // The cut: the days either side of this one step aside. Arrow keys
              // and reduced motion move it at once; it is the focus mark too.
              transform: shown !== null && shown !== i ? `translateX(${Math.sign(i - shown) * GAP}px)` : undefined,
              transitionDuration: keyed || reduce ? "0s" : undefined,
            }}
            tabIndex={i === (active ?? days.length - 1) ? 0 : -1}
            type="button"
          >
            {/* The bar rises in ink as the strip draws, then its health settles in. */}
            <span
              aria-hidden
              className="absolute inset-0 origin-bottom motion-reduce:transition-none"
              style={{
                opacity: begun ? 1 : 0,
                transform: begun ? "none" : "scaleY(0.2)",
                transition: `transform ${chartBeat.drawS * RISE}s var(--ease-out), opacity ${chartBeat.drawS * RISE}s var(--ease-out)`,
                transitionDelay: `${((i / Math.max(1, days.length - 1)) * chartBeat.drawS * (1 - RISE)).toFixed(3)}s`,
              }}
            >
              <span className="absolute inset-0 rounded-[2px] bg-(--chart-ink-3)" style={{ opacity: settled ? 0 : 1, transition: settleCss("opacity") }} />
              <span className={cn("absolute inset-0 rounded-[2px]", tone[d.status])} style={{ opacity: settled ? 1 : 0, transition: settleCss("opacity") }} />
            </span>
            {pinned.includes(i) && <span aria-hidden className="absolute -top-2.5 left-1/2 size-1.5 -translate-x-1/2 rotate-45 rounded-[1px] bg-(--chart-focus)" />}
          </button>
        ))}
      </div>

      <div className="flex min-h-5 items-center justify-between gap-3 text-xs">
        {day ? (
          <span className="flex min-w-0 items-center gap-2" key={shown}>
            <span className={cn("size-2 shrink-0 rounded-full", tone[day.status])} />
            <span className="font-medium">{day.date}</span>
            <span className="truncate text-muted-foreground">
              {day.status === "up" ? "No issues" : `${word[day.status]} for ${day.minutes} min${day.note ? ` · ${day.note}` : ""}`}
            </span>
          </span>
        ) : (
          <span className="flex w-full justify-between font-mono text-2xs text-muted-foreground">
            <span>{days[0]?.date}</span>
            <span>
              Press <kbd className="font-sans">]</kbd> to jump to an incident
            </span>
            <span>{days.at(-1)?.date}</span>
          </span>
        )}
      </div>

      <AnimatePresence initial={false}>
        {pinned.length > 0 && (
          <motion.ul
            animate={{ opacity: 1 }}
            className="flex flex-col gap-1.5"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <AnimatePresence initial={false}>
              {pinned.map((i) => (
                <motion.li
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-start gap-2.5 rounded-lg border bg-muted/40 px-3 py-2 text-xs"
                  exit={{ opacity: 0, transition: { duration: duration.fast } }}
                  initial={{ opacity: 0, y: reduce ? 0 : -6 }}
                  key={i}
                  layout={!reduce}
                  transition={{ duration: duration.base, ease: ease.out }}
                >
                  <PinIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="font-medium">
                      {days[i].date} · {word[days[i].status]}, {days[i].minutes} min
                    </span>
                    {days[i].note && <span className="text-muted-foreground">{days[i].note}</span>}
                  </div>
                  <button
                    aria-label={`Unpin ${days[i].date}`}
                    className="rounded text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => pin(i)}
                    type="button"
                  >
                    <XIcon className="size-3.5" variant="stroke" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
