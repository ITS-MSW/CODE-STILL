"use client";

import * as React from "react";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function SegmentedControlPreview({ data }: PreviewProps) {
  const options = sample(data, ["Week", "Month"], ["Week", "Benachrichtigungseinstellungen", "Q3"]);
  const billing = ["Monthly", "Quarterly", "Annual"];
  const [view, setView] = React.useState(options[0]);
  const [cycle, setCycle] = React.useState("Quarterly");
  return (
    <div className="flex flex-col items-center gap-4">
      <SegmentedControl aria-label="Calendar view" size="sm">
        {options.map((o) => (
          <SegmentedControlItem data-pressed={view === o ? "" : undefined} key={o} onClick={() => setView(o)}>
            {o}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
      <SegmentedControl aria-label="Billing" className="w-72">
        {billing.map((o) => (
          <SegmentedControlItem
            className="flex-1"
            data-pressed={cycle === o ? "" : undefined}
            key={o}
            onClick={() => setCycle(o)}
          >
            {o}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}
