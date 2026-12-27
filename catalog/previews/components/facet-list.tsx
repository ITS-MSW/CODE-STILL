"use client";

import * as React from "react";
import { FacetList } from "@/components/base/facet-list";

const PLANS = [
  { count: 42, label: "Dedicated desk", value: "desk" },
  { count: 18, label: "Private office", value: "office" },
  { count: 31, label: "Hot desk", value: "hot" },
  { count: 9, label: "Virtual office", value: "virtual" },
  { count: 0, label: "Event membership", value: "event" },
  { count: 4, label: "Day pass bundle", value: "pass" },
  { count: 2, label: "Parking only", value: "parking" },
];

export default function FacetListPreview() {
  const [plans, setPlans] = React.useState<string[]>(["desk"]);
  return <FacetList className="w-56" label="Plan" onValueChange={setPlans} options={PLANS} value={plans} />;
}
