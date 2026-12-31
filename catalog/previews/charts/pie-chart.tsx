"use client";

import * as React from "react";
import { PieCenter } from "@/components/charts/bklit/pie-center";
import { PieChart } from "@/components/charts/bklit/pie-chart";
import { PieSlice } from "@/components/charts/bklit/pie-slice";
import { useLoadBeat } from "@/components/charts/caesura-layer";
import { holdFocus } from "@/components/charts/caesura-shapes";
import { focusTones } from "@/components/charts/focus-layer";
import { planMix } from "@/demo/workspace";

const KEYS = planMix.map((p) => p.label);

export default function PieChartPreview() {
  const [focus, setFocus] = React.useState(KEYS[0] ?? "");
  // The slices draw in ink, hold a beat, then the focus settles in violet.
  const { enter, settled } = useLoadBeat();
  const tones = holdFocus(focusTones(KEYS, focus), focus, settled);
  return (
    <PieChart data={planMix} enterStaggerScale={0} enterTransition={enter} size={240}>
      {planMix.map((item, index) => (
        <PieSlice fadedOpacity={1} fill={tones[item.label]} hoverCut index={index} key={item.label} onSelect={(i) => setFocus(KEYS[i] ?? focus)} />
      ))}
      <PieCenter defaultLabel="Members" />
    </PieChart>
  );
}
