"use client";

import { HeatmapCells, HeatmapTooltip, HeatmapXAxis, HeatmapYAxis } from "@/components/charts/bklit/heatmap";
import { HeatmapInteractionBoundary, HeatmapInteractionProvider } from "@/components/charts/bklit/heatmap/heatmap-context";
import { HeatmapChart } from "@/components/charts/bklit/heatmap/heatmap-chart";
import { buildHeatmapColorScale, type HeatmapLevelColors } from "@/components/charts/bklit/heatmap/heatmap-colors";
import { HeatmapLegend } from "@/components/charts/bklit/heatmap/heatmap-legend";
import { roomUsage } from "@/demo/workspace";

/** Quiet days are ink, busy ones violet. */
const LEVELS: HeatmapLevelColors = [
  "var(--muted)",
  "color-mix(in oklab, var(--chart-focus) 25%, var(--chart-ink-3))",
  "color-mix(in oklab, var(--chart-focus) 50%, var(--chart-ink-3))",
  "color-mix(in oklab, var(--chart-focus) 75%, var(--chart-ink-3))",
  "var(--chart-focus)",
];
const scale = buildHeatmapColorScale(LEVELS);

export default function HeatmapChartPreview() {
  return (
    <div className="w-full max-w-64">
      <HeatmapInteractionProvider>
        <HeatmapInteractionBoundary>
          <div className="flex w-full flex-col items-stretch gap-3">
            <HeatmapChart className="w-full" data={roomUsage} layout="fluid" levelColors={LEVELS}>
              <HeatmapCells inactiveOpacity={0.75} neighbourScale={0.78} />
              <HeatmapXAxis />
              <HeatmapYAxis />
              <HeatmapTooltip />
            </HeatmapChart>
            <HeatmapLegend colorScale={scale} inactiveOpacity={0.75} />
          </div>
        </HeatmapInteractionBoundary>
      </HeatmapInteractionProvider>
    </div>
  );
}
