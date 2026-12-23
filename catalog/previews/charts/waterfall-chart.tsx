"use client";

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip/chart-tooltip";
import { waterfallData } from "@/components/charts/waterfall";
import { YAxis } from "@/components/charts/y-axis";
import { mrrBridge } from "@/catalog/data/workspace";

const data = waterfallData(mrrBridge);
const usd = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, notation: "compact", style: "currency", currency: "USD" });

export default function WaterfallChartPreview() {
  return (
    <div className="w-full max-w-2xl">
      <BarChart data={data} margin={{ bottom: 40, left: 56, right: 8, top: 8 }} xDataKey="label">
        <Grid horizontal />
        <Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" lineCap={4} />
        <YAxis formatValue={(value) => usd.format(Number(value))} />
        <BarXAxis />
        <ChartTooltip dotColor={(point) => String(point.waterfallColor)} />
      </BarChart>
    </div>
  );
}
