"use client";

import { Field, FieldLabel } from "@/components/base/field";
import { MoneyInput } from "@/components/base/money-input";

export default function MoneyInputPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Annual plan for Fjord Robotics</p>
        <p className="text-muted-foreground text-xs">12 dedicated desks at Riverside, billed yearly</p>
      </div>
      <Field>
        <FieldLabel>Yearly price</FieldLabel>
        <MoneyInput currency="EUR" defaultValue={27360} max={60000} min={1000} per={{ count: 12, period: "year", unit: ["desk", "desks"] }} />
      </Field>
    </div>
  );
}
