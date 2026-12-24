import type { QuoteComposerProps } from "@/components/screens/quote-composer";

/** A quote for Vistula Software growing at Riverside, Dec 2026. */
export const quoteComposer: Omit<QuoteComposerProps, "className"> = {
  approver: "Salma Idrissi",
  contact: "Piotr Nowak",
  currency: "€",
  customer: "Vistula Software",
  floor: 0.35,
  lines: [
    { cost: 190, id: "desks", name: "Dedicated desks", price: 320, quantity: 8, unit: "desk" },
    { cost: 70, id: "rooms", name: "Meeting room hours, pack of 10", price: 140, quantity: 2, unit: "pack" },
    { cost: 40, id: "parking", name: "Parking space", optional: true, price: 90, quantity: 2, unit: "space" },
    { cost: 25, id: "lockers", name: "Lockers", optional: true, price: 35, quantity: 8, unit: "locker" },
    { cost: 30, id: "mail", name: "Business address and mail", optional: true, price: 60, quantity: 1, unit: "address" },
  ],
  reference: "Q-1187",
};
