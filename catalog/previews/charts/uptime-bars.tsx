"use client";

import { UptimeBars } from "@/components/charts/uptime-bars";

export default function UptimeBarsDemo() {
  return <UptimeBars days={90} endDate="2026-10-24" />;
}
