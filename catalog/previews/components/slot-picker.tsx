"use client";

import { SlotPicker } from "@/components/base/slot-picker";

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

export default function SlotPickerPreview() {
  return (
    <div className="flex w-full max-w-xl flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Book the Harbour room</p>
        <p className="text-muted-foreground text-xs">Canal Yard · 8 seats · Thursday</p>
      </div>
      <SlotPicker
        aria-label="Time for the Harbour room"
        booked={[
          { end: h(10), label: "Fjord Robotics", start: h(8, 30) },
          { end: h(14), label: "Board review", start: h(12, 30) },
          { end: h(18, 30), label: "Lotus Commerce", start: h(16) },
        ]}
        defaultValue={{ end: h(12), start: h(10, 30) }}
      />
    </div>
  );
}
