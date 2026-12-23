"use client";

import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/base/number-field";

export default function NumberFieldPreview() {
  return (
    <div className="flex w-full max-w-sm items-center justify-between gap-4 rounded-xl border bg-background px-4 py-3">
      <div className="flex flex-col">
        <span className="font-medium text-sm">Seats</span>
        <span className="text-muted-foreground text-xs">$9,000 per year</span>
      </div>
      <NumberField className="w-28" defaultValue={25} max={500} min={1}>
        <NumberFieldGroup>
          <NumberFieldDecrement />
          <NumberFieldInput aria-label="Seats" />
          <NumberFieldIncrement />
        </NumberFieldGroup>
      </NumberField>
    </div>
  );
}
