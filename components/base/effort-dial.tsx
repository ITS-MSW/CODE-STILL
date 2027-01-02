"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import type { ModelEffort } from "@/components/base/model-picker";
import { useControllableState } from "@/hooks/use-controllable-state";
import { caesura } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** The four effort colours in global.css, calm lavender to warm violet-rose. */
const TONE = ["bg-(--effort-1)", "bg-(--effort-2)", "bg-(--effort-3)", "bg-(--effort-4)"] as const;

/** Which of the four colours level `i` of `n` wears: the ramp spread over however many levels there are. */
export const effortTone = (i: number, n: number) => (n <= 1 ? 2 : Math.round((i / (n - 1)) * 3));

/** A bar's height, lowest level first: a third of the tallest, rising to full. */
const heightOf = (i: number, n: number) => `${(n <= 1 ? 1 : 0.3 + (0.7 * i) / (n - 1)) * 100}%`;

const SIZE = {
  lg: { bar: "w-2.5", bars: "h-8 gap-1.5", root: "h-12 gap-3 px-2" },
  md: { bar: "w-1", bars: "h-5 gap-[3px]", root: "h-8 gap-2 px-1.5" },
  sm: { bar: "w-[3px]", bars: "h-3.5 gap-[2px]", root: "h-6 gap-1.5 px-1" },
} as const;

const isRtl = (el: Element) => getComputedStyle(el).direction === "rtl";

/** How the level last changed: a press settles, keys and drags land at once. */
type Cause = "press" | "key" | "drag";

export interface EffortBarsProps {
  /** Lit bars, from 1. 0 lights none. */
  level: number;
  /** How many bars. */
  bars: number;
  className?: string;
}

/**
 * Effort as a tiny row of rising bars, each lit one in its own step of the
 * effort ramp. For a trigger or a row; hidden from screen readers, so say
 * the level in the host's label.
 */
export function EffortBars({ level, bars, className }: EffortBarsProps) {
  return (
    <span aria-hidden className={cn("inline-flex h-2.5 shrink-0 items-end gap-[2px]", className)} data-slot="effort-bars">
      {Array.from({ length: bars }, (_, i) => (
        <span
          className={cn("w-[3px] rounded-[1px] transition-colors duration-(--duration-fast)", i < level ? TONE[effortTone(i, bars)] : "bg-current opacity-25")}
          // oxlint-disable-next-line react/no-array-index-key -- bars are positions, not items
          key={i}
          style={{ height: heightOf(i, bars) }}
        />
      ))}
    </span>
  );
}

export interface EffortDialProps {
  /** How hard the model can work, lowest first. */
  levels: ModelEffort[];
  /** The level's id. Leave it out and use `defaultValue` to let the dial keep it. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  size?: "sm" | "md" | "lg";
  /** Names it for screen readers. */
  label?: string;
  /**
   * Set false when a host holds focus and steps the dial itself, like a
   * menu row that listens for the arrows. It still takes presses and drags.
   */
  focusable?: boolean;
  className?: string;
}

/**
 * How hard the model thinks, as bars that rise and warm. Each lit bar wears
 * its own step of the effort ramp, so the fill turns from calm lavender to
 * warm rose as effort grows, with a soft glow under the lit run. The top
 * level takes a breath of light when reached, and a slow shimmer rises
 * through it while it holds. Press a bar or drag across them; arrows,
 * Home and End step it. Hover previews a level before you pick it. With
 * reduced motion only the colours change.
 */
export function EffortDial({ levels, value, defaultValue, onValueChange, size = "md", label = "Effort", focusable = true, className }: EffortDialProps) {
  const n = levels.length;
  const [picked, setPicked] = useControllableState({
    defaultValue: defaultValue ?? levels[Math.floor((n - 1) / 2)]?.id ?? "",
    onChange: onValueChange,
    value,
  });
  const reduce = useReducedMotion() ?? false;
  const root = React.useRef<HTMLDivElement>(null);
  const bars = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(root);
  const [cause, setCause] = React.useState<Cause>("key");
  // What moved the word last: a hover preview glides it too.
  const [wordCause, setWordCause] = React.useState<Cause | "hover">("key");
  const [preview, setPreview] = React.useState<number | null>(null);
  const [dragging, setDragging] = React.useState(false);
  // Counts arrivals at the top, so each one takes its own breath of light.
  const [flares, setFlares] = React.useState(0);

  const at = Math.max(0, levels.findIndex((l) => l.id === picked));
  const top = n > 1 && at === n - 1;
  const current = levels[at];
  const shown = preview !== null && preview !== at && !dragging ? preview : at;
  const s = SIZE[size];

  const set = (i: number, how: Cause) => {
    const next = levels[Math.min(n - 1, Math.max(0, i))];
    if (!next || next.id === picked) return;
    setCause(how);
    setWordCause(how);
    if (!reduce && i === n - 1 && n > 1) setFlares((f) => f + 1);
    setPicked(next.id);
  };

  const indexAt = (clientX: number) => {
    const el = bars.current;
    const box = el?.getBoundingClientRect();
    if (!el || !box || box.width === 0) return at;
    const from = isRtl(el) ? box.right - clientX : clientX - box.left;
    return Math.min(n - 1, Math.max(0, Math.floor((from / box.width) * n)));
  };

  if (!current) return null;
  // Presses settle; keys, drags and reduced motion land at once.
  const settles = cause === "press" && !reduce;
  const glowFrom = "var(--effort-1)";
  const glowTo = `var(--effort-${effortTone(at, n) + 1})`;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- a slider when focusable; a host's row holds the keys otherwise
    <div
      aria-hidden={focusable ? undefined : true}
      aria-label={focusable ? label : undefined}
      aria-orientation={focusable ? "horizontal" : undefined}
      aria-valuemax={focusable ? n - 1 : undefined}
      aria-valuemin={focusable ? 0 : undefined}
      aria-valuenow={focusable ? at : undefined}
      aria-valuetext={focusable ? current.label : undefined}
      className={cn("group/dial inline-flex shrink-0 select-none items-center rounded-lg outline-none", focusable && "focus-ring", s.root, className)}
      data-level={current.id}
      data-slot="effort-dial"
      onKeyDown={
        focusable
          ? (event) => {
              const back = isRtl(event.currentTarget) ? 1 : -1;
              const step = { ArrowDown: at - 1, ArrowLeft: at + back, ArrowRight: at - back, ArrowUp: at + 1, End: n - 1, Home: 0, PageDown: 0, PageUp: n - 1 }[event.key];
              if (step === undefined) return;
              event.preventDefault();
              set(step, "key");
            }
          : undefined
      }
      ref={root}
      role={focusable ? "slider" : undefined}
      tabIndex={focusable ? 0 : undefined}
    >
      <span
        className="flex h-full cursor-pointer touch-none items-center"
        onLostPointerCapture={() => setDragging(false)}
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          setDragging(true);
          setPreview(null);
          set(indexAt(event.clientX), "press");
        }}
        onPointerLeave={() => setPreview(null)}
        onPointerMove={(event) => {
          const i = indexAt(event.clientX);
          if (dragging) set(i, "drag");
          else if (event.pointerType === "mouse") {
            setPreview(i);
            setWordCause("hover");
          }
        }}
        onPointerUp={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          setDragging(false);
        }}
      >
        <span className={cn("relative flex items-end", s.bars)} ref={bars}>
          {/* The glow under the lit run, warming with it. */}
          <motion.span
            animate={{ scaleX: (at + 1) / n }}
            aria-hidden
            className={cn("pointer-events-none absolute inset-x-0 origin-left rounded-full rtl:origin-right opacity-45 dark:opacity-60", size === "lg" ? "-bottom-1.5 h-4 blur-[10px]" : "-bottom-1 h-2.5 blur-[6px]")}
            initial={false}
            style={{ background: `linear-gradient(to right, ${glowFrom}, ${glowTo})` }}
            transition={settles ? caesura.settle : { duration: 0 }}
          />
          {/* The top level's breath: one beat of light, then it settles. */}
          <AnimatePresence>
            {top && flares > 0 && (
              <motion.span
                animate={{ opacity: 0, scale: 1.6 }}
                aria-hidden
                className="pointer-events-none absolute -end-2 -top-1.5 size-5 rounded-full bg-(--effort-4) blur-md"
                exit={{ opacity: 0, transition: { duration: 0 } }}
                initial={{ opacity: 0.55, scale: 0.9 }}
                key={flares}
                transition={{ duration: (caesura.beatMs / 1000) * 1.5, ease: ease.out }}
              />
            )}
          </AnimatePresence>
          {levels.map((l, i) => {
            const lit = i <= at;
            const hinted = !lit && i <= shown;
            return (
              <motion.span
                animate={{ scaleY: lit || hinted ? 1 : 0.84 }}
                className={cn(
                  "relative origin-bottom overflow-hidden transition-[background-color,opacity] duration-(--duration-fast)",
                  size === "lg" ? "rounded-[3px]" : "rounded-[1.5px]",
                  // Keys land at once, colour too.
                  cause === "key" && "transition-none",
                  s.bar,
                  lit ? TONE[effortTone(i, n)] : hinted ? cn(TONE[effortTone(i, n)], "opacity-40") : "bg-muted-foreground/25",
                )}
                initial={false}
                key={l.id}
                style={{ height: heightOf(i, n) }}
                transition={settles ? { ...caesura.settle, delay: lit ? Math.max(0, i - 1) * 0.03 : 0 } : { duration: 0 }}
              >
                {top && seen && !reduce && (
                  <motion.span
                    animate={{ y: ["110%", "-110%"] }}
                    aria-hidden
                    className="absolute inset-0 bg-linear-to-t from-transparent via-primary-foreground/50 to-transparent"
                    initial={{ y: "110%" }}
                    transition={{ delay: 0.6 + i * 0.12, duration: 1.2, ease: ease.inOut, repeat: Infinity, repeatDelay: 2.6 }}
                  />
                )}
              </motion.span>
            );
          })}
        </span>
      </span>
      <Word at={shown} large={size === "lg"} levels={levels} muted={shown !== at} rising={shown >= at} still={reduce || wordCause === "key" || wordCause === "drag"} tone={`var(--effort-${effortTone(shown, n) + 1})`} />
    </div>
  );
}

/** The level's one word. Every word sits in the same cell, so the width never moves. */
function Word({ levels, at, muted, rising, still, large, tone }: { levels: ModelEffort[]; at: number; muted: boolean; rising: boolean; still: boolean; /** The big dial's word wears its level's colour. */ large?: boolean; tone?: string }) {
  const word = levels[at];
  const lift = still ? 0 : 5;
  return (
    <span className={cn("relative grid font-medium leading-none", large ? "text-sm" : "text-xs")}>
      {levels.map((l) => (
        <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap" key={l.id}>
          {l.label}
        </span>
      ))}
      <AnimatePresence initial={false} mode="popLayout">
        {word && (
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            aria-hidden
            className={cn("col-start-1 row-start-1 whitespace-nowrap transition-colors duration-(--duration-fast)", muted ? "text-muted-foreground" : "text-foreground")}
            style={large && !muted ? { color: tone } : undefined}
            exit={{ opacity: 0, transition: { duration: still ? 0 : duration.instant }, y: rising ? -lift : lift }}
            initial={{ opacity: 0, y: rising ? lift : -lift }}
            key={word.id}
            transition={still ? { duration: 0 } : { duration: duration.fast, ease: ease.out }}
          >
            {word.label}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
