"use client";

import { PieCenter } from "@/components/charts/bklit/pie-center";
import { PieChart } from "@/components/charts/bklit/pie-chart";
import { PieSlice } from "@/components/charts/bklit/pie-slice";
import { planMix } from "@/demo/workspace";

export default function PieChartPreview() {
  return (
    <PieChart data={planMix} size={240}>
      {planMix.map((item, index) => (
        <PieSlice index={index} key={item.label} />
      ))}
      <PieCenter defaultLabel="Members" />
    </PieChart>
  );
}
