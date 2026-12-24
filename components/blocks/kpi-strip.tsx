"use client";

import { NumberTicker } from "@/components/base/number-ticker";
import { Stat, StatHint, StatLabel, StatValue } from "@/components/base/stat";
import { AreaSparkline } from "@/components/charts/bklit/sparkline";
import { cn } from "@/lib/utils";

export interface Kpi {
  label: string;
  value: number;
  format: Intl.NumberFormatOptions;
  hint: string;
  tone?: "muted" | "positive" | "negative" | "warning";
  /** Recent values for the sparkline, oldest first. */
  trend?: number[];
}

/** A row of headline numbers, each with its hint and a small trend. */
export function KpiStrip({ items, className }: { items: Kpi[]; className?: string }) {
  return (
    <div
      className={cn(
        "grid overflow-hidden rounded-xl border bg-card sm:grid-cols-2 lg:grid-cols-4 [&>*]:border-border max-sm:[&>*+*]:border-t sm:max-lg:[&>*:nth-child(n+3)]:border-t sm:[&>*:nth-child(even)]:border-l lg:[&>*+*]:border-l",
        className,
      )}
    >
      {items.map((item) => (
        <Stat className="gap-3 p-4" key={item.label}>
          <StatLabel>{item.label}</StatLabel>
          <div className="flex items-end justify-between gap-4">
            <div className="grid gap-1">
              <StatValue>
                <NumberTicker options={item.format} value={item.value} />
              </StatValue>
              <StatHint tone={item.tone}>{item.hint}</StatHint>
            </div>
            {item.trend && (
              <div className="w-20 shrink-0">
                <AreaSparkline data={item.trend.map((value, index) => ({ index, value }))} dataKey="value" height={32} />
              </div>
            )}
          </div>
        </Stat>
      ))}
    </div>
  );
}
