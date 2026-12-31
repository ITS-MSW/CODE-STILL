"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { CaesuraAreaChart, type CaesuraSeriesChartProps } from "@/components/charts/caesura-series";
import type { FocusEvent } from "@/components/charts/focus-layer";
import { sample } from "@/catalog/previews/sample";
import type { PreviewProps } from "@/catalog/types";
import { revenueByMonth } from "@/demo/workspace";

export { CaesuraAreaChart };
export type CaesuraAreaChartProps = CaesuraSeriesChartProps;

const KEYS = ["mrr", "collected"];
const EVENTS: FocusEvent[] = [
  { at: 3, title: "Hot desks up €20 a month" },
  { at: 6, title: "Riverside opened floor 2" },
];

/** The break-ui revenue: a month the bank feed failed (nothing collected) and a one-off spike from an annual prepay. */
const WORST = revenueByMonth.map((row, i) => ({ ...row, collected: i === 4 ? 0 : row.collected, mrr: i === 7 ? row.mrr * 3.4 : row.mrr }));

/** The trial beside the current area chart preview: same revenue, same events, with Replay. */
export function CaesuraChartTrialDemo({ data = "demo" }: Partial<PreviewProps>) {
  const [take, setTake] = React.useState(0);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-2">
      <div className="flex justify-end">
        <Button onClick={() => setTake((t) => t + 1)} size="xs" variant="ghost">
          <RotateCcwIcon className="size-3" variant="stroke" />
          Replay
        </Button>
      </div>
      <CaesuraAreaChart data={sample(data, revenueByMonth, WORST)} events={EVENTS} key={`${data}-${take}`} keys={KEYS} />
    </div>
  );
}
