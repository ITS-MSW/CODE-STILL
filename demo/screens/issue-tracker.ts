import type { IssueTrackerProps } from "@/components/screens/issue-tracker";

/** Building operations issues across the three locations, Dec 24, 2026. */
export const issueTracker: Omit<IssueTrackerProps, "className"> = {
  issues: [
    {
      assignee: "Karim Haddad",
      comments: [
        { at: "2h", id: "c1", text: "Reader resets after a power cut. Called the supplier.", who: "Karim Haddad" },
        { at: "1h", id: "c2", text: "Fjord Robotics are using the main door for now.", who: "Yuki Tanaka" },
      ],
      description: "Since Monday the side door reader at Canal Studio refuses badges that work at the main door.",
      id: "i1",
      key: "OPS-482",
      location: "Canal Studio",
      opened: "3d",
      priority: 1,
      status: "doing",
      title: "Side door reader refuses valid badges",
    },
    {
      assignee: "Lena Fischer",
      comments: [{ at: "4h", id: "c3", text: "Contractor confirmed for 14:00 today.", who: "Lena Fischer" }],
      description: "No heating in office 3.2 since this morning. Lotus Commerce has 15 people in there.",
      id: "i2",
      key: "OPS-479",
      location: "Riverside",
      opened: "1d",
      priority: 2,
      status: "doing",
      title: "Heating off in office 3.2",
    },
    { assignee: "Karim Haddad", id: "i3", key: "OPS-476", location: "Atlas House", opened: "2d", priority: 2, status: "todo", title: "Projector in the Atrium flickers during long sessions" },
    { assignee: "Noah Berger", id: "i4", key: "OPS-471", location: "Riverside", opened: "4d", priority: 3, status: "todo", title: "Replace the coffee machine filter" },
    { assignee: "Lena Fischer", id: "i5", key: "OPS-468", location: "Atlas House", opened: "5d", priority: 3, status: "todo", title: "Two chairs broken in room 2B" },
    { assignee: "Salma Idrissi", id: "i6", key: "OPS-466", location: "Riverside", opened: "6d", priority: 4, status: "todo", title: "Order more phone booth headsets" },
    { assignee: "Karim Haddad", id: "i7", key: "OPS-460", location: "Canal Studio", opened: "1w", priority: 4, status: "backlog", title: "Repaint the bike room wall" },
    { assignee: "Noah Berger", id: "i8", key: "OPS-455", location: "Riverside", opened: "2w", priority: 4, status: "backlog", title: "New signage for the 2nd floor, matching the lift lobby" },
    { assignee: "Yuki Tanaka", id: "i9", key: "OPS-452", location: "Canal Studio", opened: "2w", priority: 3, status: "backlog", title: "Second fridge for the studio kitchen" },
    { assignee: "Lena Fischer", id: "i10", key: "OPS-451", location: "Atlas House", opened: "3w", priority: 2, status: "done", title: "Lift stuck on the 3rd floor" },
    { assignee: "Karim Haddad", id: "i11", key: "OPS-447", location: "Riverside", opened: "3w", priority: 3, status: "done", title: "Wi-Fi drops in the Library" },
  ],
  me: "Karim Haddad",
  people: ["Karim Haddad", "Lena Fischer", "Noah Berger", "Salma Idrissi", "Yuki Tanaka"],
  prefix: "OPS",
  project: "Building operations",
};
