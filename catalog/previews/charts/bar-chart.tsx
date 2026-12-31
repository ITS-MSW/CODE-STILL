"use client";

import * as React from "react";
import { Bar } from "@/components/charts/bklit/bar";
import { BarChart } from "@/components/charts/bklit/bar-chart";
import { BarXAxis } from "@/components/charts/bklit/bar-x-axis";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { calmTooltip, EventMarks, EventNote, type FocusEvent, FocusPicker, focusTones } from "@/components/charts/focus-layer";
import { bookingsByMonth } from "@/demo/workspace";

const KEYS = ["hotDesk", "meetingRooms"];
const EVENTS: FocusEvent[] = [{ at: 3, title: "Room hours in every plan" }];

export default function BarChartPreview() {
  const [focus, setFocus] = React.useState("hotDesk");
  const tone = focusTones(KEYS, focus);
  return (
    <div className="w-full max-w-2xl" data-focus={focus}>
      {/* The duration sets when the chart opens to hover; the beat ends right then. */}
      <BarChart animationDuration={1200} data={bookingsByMonth} xDataKey="month">
        <Grid horizontal numTicksRows={3} />
        {KEYS.map((k) => (
          <Bar animationType="beat" dataKey={k} fadedOpacity={1} fill={tone[k]} hoverGap={8} key={k} lineCap="round" />
        ))}
        <BarXAxis />
        <EventMarks events={EVENTS} />
        <FocusPicker onFocus={setFocus} />
        <ChartTooltip {...calmTooltip} showDots={false}>
          <EventNote events={EVENTS} />
        </ChartTooltip>
      </BarChart>
    </div>
  );
}
