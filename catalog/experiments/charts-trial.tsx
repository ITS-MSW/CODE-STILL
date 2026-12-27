"use client";

import { curveMonotoneX } from "d3-shape";
import * as React from "react";
import AreaChartPreview from "@/catalog/previews/charts/area-chart";
import BarChartPreview from "@/catalog/previews/charts/bar-chart";
import { Area, AreaChart } from "@/components/charts/bklit/area-chart";
import { Bar } from "@/components/charts/bklit/bar";
import { BarChart } from "@/components/charts/bklit/bar-chart";
import { BarXAxis } from "@/components/charts/bklit/bar-x-axis";
import { Grid } from "@/components/charts/bklit/grid";
import { ChartTooltip } from "@/components/charts/bklit/tooltip/chart-tooltip";
import { XAxis } from "@/components/charts/bklit/x-axis";
import { CaesuraMark, EventMarks, EventNote, type FocusEvent, FocusPicker, focusTones } from "@/components/charts/focus-layer";
import { bookingsByMonth, revenueByMonth } from "@/demo/workspace";

const AREA_KEYS = ["mrr", "collected"];
const BAR_KEYS = ["hotDesk", "meetingRooms"];
const AREA_EVENTS: FocusEvent[] = [
  { at: 3, title: "Hot desks up €20 a month" },
  { at: 6, title: "Riverside opened floor 2" },
];
const BAR_EVENTS: FocusEvent[] = [{ at: 3, title: "Room hours in every plan" }];
/** No glow: crisp dots with a gap around them, and a pill that sits in the surface. */
const QUIET = { datePillClassName: "bg-secondary text-foreground shadow-xs", dotHaloScale: 0, dotStrokeWidth: 2 } as const;

/** Side by side: the charts as they are, and the same charts with the MSW layer on top. */
export function ChartsTrial() {
  const [areaFocus, setAreaFocus] = React.useState("mrr");
  const [barFocus, setBarFocus] = React.useState("hotDesk");
  const area = focusTones(AREA_KEYS, areaFocus);
  const bar = focusTones(BAR_KEYS, barFocus);
  return (
    <div className="mx-auto flex max-w-[90rem] flex-col gap-10 px-4 py-10 sm:px-6">
      <h1 className="font-semibold text-xl tracking-tight">Charts trial</h1>
      <Row
        focus={areaFocus}
        now={<AreaChartPreview />}
        trial={
          <AreaChart data={revenueByMonth}>
            <Grid horizontal />
            {AREA_KEYS.map((k) => (
              <Area curve={curveMonotoneX} dataKey={k} fill={area[k]} fillOpacity={k === areaFocus ? 0.3 : 0} key={k} stroke={area[k]} strokeWidth={k === areaFocus ? 2 : 1.5} />
            ))}
            <XAxis />
            <EventMarks events={AREA_EVENTS} />
            <CaesuraMark events={AREA_EVENTS} />
            <FocusPicker onFocus={setAreaFocus} />
            <ChartTooltip {...QUIET} showCrosshair={false}>
              <EventNote events={AREA_EVENTS} />
            </ChartTooltip>
          </AreaChart>
        }
      />
      <Row
        focus={barFocus}
        now={<BarChartPreview />}
        trial={
          <BarChart data={bookingsByMonth} xDataKey="month">
            <Grid horizontal />
            {BAR_KEYS.map((k) => (
              <Bar dataKey={k} fadedOpacity={0.75} fill={bar[k]} hoverGap={8} key={k} lineCap="round" />
            ))}
            <BarXAxis />
            <EventMarks events={BAR_EVENTS} />
            <FocusPicker onFocus={setBarFocus} />
            <ChartTooltip {...QUIET}>
              <EventNote events={BAR_EVENTS} />
            </ChartTooltip>
          </BarChart>
        }
      />
    </div>
  );
}

function Row({ now, trial, focus }: { now: React.ReactNode; trial: React.ReactNode; focus: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="flex flex-col gap-3">
        <h2 className="text-muted-foreground text-xs">Now</h2>
        <div className="flex min-h-80 items-center justify-center rounded-2xl border bg-card p-6">{now}</div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-muted-foreground text-xs">Trial</h2>
        <div className="flex min-h-80 items-center justify-center rounded-2xl border bg-card p-6">
          <div className="w-full max-w-2xl" data-focus={focus}>
            {trial}
          </div>
        </div>
      </section>
    </div>
  );
}
