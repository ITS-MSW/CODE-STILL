"use client";

import { curveMonotoneX } from "d3-shape";
import * as React from "react";
import { Grid } from "@/components/charts/bklit/grid";
import { Line } from "@/components/charts/bklit/line";
import { LineChart } from "@/components/charts/bklit/line-chart";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { CaesuraMark, calmTooltip, EventMarks, EventNote, type FocusEvent, FocusPicker, focusTones } from "@/components/charts/focus-layer";
import { occupancyByMonth } from "@/demo/workspace";

const KEYS = ["atlasHouse", "riverside"];
const EVENTS: FocusEvent[] = [
  { at: 3, title: "Riverside ran a two-week open house" },
  { at: 6, title: "Riverside opened floor 2" },
];

export default function LineChartPreview() {
  const [focus, setFocus] = React.useState("atlasHouse");
  const tone = focusTones(KEYS, focus);
  return (
    <div className="w-full max-w-2xl" data-focus={focus}>
      <LineChart data={occupancyByMonth}>
        <Grid horizontal />
        {KEYS.map((k) => (
          <Line curve={curveMonotoneX} dataKey={k} key={k} stroke={tone[k]} strokeWidth={k === focus ? 2 : 1.5} />
        ))}
        <XAxis />
        <EventMarks events={EVENTS} />
        <CaesuraMark events={EVENTS} />
        <FocusPicker onFocus={setFocus} />
        <ChartTooltip {...calmTooltip} showCrosshair={false}>
          <EventNote events={EVENTS} />
        </ChartTooltip>
      </LineChart>
    </div>
  );
}
