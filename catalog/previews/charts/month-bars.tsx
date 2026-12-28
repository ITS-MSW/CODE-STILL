"use client";

import * as React from "react";
import { lastPaid, MonthBars } from "@/components/charts/month-bars";
import { clientRecord } from "@/demo/screens/client-record";

const eur = new Intl.NumberFormat("en-IE", { currency: "EUR", maximumFractionDigits: 0, style: "currency" });

export default function MonthBarsPreview() {
  const { name, payments } = clientRecord;
  const [active, setActive] = React.useState<number | null>(null);
  const shown = active ?? lastPaid(payments);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold text-xl tabular-nums">{eur.format(payments[shown]?.amount ?? 0)}</span>
        <span className="text-muted-foreground text-xs">{payments[shown]?.month}</span>
      </div>
      <MonthBars active={active} aria-label={`${name} payments by month`} data={payments} format={eur.format} onActive={setActive} />
      <div className="flex justify-between text-2xs text-muted-foreground">
        <span>{payments[0]?.month}</span>
        <span>{payments.at(-1)?.month}</span>
      </div>
    </div>
  );
}
