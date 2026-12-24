"use client";

import { CheckInGraph } from "@/components/charts/check-in-graph";
import { checkIns } from "@/demo/charts";

export default function CheckInGraphPreview() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Fjord Robotics at Riverside</p>
        <p className="text-muted-foreground text-xs">Badge check-ins, 2026</p>
      </div>
      <CheckInGraph aria-label="Check-ins by day" start={new Date(Date.UTC(2025, 11, 29))} weeks={checkIns} />
    </div>
  );
}
