"use client";

import AreaChartPreview from "@/catalog/previews/charts/area-chart";
import BarChartPreview from "@/catalog/previews/charts/bar-chart";
import { FocusAreaChart } from "@/components/charts/focus-area-chart";
import { FocusBarChart } from "@/components/charts/focus-bar-chart";
import { bookingEvents, bookings2026, occupancy2026, occupancyEvents } from "@/demo/focus-charts";

const percent = (n: number) => `${Math.round(n * 100)}%`;

/** Side by side: the charts as they are, and the two trial directions. */
export function ChartsTrial() {
  return (
    <div className="mx-auto flex max-w-[90rem] flex-col gap-10 px-4 py-10 sm:px-6">
      <h1 className="font-semibold text-xl tracking-tight">Charts trial</h1>
      <Row
        now={<AreaChartPreview />}
        trial={
          <FocusAreaChart
            aria-label="Desk occupancy by location, 2026"
            data={occupancy2026}
            events={occupancyEvents}
            format={percent}
            series={[
              { key: "atlas", label: "Atlas House" },
              { key: "riverside", label: "Riverside" },
              { key: "canal", label: "Canal Studio" },
            ]}
          />
        }
      />
      <Row
        now={<BarChartPreview />}
        trial={
          <FocusBarChart
            aria-label="Bookings by product, second half of 2026"
            data={bookings2026}
            events={bookingEvents}
            series={[
              { key: "desks", label: "Hot desks" },
              { key: "rooms", label: "Meeting rooms" },
              { key: "passes", label: "Day passes" },
            ]}
          />
        }
      />
    </div>
  );
}

function Row({ now, trial }: { now: React.ReactNode; trial: React.ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="flex flex-col gap-3">
        <h2 className="text-muted-foreground text-xs">Now</h2>
        <div className="rounded-2xl border bg-card p-6 [&>*]:max-w-none">{now}</div>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-muted-foreground text-xs">Trial</h2>
        <div className="rounded-2xl border bg-card p-6">{trial}</div>
      </section>
    </div>
  );
}
