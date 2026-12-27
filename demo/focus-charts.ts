/** Desk occupancy by location through 2026, as a share of desks taken. */
export const occupancy2026 = [
  { atlas: 0.71, canal: 0.52, label: "Jan", riverside: 0.58 },
  { atlas: 0.74, canal: 0.55, label: "Feb", riverside: 0.61 },
  { atlas: 0.69, canal: 0.57, label: "Mar", riverside: 0.6 },
  { atlas: 0.66, canal: 0.58, label: "Apr", riverside: 0.62 },
  { atlas: 0.72, canal: 0.6, label: "May", riverside: 0.66 },
  { atlas: 0.75, canal: 0.61, label: "Jun", riverside: 0.55 },
  { atlas: 0.73, canal: 0.59, label: "Jul", riverside: 0.63 },
  { atlas: 0.78, canal: 0.62, label: "Aug", riverside: 0.69 },
  { atlas: 0.82, canal: 0.66, label: "Sep", riverside: 0.74 },
  { atlas: 0.84, canal: 0.68, label: "Oct", riverside: 0.77 },
  { atlas: 0.86, canal: 0.51, label: "Nov", riverside: 0.79 },
  { atlas: 0.83, canal: 0.6, label: "Dec", riverside: 0.76 },
];

export const occupancyEvents = [
  { at: 2, detail: "Hot desks went up by €20 a month.", title: "Price change" },
  { at: 5, detail: "18 new desks, so the share dipped while they filled.", title: "Riverside opened floor 2" },
  { at: 10, detail: "Two floors closed for 9 days.", title: "Canal Studio heating works" },
];

/** Bookings per month by product, second half of 2026. */
export const bookings2026 = [
  { label: "Jul", passes: 182, rooms: 251, desks: 438 },
  { label: "Aug", passes: 164, rooms: 236, desks: 401 },
  { label: "Sep", passes: 210, rooms: 298, desks: 489 },
  { label: "Oct", passes: 226, rooms: 311, desks: 520 },
  { label: "Nov", passes: 241, rooms: 342, desks: 534 },
  { label: "Dec", passes: 198, rooms: 288, desks: 476 },
];

export const bookingEvents = [
  { at: 2, detail: "Every plan now includes 10 room hours.", title: "Room hours in all plans" },
  { at: 5, detail: "Closed 24 to 26 December.", title: "Holiday hours" },
];
