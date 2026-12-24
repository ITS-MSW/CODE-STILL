"use client";

import { TaskPlanner } from "@/components/screens/task-planner";
import { plannerTasks } from "@/demo/screens/task-planner";

export default function TaskPlannerPreview() {
  return <TaskPlanner className="w-full" person="Karim Haddad" tasks={plannerTasks} />;
}
