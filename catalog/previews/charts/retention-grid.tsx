"use client";

import { RetentionGrid } from "@/components/charts/retention-grid";
import { retention } from "@/demo/charts";

export default function RetentionGridPreview() {
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Members still here, by month joined</p>
        <p className="text-muted-foreground text-xs">All locations, 2026 · share of each cohort</p>
      </div>
      <RetentionGrid cohorts={retention} />
    </div>
  );
}
