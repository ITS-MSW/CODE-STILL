"use client";

import { curveMonotoneX } from "d3-shape";
import * as React from "react";
import { NumberTicker } from "@/components/base/number-ticker";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatHint } from "@/components/base/stat";
import { Area, AreaChart } from "@/components/charts/bklit/area-chart";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";

export type RevenuePoint = {
  date: Date;
  value: number;
};

const RANGES = { "3m": 3, "6m": 6, all: Number.POSITIVE_INFINITY } as const;
type Range = keyof typeof RANGES;
const usd: Intl.NumberFormatOptions = { currency: "USD", maximumFractionDigits: 0, style: "currency" };

/** A dashboard card: one headline number, its change, and its trend over a picked range. */
export function RevenueCard({ title, points }: { title: string; points: RevenuePoint[] }) {
  const [range, setRange] = React.useState<Range>("6m");
  const shown = points.slice(-Math.min(points.length, RANGES[range]));
  const first = shown[0]?.value ?? 0;
  const last = shown.at(-1)?.value ?? 0;
  const change = first ? (last - first) / first : 0;
  const empty = shown.length === 0;
  return (
    <section className="grid w-full gap-4 rounded-xl border bg-card p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 gap-1">
          <h3 className="truncate text-muted-foreground text-sm" title={title}>
            {title}
          </h3>
          <div className="font-semibold text-2xl tabular-nums tracking-tight">{empty ? <span className="text-muted-foreground">—</span> : <NumberTicker options={usd} value={last} />}</div>
          <StatHint hidden={empty} className="tabular-nums" tone={change >= 0 ? "positive" : "negative"}>
            {change >= 0 ? "+" : "−"}
            {Math.abs(change * 100).toFixed(1)}% over {shown.length} {shown.length === 1 ? "month" : "months"}
          </StatHint>
        </div>
        <SegmentedControl aria-label="Range" onValueChange={(value) => value && setRange(value as Range)} value={range}>
          <SegmentedControlItem disabled={empty} size="sm" value="3m">
            3M
          </SegmentedControlItem>
          <SegmentedControlItem disabled={empty} size="sm" value="6m">
            6M
          </SegmentedControlItem>
          <SegmentedControlItem disabled={empty} size="sm" value="all">
            All
          </SegmentedControlItem>
        </SegmentedControl>
      </header>
      {empty ? (
        // Same footprint as the chart, so a card that fills in later doesn't jump.
        <div className="flex aspect-[2/1] w-full items-center justify-center rounded-lg border border-dashed text-muted-foreground text-xs">No data</div>
      ) : (
        <AreaChart data={shown} key={range}>
          <Grid horizontal />
          <Area curve={curveMonotoneX} dataKey="value" fillOpacity={0.3} strokeWidth={2} />
          <XAxis />
          <ChartTooltip />
        </AreaChart>
      )}
    </section>
  );
}
