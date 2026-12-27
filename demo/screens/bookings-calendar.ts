import type { BookingsCalendarProps } from "@/components/screens/bookings-calendar";

/** Bookings across Meridian Works from mid December 2026 to January 2027. */
export const bookingsCalendar: Omit<BookingsCalendarProps, "className"> = {
  bookings: [
    { id: "b1", kind: "room", location: "Atlas House", member: "Northwind Analytics", start: "2026-12-14", time: "10:00–12:00", title: "Quarterly review" },
    { id: "b2", kind: "event", location: "Riverside", member: "Bosphorus Systems", start: "2026-12-16", time: "18:00–22:00", title: "Winter party" },
    { id: "b3", kind: "tour", location: "Canal Studio", member: "Kestrel Design", start: "2026-12-17", time: "11:00", title: "Studio tour" },
    { end: "2026-12-23", id: "b4", kind: "maintenance", location: "Atlas House", start: "2026-12-21", title: "Floor 3 repainting" },
    { id: "b5", kind: "room", location: "Riverside", member: "Vistula Software", repeat: { until: "2027-01-26" }, start: "2026-12-15", time: "09:30–10:30", title: "Sprint planning" },
    { id: "b6", kind: "room", location: "Canal Studio", member: "Oakline Studio", repeat: { until: "2027-01-29" }, start: "2026-12-18", time: "15:00–16:00", title: "Design crit" },
    { id: "b7", kind: "tour", location: "Atlas House", member: "Tidewater Analytics", start: "2026-12-28", time: "14:00", title: "Office tour" },
    { id: "b8", kind: "room", location: "Atlas House", member: "Halden Health", start: "2026-12-29", time: "13:00–15:00", title: "Board meeting", tentative: true },
    { id: "b9", kind: "event", location: "Canal Studio", member: "Meridian Works", start: "2026-12-31", time: "19:00–01:00", title: "New Year's Eve" },
    { end: "2027-01-14", id: "b10", kind: "event", location: "Riverside", member: "Atlas Legal", start: "2027-01-12", time: "All day", title: "Partner offsite" },
    { id: "b11", kind: "room", location: "Atlas House", member: "Quantum Innovations", start: "2027-01-06", time: "10:00–11:30", title: "Investor update" },
    { id: "b12", kind: "tour", location: "Riverside", member: "Marlow & Finch", start: "2027-01-07", time: "16:00", title: "Private office tour" },
    { id: "b13", kind: "room", location: "Canal Studio", member: "Fjord Robotics", start: "2027-01-08", time: "09:00–12:00", title: "Hardware demo" },
    { end: "2027-01-22", id: "b14", kind: "maintenance", location: "Canal Studio", start: "2027-01-19", title: "Heating service" },
    { id: "b15", kind: "event", location: "Atlas House", member: "Meridian Works", start: "2027-01-21", time: "18:30–21:00", title: "Members' talk night" },
    { id: "b16", kind: "room", location: "Riverside", member: "Riviera Labs", start: "2027-01-27", time: "14:00–17:00", title: "Lab results review", tentative: true },
    { id: "b17", kind: "room", location: "Atlas House", member: "Copperline Media", start: "2026-12-22", time: "11:00–12:00", title: "Podcast recording" },
    { id: "b18", kind: "tour", location: "Canal Studio", member: "Saffron Foods", start: "2026-12-22", time: "15:30", title: "Kitchen tour" },
  ],
  locations: ["Atlas House", "Riverside", "Canal Studio"],
  today: "2026-12-27",
};
