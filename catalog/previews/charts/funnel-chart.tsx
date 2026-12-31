"use client";

import * as React from "react";
import { FunnelChart } from "@/components/charts/bklit/funnel-chart";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { holdFocus } from "@/components/charts/caesura-shapes";
import { focusTones } from "@/components/charts/focus-layer";
import { leadFunnel } from "@/demo/workspace";
import { caesura } from "@/lib/caesura";

const KEYS = leadFunnel.map((s) => s.label);
/** Each stage starts its draw this much after the one before. */
const STAGGER = 0.06;

export default function FunnelChartPreview() {
  const [focus, setFocus] = React.useState(KEYS[0] ?? "");
  // The stages draw in ink, hold a beat, then the focus settles in violet.
  const { enter, settled } = useLoadBeat(chartBeat.drawS + STAGGER * (KEYS.length - 1));
  const data = React.useMemo(() => {
    const tones = holdFocus(focusTones(KEYS, focus), focus, settled);
    return leadFunnel.map((s) => ({ ...s, color: tones[s.label] }));
  }, [focus, settled]);
  return (
    <div className="aspect-[2/1] w-full max-w-2xl">
      <FunnelChart
        className="size-full"
        data={data}
        enterTransition={enter}
        fadedOpacity={1}
        hoverGap={caesura.cut * 2}
        onSelect={(i) => setFocus(KEYS[i] ?? focus)}
        percentPillClassName="bg-secondary text-foreground shadow-xs tabular-nums"
        staggerDelay={STAGGER}
      />
    </div>
  );
}
