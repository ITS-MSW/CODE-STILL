"use client";

import { curveMonotoneX } from "d3-shape";
import * as React from "react";
import { Area, AreaChart } from "@/components/charts/bklit/area-chart";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { CaesuraMark, calmTooltip, EventMarks, EventNote, type FocusEvent, FocusPicker, focusTones } from "@/components/charts/focus-layer";
import { revenueByMonth } from "@/demo/workspace";

const KEYS = ["mrr", "collected"];
const EVENTS: FocusEvent[] = [
  { at: 3, title: "Hot desks up €20 a month" },
  { at: 6, title: "Riverside opened floor 2" },
];

export default function AreaChartPreview() {
  const [focus, setFocus] = React.useState("mrr");
  const tone = focusTones(KEYS, focus);
  return (
    <div className="w-full max-w-2xl" data-focus={focus}>
      <AreaChart data={revenueByMonth}>
        <Grid horizontal />
        {KEYS.map((k) => (
          <Area curve={curveMonotoneX} dataKey={k} fill={tone[k]} fillOpacity={k === focus ? 0.3 : 0} key={k} stroke={tone[k]} strokeWidth={k === focus ? 2 : 1.5} />
        ))}
        <XAxis />
        <EventMarks events={EVENTS} />
        <CaesuraMark events={EVENTS} />
        <FocusPicker onFocus={setFocus} />
        <ChartTooltip {...calmTooltip} showCrosshair={false}>
          <EventNote events={EVENTS} />
        </ChartTooltip>
      </AreaChart>
    </div>
  );
}
