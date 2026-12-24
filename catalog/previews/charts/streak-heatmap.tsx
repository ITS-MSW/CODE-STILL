"use client";

import { StreakHeatmap } from "@/components/charts/streak-heatmap";

export default function StreakHeatmapDemo() {
  return <StreakHeatmap title="Commits" unit={["commit", "commits"]} />;
}
