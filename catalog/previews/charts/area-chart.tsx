"use client";

import { curveMonotoneX } from "d3-shape";
import { AreaChart, Area } from "@/components/charts/bklit/area-chart";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { revenueByMonth } from "@/demo/workspace";

export default function AreaChartPreview() {
  return (
    <div className="w-full max-w-2xl">
      <AreaChart data={revenueByMonth}>
        <Grid horizontal />
        <Area curve={curveMonotoneX} dataKey="mrr" fillOpacity={0.3} strokeWidth={2} />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}
