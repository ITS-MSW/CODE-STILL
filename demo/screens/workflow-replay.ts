import type { Workflow, WorkflowReplayProps } from "@/components/screens/workflow-replay";

/** The badge trouble workflow and its recent runs, Dec 2026. */
const badge: Workflow = {
  enabled: true,
  id: "wf-badge",
  location: "All locations",
  name: "When a badge is refused",
  owner: "Karim Haddad",
  source: "Doors",
  trigger: "Badge refused 3 times",
  nodes: [
    { col: 1, does: "Starts when the same badge is refused 3 times within 10 minutes.", id: "start", kind: "trigger", row: 0, title: "Badge refused 3 times", to: [{ node: "active" }] },
    { col: 1, does: "Looks up the badge owner's membership.", id: "active", kind: "check", row: 1, title: "Is the member active?", to: [{ label: "Yes", node: "reset" }, { label: "No", node: "desk" }] },
    { col: 0, does: "Clears the badge's cache and restores its access.", id: "reset", kind: "action", row: 2, title: "Reset the badge", to: [{ node: "wait" }] },
    { col: 2, does: "Sends the front desk the name and the door.", id: "desk", kind: "action", row: 2, title: "Tell the front desk", to: [{ node: "billing" }] },
    { col: 0, does: "Waits up to 15 minutes for the badge to be used again.", id: "wait", kind: "wait", row: 3, title: "Wait for the next tap", to: [{ node: "opened" }] },
    { col: 2, does: "Adds a note for billing if the badge wasn't returned.", id: "billing", kind: "action", row: 3, title: "Flag it for billing" },
    { col: 0, does: "Reads the door log for that tap.", id: "opened", kind: "check", row: 4, title: "Did the door open?", to: [{ label: "Yes", node: "message" }, { label: "No", node: "ticket" }] },
    { col: 0, does: "Tells the member their badge works again.", id: "message", kind: "action", row: 5, title: "Message the member" },
    { col: 1, does: "Opens an ops ticket for the reader on that door.", id: "ticket", kind: "action", row: 5, title: "Open a ticket for ops" },
  ],
  runs: [
    {
      at: "10:58",
      id: "r1",
      label: "Tomás Reyes, Atlas House 4th floor",
      outcome: "done",
      path: [
        { at: "10:55", node: "start", note: "Refused at 10:51, 10:52, 10:55" },
        { at: "10:55", node: "active", note: "Quantum Innovations, active" },
        { at: "10:55", node: "reset", note: "Access to the 4th floor restored" },
        { at: "10:57", node: "wait", note: "Tapped again at 10:57" },
        { at: "10:57", node: "opened", note: "Door 4A opened" },
        { at: "10:58", node: "message", note: "Sent: your badge works again" },
      ],
    },
    {
      at: "10:20",
      error: "The badge system didn't answer.",
      id: "r4",
      label: "Lena Fischer, Riverside garage",
      outcome: "failed",
      path: [
        { at: "10:18", node: "start", note: "Refused at 10:12, 10:15, 10:18" },
        { at: "10:18", node: "active", note: "Staff, active" },
        { at: "10:20", node: "reset", note: "Timed out after 2 minutes" },
      ],
      retry: [
        { at: "Now", node: "reset", note: "Access restored on the second try" },
        { at: "Now", node: "wait", note: "Tapped again" },
        { at: "Now", node: "opened", note: "Garage gate opened" },
        { at: "Now", node: "message", note: "Sent: your badge works again" },
      ],
    },
    {
      at: "09:14",
      id: "r2",
      label: "Karin Solberg, Canal Studio side door",
      outcome: "waiting",
      path: [
        { at: "09:05", node: "start", note: "Refused at 09:02, 09:03, 09:05" },
        { at: "09:05", node: "active", note: "Fjord Robotics, active" },
        { at: "09:06", node: "reset", note: "Badge reset" },
        { at: "09:11", node: "wait", note: "Tapped again at 09:11" },
        { at: "09:11", node: "opened", note: "Refused again" },
        { at: "09:14", node: "ticket", note: "Ticket OPS-482, reader may be faulty" },
      ],
    },
    {
      at: "Yesterday",
      id: "r3",
      label: "A former member at Riverside",
      outcome: "done",
      path: [
        { at: "18:41", node: "start", note: "Refused at 18:40, 18:41, 18:41" },
        { at: "18:41", node: "active", note: "Membership ended Nov 30" },
        { at: "18:41", node: "desk", note: "Noah at the desk was told" },
        { at: "18:42", node: "billing", note: "Flagged: badge not returned" },
      ],
    },
    {
      at: "Dec 22",
      id: "r5",
      label: "Yuki Tanaka, Atlas House lobby",
      outcome: "done",
      path: [
        { at: "08:31", node: "start", note: "Refused at 08:29, 08:30, 08:31" },
        { at: "08:31", node: "active", note: "Meridian staff, active" },
        { at: "08:31", node: "reset", note: "Access restored" },
        { at: "08:32", node: "wait", note: "Tapped again at 08:32" },
        { at: "08:32", node: "opened", note: "Lobby turnstile opened" },
        { at: "08:32", node: "message", note: "Sent: your badge works again" },
      ],
    },
  ],
};

/** Overdue invoices: a reminder, three days, then the account owner. */
const overdue: Workflow = {
  enabled: true,
  id: "wf-overdue",
  location: "All locations",
  name: "Chase overdue invoices",
  nodes: [
    { col: 0, id: "t", kind: "trigger", row: 0, title: "Invoice 7 days overdue", to: [{ node: "remind" }] },
    { col: 0, does: "Emails the billing contact a reminder with the invoice attached.", id: "remind", kind: "action", row: 1, title: "Send a reminder", to: [{ node: "wait" }] },
    { col: 0, does: "Waits 3 days.", id: "wait", kind: "wait", row: 2, title: "Wait 3 days", to: [{ node: "paid" }] },
    { col: 0, does: "Looks for a payment against the invoice.", id: "paid", kind: "check", row: 3, title: "Still unpaid?", to: [{ label: "Yes", node: "owner" }, { label: "No", node: "close" }] },
    { col: 0, does: "Tells the account owner, with the amount and days overdue.", id: "owner", kind: "action", row: 4, title: "Tell the account owner" },
    { col: 1, does: "Marks the chase as done.", id: "close", kind: "action", row: 4, title: "Close the case" },
  ],
  owner: "Inès Laurent",
  runs: [
    {
      at: "Mon 09:00",
      id: "o1",
      label: "INV-2041, Halden Health",
      outcome: "done",
      path: [
        { at: "Dec 21", node: "t", note: "€3,240, due Dec 14" },
        { at: "Dec 21", node: "remind", note: "Sent to billing@halden.health" },
        { at: "Dec 24", node: "wait", note: "3 days" },
        { at: "Dec 24", node: "paid", note: "Paid Dec 23" },
        { at: "Dec 24", node: "close", note: "Closed" },
      ],
    },
    {
      at: "Fri 09:00",
      id: "o2",
      label: "INV-2033, Fjord Robotics",
      outcome: "waiting",
      path: [
        { at: "Dec 25", node: "t", note: "€8,900, due Dec 18" },
        { at: "Dec 25", node: "remind", note: "Sent to ap@fjord.io" },
        { at: "Dec 25", node: "wait", note: "Until Dec 28" },
      ],
    },
  ],
  source: "Finance",
  trigger: "Invoice 7 days overdue",
};

/** Warm rooms at Canal Studio: cooling first, a ticket if it doesn't help. */
const warm: Workflow = {
  enabled: false,
  id: "wf-warm",
  location: "Canal Studio",
  name: "Cool down warm rooms",
  nodes: [
    { col: 0, id: "t", kind: "trigger", row: 0, title: "Room above 26 °C", to: [{ node: "cool" }] },
    { col: 0, does: "Lowers the room's set point by 2 °C.", id: "cool", kind: "action", row: 1, title: "Turn up the cooling", to: [{ node: "wait" }] },
    { col: 0, does: "Waits 15 minutes.", id: "wait", kind: "wait", row: 2, title: "Wait 15 minutes", to: [{ node: "still" }] },
    { col: 0, does: "Reads the room sensor again.", id: "still", kind: "check", row: 3, title: "Still too warm?", to: [{ label: "Yes", node: "ticket" }] },
    { col: 0, does: "Opens a facilities ticket for the room.", id: "ticket", kind: "action", row: 4, title: "Open a ticket for facilities" },
  ],
  owner: "Yuki Tanaka",
  runs: [
    {
      at: "Dec 22",
      error: "The building system refused the new set point.",
      id: "w1",
      label: "Lock Keeper, 27.4 °C",
      outcome: "failed",
      path: [
        { at: "14:02", node: "t", note: "27.4 °C" },
        { at: "14:02", node: "cool", note: "Set point change refused" },
      ],
      retry: [
        { at: "Now", node: "cool", note: "Set to 21 °C" },
        { at: "Now", node: "wait", note: "15 minutes" },
        { at: "Now", node: "still", note: "23.8 °C" },
      ],
    },
  ],
  source: "Sensors",
  trigger: "Room above 26 °C",
};

/** Three of Meridian Works' workflows, the badge one open. */
export const workflowReplay: Omit<WorkflowReplayProps, "className"> = {
  createOptions: {
    locations: ["Atlas House", "Riverside", "Canal Studio"],
    me: "Karim Haddad",
    owners: ["Karim Haddad", "Salma Idrissi", "Noah Berger", "Inès Laurent", "Lena Fischer", "Yuki Tanaka"],
  },
  workflows: [badge, overdue, warm],
};
