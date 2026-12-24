"use client";

import { ColourField } from "@/components/base/colour-field";

/** The MSW palette and two status hues, as an event organiser would pick a badge colour. */
const palette = [
  { name: "Violet", value: "#7024F5" },
  { name: "Lavender", value: "#DCCBFF" },
  { name: "Ink", value: "#141218" },
  { name: "Teal", value: "#0F8B8D" },
  { name: "Amber", value: "#C77A12" },
  { name: "Coral", value: "#E0563B" },
];

export default function ColourFieldPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Colour for Canal Yard events</p>
        <p className="text-muted-foreground text-xs">Used on badges, calendar blocks and the booking button</p>
      </div>
      <ColourField
        backgrounds={[
          { name: "Ivory", value: "#F5F2EC" },
          { name: "Ink", value: "#141218" },
        ]}
        defaultValue="#7024F5"
        sample="Book a tour"
        swatches={palette}
      />
    </div>
  );
}
