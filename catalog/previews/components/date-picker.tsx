"use client";

import * as React from "react";
import { DatePicker } from "@/components/base/date-picker";
import { Field, FieldLabel } from "@/components/base/field";

const TODAY = "2026-12-28";
const WEEKENDS = [{ weekday: [0, 6] }, "2027-01-01"];

export default function DatePickerPreview() {
  const [due, setDue] = React.useState<string | null>("2027-01-11");
  const [start, setStart] = React.useState<string | null>(null);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Due</FieldLabel>
        <DatePicker onValueChange={setDue} today={TODAY} value={due} />
      </Field>
      <Field>
        <FieldLabel>Move-in</FieldLabel>
        <DatePicker max="2027-03-31" min={TODAY} onValueChange={setStart} today={TODAY} unavailable={WEEKENDS} value={start} />
      </Field>
      <Field>
        <FieldLabel>Signed</FieldLabel>
        <DatePicker defaultValue="2026-11-03" readOnly today={TODAY} />
      </Field>
    </div>
  );
}
