"use client";

import { CaesuraLineChart } from "@/components/charts/caesura-series";
import type { FocusEvent } from "@/components/charts/focus-layer";
import { occupancyByMonth } from "@/demo/workspace";

const KEYS = ["atlasHouse", "riverside"];
const EVENTS: FocusEvent[] = [
  { at: 3, title: "Riverside ran a two-week open house" },
  { at: 6, title: "Riverside opened floor 2" },
];

export default function LineChartPreview() {
  return <CaesuraLineChart className="w-full max-w-2xl" data={occupancyByMonth} defaultFocus="atlasHouse" events={EVENTS} keys={KEYS} />;
}
