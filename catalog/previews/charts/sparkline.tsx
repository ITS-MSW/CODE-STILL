"use client";

import { AreaSparkline, BarSparkline, LineSparkline } from "@/components/charts/bklit/sparkline";
import { checkIns } from "@/demo/workspace";

const rows = [
  { Chart: LineSparkline, label: "Check-ins", value: "391" },
  { Chart: AreaSparkline, label: "Day passes", value: "1,204" },
  { Chart: BarSparkline, label: "Guests", value: "87" },
];

export default function SparklinePreview() {
  return (
    <div className="grid w-full max-w-md gap-3">
      {rows.map(({ Chart, label, value }) => (
        <div className="flex items-center gap-4 rounded-lg border bg-card px-4 py-3" key={label}>
          <div className="w-24 shrink-0">
            <div className="text-muted-foreground text-xs">{label}</div>
            <div className="font-medium text-lg tabular-nums">{value}</div>
          </div>
          <div className="min-w-0 flex-1">
            <Chart color="var(--chart-focus)" crosshair="caesura" data={checkIns} dataKey="value" height={40} inactiveOpacity={0.75} />
          </div>
        </div>
      ))}
    </div>
  );
}
