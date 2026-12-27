"use client";

import * as React from "react";
import { FunnelChart } from "@/components/charts/bklit/funnel-chart";
import { focusTones } from "@/components/charts/focus-layer";
import { leadFunnel } from "@/demo/workspace";

const KEYS = leadFunnel.map((s) => s.label);

export default function FunnelChartPreview() {
  const [focus, setFocus] = React.useState(KEYS[0] ?? "");
  const data = React.useMemo(() => {
    const tones = focusTones(KEYS, focus);
    return leadFunnel.map((s) => ({ ...s, color: tones[s.label] }));
  }, [focus]);
  return (
    <div className="aspect-[2/1] w-full max-w-2xl">
      <FunnelChart
        className="size-full"
        data={data}
        fadedOpacity={0.75}
        hoverGap={6}
        onSelect={(i) => setFocus(KEYS[i] ?? focus)}
        percentPillClassName="bg-secondary text-foreground shadow-xs tabular-nums"
      />
    </div>
  );
}
