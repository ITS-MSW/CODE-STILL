"use client";

import * as React from "react";
import { NoResults } from "@/components/blocks/no-results";

const all = [
  { id: "loc", label: "Canal Yard", without: 12 },
  { id: "plan", label: "Private office", without: 3 },
  { id: "health", label: "At risk", without: 0 },
  { id: "owner", label: "Owner: Noah Berger", without: 5 },
];

export default function NoResultsPreview() {
  const [filters, setFilters] = React.useState(all);
  return (
    <NoResults
      className="w-full max-w-lg"
      filters={filters}
      onClearQuery={() => setFilters([])}
      onRemove={(id) => setFilters((f) => (f.length > 1 ? f.filter((x) => x.id !== id) : all))}
      query="robotics"
      withoutFilters={18}
    />
  );
}
