"use client";

import type * as React from "react";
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

/**
 * A row of headline numbers, each with its hint and a small trend. It takes
 * the full width it's given (`className` sizes it). Under 40rem the figures
 * sit two by two; a cell too narrow for its trend drops the sparkline.
 */
export function KpiStrip({ items, className }: { items: Kpi[]; className?: string }) {
  return (
    // The query box takes the full width it's given: a container sized by its content collapses to nothing.
    <div className={cn("@container w-full min-w-0", className)}>
      <div
        className={cn(
          "grid grid-cols-2 overflow-hidden rounded-xl border bg-card @[40rem]:grid-cols-[repeat(var(--kpi-cols),minmax(0,1fr))] [&>*]:border-border",
          "@max-[40rem]:[&>*:nth-child(even)]:border-l @max-[40rem]:[&>*:nth-child(n+3)]:border-t @[40rem]:[&>*+*]:border-l",
          // Five or more wrap at four a row: rule off the next row and keep its first cell flush.
          "@[40rem]:[&>*:nth-child(n+5)]:border-t @[40rem]:[&>*:nth-child(4n+1)]:border-l-0",
        )}
        // Wide, the columns follow the count (up to four) so three figures never leave an empty quarter.
        style={{ "--kpi-cols": Math.min(Math.max(items.length, 1), 4) } as React.CSSProperties}
      >
        {items.map((item) => (
          <Stat className="@container gap-3 p-4" key={item.label}>
            <StatLabel title={item.label}>{item.label}</StatLabel>
            <div className="flex items-end justify-between gap-3">
              <div className="grid min-w-0 gap-1">
                <StatValue>
                  <NumberTicker options={item.format} value={item.value} />
                </StatValue>
                <StatHint className="tabular-nums" title={item.hint} tone={item.tone}>
                  {item.hint}
                </StatHint>
              </div>
              {item.trend && (
                <div className="w-20 shrink-0 @max-[12rem]:hidden">
                  <AreaSparkline crosshair="cut" data={item.trend.map((value, index) => ({ index, value }))} dataKey="value" enter="beat" height={32} />
                </div>
              )}
            </div>
          </Stat>
        ))}
      </div>
    </div>
  );
}
