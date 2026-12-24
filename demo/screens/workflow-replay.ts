import type { WorkflowReplayProps } from "@/components/screens/workflow-replay";

/** The badge trouble workflow and its last three runs, Dec 2026. */
export const workflowReplay: Omit<WorkflowReplayProps, "className"> = {
  name: "When a badge is refused",
  nodes: [
    { col: 1, id: "start", kind: "trigger", row: 0, title: "Badge refused 3 times", to: [{ node: "active" }] },
    { col: 1, id: "active", kind: "check", row: 1, title: "Is the member active?", to: [{ label: "Yes", node: "reset" }, { label: "No", node: "desk" }] },
    { col: 0, id: "reset", kind: "action", row: 2, title: "Reset the badge", to: [{ node: "wait" }] },
    { col: 2, id: "desk", kind: "action", row: 2, title: "Tell the front desk", to: [{ node: "billing" }] },
    { col: 0, id: "wait", kind: "wait", row: 3, title: "Wait for the next tap", to: [{ node: "opened" }] },
    { col: 2, id: "billing", kind: "action", row: 3, title: "Flag it for billing" },
    { col: 0, id: "opened", kind: "check", row: 4, title: "Did the door open?", to: [{ label: "Yes", node: "message" }, { label: "No", node: "ticket" }] },
    { col: 0, id: "message", kind: "action", row: 5, title: "Message the member" },
    { col: 1, id: "ticket", kind: "action", row: 5, title: "Open a ticket for ops" },
  ],
  runs: [
    {
      at: "10:58",
      id: "r1",
      label: "Tomás Reyes, Atlas House 4th floor",
      outcome: "done",
      path: [
        { node: "start", note: "Refused at 10:51, 10:52, 10:55" },
        { node: "active", note: "Quantum Innovations, active" },
        { node: "reset", note: "Access to the 4th floor restored" },
        { node: "wait", note: "Tapped again at 10:57" },
        { node: "opened", note: "Door 4A opened" },
        { node: "message", note: "Sent: your badge works again" },
      ],
    },
    {
      at: "09:14",
      id: "r2",
      label: "Karin Solberg, Canal Studio side door",
      outcome: "waiting",
      path: [
        { node: "start", note: "Refused at 09:02, 09:03, 09:05" },
        { node: "active", note: "Fjord Robotics, active" },
        { node: "reset", note: "Badge reset" },
        { node: "wait", note: "Tapped again at 09:11" },
        { node: "opened", note: "Refused again" },
        { node: "ticket", note: "Ticket OPS-482, reader may be faulty" },
      ],
    },
    {
      at: "Yesterday",
      id: "r3",
      label: "A former member at Riverside",
      outcome: "done",
      path: [
        { node: "start", note: "Refused at 18:40, 18:41, 18:41" },
        { node: "active", note: "Membership ended Nov 30" },
        { node: "desk", note: "Noah at the desk was told" },
        { node: "billing", note: "Flagged: badge not returned" },
      ],
    },
  ],
};
