"use client";

import { TeamWeek } from "@/components/screens/team-week";
import { teamWeek } from "@/demo/screens/team-week";

export default function TeamWeekPreview() {
  return <TeamWeek {...teamWeek} className="w-full" />;
}
