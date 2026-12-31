"use client";

import * as React from "react";
import { Ring } from "@/components/charts/bklit/ring";
import { RingCenter } from "@/components/charts/bklit/ring-center";
import { RingChart } from "@/components/charts/bklit/ring-chart";
import { useLoadBeat } from "@/components/charts/caesura-layer";
import { holdFocus } from "@/components/charts/caesura-shapes";
import { focusTones } from "@/components/charts/focus-layer";
import { deskCapacity } from "@/demo/workspace";

const KEYS = deskCapacity.map((d) => d.label);

export default function RingChartPreview() {
  const [focus, setFocus] = React.useState(KEYS[0] ?? "");
  // The rings draw in ink, hold a beat, then the focus settles in violet.
  const { enter, settled } = useLoadBeat();
  const tones = holdFocus(focusTones(KEYS, focus), focus, settled);
  return (
    <RingChart data={deskCapacity} enterStaggerScale={0} enterTransition={enter} size={240} strokeWidth={12}>
      {deskCapacity.map((item, index) => (
        <Ring color={tones[item.label]} fadedOpacity={1} hoverCut index={index} key={item.label} onSelect={(i) => setFocus(KEYS[i] ?? focus)} showGlow={false} />
      ))}
      <RingCenter defaultLabel="Desks booked" />
    </RingChart>
  );
}
