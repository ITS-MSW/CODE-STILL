"use client";

import type * as React from "react";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";

const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const absolute = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" });
const DAY = 86_400_000;

/**
 * "today", "in 3 days", "5 days ago". Past a week it switches to an absolute
 * date, because "340 days ago" makes people do maths.
 */
export function formatRelative(date: Date, now = new Date(), maxDays = 7): string {
  const days = Math.round((startOfDay(date) - startOfDay(now)) / DAY);
  if (Math.abs(days) > maxDays) return absolute.format(date);
  return rtf.format(days, "day");
}

/** Whole days between now and `date`, negative when `date` is in the past. */
export function daysUntil(date: Date, now = new Date()): number {
  return Math.round((startOfDay(date) - startOfDay(now)) / DAY);
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** A <time> that renders relative text and keeps the exact date in its title. */
export function RelativeTime({
  className,
  date,
  maxDays,
  ...props
}: Omit<React.ComponentProps<"time">, "children"> & { date: Date; maxDays?: number }) {
  const now = useNow();
  return (
    <time
      className={cn("tabular-nums", className)}
      dateTime={date.toISOString()}
      suppressHydrationWarning
      title={date.toLocaleString("en")}
      {...props}
    >
      {now ? formatRelative(date, now, maxDays) : absolute.format(date)}
    </time>
  );
}
