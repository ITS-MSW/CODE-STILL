import type { AppShellProps } from "@/components/screens/app-shell";

/** Meridian's back office, as Salma sees it. */
export const appShell: Omit<AppShellProps, "className"> = {
  favorites: ["r2", "r4"],
  notifications: [
    { at: "2 min ago", day: "Today", id: "n1", mention: true, text: "mentioned you in #riverside: can you check booth 2?", who: "Lena Fischer" },
    { at: "40 min ago", day: "Today", id: "n2", text: "booked the Library for Dec 28 at 10:00", who: "Bosphorus Systems" },
    { at: "1 hour ago", day: "Today", id: "n3", text: "paid invoice MW-2351, €6,000", who: "Lotus Commerce" },
    { at: "Yesterday", day: "Earlier", id: "n4", mention: true, read: true, text: "assigned you OPS-482, side door reader", who: "Karim Haddad" },
  ],
  places: [
    {
      icon: "home",
      id: "today",
      name: "Today",
      rows: [
        { id: "t1", meta: "Atrium · 60 people", title: "Winter drinks", trailing: "17:00" },
        { id: "t2", meta: "Library · Bosphorus Systems", title: "Quarterly review", trailing: "Tomorrow" },
        { id: "t3", meta: "Canal Studio · Fjord Robotics", title: "Invoice reminder due", trailing: "Today" },
      ],
    },
    {
      count: 5,
      icon: "inbox",
      id: "inbox",
      name: "Inbox",
      rows: [
        { id: "i1", meta: "Lotus Commerce", title: "Heating is off in office 3.2", trailing: "12m" },
        { id: "i2", meta: "Saffron Foods", title: "Can we move in on the 2nd?", trailing: "1h" },
        { id: "i3", meta: "Fjord Robotics", title: "Question about the November invoice", trailing: "3h" },
        { id: "i4", meta: "Northwind Analytics", title: "Two more desks from February", trailing: "1d" },
        { id: "i5", meta: "Oakline Studio", title: "Lost badge", trailing: "2d" },
      ],
    },
    {
      icon: "members",
      id: "members",
      name: "Members",
      rows: [
        { id: "r1", meta: "Atlas House · 24 desks", title: "Northwind Analytics", trailing: "€9,800" },
        { id: "r2", meta: "Riverside · 118 desks", title: "Bosphorus Systems", trailing: "€41,300" },
        { id: "r3", meta: "Canal Studio · 15 desks", title: "Fjord Robotics", trailing: "€6,240" },
        { id: "r4", meta: "Riverside · 15 desks", title: "Lotus Commerce", trailing: "€6,200" },
        { id: "r5", meta: "Riverside · 32 desks", title: "Vistula Software", trailing: "€13,400" },
      ],
    },
    {
      count: 12,
      icon: "bookings",
      id: "bookings",
      name: "Bookings",
      rows: [
        { id: "b1", meta: "Library · Bosphorus Systems", title: "Dec 28, 10:00", trailing: "8 people" },
        { id: "b2", meta: "Atrium · Members", title: "Today, 17:00", trailing: "60 people" },
        { id: "b3", meta: "Booth 2 · Lotus Commerce", title: "Weekdays, 9:00", trailing: "1 person" },
      ],
    },
    {
      count: 3,
      icon: "invoices",
      id: "invoices",
      name: "Invoices",
      rows: [
        { id: "v1", meta: "Bosphorus Systems · due Dec 31", title: "INV-2412", trailing: "€41,300" },
        { id: "v2", meta: "Fjord Robotics · 24 days late", title: "INV-2378", trailing: "€6,240" },
        { id: "v3", meta: "Vistula Software · due Jan 5", title: "INV-2416", trailing: "€13,400" },
      ],
    },
    { icon: "settings", id: "settings", name: "Settings", rows: [] },
  ],
  records: [
    { id: "r1", meta: "Atlas House · 24 desks", title: "Northwind Analytics" },
    { id: "r2", meta: "Riverside · 118 desks", title: "Bosphorus Systems" },
    { id: "r3", meta: "Canal Studio · 15 desks", title: "Fjord Robotics" },
    { id: "r4", meta: "Riverside · 15 desks", title: "Lotus Commerce" },
    { id: "r5", meta: "Riverside · 32 desks", title: "Vistula Software" },
  ],
  user: "Salma Idrissi",
  workspace: "Meridian Works",
  workspaces: ["Meridian Works", "Meridian Labs"],
};
