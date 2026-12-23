"use client";

import { curveMonotoneX } from "d3-shape";
import { Grid } from "@/components/charts/grid";
import { Line } from "@/components/charts/line";
import { LineChart } from "@/components/charts/line-chart";
import { ChartTooltip } from "@/components/charts/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { occupancyByMonth } from "@/catalog/data/workspace";

export default function LineChartPreview() {
  return (
    <div className="w-full max-w-2xl">
      <LineChart data={occupancyByMonth}>
        <Grid horizontal />
        <Line curve={curveMonotoneX} dataKey="atlas" stroke="var(--chart-line-primary)" />
        <Line curve={curveMonotoneX} dataKey="bosphorus" stroke="var(--chart-line-secondary)" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}
