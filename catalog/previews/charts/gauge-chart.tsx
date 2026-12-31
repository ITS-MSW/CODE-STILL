"use client";

import { Gauge } from "@/components/charts/bklit/gauge";

export default function GaugeChartPreview() {
  return (
    <div className="w-full max-w-xs">
      <Gauge
        activeFill="var(--chart-focus)"
        centerValue={0.86}
        cut
        defaultLabel="Desk occupancy"
        formatOptions={{ maximumFractionDigits: 0, style: "percent" }}
        inactiveFill="var(--chart-ink-3)"
        inactiveFillOpacity={1}
        totalNotches={40}
        value={86}
      />
    </div>
  );
}
