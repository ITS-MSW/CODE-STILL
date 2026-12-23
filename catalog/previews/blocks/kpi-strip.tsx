"use client";

import { KpiStrip } from "@/components/blocks/kpi-strip";
import { kpis } from "@/demo/operations";

export default function KpiStripPreview() {
  return <KpiStrip className="w-full max-w-5xl" items={kpis} />;
}
