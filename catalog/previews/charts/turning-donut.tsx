"use client";

import { TurningDonut } from "@/components/charts/turning-donut";
import { productMix } from "@/demo/charts";

const euros = (n: number) => `€${n >= 1000 ? `${Math.round(n / 100) / 10}k` : n}`;

export default function TurningDonutPreview() {
  return (
    <div className="flex w-full max-w-lg flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">What members pay for</p>
        <p className="text-muted-foreground text-xs">Press and slide down the list to scrub</p>
      </div>
      <TurningDonut aria-label="Revenue by product, December" format={euros} slices={productMix} totalLabel="billed in December" />
    </div>
  );
}
