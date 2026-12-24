"use client";

import * as React from "react";
import { BridgeChart } from "@/components/charts/bridge-chart";

const eur = new Intl.NumberFormat("en-IE", { currency: "EUR", maximumFractionDigits: 0, style: "currency" });

export default function BridgeChartPreview() {
  const [picked, setPicked] = React.useState<string | null>(null);
  return (
    <BridgeChart
      className="w-full max-w-2xl"
      endLabel="Dec"
      format={(v) => eur.format(v)}
      onSelect={setPicked}
      selected={picked}
      start={{ label: "Nov", value: 196_940 }}
      steps={[
        { id: "new", label: "New", value: 5_100 },
        { id: "expansion", label: "Expansion", value: 2_800 },
        { id: "contraction", label: "Contraction", value: 0 },
        { id: "churn", label: "Churn", value: -2_400 },
      ]}
    />
  );
}
