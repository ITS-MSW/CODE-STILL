"use client";

import { LiveTraffic } from "@/components/charts/live-traffic";
import { doorCount } from "@/demo/charts";

export default function LiveTrafficPreview() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Atlas House front door</p>
        <p className="text-muted-foreground text-xs">Point at the bars to hold them still</p>
      </div>
      <LiveTraffic noun="through the door" read={doorCount} startAt={9 * 60 + 30} />
    </div>
  );
}
