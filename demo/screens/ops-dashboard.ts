import type { OpsDashboardProps } from "@/components/screens/ops-dashboard";

const DAYS = 180;
const start = new Date(2026, 11, 24 - DAYS + 1);
// A steady working-week rhythm with a slow upward drift and a little noise.
// `phase` shifts only the noise, so every location dips on the real weekend.
const wave = (base: number, swing: number, i: number, drift: number, phase = 0) => {
  const day = (start.getDay() + i) % 7;
  const weekend = day === 0 || day === 6;
  const level = base * (1 + (drift * i) / DAYS);
  const n = i + phase;
  return Math.max(0, Math.round((weekend ? level * 0.25 : level) + Math.sin(n * 1.7) * swing + Math.cos(n * 0.6) * swing * 0.5));
};

/** Meridian's three locations, the 180 days to Dec 24, 2026. */
export const opsDashboard: Omit<OpsDashboardProps, "className"> = {
  days: Array.from({ length: DAYS }, (_, i) => ({
    bookings: { atlas: wave(31, 4, i, 0.12, 3), canal: wave(6, 2, i, 0.2), riverside: wave(44, 5, i, 0.08, 1) },
    checkIns: { atlas: wave(132, 12, i, 0.1), canal: wave(32, 5, i, 0.18, 2), riverside: wave(196, 18, i, 0.07, 1) },
    date: new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  })),
  issues: [
    { age: "2h", id: "OPS-482", location: "atlas", severity: "high", title: "Side door reader refuses valid badges" },
    { age: "5h", id: "OPS-479", location: "riverside", severity: "high", title: "Heating off in office 3.2" },
    { age: "1d", id: "OPS-476", location: "atlas", severity: "medium", title: "Projector in the Atrium flickers" },
    { age: "2d", id: "OPS-471", location: "riverside", severity: "low", title: "Coffee machine filter due" },
    { age: "3d", id: "OPS-468", location: "riverside", severity: "medium", title: "Two chairs broken in room 2B" },
    { age: "4d", id: "OPS-466", location: "riverside", severity: "low", title: "More headsets for the phone booths" },
    { age: "6d", id: "OPS-452", location: "canal", severity: "low", title: "Second fridge for the studio kitchen" },
  ],
  locations: [
    { busiestRooms: [{ name: "Atrium", use: 0.82 }, { name: "Room 2B", use: 0.71 }, { name: "Library", use: 0.54 }], desks: 160, id: "atlas", inside: 131, name: "Atlas House", rooms: 9, roomsBooked: 7 },
    { busiestRooms: [{ name: "Library", use: 0.88 }, { name: "Booth 2", use: 0.79 }, { name: "Room 3.1", use: 0.63 }], desks: 250, id: "riverside", inside: 196, name: "Riverside", rooms: 12, roomsBooked: 10 },
    { busiestRooms: [{ name: "Studio", use: 0.74 }, { name: "Kitchen table", use: 0.41 }], desks: 48, id: "canal", inside: 34, name: "Canal Studio", rooms: 3, roomsBooked: 2 },
  ],
  me: "Karim Haddad",
};
