"use client";

import * as React from "react";
import { PieCenter } from "@/components/charts/bklit/pie-center";
import { PieChart } from "@/components/charts/bklit/pie-chart";
import { PieSlice } from "@/components/charts/bklit/pie-slice";
import { focusTones } from "@/components/charts/focus-layer";
import { planMix } from "@/demo/workspace";

const KEYS = planMix.map((p) => p.label);

export default function PieChartPreview() {
  const [focus, setFocus] = React.useState(KEYS[0] ?? "");
  const tones = focusTones(KEYS, focus);
  return (
    <PieChart data={planMix} size={240}>
      {planMix.map((item, index) => (
        <PieSlice
          fadedOpacity={0.75}
          fill={tones[item.label]}
          hoverGap={6}
          index={index}
          key={item.label}
          onSelect={(i) => setFocus(KEYS[i] ?? focus)}
        />
      ))}
      <PieCenter defaultLabel="Members" />
    </PieChart>
  );
}
