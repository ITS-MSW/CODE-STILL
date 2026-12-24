import type { TaskPlannerProps } from "@/components/screens/task-planner";

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** Karim Haddad's facilities list on Thursday, Dec 24, seen at 11:20. */
export const taskPlanner: Omit<TaskPlannerProps, "className"> = {
  days: ["Thu 24", "Fri 25", "Mon 28", "Tue 29"],
  ends: h(17),
  locations: ["Atlas House", "Riverside", "Canal Studio"],
  meetings: [
    { day: 0, end: h(12), start: h(11, 30), title: "Front desk rota" },
    { day: 0, end: h(15, 30), start: h(14), title: "Roof walk with the insurer" },
    { day: 1, end: h(11), start: h(10), title: "Lisbon fire check" },
    { day: 2, end: h(9, 30), start: h(9), title: "Week ahead" },
  ],
  now: h(11, 20),
  person: "Karim Haddad",
  starts: h(9),
  tasks: [
    { day: 0, due: "Today", estimate: 45, id: "t1", location: "Atlas House", priority: "high", title: "Fix the floor 3 badge reader" },
    { day: 0, due: "Today", estimate: 30, id: "t2", location: "Atlas House", priority: "medium", title: "Set up the Atrium for the lunch talk" },
    { day: 0, done: true, due: "Today", estimate: 20, id: "t8", location: "Riverside", priority: "high", title: "Reset the lobby door after the fix" },
    { day: 0, due: "Fri", estimate: 60, id: "t4", location: "Riverside", priority: "medium", title: "Swap the Room 2B screen" },
    { day: 0, due: "Mon", estimate: 120, id: "t5", location: "Canal Studio", priority: "low", title: "Quote for loading bay lights" },
    { day: 1, due: "Fri", estimate: 30, id: "t6", location: "Canal Studio", priority: "medium", title: "Check the Dock heating" },
    { day: null, due: "Tue", estimate: 75, id: "t7", location: "Atlas House", priority: "low", title: "Label the new lockers" },
    { day: null, due: "Wed", estimate: 45, id: "t9", location: "Canal Studio", priority: "low", title: "Plant care round" },
    { day: null, due: "Today", estimate: 30, id: "t10", location: "Riverside", priority: "high", title: "Order radiator valve for office 3.2" },
  ],
};
