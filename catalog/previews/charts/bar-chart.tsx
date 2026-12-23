"use client";

import { BarChart } from "@/components/charts/bar-chart";
import { Bar } from "@/components/charts/bar";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip/chart-tooltip";
import { bookingsByMonth } from "@/catalog/data/workspace";

export default function BarChartPreview() {
  return (
    <div className="w-full max-w-2xl">
      <BarChart data={bookingsByMonth} xDataKey="month">
        <Grid horizontal />
        <Bar dataKey="hotDesk" fill="var(--chart-line-primary)" lineCap="round" />
        <Bar dataKey="meetingRooms" fill="var(--chart-line-secondary)" lineCap="round" />
        <BarXAxis />
        <ChartTooltip />
      </BarChart>
    </div>
  );
}
