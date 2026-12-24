"use client";

import { TaskPlanner } from "@/components/screens/task-planner";
import { taskPlanner } from "@/demo/screens/task-planner";

export default function TaskPlannerPreview() {
  return <TaskPlanner {...taskPlanner} className="min-h-svh w-full rounded-none border-0" />;
}
