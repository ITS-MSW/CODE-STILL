"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Slider } from "@/components/base/slider";
import { cn } from "@/lib/utils";

export interface LimitReachedProps {
  /** What ran out, like "Meeting room hours". */
  what: string;
  used: number;
  limit: number;
  unit: [string, string];
  /** When the allowance starts again, in words, like "Jan 1". */
  resetsOn: string;
  daysLeft: number;
  /** Price of one extra unit. */
  pricePerUnit: number;
  currency?: string;
  /** Most extra units on offer. */
  maxExtra?: number;
  onAdd: (extra: number) => Promise<void>;
  className?: string;
}

/**
 * The moment an allowance runs out, with both ways forward side by side.
 * Drag to add a few more and the bar grows past its end to the new
 * limit, priced as you go; or see exactly when it fills back up on its
 * own. Nothing is charged until you press the button.
 */
export function LimitReached({ what, used, limit, unit, resetsOn, daysLeft, pricePerUnit, currency = "€", maxExtra = 20, onAdd, className }: LimitReachedProps) {
  const [extra, setExtra] = React.useState(5);
  const [state, setState] = React.useState<"open" | "adding" | "added">("open");
  const total = limit + (state === "added" ? extra : 0);
  const scale = limit + maxExtra;
  const price = extra * pricePerUnit;

  return (
    <div className={cn("flex flex-col gap-5 rounded-2xl border bg-card p-6", className)}>
      <div className="flex flex-col gap-1.5">
        <h2 className="font-semibold text-lg tracking-tight">{state === "added" ? `${extra} more ${unit[extra === 1 ? 0 : 1]} added` : `You've used all your ${what.toLowerCase()}`}</h2>
        <p className="text-muted-foreground text-sm">
          {state === "added" ? `You have ${total - used} ${unit[total - used === 1 ? 0 : 1]} left this month.` : `${used} of ${limit} ${unit[1]} this month. They come back on ${resetsOn}, in ${daysLeft} ${daysLeft === 1 ? "day" : "days"}.`}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="relative h-3 overflow-hidden rounded-full bg-muted">
          <div className="absolute inset-y-0 left-0 rounded-full bg-warning" style={{ width: `${(Math.min(used, limit) / scale) * 100}%` }} />
          {/* The top-up reaches past the old end, so the new room shows. */}
          {/* It slides out of the room on offer (transform, not width), so the GPU does the moving. */}
          <div className="absolute inset-y-0 right-0 overflow-hidden" style={{ left: `${(limit / scale) * 100}%` }}>
            <div
              className="absolute inset-0 rounded-r-full bg-chart-1/50 transition-transform duration-(--duration-base) ease-out"
              style={{ transform: `translateX(${maxExtra > 0 ? (extra / maxExtra - 1) * 100 : -100}%)` }}
            />
          </div>
          <div className="absolute inset-y-0 w-0.5 bg-card" style={{ left: `${(limit / scale) * 100}%` }} />
        </div>
        <div className="relative h-4 font-mono text-2xs text-muted-foreground">
          <span className="absolute left-0">0</span>
          <span className="absolute -translate-x-1/2" style={{ left: `${(limit / scale) * 100}%` }}>
            {limit}
          </span>
          {/* A layer as wide as the limit, shifted by the top-up: it ends where the new room ends and never overhangs the track. */}
          <span
            className="absolute inset-y-0 left-0 transition-transform duration-(--duration-base) ease-out"
            style={{ transform: `translateX(${limit > 0 ? (extra / limit) * 100 : 0}%)`, width: `${(limit / scale) * 100}%` }}
          >
            <span className="absolute right-0 translate-x-1/2 text-chart-1 tabular-nums">{limit + extra}</span>
          </span>
        </div>
      </div>

      {state !== "added" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-xl border p-4">
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-sm">Add {extra} {extra === 1 ? unit[0] : unit[1]}</span>
              <span className="font-medium text-sm tabular-nums">
                {currency}
                {price}
              </span>
            </div>
            <Slider aria-label={`Extra ${unit[1]}`} max={maxExtra} min={1} onValueChange={(v) => setExtra(Array.isArray(v) ? v[0] : v)} step={1} value={[extra]} />
            <Button
              disabled={state === "adding"}
              onClick={async () => {
                setState("adding");
                await onAdd(extra);
                setState("added");
              }}
              size="sm"
            >
              {state === "adding" ? "Adding…" : `Add for ${currency}${price}`}
            </Button>
          </div>
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-dashed p-4">
            <div className="flex flex-col gap-1">
              <span className="font-medium text-sm">Wait for {resetsOn}</span>
              <span className="text-muted-foreground text-xs">Your {limit} {unit[1]} come back at no cost. Bookings you already have stay.</span>
            </div>
            <div className="flex gap-0.5" aria-label={`${daysLeft} ${daysLeft === 1 ? "day" : "days"} to go`} role="img">
              {Array.from({ length: Math.min(daysLeft, 14) }, (_, i) => (
                // Day ticks are positional.
                // oxlint-disable-next-line react/no-array-index-key
                <span className="h-4 flex-1 rounded-[2px] bg-muted" key={i} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
