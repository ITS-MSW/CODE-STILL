"use client";

import { KanbanBoard } from "@/components/blocks/kanban-board";
import { taskColumns, tasks } from "@/demo/operations";

export default function KanbanBoardPreview() {
  return <KanbanBoard cards={tasks} columns={taskColumns} />;
}
