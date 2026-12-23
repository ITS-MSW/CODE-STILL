"use client";

import { Label } from "@/components/base/label";
import { Radio, RadioGroup } from "@/components/base/radio-group";

const sizes = [
  { hint: "Just getting started", label: "1–10 people", value: "1" },
  { hint: "Small team", label: "11–100 people", value: "11" },
  { hint: "Growing company", label: "100–500 people", value: "100" },
];

export default function RadioGroupPreview() {
  return (
    <RadioGroup aria-label="Company size" defaultValue="11">
      {sizes.map((s) => (
        <Label className="items-start" key={s.value}>
          <Radio className="mt-0.5" value={s.value} />
          <span className="flex flex-col">
            {s.label}
            <span className="font-normal text-muted-foreground text-xs">{s.hint}</span>
          </span>
        </Label>
      ))}
    </RadioGroup>
  );
}
