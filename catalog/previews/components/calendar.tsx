"use client";

import * as React from "react";
import { Calendar } from "@/components/base/calendar";
import { TODAY } from "@/demo/dates";

export default function CalendarPreview() {
  const [date, setDate] = React.useState<Date | undefined>(TODAY);
  return (
    <div className="rounded-xl border bg-background p-2 shadow-xs">
      <Calendar defaultMonth={TODAY} mode="single" today={TODAY} onSelect={setDate} selected={date} />
    </div>
  );
}
