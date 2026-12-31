"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { ArrowDownIcon, PinIcon, XIcon } from "@/components/base/icons";
import type { Level, LogLine } from "@/demo/developer";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface LogStreamProps {
  /** The line with this number. Lines arrive in order from 0. */
  read: (n: number) => LogLine;
  /** Milliseconds between lines in the demo; real logs push their own. */
  every?: number;
  /** Lines already there when it opens. */
  backlog?: number;
  service: string;
  className?: string;
}

const KEEP = 300;
const CONTEXT = 2;
const tone: Record<Level, string> = {
  debug: "text-muted-foreground",
  error: "text-destructive",
  info: "text-foreground",
  warn: "text-warning",
};
const filters = [
  { label: "All", levels: ["debug", "info", "warn", "error"] as Level[] },
  { label: "Warnings", levels: ["warn", "error"] as Level[] },
  { label: "Errors", levels: ["error"] as Level[] },
];

/**
 * A live log that you can stop to think in. Click a line, or press P on
 * it, to pin it: it stays at the top with the lines just before and after
 * it, so the context doesn't scroll away while the stream keeps going.
 * Scroll up and following pauses, with a count of what arrived meanwhile.
 */
export function LogStream({ read, every = 700, backlog = 40, service, className }: LogStreamProps) {
  const [count, setCount] = React.useState(backlog);
  const [follow, setFollow] = React.useState(true);
  const [seen, setSeen] = React.useState(backlog);
  const [pins, setPins] = React.useState<number[]>([]);
  const [filter, setFilter] = React.useState(0);
  const [cursor, setCursor] = React.useState<number | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    const id = setInterval(() => setCount((c) => c + 1), every);
    return () => clearInterval(id);
  }, [every]);

  const lines = React.useMemo(() => {
    const from = Math.max(0, count - KEEP);
    return Array.from({ length: count - from }, (_, i) => read(from + i));
  }, [count, read]);
  const shown = lines.filter((l) => filters[filter].levels.includes(l.level));
  const errors = lines.filter((l) => l.level === "error").length;
  const warnings = lines.filter((l) => l.level === "warn").length;

  // Keep the newest line in view while following; a new line is the trigger.
  React.useEffect(() => {
    const el = scrollRef.current;
    if (follow && el) el.scrollTop = el.scrollHeight;
    // The deps are the trigger, not values read inside.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [follow, shown.length]);

  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 8;
    if (atBottom !== follow) setFollow(atBottom);
    if (atBottom) setSeen(count);
  };
  const behind = follow ? 0 : count - Math.max(seen, count - KEEP);

  const pin = (id: number) => setPins((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const row = (l: LogLine, opts: { dim?: boolean; inTray?: boolean } = {}) => (
    <div
      className={cn(
        "grid grid-cols-[4.5rem_3rem_1fr] items-baseline gap-2 rounded px-2 py-0.5 font-mono text-xs leading-5",
        opts.dim && "opacity-45",
        !opts.inTray && cursor === l.id && "bg-muted",
        !opts.inTray && pins.includes(l.id) && "bg-chart-1/8",
      )}
    >
      <span className="text-muted-foreground tabular-nums">{l.at}</span>
      <span className={cn("uppercase", tone[l.level])}>{l.level}</span>
      <span className={cn("min-w-0 break-words", l.level === "error" && "text-destructive")}>{l.text}</span>
    </div>
  );

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div className="flex items-center justify-between gap-3 border-b px-3 py-2">
        <div className="flex items-center gap-2 text-sm">
          <span className={cn("size-1.5 rounded-full", follow ? "animate-pulse bg-success" : "bg-muted-foreground")} />
          <span className="font-medium">{service}</span>
          <span className="text-muted-foreground text-xs">{follow ? "Following" : "Paused while you read"}</span>
        </div>
        <div className="flex gap-1" role="radiogroup" aria-label="Show">
          {filters.map((f, i) => (
            <button
              aria-checked={filter === i}
              className={cn(
                "rounded-md px-2 py-0.5 text-xs transition-colors",
                filter === i ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
              key={f.label}
              onClick={() => setFilter(i)}
              role="radio"
              type="button"
            >
              {f.label}
              {i === 1 && <span className="ml-1 text-warning tabular-nums">{warnings + errors}</span>}
              {i === 2 && <span className="ml-1 text-destructive tabular-nums">{errors}</span>}
            </button>
          ))}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {pins.length > 0 && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden border-b bg-muted/30"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }}
          >
            <div className="flex max-h-48 flex-col gap-2 overflow-y-auto p-2">
              {pins.map((id) => (
                <div className="relative rounded-lg border bg-card py-1" key={id}>
                  {Array.from({ length: CONTEXT * 2 + 1 }, (_, k) => id - CONTEXT + k)
                    .filter((n) => n >= 0 && n < count)
                    .map((n) => (
                      <React.Fragment key={n}>{row(read(n), { dim: n !== id, inTray: true })}</React.Fragment>
                    ))}
                  <button
                    aria-label={`Unpin the line at ${read(id).at}`}
                    className="absolute top-1.5 right-1.5 rounded p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                    onClick={() => pin(id)}
                    type="button"
                  >
                    <XIcon className="size-3.5" variant="stroke" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="relative">
        {/* One tab stop: arrows move through lines, P pins, Escape lets go. */}
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
        <div
          aria-label={`${service} log. Arrow keys move between lines, P pins a line.`}
          className="h-72 overflow-y-auto py-1 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
          onBlur={() => setCursor(null)}
          onKeyDown={(event) => {
            const at = cursor === null ? shown.length : shown.findIndex((l) => l.id === cursor);
            if (event.key === "ArrowUp" || event.key === "ArrowDown") {
              event.preventDefault();
              const next = shown[Math.max(0, Math.min(shown.length - 1, at + (event.key === "ArrowUp" ? -1 : 1)))];
              setCursor(next?.id ?? null);
              setFollow(false);
            } else if ((event.key === "p" || event.key === "P") && cursor !== null) pin(cursor);
            else if (event.key === "Escape") setCursor(null);
          }}
          onScroll={onScroll}
          ref={scrollRef}
          role="log"
          // A live log region you can move through with the keyboard.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
        >
          {shown.map((l) => (
            // Clicking a line pins it; the keyboard path is P on the log.
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events
            <div className="group relative cursor-pointer" key={l.id} onClick={() => pin(l.id)}>
              {row(l)}
              <PinIcon
                className={cn(
                  "absolute top-1 right-2 size-3.5 transition-opacity",
                  pins.includes(l.id) ? "text-chart-1 opacity-100" : "text-muted-foreground opacity-0 group-hover:opacity-100",
                )}
              />
            </div>
          ))}
        </div>
        <AnimatePresence>
          {behind > 0 && (
            <motion.button
              animate={{ opacity: 1, y: 0 }}
              className="focus-ring absolute bottom-3 left-1/2 flex h-6 -translate-x-1/2 items-center gap-1.5 rounded-full bg-foreground px-3 text-background text-xs tabular-nums shadow-md"
              exit={{ opacity: 0, y: reduce ? 0 : 6 }}
              initial={{ opacity: 0, y: reduce ? 0 : 6 }}
              onClick={() => {
                setFollow(true);
                setSeen(count);
              }}
              transition={{ duration: duration.fast, ease: ease.out }}
              type="button"
            >
              <ArrowDownIcon className="size-3.5" variant="stroke" />
              {behind} new {behind === 1 ? "line" : "lines"}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
