"use client";

import * as React from "react";
import { Field, FieldLabel } from "@/components/base/field";
import { fromMinutes, TimePicker, toMinutes } from "@/components/base/time-picker";

export default function TimePickerPreview() {
  const [from, setFrom] = React.useState<string | null>("14:00");
  const [to, setTo] = React.useState<string | null>("15:30");

  // Moving the start keeps the meeting's length.
  const moveStart = (next: string | null) => {
    const length = (toMinutes(to) ?? 0) - (toMinutes(from) ?? 0);
    setFrom(next);
    if (next && to && length > 0) setTo(fromMinutes(Math.min((toMinutes(next) ?? 0) + length, 22 * 60)));
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field>
          <FieldLabel>Starts</FieldLabel>
          <TimePicker max="21:30" min="07:00" onValueChange={moveStart} value={from} />
        </Field>
        <Field>
          <FieldLabel>Ends</FieldLabel>
          <TimePicker durationFrom={from} max="22:00" onValueChange={setTo} step={30} value={to} />
        </Field>
      </div>
      <Field>
        <FieldLabel>Quiet from</FieldLabel>
        <TimePicker clearable defaultValue="22:00" hourCycle={24} step={30} />
      </Field>
    </div>
  );
}
