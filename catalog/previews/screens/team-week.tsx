"use client";

import { TeamWeek } from "@/components/screens/team-week";
import { teamWeek } from "@/demo/screens/team-week";

export default function TeamWeekPreview() {
  return <TeamWeek {...teamWeek} className="min-h-svh w-full rounded-none border-0" />;
}
