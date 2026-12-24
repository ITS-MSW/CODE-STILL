import type { RevenueChannel, RevenueDay, RevenueMoment } from "@/components/screens/revenue-overview";

/**
 * Two years of Meridian Works daily revenue by product, with the moments that
 * moved it. Generated from a fixed seed, so server and client render the same.
 */
export const channels: RevenueChannel[] = [
  { key: "desks", label: "Desks and passes" },
  { key: "offices", label: "Private offices" },
  { key: "rooms", label: "Meeting rooms" },
  { key: "events", label: "Event space" },
];

export const moments: RevenueMoment[] = [
  { date: "2025-04-24", endDate: "2025-04-28", id: "spring-pass", kind: "promo", note: "Day passes at half price for five days, sent to everyone on the tour list.", phrase: "the spring pass offer", short: "Spring passes", title: "Spring day-pass offer", weight: 2 },
  { channel: "rooms", date: "2025-06-02", id: "room-rates", kind: "pricing", note: "Meeting room rates rose by 9.5% to cover the new screens and booking panels.", short: "Room rates", title: "Meeting room rates went up", weight: 2 },
  { date: "2025-09-23", endDate: "2025-09-29", id: "riverside-open", kind: "promo", note: "Riverside opened with a week of free trial days and an open house on Friday.", phrase: "the Riverside opening week", short: "Riverside opens", title: "Riverside opening week", weight: 1 },
  { channel: "desks", date: "2025-11-18", id: "desk-price", kind: "pricing", note: "The hot desk plan went from €220 to €190 a month to make it an easier first step.", short: "Hot desk price", title: "Price change on the hot desk plan", weight: 2 },
  { date: "2025-11-28", endDate: "2025-12-01", id: "year-end", kind: "promo", note: "Two months free on any annual plan signed over the weekend.", phrase: "the year-end offer", short: "Year-end offer", title: "Year-end annual plan offer", weight: 3 },
  { channel: "offices", date: "2025-12-02", id: "halyard", kind: "partner", note: "Halyard moved its team of 40 into the whole fourth floor at Atlas House on Dec 3.", short: "Halyard moves in", title: "Halyard took a full floor", weight: 3 },
  { date: "2025-12-08", endDate: "2025-12-10", id: "heating", kind: "incident", note: "A heating failure at Atlas House closed two floors, and room bookings fell while it was fixed.", phrase: "the heating outage", short: "Heating outage", title: "Heating outage at Atlas House", weight: 3 },
  { date: "2025-12-11", endDate: "2025-12-12", id: "party-email", kind: "promo", note: "The holiday party booking email went to 4,120 members and past guests on Thursday morning.", phrase: "the holiday party email", short: "Party email", title: "Holiday party booking email", weight: 2 },
];

const effects: { from: string; to: string; on: string[]; by: number[] }[] = [
  { by: [1.55, 1.28, 1.22, 1.38], from: "2024-11-29", on: ["desks", "rooms", "events"], to: "2024-12-02" },
  { by: [1.34, 1.26, 1.22, 1.2, 1.14], from: "2025-04-24", on: ["desks", "events"], to: "2025-04-28" },
  { by: [0.84], from: "2025-06-02", on: ["rooms"], to: "2025-12-12" },
  { by: [1.26, 1.18, 1.14, 1.1, 1.08, 1.06, 1.04], from: "2025-09-23", on: ["desks"], to: "2025-09-29" },
  { by: [1.04], from: "2025-11-18", on: ["desks"], to: "2025-12-12" },
  { by: [1.85, 1.42, 1.32, 1.56], from: "2025-11-28", on: ["desks", "rooms", "events"], to: "2025-12-01" },
  { by: [1.3, 3.6, 2.3], from: "2025-12-02", on: ["offices"], to: "2025-12-12" },
  { by: [0.72, 0.6, 0.78], from: "2025-12-08", on: ["desks", "rooms"], to: "2025-12-10" },
  { by: [1.26, 1.12], from: "2025-12-11", on: ["desks", "events"], to: "2025-12-12" },
];

const DAY = 86_400_000;
const pad2 = (n: number) => String(n).padStart(2, "0");
const isoOf = (t: number) => {
  const d = new Date(t);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
};
const parseDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function build(): RevenueDay[] {
  const rand = seeded(1128);
  const end = Date.UTC(2025, 11, 12);
  const count = 728;
  const season = [0.84, 0.82, 0.9, 0.95, 0.97, 0.93, 0.9, 0.86, 0.98, 1.02, 1.03, 1.06];
  const week = [0.62, 1.04, 1.08, 1.1, 1.08, 1.02, 0.66];
  const out: RevenueDay[] = [];
  for (let i = 0; i < count; i++) {
    const t = end - (count - 1 - i) * DAY;
    const date = isoOf(t);
    const p = i / (count - 1);
    const d = new Date(t);
    const level = 5400 * (1 + 0.36 * p) * season[d.getUTCMonth()] * week[d.getUTCDay()];
    const shares: Record<string, number> = { desks: 0.42 - 0.03 * p, events: 0.08 + 0.05 * p, offices: 0.3, rooms: 0.2 - 0.02 * p };
    const byChannel: Record<string, number> = {};
    for (const key of Object.keys(shares)) {
      let boost = 1;
      for (const e of effects) {
        if (date < e.from || date > e.to || !e.on.includes(key)) continue;
        const offset = Math.round((t - parseDay(e.from)) / DAY);
        boost *= e.by[Math.min(offset, e.by.length - 1)];
      }
      const spread = key === "offices" ? 0.3 : 0.14;
      byChannel[key] = Math.round(level * shares[key] * boost * (1 + (rand() - 0.5) * spread));
    }
    out.push({ byChannel, date });
  }
  return out;
}

export const days = build();
