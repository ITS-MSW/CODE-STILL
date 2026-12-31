"use client";

import { HeatmapCells, HeatmapTooltip, HeatmapXAxis, HeatmapYAxis } from "@/components/charts/bklit/heatmap";
import { HEATMAP_ENTER_FADE_MS, HEATMAP_WAVE_ROW_LEAN_MS } from "@/components/charts/bklit/heatmap/heatmap-animation";
import { HeatmapInteractionBoundary, HeatmapInteractionProvider } from "@/components/charts/bklit/heatmap/heatmap-context";
import { HeatmapChart } from "@/components/charts/bklit/heatmap/heatmap-chart";
import { buildHeatmapColorScale, type HeatmapLevelColors } from "@/components/charts/bklit/heatmap/heatmap-colors";
import { HeatmapLegend } from "@/components/charts/bklit/heatmap/heatmap-legend";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { roomUsage } from "@/demo/workspace";

/** Quiet days are ink, busy ones violet. */
const LEVELS: HeatmapLevelColors = [
  "var(--muted)",
  "color-mix(in oklab, var(--chart-focus) 25%, var(--chart-ink-3))",
  "color-mix(in oklab, var(--chart-focus) 50%, var(--chart-ink-3))",
  "color-mix(in oklab, var(--chart-focus) 75%, var(--chart-ink-3))",
  "var(--chart-focus)",
];
/** The same steps in ink, while the grid draws and holds its beat. */
const INK_LEVELS: HeatmapLevelColors = ["var(--muted)", "var(--chart-ink-3)", "var(--chart-ink-3)", "var(--chart-ink-2)", "var(--chart-ink-1)"];
const scale = buildHeatmapColorScale(LEVELS);
const inkScale = buildHeatmapColorScale(INK_LEVELS);
/** The column wave: the draw, then the last cell's lean and fade. */
const WAVE_S = chartBeat.drawS + (HEATMAP_WAVE_ROW_LEAN_MS * 6 + HEATMAP_ENTER_FADE_MS) / 1000;

export default function HeatmapChartPreview() {
  // The grid draws in ink, holds a beat, then the busy days settle in violet.
  const { settled } = useLoadBeat(WAVE_S);
  return (
    <div className="w-full max-w-64">
      <HeatmapInteractionProvider>
        <HeatmapInteractionBoundary>
          <div className="flex w-full flex-col items-stretch gap-3">
            <HeatmapChart animationDuration={chartBeat.drawS * 1000} className="w-full" data={roomUsage} layout="fluid" levelColors={settled ? LEVELS : INK_LEVELS}>
              <HeatmapCells hoverCut inactiveOpacity={0.75} />
              <HeatmapXAxis />
              <HeatmapYAxis />
              <HeatmapTooltip />
            </HeatmapChart>
            <HeatmapLegend colorScale={settled ? scale : inkScale} inactiveOpacity={0.75} />
          </div>
        </HeatmapInteractionBoundary>
      </HeatmapInteractionProvider>
    </div>
  );
}
