import type { InvoiceListItem, InvoiceListProps } from "@/components/blocks/invoice-list";
import { worstCompany, worstNames, worstNumbers } from "@/demo/worst";

/** The moment the demo reads as now. */
export const invoiceListNow = "2026-12-28T11:40:00Z";

/** Invoices and credit notes Meridian Works sent, scheduled or is drafting, late December 2026. */
export const invoiceListItems: InvoiceListItem[] = [
  { activity: { at: "2026-12-28T10:52:00Z", what: "viewed" }, amount: 9600, due: "2027-01-10", id: "inv-0441", issued: "2026-12-27", kind: "invoice", member: "Northwind Analytics", number: "MW-2026-0441", status: "viewed" },
  { activity: { at: "2026-12-28T09:15:00Z", what: "edited" }, amount: 41_300, due: null, id: "inv-d07", issued: null, kind: "invoice", member: "Bosphorus Systems", number: "", status: "draft" },
  { activity: { at: "2026-12-27T17:20:00Z", what: "scheduled" }, amount: 16_000, due: "2027-01-15", id: "inv-0442", issued: null, kind: "invoice", member: "Quantum Innovations", number: "MW-2026-0442", sendAt: "2027-01-01T08:00:00Z", status: "scheduled" },
  { activity: { at: "2026-12-27T14:02:00Z", what: "reminded" }, amount: 1080, due: "2026-12-05", id: "inv-0418", issued: "2026-11-21", kind: "invoice", member: "Vistula Software", number: "MW-2026-0418", reminders: 2, status: "sent" },
  { activity: { at: "2026-12-27T11:30:00Z", what: "paid" }, amount: 3840, due: "2027-01-05", id: "inv-0436", issued: "2026-12-20", kind: "invoice", member: "Heritage Manufacturing", number: "MW-2026-0436", paidOn: "2026-12-27", status: "paid" },
  { activity: { at: "2026-12-26T16:44:00Z", what: "sent" }, amount: 5760, due: "2027-01-09", id: "inv-0439", issued: "2026-12-26", kind: "invoice", member: "Fjord Robotics", number: "MW-2026-0439", status: "sent" },
  { activity: { at: "2026-12-26T10:10:00Z", what: "created" }, amount: -320, due: null, id: "cn-0032", issued: "2026-12-26", kind: "credit", member: "Oakline Studio", number: "CN-2026-0032", status: "sent" },
  { activity: { at: "2026-12-24T15:18:00Z", what: "paid" }, amount: 30_100, due: "2026-12-31", id: "inv-0431", issued: "2026-12-17", kind: "invoice", member: "Synergy Tech", number: "MW-2026-0431", paidOn: "2026-12-24", status: "paid" },
  { activity: { at: "2026-12-23T12:00:00Z", what: "edited" }, amount: 640, due: null, id: "inv-d06", issued: null, kind: "invoice", member: "Saffron Foods", number: "", status: "draft" },
  { activity: { at: "2026-12-22T09:40:00Z", what: "viewed" }, amount: 6000, due: "2026-12-20", id: "inv-0425", issued: "2026-12-06", kind: "invoice", member: "Lotus Commerce", number: "MW-2026-0425", reminders: 1, status: "viewed" },
  { activity: { at: "2026-12-21T08:30:00Z", what: "scheduled" }, amount: 2560, due: "2027-01-20", id: "inv-0443", issued: null, kind: "invoice", member: "Northwind Analytics", number: "MW-2026-0443", sendAt: "2027-01-05T08:00:00Z", status: "scheduled" },
  { activity: { at: "2026-12-19T13:12:00Z", what: "paid" }, amount: 6800, due: "2026-12-26", id: "inv-0429", issued: "2026-12-12", kind: "invoice", member: "Northwind Analytics", number: "MW-2026-0429", paidOn: "2026-12-19", status: "paid" },
  { activity: { at: "2026-12-18T10:05:00Z", what: "voided" }, amount: 1560, due: "2026-12-30", id: "inv-0427", issued: "2026-12-09", kind: "invoice", member: "Oakline Studio", number: "MW-2026-0427", status: "void" },
  { activity: { at: "2026-12-16T17:50:00Z", what: "sent" }, amount: 4200, due: "2026-12-14", id: "inv-0412", issued: "2026-11-30", kind: "invoice", member: "Bosphorus Systems", number: "MW-2026-0412", reminders: 3, status: "sent" },
  { activity: { at: "2026-12-15T09:00:00Z", what: "created" }, amount: -1840, due: null, id: "cn-0031", issued: "2026-12-15", kind: "credit", member: "Synergy Tech", number: "CN-2026-0031", status: "sent" },
  { activity: { at: "2026-12-12T11:22:00Z", what: "paid" }, amount: 980, due: "2026-12-15", id: "inv-0421", issued: "2026-12-01", kind: "invoice", member: "Fjord Robotics", number: "MW-2026-0421", paidOn: "2026-12-12", status: "paid" },
  { activity: { at: "2026-12-10T14:40:00Z", what: "edited" }, amount: 450, due: null, id: "inv-d05", issued: null, kind: "invoice", member: "Heritage Manufacturing", number: "", status: "draft" },
  { activity: { at: "2026-12-03T10:15:00Z", what: "paid" }, amount: 3120, due: "2026-12-10", id: "inv-0409", issued: "2026-11-26", kind: "invoice", member: "Quantum Innovations", number: "MW-2026-0409", paidOn: "2026-12-03", status: "paid" },
  { activity: { at: "2026-11-28T16:00:00Z", what: "paid" }, amount: 2240, due: "2026-12-01", id: "inv-0402", issued: "2026-11-17", kind: "invoice", member: "Vistula Software", number: "MW-2026-0402", paidOn: "2026-11-28", status: "paid" },
  { activity: { at: "2026-11-20T09:30:00Z", what: "paid" }, amount: 1180, due: "2026-11-30", id: "inv-0398", issued: "2026-11-14", kind: "invoice", member: "Lotus Commerce", number: "MW-2026-0398", paidOn: "2026-11-20", status: "paid" },
];

/** What the headline figures were over the last eight weeks, oldest first. */
export const invoiceListTrends: InvoiceListProps["trends"] = {
  drafts: [2, 4, 3, 5, 2, 3, 4, 3],
  outstanding: [21_400, 24_800, 19_900, 23_100, 26_400, 22_700, 25_300, 26_640],
  overdue: [3200, 2800, 4100, 3600, 5100, 6400, 9800, 11_280],
  paid: [12_100, 18_300, 15_600, 22_900, 19_400, 27_800, 31_200, 44_840],
};

/** The break-ui set: long names, a huge amount, a zero, an unnumbered credit note. */
export const worstInvoiceListItems: InvoiceListItem[] = [
  { ...invoiceListItems[0], id: "w1", member: worstCompany, number: "MW-2026-INTERNATIONAL-000441" },
  { ...invoiceListItems[1], amount: worstNumbers.money, id: "w2", member: worstNames[0] },
  { ...invoiceListItems[3], amount: worstNumbers.zero, id: "w3", member: "Jo", reminders: worstNumbers.thousands },
  { ...invoiceListItems[6], id: "w4", member: worstNames[4], number: "" },
  { ...invoiceListItems[13], id: "w5", member: worstNames[5] },
  { ...invoiceListItems[2], id: "w6", member: worstNames[3] },
  ...invoiceListItems.slice(7, 12),
];
