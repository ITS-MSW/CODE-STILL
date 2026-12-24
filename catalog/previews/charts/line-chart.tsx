"use client";

import { curveMonotoneX } from "d3-shape";
import { Grid } from "@/components/charts/bklit/grid";
import { Line } from "@/components/charts/bklit/line";
import { LineChart } from "@/components/charts/bklit/line-chart";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { occupancyByMonth } from "@/demo/workspace";

export default function LineChartPreview() {
  return (
    <div className="w-full max-w-2xl">
      <LineChart data={occupancyByMonth}>
        <Grid horizontal />
        <Line curve={curveMonotoneX} dataKey="atlasHouse" stroke="var(--chart-line-primary)" />
        <Line curve={curveMonotoneX} dataKey="riverside" stroke="var(--chart-line-secondary)" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}
