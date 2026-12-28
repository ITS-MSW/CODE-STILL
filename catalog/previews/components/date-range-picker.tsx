"use client";

import * as React from "react";
import { type DateRange, DateRangePicker } from "@/components/base/date-range-picker";
import { Field, FieldLabel } from "@/components/base/field";

const TODAY = "2026-12-28";

export default function DateRangePickerPreview() {
  const [period, setPeriod] = React.useState<DateRange | null>({ end: "2026-12-28", start: "2026-12-22" });
  const [stay, setStay] = React.useState<DateRange | null>(null);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Period</FieldLabel>
        <DateRangePicker max={TODAY} onValueChange={setPeriod} today={TODAY} value={period} />
      </Field>
      <Field>
        <FieldLabel>Day passes</FieldLabel>
        <DateRangePicker maxDays={14} min={TODAY} onValueChange={setStay} presets={false} today={TODAY} value={stay} />
      </Field>
    </div>
  );
}
