"use client";

import { JourneyFlow } from "@/components/charts/journey-flow";
import { tourFlow } from "@/demo/charts";

export default function JourneyFlowPreview() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">From tour to member</p>
        <p className="text-muted-foreground text-xs">All locations, October to December</p>
      </div>
      <JourneyFlow lost={tourFlow.lost} noun="tours" stages={tourFlow.stages} />
    </div>
  );
}
