"use client";

import { FinanceDashboard } from "@/components/screens/finance-dashboard";
import { financeDashboard } from "@/demo/screens/finance-dashboard";

export default function FinanceDashboardPreview() {
  return <FinanceDashboard {...financeDashboard} className="min-h-svh w-full rounded-none border-0" />;
}
