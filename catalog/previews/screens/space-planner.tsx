"use client";

import { SpacePlanner } from "@/components/screens/space-planner";
import { spacePlanner } from "@/demo/screens/space-planner";

export default function SpacePlannerPreview() {
  return <SpacePlanner {...spacePlanner} className="h-svh w-full rounded-none border-0" />;
}
