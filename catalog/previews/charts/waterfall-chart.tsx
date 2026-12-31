"use client";

import * as React from "react";
import { Bar } from "@/components/charts/bklit/bar";
import { BarChart } from "@/components/charts/bklit/bar-chart";
import { BarXAxis } from "@/components/charts/bklit/bar-x-axis";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { waterfallData } from "@/components/charts/bklit/waterfall";
import { YAxis } from "@/components/charts/bklit/y-axis";
import { calmTooltip, IndexPicker } from "@/components/charts/focus-layer";
import { mrrBridge } from "@/demo/workspace";

// Ink by kind: totals and gains in the darker ink, losses a step lighter.
const base = waterfallData(mrrBridge, { colors: { decrease: "var(--chart-ink-2)", increase: "var(--chart-ink-1)", total: "var(--chart-ink-1)" } });
const signed = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, signDisplay: "always", style: "currency", currency: "USD" });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, style: "currency", currency: "USD" });
const usd = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0, notation: "compact", style: "currency", currency: "USD" });

export default function WaterfallChartPreview() {
  // The closing total starts in focus; click any step to move the violet there.
  const [focus, setFocus] = React.useState(base.length - 1);
  const data = React.useMemo(() => base.map((row, i) => (i === focus ? { ...row, waterfallColor: "var(--chart-focus)" } : row)), [focus]);
  return (
    <div className="w-full max-w-2xl" data-focus={focus}>
      {/* The duration sets when the chart opens to hover; the beat ends right then. */}
      <BarChart animationDuration={1200} data={data} margin={{ bottom: 40, left: 56, right: 8, top: 8 }} xDataKey="label">
        <Grid horizontal numTicksRows={3} />
        <Bar animationType="beat" baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" fadedOpacity={1} hoverGap={8} lineCap={4} />
        <YAxis formatValue={(value) => usd.format(Number(value))} numTicks={3} />
        <BarXAxis />
        <IndexPicker onPick={setFocus} />
        <ChartTooltip
          {...calmTooltip}
          showDots={false}
          dotColor={(point) => String(point.waterfallColor)}
          rows={(point) => {
            const end = Number(point.waterfallEnd);
            const total = point.waterfallKind === "total";
            return [{ color: String(point.waterfallColor), label: total ? "MRR" : "Change", value: total ? whole.format(end) : signed.format(end - Number(point.waterfallStart)) }];
          }}
        />
      </BarChart>
    </div>
  );
}
