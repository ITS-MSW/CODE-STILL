import type { PriceListProduct, PriceListProps } from "@/components/screens/price-list";
import { worstCompany, worstLabel, worstNumbers } from "@/demo/worst";

const ALL = ["Atlas House", "Riverside", "Canal Studio"];

/** What Meridian Works sells, and for how much, late December 2026. */
export const priceListProducts: PriceListProduct[] = [
  {
    contracts: 48,
    cycle: "monthly",
    id: "p-hot",
    kind: "plan",
    locations: ALL,
    name: "Hot desk",
    overrides: { "Canal Studio": 170 },
    price: 190,
    scheduled: { effective: "2027-02-01", note: "Yearly indexation", price: 205 },
    sold: 212,
    tiers: [
      { from: 10, price: 175 },
      { from: 25, price: 160 },
    ],
    unit: "seat-month",
    vat: 21,
  },
  {
    contracts: 31,
    cycle: "monthly",
    id: "p-dedicated",
    kind: "plan",
    locations: ALL,
    name: "Dedicated desk",
    overrides: { "Atlas House": 345 },
    price: 320,
    sold: 286,
    tiers: [
      { from: 10, price: 299 },
      { from: 25, price: 279 },
    ],
    unit: "seat-month",
    vat: 21,
  },
  {
    contracts: 22,
    cycle: "monthly",
    id: "p-office",
    kind: "plan",
    locations: ["Atlas House", "Riverside"],
    name: "Private office",
    price: 540,
    sold: 410,
    tiers: [
      { from: 10, price: 505 },
      { from: 25, price: 470 },
    ],
    unit: "seat-month",
    vat: 21,
  },
  { contracts: 64, cycle: "monthly", id: "p-virtual", kind: "plan", locations: ALL, name: "Virtual office", price: 79, sold: 64, unit: "month", vat: 21 },
  { archived: true, contracts: 0, cycle: "yearly", id: "p-flex", kind: "plan", locations: ["Riverside"], name: "Flex 10 pass", price: 1650, sold: 0, unit: "item", vat: 21 },
  { contracts: 57, cycle: "monthly", id: "a-locker", kind: "addon", locations: ALL, name: "Locker", price: 25, sold: 88, unit: "month", vat: 21 },
  { contracts: 19, cycle: "monthly", id: "a-parking", kind: "addon", locations: ["Atlas House", "Riverside"], name: "Parking space", overrides: { Riverside: 140 }, price: 160, scheduled: { effective: "2027-01-15", note: "New garage contract", price: 175 }, sold: 34, unit: "month", vat: 21 },
  { contracts: 41, cycle: "monthly", id: "a-mail", kind: "addon", locations: ALL, name: "Mail handling", price: 35, sold: 41, unit: "month", vat: 21 },
  { contracts: 26, cycle: "monthly", id: "a-credits", kind: "addon", locations: ALL, name: "Meeting credits, 10 hours", price: 180, sold: 30, unit: "item", vat: 21 },
  { contracts: 0, cycle: "usage", dayRate: 220, id: "r-small", kind: "room", locations: ALL, name: "Meeting room, 4 seats", price: 35, sold: 318, unit: "hour", vat: 21 },
  { contracts: 0, cycle: "usage", dayRate: 560, id: "r-board", kind: "room", locations: ["Atlas House"], name: "Boardroom", price: 85, sold: 96, unit: "hour", vat: 21 },
  { contracts: 0, cycle: "usage", dayRate: 40, id: "r-booth", kind: "room", locations: ALL, name: "Phone booth", overrides: { "Atlas House": 10 }, price: 8, sold: 540, unit: "hour", vat: 21 },
  { contracts: 0, cycle: "usage", id: "r-event", kind: "room", locations: ["Canal Studio"], name: "Event space", price: 1800, sold: 6, unit: "day", vat: 9 },
  { contracts: 0, cycle: "once", id: "o-setup", kind: "oneoff", locations: ALL, name: "Setup fee", price: 150, sold: 14, unit: "item", vat: 21 },
  { contracts: 0, cycle: "once", id: "o-card", kind: "oneoff", locations: ALL, name: "Key card", price: 20, sold: 37, unit: "item", vat: 21 },
  { archived: true, contracts: 0, cycle: "once", id: "o-pack", kind: "oneoff", locations: ["Atlas House"], name: "Welcome pack", price: 45, sold: 0, unit: "item", vat: 21 },
];

export const priceList: Omit<PriceListProps, "className"> = {
  currency: "EUR",
  locations: ALL,
  products: priceListProducts,
  today: "2026-12-28",
};

/** The break-ui set: a very long name, a huge price, a zero price, a location with a long name, no tiers at all. */
export const worstPriceList: Omit<PriceListProps, "className"> = {
  ...priceList,
  locations: [...ALL, worstLabel],
  products: [
    { ...priceListProducts[0], id: "w1", locations: [...ALL, worstLabel], name: `${worstCompany} enterprise floor` },
    { ...priceListProducts[2], id: "w2", price: worstNumbers.money, tiers: [{ from: worstNumbers.thousands, price: worstNumbers.million }] },
    { ...priceListProducts[5], id: "w3", price: worstNumbers.zero },
    { ...priceListProducts[9], contracts: worstNumbers.thousands, id: "w4", sold: worstNumbers.million },
    ...priceListProducts.slice(10, 14),
  ],
};
