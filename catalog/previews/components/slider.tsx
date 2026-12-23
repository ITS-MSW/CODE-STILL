"use client";

import { Slider } from "@/components/base/slider";

export default function SliderPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div className="flex justify-between text-sm">
          <span>Probability</span>
          <span className="text-muted-foreground tabular-nums">25%</span>
        </div>
        <Slider defaultValue={25} getAriaLabel={() => "Probability"} />
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex justify-between text-sm">
          <span>Budget per seat</span>
          <span className="text-muted-foreground tabular-nums">$240 – $480</span>
        </div>
        <Slider defaultValue={[240, 480]} getAriaLabel={() => "Budget"} max={600} min={100} />
      </div>
    </div>
  );
}
