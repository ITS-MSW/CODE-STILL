import type { FinanceDashboardProps } from "@/components/screens/finance-dashboard";

/** Meridian's recurring revenue, October to December 2026. */
export const financeDashboard: Omit<FinanceDashboardProps, "className"> = {
  currency: "EUR",
  payers: [
    { location: "Riverside", member: "Bosphorus Systems", mrr: 41_300, plan: "Private office" },
    { location: "Riverside", member: "Vistula Software", mrr: 13_400, plan: "Private office" },
    { location: "Atlas House", member: "Northwind Analytics", mrr: 12_600, plan: "Dedicated desks" },
    { location: "Atlas House", member: "Heritage Manufacturing", mrr: 9_900, plan: "Private office" },
    { location: "Riverside", member: "Lotus Commerce", mrr: 7_700, plan: "Private office" },
    { location: "Canal Studio", member: "Fjord Robotics", mrr: 6_240, plan: "Studio" },
    { location: "Atlas House", member: "Synergy Tech", mrr: 5_300, plan: "Dedicated desks" },
  ],
  months: [
    {
      burn: 168_000,
      cash: 1_420_000,
      moves: {
        churn: [{ amount: 3_100, member: "Oakline Studio", note: "Moved to a home office" }],
        contraction: [{ amount: 1_800, member: "Vistula Software", note: "From 10 desks to 6" }],
        expansion: [{ amount: 4_400, member: "Northwind Analytics", note: "8 more dedicated desks" }],
        new: [
          { amount: 6_200, member: "Lotus Commerce", note: "Private office, Riverside" },
          { amount: 2_100, member: "Quantum Innovations", note: "Hot desks, Atlas House" },
        ],
      },
      members: 61,
      name: "October",
      start: 182_400,
    },
    {
      burn: 171_000,
      cash: 1_385_000,
      moves: {
        churn: [],
        contraction: [{ amount: 2_600, member: "Heritage Manufacturing", note: "Gave back one office" }],
        expansion: [
          { amount: 3_900, member: "Bosphorus Systems", note: "Second floor at Riverside" },
          { amount: 1_200, member: "Synergy Tech", note: "Added the Atrium on Fridays" },
        ],
        new: [{ amount: 6_240, member: "Fjord Robotics", note: "Studio, Canal Studio" }],
      },
      members: 62,
      name: "November",
      start: 190_200,
    },
    {
      burn: 174_000,
      cash: 1_352_000,
      moves: {
        churn: [{ amount: 2_400, member: "Quantum Innovations", note: "Contract ended" }],
        contraction: [],
        expansion: [{ amount: 2_800, member: "Northwind Analytics", note: "Meeting room bundle" }],
        new: [
          { amount: 3_600, member: "Saffron Foods", note: "4 seats from Jan 1, signed now" },
          { amount: 1_500, member: "Lotus Commerce", note: "Phone booth subscription" },
        ],
      },
      members: 63,
      name: "December",
      start: 196_940,
    },
  ],
};
