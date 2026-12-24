import type { FrontDeskProps } from "@/components/screens/front-desk";

/** Atlas House on Thursday Dec 24, 2026, seen at 11:20. */
export const frontDesk: Omit<FrontDeskProps, "className"> = {
  arrivals: [
    { id: "a1", host: "Salma Idrissi", kind: "tour", minute: 9 * 60 + 30, status: "here", checkedAt: 9 * 60 + 34, note: "12 desks for a design studio", who: "Oakline Studio" },
    { id: "a2", host: "Northwind Analytics", kind: "guest", minute: 10 * 60, status: "here", checkedAt: 9 * 60 + 52, note: "Interview, room 2B", who: "Amira Benali" },
    { id: "a3", host: "Front desk", kind: "delivery", minute: 10 * 60 + 45, note: "3 boxes for Quantum Innovations", who: "DHL" },
    { id: "a4", host: "Synergy Tech", kind: "event", minute: 12 * 60 + 30, note: "Lunch talk, 40 seats, the Atrium", who: "Product lunch" },
    { id: "a5", host: "Noah Berger", kind: "tour", minute: 14 * 60, note: "Moving from a café, 4 desks", who: "Saffron Foods" },
    { id: "a6", host: "Quantum Innovations", kind: "guest", minute: 15 * 60 + 15, note: "Investor, room 4A", who: "Daniel Ortega" },
    { id: "a7", host: "Front desk", kind: "delivery", minute: 16 * 60 + 30, note: "Water and coffee restock", who: "Café supplier" },
    { id: "a8", host: "Inès Laurent", kind: "event", minute: 18 * 60, note: "Members' winter drinks", who: "Winter drinks" },
  ],
  capacity: 380,
  hosts: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Northwind Analytics", "Quantum Innovations", "Synergy Tech"],
  date: "Thursday, Dec 24",
  // People in the building at the top of each hour, 07:00 to 21:00.
  hourly: [18, 64, 171, 262, 301, 318, 296, 305, 322, 289, 236, 148, 92, 41, 12],
  location: "Atlas House",
  now: 11 * 60 + 20,
  opens: 7 * 60,
  rooms: { inUse: [2, 5, 11, 14, 15, 16, 13, 14, 15, 12, 9, 4, 6, 6, 1], total: 18 },
};
