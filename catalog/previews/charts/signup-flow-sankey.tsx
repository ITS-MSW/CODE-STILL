"use client";

import { type ChannelFlowNode, ChannelFlowSankeyCard } from "@/components/charts/signup-flow-sankey";

const channel = { category: "source" as const, color: "var(--color-status-violet)", swatch: "bg-status-violet" };

const nodes: ChannelFlowNode[] = [
  { name: "Search", ...channel },
  { name: "Social", ...channel },
  { name: "Referral", ...channel },
  { name: "Direct", ...channel },
  { name: "Paid", category: "outcome", color: "var(--color-status-green)", swatch: "bg-status-green" },
  { name: "Trial ended", category: "outcome", color: "var(--color-status-blue)", swatch: "bg-status-blue" },
  { name: "Bounced", category: "outcome", color: "var(--color-status-gray)", swatch: "bg-status-gray" },
];

const links = [
  { source: 0, target: 4, value: 620 },
  { source: 0, target: 5, value: 1220 },
  { source: 0, target: 6, value: 2960 },
  { source: 1, target: 4, value: 140 },
  { source: 1, target: 5, value: 480 },
  { source: 1, target: 6, value: 2180 },
  { source: 2, target: 4, value: 410 },
  { source: 2, target: 5, value: 500 },
  { source: 2, target: 6, value: 540 },
  { source: 3, target: 4, value: 290 },
  { source: 3, target: 5, value: 840 },
  { source: 3, target: 6, value: 1470 },
];

export default function BklitSankeyChartDemo() {
  return <ChannelFlowSankeyCard links={links} nodes={nodes} />;
}
