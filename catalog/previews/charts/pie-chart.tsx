"use client";

import { PieCenter } from "@/components/charts/pie-center";
import { PieChart } from "@/components/charts/pie-chart";
import { PieSlice } from "@/components/charts/pie-slice";
import { planMix } from "@/catalog/data/workspace";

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
