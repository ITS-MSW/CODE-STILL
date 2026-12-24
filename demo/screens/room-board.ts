import type { RoomBoardProps } from "@/components/screens/room-board";

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** Meridian's meeting rooms on Thursday Dec 24, 2026, seen at 11:20. */
export const roomBoard: Omit<RoomBoardProps, "className"> = {
  closes: h(19),
  date: "Thursday, Dec 24",
  locations: [
    {
      bookings: [
        { checkedIn: true, end: h(10), id: "b1", people: 6, room: "atrium", start: h(9), title: "Weekly sync", who: "Northwind Analytics" },
        { end: h(14), id: "b2", people: 38, room: "atrium", start: h(12, 30), title: "Product lunch", who: "Synergy Tech" },
        { checkedIn: true, end: h(11, 30), id: "b3", people: 4, room: "2b", start: h(10), title: "Interview", who: "Northwind Analytics" },
        { end: h(16), id: "b4", people: 3, room: "2b", start: h(15), title: "Design review", who: "Oakline Studio" },
        { checkedIn: true, end: h(12), id: "b5", people: 2, room: "booth", start: h(11), title: "Call with Lisbon", who: "Inès Laurent" },
        { end: h(12), id: "b10", people: 5, room: "4a", start: h(11, 15), title: "Hiring debrief", who: "Vistula Software" },
        { end: h(16, 15), id: "b6", people: 5, room: "4a", start: h(15, 15), title: "Investor meeting", who: "Quantum Innovations" },
        { checkedIn: true, end: h(10, 30), id: "b7", people: 8, room: "library", start: h(9, 30), title: "Board prep", who: "Bosphorus Systems" },
        { checkedIn: true, end: h(13), id: "b8", people: 10, room: "library", start: h(11), title: "Quarterly planning", who: "Bosphorus Systems" },
        { end: h(17, 30), id: "b9", people: 12, room: "library", start: h(16), title: "Members' welcome", who: "Salma Idrissi" },
      ],
      id: "atlas",
      name: "Atlas House",
      rooms: [
        { floor: "Ground", has: ["Screen", "Video", "Mics"], id: "atrium", name: "The Atrium", seats: 40 },
        { floor: "2nd floor", has: ["Screen", "Whiteboard"], id: "2b", name: "Room 2B", seats: 6 },
        { floor: "2nd floor", has: ["Video"], id: "booth", name: "Phone booth", seats: 2 },
        { floor: "4th floor", has: ["Screen", "Video", "Whiteboard"], id: "4a", name: "Room 4A", seats: 8 },
        { floor: "4th floor", has: ["Screen", "Whiteboard"], id: "library", name: "The Library", seats: 14 },
      ],
    },
    {
      bookings: [
        { checkedIn: true, end: h(11, 30), id: "r1", people: 6, room: "loft", start: h(10), title: "Sprint review", who: "Fjord Robotics" },
        { end: h(15), id: "r2", people: 9, room: "loft", start: h(13, 30), title: "Workshop", who: "Lotus Commerce" },
        { end: h(12, 30), id: "r3", people: 3, room: "river", start: h(11, 30), title: "Supplier call", who: "Saffron Foods" },
        { end: h(17), id: "r4", people: 2, room: "nook", start: h(16), title: "1:1", who: "Karim Haddad" },
      ],
      id: "riverside",
      name: "Riverside",
      rooms: [
        { floor: "Ground", has: ["Screen", "Video", "Whiteboard"], id: "loft", name: "The Loft", seats: 12 },
        { floor: "1st floor", has: ["Screen"], id: "river", name: "River Room", seats: 6 },
        { floor: "1st floor", has: [], id: "nook", name: "The Nook", seats: 3 },
      ],
    },
    {
      bookings: [
        { checkedIn: true, end: h(12), id: "c1", people: 10, room: "studio", start: h(9), title: "Photo shoot", who: "Oakline Studio" },
        { end: h(15, 30), id: "c2", people: 4, room: "dock", start: h(14), title: "Pitch practice", who: "Heritage Manufacturing" },
      ],
      id: "canal",
      name: "Canal Studio",
      rooms: [
        { floor: "Ground", has: ["Screen", "Mics"], id: "studio", name: "The Studio", seats: 20 },
        { floor: "Mezzanine", has: ["Screen", "Video"], id: "dock", name: "The Dock", seats: 6 },
      ],
    },
  ],
  now: h(11, 20),
  opens: h(8),
};
