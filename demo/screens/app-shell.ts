import type { AppShellProps } from "@/components/screens/app-shell";

/** Meridian's back office, as Salma sees it. */
export const appShell: Omit<AppShellProps, "className"> = {
  places: [
    { icon: "home", id: "today", name: "Today" },
    { count: 5, icon: "inbox", id: "inbox", name: "Inbox" },
    { icon: "members", id: "members", name: "Members" },
    { count: 12, icon: "bookings", id: "bookings", name: "Bookings" },
    { count: 3, icon: "invoices", id: "invoices", name: "Invoices" },
    { icon: "settings", id: "settings", name: "Settings" },
  ],
  records: [
    { id: "r1", meta: "Atlas House · 24 desks", title: "Northwind Analytics" },
    { id: "r2", meta: "Riverside · 118 desks", title: "Bosphorus Systems" },
    { id: "r3", meta: "Canal Studio · 15 desks", title: "Fjord Robotics" },
    { id: "r4", meta: "Riverside · 15 desks", title: "Lotus Commerce" },
    { id: "r5", meta: "Riverside · 6 desks", title: "Vistula Software" },
  ],
  user: "Salma Idrissi",
  workspace: "Meridian Works",
};
