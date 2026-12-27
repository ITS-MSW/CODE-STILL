import type { PaymentsProps } from "@/components/screens/payments";

/** Payments collected from Meridian Works members, late December 2026. */
export const payments: Omit<PaymentsProps, "className"> = {
  currency: "EUR",
  incoming: { amount: 1180, at: "11:42", description: "January membership", id: "py_3Qk9", member: "Lotus Commerce", method: { brand: "Visa", kind: "card", last4: "4242" } },
  now: "11:40",
  payments: [
    { amount: 2560, at: "Dec 24, 10:12", description: "January membership", fee: 38.6, id: "py_3Qj1", member: "Northwind Analytics", method: { brand: "Mastercard", kind: "card", last4: "5100" }, payout: "Dec 27", status: "succeeded" },
    { amount: 980, at: "Dec 24, 09:47", description: "January membership", failure: "The bank declined it for lack of funds.", fee: 0, id: "py_3Qh8", member: "Fjord Robotics", method: { brand: "Visa", kind: "card", last4: "1881" }, status: "failed" },
    { amount: 4200, at: "Dec 24, 09:05", description: "Private office, January", fee: 1.2, id: "py_3Qg2", member: "Bosphorus Systems", method: { bank: "Garanti", kind: "sepa", last4: "0921" }, payout: "Dec 28", status: "pending" },
    { amount: 280, at: "Dec 23, 17:31", description: "Meeting room hours", fee: 4.5, id: "py_3Qf5", member: "Oakline Studio", method: { brand: "Amex", kind: "card", last4: "0005" }, payout: "Dec 26", refunds: [{ amount: 140, at: "Dec 23, 18:02", reason: "Room was double-booked" }], status: "succeeded" },
    {
      amount: 1840,
      at: "Dec 22, 14:20",
      description: "December membership",
      dispute: { due: "Jan 3", opened: "Dec 23", reason: "The member says they cancelled before December." },
      fee: 27.9,
      id: "py_3Qd7",
      member: "Synergy Tech",
      method: { brand: "Visa", kind: "card", last4: "7310" },
      status: "disputed",
    },
    { amount: 3120, at: "Dec 22, 11:02", description: "January membership", fee: 46.9, id: "py_3Qc3", member: "Quantum Innovations", method: { brand: "Visa", kind: "card", last4: "3054" }, payout: "Dec 26", status: "succeeded" },
    { amount: 640, at: "Dec 21, 16:44", description: "Day passes, 4 packs", fee: 9.9, id: "py_3Qb9", member: "Saffron Foods", method: { brand: "Mastercard", kind: "card", last4: "8822" }, payout: "Dec 24", refunds: [{ amount: 640, at: "Dec 22, 09:10", reason: "Bought twice by mistake" }], status: "succeeded" },
    { amount: 2240, at: "Dec 21, 10:30", description: "January membership", fee: 0.9, id: "py_3Qa4", member: "Vistula Software", method: { bank: "PKO", kind: "sepa", last4: "4410" }, payout: "Dec 24", status: "succeeded" },
    { amount: 450, at: "Dec 20, 15:12", description: "Event space, half day", failure: "The card expired in November.", fee: 0, id: "py_3QZ1", member: "Heritage Manufacturing", method: { brand: "Visa", kind: "card", last4: "6011" }, status: "failed" },
    { amount: 1560, at: "Dec 20, 09:58", description: "January membership", fee: 23.7, id: "py_3QY6", member: "Oakline Studio", method: { brand: "Amex", kind: "card", last4: "0005" }, payout: "Dec 23", status: "succeeded" },
    { amount: 6800, at: "Dec 19, 12:40", description: "Annual parking, 4 spaces", fee: 0, id: "py_3QX2", member: "Northwind Analytics", method: { kind: "transfer", reference: "MW-2291" }, payout: "Dec 19", status: "succeeded" },
    { amount: 320, at: "Dec 18, 18:05", description: "Hot desk, December", fee: 5.1, id: "py_3QW8", member: "Lotus Commerce", method: { brand: "Visa", kind: "card", last4: "4242" }, payout: "Dec 21", status: "succeeded" },
  ],
};
