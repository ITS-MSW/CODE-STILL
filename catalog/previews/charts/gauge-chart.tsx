"use client";

import { Gauge } from "@/components/charts/bklit/gauge";

export default function GaugeChartPreview() {
  return (
    <div className="w-full max-w-xs">
      <Gauge centerValue={0.86} defaultLabel="Desk occupancy" formatOptions={{ maximumFractionDigits: 0, style: "percent" }} totalNotches={40} value={86} />
    </div>
  );
}
