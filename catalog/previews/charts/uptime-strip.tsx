"use client";

import { UptimeStrip } from "@/components/charts/uptime-strip";
import { doorUptime } from "@/demo/charts";

export default function UptimeStripPreview() {
  return (
    <div className="w-full max-w-xl rounded-xl border bg-card p-4">
      <UptimeStrip days={doorUptime} service="Door access · Atlas House, last 60 days" />
    </div>
  );
}
