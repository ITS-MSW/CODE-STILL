import type { RoomBoardProps } from "@/components/screens/room-board";

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** Atlas House meeting rooms on Thursday Dec 24, 2026, seen at 11:20. */
export const roomBoard: Omit<RoomBoardProps, "className"> = {
  bookings: [
    { end: h(10), id: "b1", people: 6, room: "atrium", start: h(9), title: "Weekly sync", who: "Northwind Analytics" },
    { end: h(14), id: "b2", people: 38, room: "atrium", start: h(12, 30), title: "Product lunch", who: "Synergy Tech" },
    { end: h(11, 30), id: "b3", people: 4, room: "2b", start: h(10), title: "Interview", who: "Northwind Analytics" },
    { end: h(16), id: "b4", people: 3, room: "2b", start: h(15), title: "Design review", who: "Oakline Studio" },
    { end: h(12), id: "b5", people: 2, room: "booth", start: h(11), title: "Call with Lisbon", who: "Inès Laurent" },
    { end: h(16, 15), id: "b6", people: 5, room: "4a", start: h(15, 15), title: "Investor meeting", who: "Quantum Innovations" },
    { end: h(10, 30), id: "b7", people: 8, room: "library", start: h(9, 30), title: "Board prep", who: "Bosphorus Systems" },
    { end: h(13), id: "b8", people: 10, room: "library", start: h(11), title: "Quarterly planning", who: "Bosphorus Systems" },
    { end: h(17, 30), id: "b9", people: 12, room: "library", start: h(16), title: "Members' welcome", who: "Salma Idrissi" },
  ],
  closes: h(19),
  date: "Thursday, Dec 24",
  location: "Atlas House",
  now: h(11, 20),
  opens: h(8),
  rooms: [
    { floor: "Ground", id: "atrium", name: "The Atrium", seats: 40 },
    { floor: "2nd floor", id: "2b", name: "Room 2B", seats: 6 },
    { floor: "2nd floor", id: "booth", name: "Phone booth", seats: 2 },
    { floor: "4th floor", id: "4a", name: "Room 4A", seats: 8 },
    { floor: "4th floor", id: "library", name: "The Library", seats: 14 },
  ],
};
