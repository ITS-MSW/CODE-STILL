"use client";

import { HeatmapCells, HeatmapTooltip, HeatmapXAxis, HeatmapYAxis } from "@/components/charts/bklit/heatmap";
import { HeatmapInteractionBoundary, HeatmapInteractionProvider } from "@/components/charts/bklit/heatmap/heatmap-context";
import { HeatmapChart } from "@/components/charts/bklit/heatmap/heatmap-chart";
import { HeatmapLegend } from "@/components/charts/bklit/heatmap/heatmap-legend";
import { roomUsage } from "@/demo/workspace";

export default function HeatmapChartPreview() {
  return (
    <div className="w-full max-w-64">
      <HeatmapInteractionProvider>
        <HeatmapInteractionBoundary>
          <div className="flex w-full flex-col items-stretch gap-3">
            <HeatmapChart className="w-full" data={roomUsage} layout="fluid">
              <HeatmapCells />
              <HeatmapXAxis />
              <HeatmapYAxis />
              <HeatmapTooltip />
            </HeatmapChart>
            <HeatmapLegend />
          </div>
        </HeatmapInteractionBoundary>
      </HeatmapInteractionProvider>
    </div>
  );
}
