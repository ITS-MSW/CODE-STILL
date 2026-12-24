"use client";

import * as React from "react";
import { type FilterChip, FilterChips } from "@/components/base/filter-chips";

const LOCATIONS = ["Atlas House", "Riverside", "Canal Studio"] as const;
type Kind = "desk" | "office" | "event";
const KINDS: FilterChip<Kind>[] = [
  { count: 12, label: "Desks", value: "desk" },
  { count: 4, label: "Offices", value: "office" },
  { count: 0, label: "Event spaces", value: "event" },
];

export default function FilterChipsPreview() {
  const [place, setPlace] = React.useState<(typeof LOCATIONS)[number] | null>(null);
  const [kinds, setKinds] = React.useState<Kind[]>(["desk"]);
  return (
    <div className="flex flex-col items-start gap-4">
      <FilterChips all="All" aria-label="Location" onValueChange={setPlace} options={LOCATIONS.map((l) => ({ label: l, value: l }))} value={place} />
      <FilterChips aria-label="Space" multiple onValueChange={setKinds} options={KINDS} value={kinds} />
    </div>
  );
}
