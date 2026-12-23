"use client";

import { FunnelChart } from "@/components/charts/funnel-chart";
import { leadFunnel } from "@/catalog/data/workspace";

export default function FunnelChartPreview() {
  return (
    <div className="aspect-[2/1] w-full max-w-2xl">
      <FunnelChart className="size-full" data={leadFunnel} />
    </div>
  );
}
