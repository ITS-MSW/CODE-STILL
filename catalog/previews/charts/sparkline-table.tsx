"use client";

import { SparklineTable } from "@/components/charts/sparkline-table";

export default function SparklineTableDemo() {
  return <SparklineTable caption="p95 latency, last 24 hours" title="API endpoints" />;
}
