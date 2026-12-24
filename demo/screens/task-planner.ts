import type { PlannerTask } from "@/components/screens/task-planner";

/** Karim Haddad's facilities list on Thursday, Dec 24. */
export const plannerTasks: PlannerTask[] = [
  { due: "Today", estimate: 45, id: "t1", location: "Atlas House", priority: "high", title: "Fix the floor 3 badge reader", today: true },
  { due: "Today", estimate: 30, id: "t2", location: "Atlas House", priority: "medium", title: "Set up the Atrium for the lunch talk", today: true },
  { due: "Today", estimate: 90, id: "t3", location: "Riverside", priority: "high", title: "Walk the roof terrace with the insurer", today: true },
  { due: "Fri", estimate: 60, id: "t4", location: "Riverside", priority: "medium", title: "Swap the meeting room 2B screen", today: true },
  { due: "Mon", estimate: 120, id: "t5", location: "Canal Yard", priority: "low", title: "Quote for loading bay lights", today: true },
  { due: "Fri", estimate: 30, id: "t6", location: "Canal Yard", priority: "medium", title: "Check the Harbour room heating", today: false },
  { due: "Tue", estimate: 75, id: "t7", location: "Atlas House", priority: "low", title: "Label the new lockers", today: false },
  { due: "Today", estimate: 20, id: "t8", location: "Riverside", priority: "high", title: "Reset the lobby door after the fix", today: false },
  { due: "Wed", estimate: 45, id: "t9", location: "Canal Yard", priority: "low", title: "Plant care round", today: false },
];
