/**
 * Seeded data for the interactive charts. A fixed seed keeps server and
 * client renders identical.
 */

function seeded(seed: number) {
  let t = seed;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export const LOCATIONS = ["Atlas House", "Riverside", "Canal Yard"] as const;
export type Location = (typeof LOCATIONS)[number];

/** Meeting room bookings: length in minutes and where. */
export const meetingLengths = (() => {
  const rand = seeded(7);
  const out: { minutes: number; location: Location }[] = [];
  for (let i = 0; i < 1240; i++) {
    const location = LOCATIONS[Math.floor(rand() * 3)];
    // Most meetings run 30 to 60 minutes; Canal Yard hosts longer workshops.
    const long = location === "Canal Yard" && rand() < 0.35;
    const base = long ? 150 + rand() * 90 : 25 + (rand() + rand() + rand()) * 30;
    out.push({ location, minutes: Math.max(15, Math.min(240, Math.round(base / 5) * 5)) });
  }
  return out;
})();

/** Each member: desks paid for and how much of them they use. */
export const deskUse = (() => {
  const rand = seeded(11);
  const names = [
    "Northwind Analytics", "Bosphorus Systems", "Heritage Manufacturing", "Quantum Innovations", "Vistula Software",
    "Fjord Robotics", "Synergy Tech", "Lotus Commerce", "Atlas Legal", "Oakline Studio", "Pioneer Health", "Kestrel Labs",
    "Marlow & Finch", "Tidewater Media", "Cobalt Freight", "Juniper Bank", "Saffron Foods", "Helix Bio", "Redwood Capital",
    "Orbit Games", "Larkspur Design", "Meridian Ventures", "Granite Insurance", "Willow Learning", "Beacon Energy",
    "Copperleaf", "Nimbus Cloud", "Sable Security", "Verve Studio", "Ironbridge Partners", "Alder & Co", "Brightwell",
    "Cascade Data", "Driftwood", "Evergreen Legal", "Foxglove", "Gale Mobility", "Harbor Labs", "Indigo Works", "Jetty",
  ];
  return names.map((name, i) => {
    const desks = Math.round(4 + rand() ** 1.6 * 110);
    const use = Math.min(0.98, Math.max(0.12, 0.35 + rand() * 0.55 - (desks > 60 ? 0.12 : 0)));
    return { desks, id: `d${i}`, name, use: Math.round(use * 100) / 100 };
  });
})();

export type DayStatus = "up" | "slow" | "down";

/** Door access over 60 days at Atlas House, ending Dec 23, 2026. */
export const doorUptime = (() => {
  const rand = seeded(23);
  const end = Date.UTC(2026, 11, 23);
  const incidents: Record<number, { status: DayStatus; minutes: number; note: string }> = {
    9: { minutes: 42, note: "Badge readers on floor 3 dropped offline after a firmware update.", status: "down" },
    23: { minutes: 15, note: "Slow unlocks at the main entrance while the controller restarted.", status: "slow" },
    38: { minutes: 7, note: "Lift lobby reader timed out during the fire drill.", status: "slow" },
    51: { minutes: 96, note: "Power cut on Rue Idriss; doors fell back to key access.", status: "down" },
  };
  return Array.from({ length: 60 }, (_, i) => {
    const date = new Date(end - (59 - i) * 86_400_000);
    const label = date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    const incident = incidents[i];
    return incident ? { date: label, ...incident } : { date: label, minutes: 0, note: "", status: "up" as DayStatus, jitter: rand() };
  });
})();

/** Fjord Robotics check-ins at Riverside, by week and weekday, 2026. */
export const checkIns = (() => {
  const rand = seeded(31);
  return Array.from({ length: 52 }, (_, week) =>
    Array.from({ length: 7 }, (__, day) => {
      if (day > 4) return rand() < 0.12 ? 1 + Math.floor(rand() * 3) : 0;
      // A slow August and a busy autumn launch.
      const season = week >= 31 && week <= 34 ? 0.3 : week >= 36 && week <= 46 ? 1.4 : 1;
      const midweek = day === 1 || day === 2 || day === 3 ? 1.2 : 0.85;
      return Math.round(rand() * 14 * season * midweek);
    }),
  );
})();

/** What members pay for, by product, in December. */
export const productMix = [
  { label: "Private offices", value: 182_400 },
  { label: "Dedicated desks", value: 96_300 },
  { label: "Hot desks", value: 58_700 },
  { label: "Meeting rooms", value: 31_900 },
  { label: "Event space", value: 18_200 },
  { label: "Virtual office", value: 7_600 },
];

/** Share of each month's new members still here N months later. */
export const retention = (() => {
  const rand = seeded(41);
  const cohorts = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return cohorts.map((month, row) => {
    const size = 30 + Math.floor(rand() * 40);
    let kept = 1;
    const cells = Array.from({ length: cohorts.length - row }, (__, col) => {
      if (col === 0) return 1;
      // August is when leases end, so every cohort dips that calendar month.
      const august = (row + col) % 12 === 7;
      kept *= 1 - (0.015 + rand() * 0.045 + (august ? 0.06 : 0));
      return Math.round(kept * 100) / 100;
    });
    return { cells, month, size };
  });
})();

/** Tours to signed members, this quarter, with why people stopped. */
export const tourFlow = {
  lost: [
    { from: 0, reason: "No-show", value: 46 },
    { from: 1, reason: "Too far from home", value: 58 },
    { from: 2, reason: "Price", value: 31 },
    { from: 3, reason: "Chose a rival", value: 12 },
  ],
  stages: [
    { label: "Tours booked", value: 312 },
    { label: "Toured", value: 266 },
    { label: "Proposal sent", value: 208 },
    { label: "Trial week", value: 177 },
    { label: "Signed", value: 165 },
  ],
};

/** People through the doors at Atlas House in a given minute of the day. */
export function doorCount(minute: number) {
  const rand = seeded(minute * 7919);
  rand();
  // Busier around the hour, when meetings change over.
  const changeover = minute % 60 < 6 || minute % 60 > 56 ? 1.8 : 1;
  return Math.round((4 + rand() * 9) * changeover);
}

/** Sixty days for a service, with the given days marked. Ends Dec 23, 2026. */
export function uptimeDays(incidents: Record<number, { status: DayStatus; minutes: number; note: string }>) {
  const end = Date.UTC(2026, 11, 23);
  return Array.from({ length: 60 }, (_, i) => {
    const label = new Date(end - (59 - i) * 86_400_000).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
    return incidents[i] ? { date: label, ...incidents[i] } : { date: label, minutes: 0, note: "", status: "up" as DayStatus };
  });
}
