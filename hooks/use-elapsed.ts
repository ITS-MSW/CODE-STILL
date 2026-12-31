"use client";

import * as React from "react";

/**
 * Milliseconds since `startedAt`, until `endedAt`. While running it ticks
 * every `step` ms (100 by default), so a "Thinking 3.4s" counter moves;
 * once ended it holds the final figure and stops ticking.
 */
export function useElapsed(startedAt: number | undefined, endedAt?: number, step = 100): number {
  const running = startedAt !== undefined && endedAt === undefined;
  const [now, setNow] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick);
    const timer = setInterval(tick, step);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [running, step]);
  if (startedAt === undefined) return 0;
  if (endedAt !== undefined) return Math.max(0, endedAt - startedAt);
  return now === null ? 0 : Math.max(0, now - startedAt);
}

/** "0.8s", "12s", "1m 04s": short and steady for counters. */
export function formatElapsed(ms: number): string {
  if (ms < 10_000) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}
