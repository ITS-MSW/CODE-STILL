"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { StarIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

const WORDS = ["", "Poor", "Fair", "Good", "Great", "Excellent"];
const STARS = [1, 2, 3, 4, 5];

export interface RatingProps {
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Words for 1 to 5, shown under the stars. */
  words?: [string, string, string, string, string];
  "aria-label": string;
  className?: string;
}

/**
 * One to five stars. The gold follows the pointer smoothly across the row,
 * so you see exactly where you are, and settles on a whole star when you
 * click. The word under the stars changes as you move. Arrow keys work
 * like a slider.
 */
export function Rating({ value, defaultValue = 0, onValueChange, words, className, ...aria }: RatingProps) {
  const [rating, setRating] = useControllableState({ defaultValue, onChange: onValueChange, value });
  const [hover, setHover] = React.useState<number | null>(null);
  const rowRef = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const labels = words ? ["", ...words] : WORDS;

  const at = (clientX: number) => {
    const box = rowRef.current?.getBoundingClientRect();
    if (!box) return 0;
    return Math.min(5, Math.max(0, ((clientX - box.left) / box.width) * 5));
  };

  // While hovering, the fill tracks the pointer; otherwise it sits on the value.
  const fill = hover ?? rating;
  const shown = hover === null ? rating : Math.max(1, Math.ceil(hover));

  const onKeyDown = (event: React.KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowDown: -1, ArrowLeft: -1, ArrowRight: 1, ArrowUp: 1, End: 5 - rating, Home: 1 - rating };
    if (!(event.key in moves)) return;
    event.preventDefault();
    setRating(Math.min(5, Math.max(1, rating + moves[event.key])));
  };

  return (
    <div className={cn("flex flex-col items-center gap-1.5", className)}>
      <div
        {...aria}
        aria-valuemax={5}
        aria-valuemin={1}
        aria-valuenow={rating || undefined}
        aria-valuetext={rating ? `${rating} of 5, ${labels[rating]}` : "Not rated"}
        className="focus-ring relative flex cursor-pointer touch-none rounded-sm"
        onKeyDown={onKeyDown}
        onPointerDown={(event) => setRating(Math.max(1, Math.ceil(at(event.clientX))))}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(event) => event.pointerType === "mouse" && setHover(at(event.clientX))}
        ref={rowRef}
        role="slider"
        tabIndex={0}
      >
        {/* The empty row, then the same row in gold, clipped to the fill. */}
        <div aria-hidden className="flex gap-1 text-border">
          {STARS.map((n) => (
            <StarIcon className="size-7" key={n} variant="fill" />
          ))}
        </div>
        <div
          aria-hidden
          className={cn(
            "absolute inset-0 flex gap-1 text-status-amber",
            hover === null && "transition-[clip-path] duration-(--duration-slow) ease-out motion-reduce:transition-none",
          )}
          style={{ clipPath: `inset(0 ${100 - (fill / 5) * 100}% 0 0)` }}
        >
          {STARS.map((n) => (
            <StarIcon className="size-7" key={n} variant="fill" />
          ))}
        </div>
      </div>
      <div aria-hidden className="relative h-4 w-full overflow-hidden text-center text-muted-foreground text-xs">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            className="block"
            exit={{ opacity: 0, y: reduce ? 0 : -6 }}
            initial={{ opacity: 0, y: reduce ? 0 : 6 }}
            key={shown}
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            {shown ? labels[shown] : "Tap a star"}
          </motion.span>
        </AnimatePresence>
      </div>
    </div>
  );
}
