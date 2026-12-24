import type { OpsDashboardProps } from "@/components/screens/ops-dashboard";

const start = new Date(2026, 10, 25);
const wave = (base: number, swing: number, i: number) => {
  const day = (start.getDay() + i) % 7;
  const weekend = day === 0 || day === 6;
  return Math.round((weekend ? base * 0.25 : base) + Math.sin(i * 1.7) * swing);
};

/** Meridian's three locations, the 30 days to Dec 24, 2026. */
export const opsDashboard: Omit<OpsDashboardProps, "className"> = {
  days: Array.from({ length: 30 }, (_, i) => ({
    atlas: wave(142, 12, i),
    canal: wave(38, 5, i + 2),
    date: new Date(2026, 10, 25 + i),
    riverside: wave(210, 18, i + 1),
  })),
  locations: [
    { busiestRooms: [{ name: "Atrium", use: 0.82 }, { name: "Room 2B", use: 0.71 }, { name: "Library", use: 0.54 }], checkIns: 131, id: "atlas", name: "Atlas House", occupancy: 0.86, openIssues: 2, rooms: 9, roomsBooked: 7 },
    { busiestRooms: [{ name: "Library", use: 0.88 }, { name: "Booth 2", use: 0.79 }, { name: "Room 3.1", use: 0.63 }], checkIns: 196, id: "riverside", name: "Riverside", occupancy: 0.78, openIssues: 4, rooms: 12, roomsBooked: 10 },
    { busiestRooms: [{ name: "Studio", use: 0.74 }, { name: "Kitchen table", use: 0.41 }], checkIns: 34, id: "canal", name: "Canal Studio", occupancy: 0.69, openIssues: 1, rooms: 3, roomsBooked: 2 },
  ],
};
