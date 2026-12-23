"use client";

import { Label } from "@/components/base/label";
import { Switch } from "@/components/base/switch";

const rows = [
  { checked: true, hint: "A short recap on the customer's timeline", label: "Summarize the call" },
  { checked: true, hint: "Turns next steps into tasks with owners", label: "Capture action items" },
  { checked: false, hint: "Answers questions with account data during the call", label: "Assist live" },
];

export default function SwitchPreview() {
  return (
    <div className="w-full max-w-sm divide-y rounded-xl border bg-background">
      {rows.map((r) => (
        <Label className="flex items-center justify-between gap-4 px-4 py-3" key={r.label}>
          <span className="flex min-w-0 flex-col">
            <span className="font-medium">{r.label}</span>
            <span className="font-normal text-muted-foreground text-xs">{r.hint}</span>
          </span>
          <Switch defaultChecked={r.checked} />
        </Label>
      ))}
    </div>
  );
}
