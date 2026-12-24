"use client";

import { StackedExplorer } from "@/components/charts/stacked-explorer";

export default function StackedExplorerDemo() {
  return <StackedExplorer defaultMeasure="revenue" defaultSlice="region" title="Northwind Goods" />;
}
