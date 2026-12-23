"use client";

import { RevenueCard } from "@/components/blocks/revenue-card";
import { revenueByMonth } from "@/demo/workspace";

const points = revenueByMonth.map((row) => ({ date: row.date, value: row.mrr }));

export default function RevenueCardPreview() {
  return (
    <div className="w-full max-w-xl">
      <RevenueCard points={points} title="Monthly recurring revenue" />
    </div>
  );
}
