"use client";

import { OpsDashboard } from "@/components/screens/ops-dashboard";
import { opsDashboard } from "@/demo/screens/ops-dashboard";

export default function OpsDashboardPreview() {
  return <OpsDashboard {...opsDashboard} className="min-h-svh w-full rounded-none border-0" />;
}
