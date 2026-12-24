"use client";

import { Ring } from "@/components/charts/bklit/ring";
import { RingCenter } from "@/components/charts/bklit/ring-center";
import { RingChart } from "@/components/charts/bklit/ring-chart";
import { deskCapacity } from "@/demo/workspace";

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
