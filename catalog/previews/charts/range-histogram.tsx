"use client";

import * as React from "react";
import { type Range, RangeHistogram } from "@/components/charts/range-histogram";
import { LOCATIONS, meetingLengths } from "@/demo/charts";

const minutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60}` : ""}` : `${m} min`);

/** The histogram filters the location bars under it. */
export default function RangeHistogramPreview() {
  const [range, setRange] = React.useState<Range | null>([120, 240]);
  const inRange = range ? meetingLengths.filter((b) => b.minutes >= range[0] && b.minutes < range[1]) : meetingLengths;
  const byLocation = LOCATIONS.map((name) => ({ count: inRange.filter((b) => b.location === name).length, name }));
  const most = Math.max(...byLocation.map((l) => l.count), 1);

  return (
    <div className="flex w-full max-w-lg flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Meeting length</p>
        <p className="text-muted-foreground text-xs">Room bookings across Meridian, 2026</p>
      </div>
      <RangeHistogram
        aria-label="Meeting length"
        domain={[15, 240]}
        format={minutes}
        noun={["booking", "bookings"]}
        onValueChange={setRange}
        step={15}
        value={range}
        values={meetingLengths.map((b) => b.minutes)}
      />
      <div className="flex flex-col gap-2 border-t pt-3">
        {byLocation.map((l) => (
          <div className="grid grid-cols-[6rem_1fr_3rem] items-center gap-3 text-xs" key={l.name}>
            <span className="text-muted-foreground">{l.name}</span>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full origin-left rounded-full bg-(--chart-ink-1) transition-transform duration-(--duration-slow) ease-out"
                style={{ transform: `scaleX(${l.count / most})` }}
              />
            </div>
            <span className="text-right font-medium tabular-nums">{l.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
