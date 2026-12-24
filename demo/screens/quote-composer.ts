import type { QuoteComposerProps } from "@/components/screens/quote-composer";

/** A quote for Vistula Software growing at Riverside, Dec 2026. */
export const quoteComposer: Omit<QuoteComposerProps, "className"> = {
  approver: "Salma Idrissi",
  catalog: [
    { cost: 190, id: "desks", name: "Dedicated desks", price: 320, quantity: 8, unit: "desk" },
    { cost: 120, id: "hot", name: "Hot desks", price: 180, quantity: 4, unit: "desk" },
    { cost: 1500, id: "office6", name: "Private office for 6", price: 2400, quantity: 1, unit: "office" },
    { cost: 70, id: "rooms", name: "Meeting room hours, pack of 10", price: 140, quantity: 2, unit: "pack" },
    { cost: 40, id: "parking", name: "Parking space", optional: true, price: 90, quantity: 2, unit: "space" },
    { cost: 25, id: "lockers", name: "Lockers", optional: true, price: 35, quantity: 8, unit: "locker" },
    { cost: 30, id: "mail", name: "Business address and mail", optional: true, price: 60, quantity: 1, unit: "address" },
    { cost: 80, id: "passes", name: "Day passes, pack of 10", optional: true, price: 150, quantity: 1, unit: "pack" },
  ],
  contact: "Piotr Nowak",
  currency: "€",
  customer: "Vistula Software",
  floor: 0.35,
  lines: ["desks", "rooms", "parking", "lockers", "mail"],
  reference: "Q-1187",
  today: "2026-12-24",
};
