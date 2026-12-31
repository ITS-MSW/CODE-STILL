"use client";

import { CaesuraAreaChart } from "@/components/charts/caesura-series";
import type { FocusEvent } from "@/components/charts/focus-layer";
import { revenueByMonth } from "@/demo/workspace";

const KEYS = ["mrr", "collected"];
const EVENTS: FocusEvent[] = [
  { at: 3, title: "Hot desks up €20 a month" },
  { at: 6, title: "Riverside opened floor 2" },
];

export default function AreaChartPreview() {
  return <CaesuraAreaChart className="w-full max-w-2xl" data={revenueByMonth} defaultFocus="mrr" events={EVENTS} keys={KEYS} />;
}
