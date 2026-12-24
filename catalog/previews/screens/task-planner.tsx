"use client";

import { TaskPlanner } from "@/components/screens/task-planner";
import { plannerTasks } from "@/demo/screens/task-planner";

export default function TaskPlannerPreview() {
  return <TaskPlanner className="min-h-svh w-full rounded-none border-0" person="Karim Haddad" tasks={plannerTasks} />;
}
