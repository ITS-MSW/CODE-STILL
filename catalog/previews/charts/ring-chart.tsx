"use client";

import * as React from "react";
import { Ring } from "@/components/charts/bklit/ring";
import { RingCenter } from "@/components/charts/bklit/ring-center";
import { RingChart } from "@/components/charts/bklit/ring-chart";
import { focusTones } from "@/components/charts/focus-layer";
import { deskCapacity } from "@/demo/workspace";

const KEYS = deskCapacity.map((d) => d.label);

export default function RingChartPreview() {
  const [focus, setFocus] = React.useState(KEYS[0] ?? "");
  const tones = focusTones(KEYS, focus);
  return (
    <RingChart data={deskCapacity} size={240} strokeWidth={12}>
      {deskCapacity.map((item, index) => (
        <Ring
          color={tones[item.label]}
          fadedOpacity={0.75}
          hoverGap={4}
          index={index}
          key={item.label}
          onSelect={(i) => setFocus(KEYS[i] ?? focus)}
          showGlow={false}
        />
      ))}
      <RingCenter defaultLabel="Desks booked" />
    </RingChart>
  );
}
