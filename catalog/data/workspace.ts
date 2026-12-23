/**
 * Demo data for previews: a flexible workspace operator with three
 * locations. Fixed values only, so server and client render the same.
 */

const month = (m: number) => new Date(Date.UTC(2026, m, 1));

/** Monthly recurring revenue and what was collected, in USD. */
export const revenueByMonth = [
  { collected: 118_400, date: month(0), month: "Jan", mrr: 124_000 },
  { collected: 121_900, date: month(1), month: "Feb", mrr: 129_500 },
  { collected: 130_200, date: month(2), month: "Mar", mrr: 133_800 },
  { collected: 126_700, date: month(3), month: "Apr", mrr: 138_200 },
  { collected: 139_800, date: month(4), month: "May", mrr: 142_600 },
  { collected: 144_100, date: month(5), month: "Jun", mrr: 149_900 },
  { collected: 147_300, date: month(6), month: "Jul", mrr: 151_200 },
  { collected: 152_600, date: month(7), month: "Aug", mrr: 158_700 },
  { collected: 160_900, date: month(8), month: "Sep", mrr: 163_400 },
];

/** Share of desks booked per location, as a fraction. */
export const occupancyByMonth = revenueByMonth.map((row, index) => ({
  atlas: [0.71, 0.74, 0.78, 0.76, 0.81, 0.84, 0.79, 0.83, 0.86][index],
  bosphorus: [0.58, 0.61, 0.6, 0.66, 0.69, 0.72, 0.7, 0.75, 0.78][index],
  date: row.date,
}));

/** Bookings per month by product. */
export const bookingsByMonth = revenueByMonth.slice(-6).map((row, index) => ({
  hotDesk: [412, 438, 465, 401, 489, 520][index],
  meetingRooms: [236, 251, 274, 260, 298, 311][index],
  month: row.month,
}));

/** Members by plan. */
export const planMix = [
  { label: "Private office", value: 182 },
  { label: "Dedicated desk", value: 246 },
  { label: "Hot desk", value: 319 },
  { label: "Virtual office", value: 74 },
];

/** The sales pipeline for new memberships this quarter. */
export const leadFunnel = [
  { label: "Enquiries", value: 1_240 },
  { label: "Tours booked", value: 486 },
  { label: "Proposals", value: 212 },
  { label: "Signed", value: 94 },
];

/** How MRR moved this quarter, from opening to closing. */
export const mrrBridge = [
  { label: "Opening", total: true, value: 142_600 },
  { label: "New", value: 18_400 },
  { label: "Expansion", value: 9_200 },
  { label: "Contraction", value: -3_100 },
  { label: "Churn", value: -3_700 },
  { label: "Closing", total: true },
];

const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const busy = [
  [2, 4, 7, 9, 8, 3, 1],
  [3, 6, 9, 11, 10, 4, 1],
  [4, 8, 12, 12, 11, 5, 2],
  [4, 7, 11, 13, 9, 3, 1],
  [3, 6, 8, 10, 7, 2, 0],
  [1, 3, 4, 6, 4, 1, 0],
];

/** Meeting room bookings by week and weekday, for the last six weeks. */
export const roomUsage = busy.map((week, w) => ({
  bin: w,
  bins: days.map((_, d) => ({ bin: d, count: week[d], date: new Date(Date.UTC(2026, 7, 3 + w * 7 + d)) })),
}));

/** Daily desk check-ins for the last 24 days. */
export const checkIns = [
  312, 330, 341, 298, 205, 118, 104, 322, 351, 363, 340, 224, 126, 110, 338, 366, 372, 359, 241, 131, 117, 349, 378, 391,
].map((value, day) => ({ day: day + 1, value }));

/** Desks booked today against each location's capacity. */
export const deskCapacity = [
  { label: "Atlas House", maxValue: 240, value: 206 },
  { label: "Bosphorus Yard", maxValue: 180, value: 131 },
  { label: "Vistula Loft", maxValue: 150, value: 88 },
];
