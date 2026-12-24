import type { Issue, IssueLabel, IssuePerson } from "@/components/screens/issue-tracker";

/** The Meridian Works operations team's issue list, for the issue tracker screen. */
export const team = { key: "OPS", name: "Operations" };

export const people: IssuePerson[] = [
  { id: "maya", name: "Maya Okafor", tone: "teal" },
  { id: "sam", name: "Sam Whitfield", tone: "amber" },
  { id: "jonas", name: "Jonas Weber", tone: "blue" },
  { id: "leo", name: "Leo Marchetti", tone: "rose" },
  { id: "ana", name: "Ana Sousa", tone: "orange" },
  { id: "priya", name: "Priya Raman", tone: "violet" },
];

export const labels: IssueLabel[] = [
  { id: "facilities", name: "Facilities", tone: "rose" },
  { id: "members", name: "Members", tone: "violet" },
  { id: "billing", name: "Billing", tone: "sky" },
  { id: "events", name: "Events", tone: "amber" },
  { id: "it", name: "IT", tone: "emerald" },
];

export const issues: Issue[] = [
  {
    activity: [
      { text: "created the issue", when: "Oct 21", who: "jonas" },
      { text: "set priority to Urgent", when: "Oct 21", who: "jonas" },
      { comment: true, text: "The reader on Floor 3 rejects passes issued after the October sync. Older passes still open the door. Temporary codes are at the front desk.", when: "Oct 22", who: "sam" },
    ],
    assignee: "sam",
    created: "Oct 21",
    description: [
      "New members at Atlas House can't open the Floor 3 door with their passes. The reader keeps an old member list, so anyone who joined after October 14 is refused.",
      "Resync the reader with the access system every night and alert the front desk when a sync fails. Give new members a temporary code until it is fixed.",
    ],
    due: "Oct 24",
    estimate: 3,
    id: "OPS-231",
    labels: ["facilities", "it"],
    priority: 1,
    status: "in_progress",
    subtasks: [
      { done: true, title: "Temporary door codes for new members" },
      { done: true, title: "Manual resync of the Floor 3 reader" },
      { done: false, title: "Nightly sync with an alert on failure" },
    ],
    title: "Floor 3 door refuses passes for new members",
  },
  { assignee: "jonas", created: "Oct 19", due: "Oct 30", estimate: 5, id: "OPS-224", labels: ["members"], priority: 2, status: "in_progress", title: "Let members move a booking to another room in one step" },
  { assignee: "maya", created: "Oct 12", estimate: 8, id: "OPS-215", labels: ["billing"], priority: 3, status: "in_progress", title: "Move annual plans to the new invoicing flow" },
  { assignee: "leo", created: "Oct 17", estimate: 1, id: "OPS-218", labels: ["billing"], priority: 3, status: "in_review", title: "Late fee shows twice on Riverside invoices" },
  { assignee: "sam", created: "Oct 9", estimate: 2, id: "OPS-198", labels: ["it"], priority: 4, status: "in_review", title: "Guest Wi-Fi drops every hour in the Canal Yard lounge" },
  { assignee: "ana", created: "Oct 20", due: "Oct 25", estimate: 3, id: "OPS-212", labels: ["facilities"], priority: 1, status: "todo", title: "Heating stuck at 17 °C in meeting rooms B and C" },
  { assignee: "sam", created: "Oct 22", estimate: 2, id: "OPS-229", labels: ["it"], priority: 2, status: "todo", title: "Alert when a door reader goes offline" },
  { created: "Oct 15", estimate: 5, id: "OPS-209", labels: ["members"], priority: 3, status: "todo", title: "Day passes for members' guests" },
  { assignee: "priya", created: "Oct 14", estimate: 1, id: "OPS-205", labels: ["events"], priority: 4, status: "todo", title: "Write the event space house rules" },
  { assignee: "priya", created: "Oct 8", id: "OPS-196", labels: ["members"], priority: 3, status: "backlog", title: "Occupancy view per floor for the front desk" },
  { created: "Oct 11", id: "OPS-201", labels: ["events"], priority: 4, status: "backlog", title: "Retire the old event booking form" },
  { created: "Oct 2", id: "OPS-185", labels: ["facilities"], priority: 0, status: "backlog", title: "Quiet zone signs for the second floor" },
  { assignee: "leo", created: "Oct 3", estimate: 5, id: "OPS-190", labels: ["it"], priority: 2, status: "done", title: "Replace the printers at Atlas House" },
  { assignee: "sam", created: "Oct 1", estimate: 1, id: "OPS-188", labels: ["facilities"], priority: 3, status: "done", title: "Fix the sticky lock on phone booth 4" },
];
