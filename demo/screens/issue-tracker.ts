import type { IssueTrackerProps } from "@/components/screens/issue-tracker";

/** Building operations issues across the three locations, Dec 24, 2026. */
export const issueTracker: Omit<IssueTrackerProps, "className"> = {
  issues: [
    { assignee: "Karim Haddad", id: "i1", key: "OPS-482", location: "Canal Studio", priority: 1, status: "doing", title: "Side door reader refuses valid badges" },
    { assignee: "Lena Fischer", id: "i2", key: "OPS-479", location: "Riverside", priority: 2, status: "doing", title: "Heating off in office 3.2" },
    { assignee: "Karim Haddad", id: "i3", key: "OPS-476", location: "Atlas House", priority: 2, status: "todo", title: "Projector in the Atrium flickers" },
    { assignee: "Noah Berger", id: "i4", key: "OPS-471", location: "Riverside", priority: 3, status: "todo", title: "Replace the coffee machine filter" },
    { assignee: "Lena Fischer", id: "i5", key: "OPS-468", location: "Atlas House", priority: 3, status: "todo", title: "Two chairs broken in room 2B" },
    { assignee: "Karim Haddad", id: "i6", key: "OPS-460", location: "Canal Studio", priority: 4, status: "backlog", title: "Repaint the bike room wall" },
    { assignee: "Noah Berger", id: "i7", key: "OPS-455", location: "Riverside", priority: 4, status: "backlog", title: "New signage for the 2nd floor" },
    { assignee: "Lena Fischer", id: "i8", key: "OPS-451", location: "Atlas House", priority: 2, status: "done", title: "Lift stuck on the 3rd floor" },
    { assignee: "Karim Haddad", id: "i9", key: "OPS-447", location: "Riverside", priority: 3, status: "done", title: "Wi-Fi drops in the Library" },
  ],
  me: "Karim Haddad",
  prefix: "OPS",
  project: "Building operations",
};
