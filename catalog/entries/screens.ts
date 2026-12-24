import FrontDeskPreview from "../previews/screens/front-desk";
import TaskPlannerPreview from "../previews/screens/task-planner";
import type { Entry } from "../types";

const screen = (n: string) => [`components/screens/${n}.tsx`, `demo/screens/${n}.ts`];

export const screens: Entry[] = [
  { Preview: FrontDeskPreview, aka: ["dashboard", "reception", "today", "front desk"], category: "Dashboards", dependencies: ["motion"], description: "A location's day on one screen. Drag the time marker and everything moves with it: who was in, which rooms were taken, who arrived.", files: screen("front-desk"), layout: "fill", name: "Front Desk", noWorstCase: true, section: "screens", size: "full", slug: "front-desk" },
  { Preview: TaskPlannerPreview, aka: ["tasks", "to-do", "day plan", "time blocking"], category: "Work", dependencies: ["motion"], description: "A to-do list that knows how long a day is. Planned tasks stack into the day by estimate; past the end, it offers to move the least urgent one.", files: screen("task-planner"), layout: "fill", name: "Task Planner", noWorstCase: true, section: "screens", size: "full", slug: "task-planner" },
];
