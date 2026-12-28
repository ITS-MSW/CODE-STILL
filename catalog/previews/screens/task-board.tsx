"use client";

import { TaskBoard } from "@/components/screens/task-board";
import { taskBoard } from "@/demo/screens/task-board";

export default function TaskBoardPreview() {
  return <TaskBoard {...taskBoard} className="h-svh w-full rounded-none border-0" />;
}
