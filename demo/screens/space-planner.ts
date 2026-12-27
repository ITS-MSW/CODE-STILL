import type { PlannerDesk, PlannerZone, SpacePlannerProps } from "@/components/screens/space-planner";
import { hash } from "@/lib/names";

/**
 * Who sits where at Meridian Works, 27 December 2026. Desks are drawn
 * from short seat codes so the plan stays easy to read and change:
 * one letter per desk, row by row, "." free, "r" held, "x" out of order.
 */
const CODE: Record<string, string> = {
  A: "m11",
  B: "m2",
  C: "m16",
  F: "m6",
  H: "m13",
  K: "m12",
  L: "m8",
  N: "m1",
  O: "m9",
  P: "m15",
  Q: "m4",
  S: "m10",
  T: "m18",
  V: "m5",
  W: "m21",
  Y: "m7",
};
const SINCE: Record<string, string> = {
  m1: "2023-04-03",
  m4: "2023-11-13",
  m5: "2024-06-03",
  m6: "2025-03-10",
  m7: "2024-01-08",
  m8: "2025-07-01",
  m9: "2022-05-02",
  m10: "2025-10-06",
  m12: "2024-09-02",
  m15: "2024-12-02",
  m16: "2023-08-14",
  m18: "2026-12-07",
};
const HELD_FOR: Record<string, string> = { "atlas-1": "m21", "canal-g": "m18", "river-1": "m5" };
const NOTES: Record<string, string> = {
  "atlas-1-B03": "Standing desk",
  "atlas-g-A01": "By the window",
  "canal-g-S08": "Dual monitors",
  "river-1-R05": "Standing desk",
  "river-1-R12": "Dual monitors",
};
const BROKEN: Record<string, string> = {
  "atlas-1-B20": "Chair broken",
  "canal-g-S28": "Monitor arm loose",
  "river-1-R23": "Power socket dead",
  "river-2-U21": "Being refitted",
};

const DESK_GAP = 44;
const ROW = 30;
const AISLE = 44;

const zones: PlannerZone[] = [];
const desks: PlannerDesk[] = [];

/** A bay of desks in facing pairs, `cols` wide and `pairs` deep. */
function bay(floor: string, prefix: string, name: string, x: number, y: number, cols: number, pairs: number, seats: string) {
  const zone = `${floor}-${prefix}`;
  const h = pairs * ROW * 2 + (pairs - 1) * AISLE;
  zones.push({ floor, h: h + 64, id: zone, kind: "desks", name, w: cols * DESK_GAP + 44, x: x - 24, y: y - 40 });
  const codes = seats.replaceAll(" ", "");
  for (let i = 0; i < cols * pairs * 2; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    const label = `${prefix}${String(i + 1).padStart(2, "0")}`;
    const id = `${floor}-${label}`;
    const c = codes[i] ?? ".";
    const member = c === "r" ? HELD_FOR[floor] : CODE[c];
    const h31 = hash(id);
    desks.push({
      face: row % 2 === 0 ? "n" : "s",
      floor,
      id,
      label,
      member,
      note: NOTES[id],
      reason: c === "x" ? BROKEN[id] : undefined,
      since: c === "r" ? undefined : member && SINCE[member],
      state: c === "r" ? "reserved" : c === "x" ? "out" : undefined,
      use: c === "x" ? 0 : member && c !== "r" ? 0.5 + (h31 % 46) / 100 : 0.04 + (h31 % 34) / 100,
      x: x + col * DESK_GAP,
      y: y + Math.floor(row / 2) * (ROW * 2 + AISLE) + (row % 2) * ROW,
      zone,
    });
  }
}

function room(floor: string, id: string, kind: PlannerZone["kind"], name: string, x: number, y: number, w: number, h: number, extra?: Partial<PlannerZone>) {
  zones.push({ floor, h, id: `${floor}-${id}`, kind, name, w, x, y, ...extra });
}

// Atlas House
bay("atlas-g", "A", "Bay A", 96, 128, 6, 2, "NNNNNN NNS... SS.... ......");
room("atlas-g", "b1", "booth", "Booth 1", 456, 96, 76, 76);
room("atlas-g", "b2", "booth", "Booth 2", 548, 96, 76, 76);
room("atlas-g", "b3", "booth", "Booth 3", 640, 96, 76, 76);
room("atlas-g", "o01", "office", "Office 01", 820, 64, 320, 260, { capacity: 10, member: "m13" });
room("atlas-g", "o02", "office", "Office 02", 820, 348, 320, 180, { capacity: 4 });
room("atlas-g", "kit", "kitchen", "Kitchen", 456, 420, 300, 140);
room("atlas-g", "lounge", "lounge", "Reception", 72, 548, 340, 140);
room("atlas-g", "atrium", "meeting", "Atrium", 456, 216, 260, 160);

bay("atlas-1", "B", "Bay B", 96, 128, 7, 2, "QQQQQQQ QQ.YYYY .....xY rrrr...");
bay("atlas-1", "C", "Bay C", 96, 488, 7, 1, "CCCCCC. .......");
room("atlas-1", "o11", "office", "Office 11", 820, 64, 320, 200, { capacity: 6 });
room("atlas-1", "o12", "office", "Office 12", 820, 288, 150, 170, { capacity: 3, member: "m19" });
room("atlas-1", "o13", "office", "Office 13", 990, 288, 150, 170, { capacity: 3 });
room("atlas-1", "b1", "booth", "Booth 4", 536, 96, 76, 76);
room("atlas-1", "b2", "booth", "Booth 5", 628, 96, 76, 76);
room("atlas-1", "kit", "kitchen", "Kitchen", 820, 484, 320, 200);
room("atlas-1", "mt", "meeting", "Harbour", 536, 448, 220, 236);

bay("atlas-2", "D", "Bay D", 96, 128, 5, 1, "NN... .....");
room("atlas-2", "o21", "office", "Office 21", 440, 64, 340, 260, { capacity: 12, member: "m20" });
room("atlas-2", "o22", "office", "Office 22", 800, 64, 340, 260, { capacity: 8 });
room("atlas-2", "o23", "office", "Office 23", 440, 348, 220, 180, { capacity: 4, member: "m22" });
room("atlas-2", "o24", "office", "Office 24", 680, 348, 220, 180, { capacity: 4 });
room("atlas-2", "b1", "booth", "Booth 6", 920, 348, 104, 84);
room("atlas-2", "b2", "booth", "Booth 7", 1036, 348, 104, 84);
room("atlas-2", "kit", "kitchen", "Kitchen", 72, 400, 340, 180);

// Riverside
bay("river-1", "R", "River bay", 96, 128, 8, 2, "VVVV..LL VVV.r.LL L.....xr ........");
room("river-1", "oal", "office", "Atlas Legal", 820, 64, 320, 380, { capacity: 16, member: "m11" });
room("river-1", "b1", "booth", "Booth 1", 96, 520, 76, 76);
room("river-1", "b2", "booth", "Booth 2", 188, 520, 76, 76);
room("river-1", "kit", "kitchen", "Kitchen", 300, 520, 300, 160);
room("river-1", "mt", "meeting", "Quay", 820, 468, 320, 212);

bay("river-2", "U", "Upper bay", 96, 128, 6, 2, "LL.... ...... ...... ..xx..");
room("river-2", "or", "office", "Office 21", 820, 64, 320, 220, { capacity: 8, member: "m17" });
room("river-2", "ob", "office", "Office 22", 820, 308, 320, 240, { capacity: 12, member: "m2" });
room("river-2", "oc", "office", "Office 23", 488, 448, 240, 160, { capacity: 4 });
room("river-2", "b1", "booth", "Booth 3", 96, 520, 76, 76);
room("river-2", "kit", "kitchen", "Kitchen", 200, 520, 260, 140);

// Canal Studio
bay("canal-g", "S", "Studio floor", 96, 128, 7, 2, "OOOOOKK KKFFFF. PPP.TT. ....r.x");
room("canal-g", "b1", "booth", "Booth 1", 520, 488, 76, 76);
room("canal-g", "b2", "booth", "Booth 2", 612, 488, 76, 76);
room("canal-g", "kit", "kitchen", "Kitchen", 820, 64, 320, 200);
room("canal-g", "lounge", "lounge", "Workshop", 820, 288, 320, 392);
room("canal-g", "mt", "meeting", "Lock room", 96, 488, 400, 192);

bay("canal-m", "M", "Mezzanine", 96, 128, 5, 1, "...F. .....");
room("canal-m", "om1", "office", "Office M1", 440, 64, 300, 220, { capacity: 6 });
room("canal-m", "b1", "booth", "Booth 3", 760, 64, 76, 76);

export const spacePlanner: Omit<SpacePlannerProps, "className"> = {
  asks: [
    { desks: 3, id: "ask1", location: "river", member: "m5", note: "Growing by 3 in January" },
    { desks: 4, id: "ask2", location: "atlas", member: "m21", note: "Starts 4 January" },
    { desks: 2, id: "ask3", location: "river", member: "m8", note: "Trial converting" },
    { desks: 2, id: "ask4", location: "canal", member: "m18", note: "Second hire" },
    { desks: 1, id: "ask5", location: "atlas", member: "m1", note: "New analyst" },
  ],
  desks,
  locations: [
    {
      floors: [
        { height: 760, id: "atlas-g", name: "G", width: 1200 },
        { height: 760, id: "atlas-1", name: "1", width: 1200 },
        { height: 760, id: "atlas-2", name: "2", width: 1200 },
      ],
      id: "atlas",
      name: "Atlas House",
    },
    {
      floors: [
        { height: 760, id: "river-1", name: "1", width: 1200 },
        { height: 760, id: "river-2", name: "2", width: 1200 },
      ],
      id: "river",
      name: "Riverside",
    },
    {
      floors: [
        { height: 760, id: "canal-g", name: "G", width: 1200 },
        { height: 760, id: "canal-m", name: "M", width: 1200 },
      ],
      id: "canal",
      name: "Canal Studio",
    },
  ],
  members: [
    { id: "m1", name: "Northwind Analytics", tone: "blue" },
    { id: "m2", name: "Bosphorus Systems", tone: "teal" },
    { id: "m4", name: "Quantum Innovations", tone: "violet" },
    { id: "m5", name: "Vistula Software", tone: "teal" },
    { id: "m6", name: "Fjord Robotics", tone: "blue" },
    { id: "m7", name: "Synergy Tech", tone: "orange" },
    { id: "m8", name: "Lotus Commerce", tone: "pink" },
    { id: "m9", name: "Oakline Studio", tone: "green" },
    { id: "m10", name: "Saffron Foods", tone: "amber" },
    { id: "m11", name: "Atlas Legal", tone: "violet" },
    { id: "m12", name: "Kestrel Design", tone: "pink" },
    { id: "m13", name: "Halden Health", tone: "green" },
    { id: "m15", name: "Pine Ledger", tone: "amber" },
    { id: "m16", name: "Copperline Media", tone: "pink" },
    { id: "m17", name: "Riviera Labs", tone: "orange" },
    { id: "m18", name: "Tidewater Analytics", tone: "violet" },
    { id: "m19", name: "Marlow & Finch", tone: "teal" },
    { id: "m20", name: "Ostrava & Lindqvist Architecture and Interiors Partnership", tone: "blue" },
    { id: "m21", name: "Brightwave Labs", tone: "green" },
    { id: "m22", name: "Heritage Manufacturing", tone: "orange" },
  ],
  today: "2026-12-27",
  zones,
};
