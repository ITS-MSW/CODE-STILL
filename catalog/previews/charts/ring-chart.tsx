"use client";

import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import { RingChart } from "@/components/charts/ring-chart";
import { deskCapacity } from "@/catalog/data/workspace";

export default function RingChartPreview() {
  return (
    <RingChart data={deskCapacity} size={240} strokeWidth={12}>
      {deskCapacity.map((item, index) => (
        <Ring index={index} key={item.label} />
      ))}
      <RingCenter defaultLabel="Desks booked" />
    </RingChart>
  );
}
