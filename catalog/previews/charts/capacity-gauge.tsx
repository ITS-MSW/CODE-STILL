"use client";

import { CapacityGauge } from "@/components/charts/capacity-gauge";

export default function CapacityGaugePreview() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-2 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Riverside right now</p>
        <p className="text-muted-foreground text-xs">Drag the notch to set when it counts as busy</p>
      </div>
      <CapacityGauge capacity={380} defaultLimit={300} noun={["desk", "desks"]} value={312} />
    </div>
  );
}
