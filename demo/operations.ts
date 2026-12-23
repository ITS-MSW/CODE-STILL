import { day } from "./dates";

/** Open work for the Meridian team, for the kanban block. */
export const taskColumns = [
  { id: "todo", title: "To do", tone: "gray" as const },
  { id: "doing", title: "In progress", tone: "blue" as const },
  { id: "review", title: "Waiting on member", tone: "amber" as const },
  { id: "done", title: "Done", tone: "green" as const },
];

export const tasks = [
  { column: "todo", due: day(2), id: "t1", owner: "Noah Berger", priority: "high" as const, tag: "Onboarding", title: "Set up door access for Quantum Innovations" },
  { column: "todo", due: day(5), id: "t2", owner: "Yuki Tanaka", priority: "low" as const, tag: "Facilities", title: "Replace the projector in Room 3, Atlas House" },
  { column: "todo", due: day(1), id: "t3", owner: "Inès Laurent", priority: "urgent" as const, tag: "Billing", title: "Chase Vistula Software for the November invoice" },
  { column: "doing", due: day(0), id: "t4", owner: "Salma Idrissi", priority: "high" as const, tag: "Sales", title: "Send the renewal quote to Bosphorus Systems" },
  { column: "doing", due: day(3), id: "t5", owner: "Lena Fischer", priority: "medium" as const, tag: "Success", title: "Quarterly review with Synergy Tech" },
  { column: "review", due: day(-1), id: "t6", owner: "Salma Idrissi", priority: "medium" as const, tag: "Contracts", title: "Signed contract from Lotus Commerce" },
  { column: "done", due: day(-3), id: "t7", owner: "Karim Haddad", priority: "low" as const, tag: "Operations", title: "Move Heritage Manufacturing to desk block C" },
];

/** A member record's history, newest first. */
export const memberActivity = [
  { action: "moved the deal to Proposal", actor: "Salma Idrissi", at: day(0, 9, 12), id: "a1" },
  { action: "left a note", actor: "Noah Berger", at: day(-1, 16, 40), id: "a2", note: "They want two more desks near the window from February. Hold 4B for them." },
  { action: "viewed the quote twice", actor: "Northwind Analytics", at: day(-2, 11, 5), id: "a3" },
  { action: "paid invoice INV-0142", actor: "Northwind Analytics", at: day(-6, 8, 30), id: "a4" },
  { action: "booked a tour of Atlas House", actor: "Veronica Ruiz", at: day(-12, 14, 0), id: "a5" },
];

/** The shared member inbox. */
export const conversations = [
  { at: day(0, 9, 48), from: "Veronica Ruiz", id: "c1", label: "Renewal", preview: "Could we move the start date to February 1 and add two desks?", subject: "Renewal terms", unread: true },
  { at: day(0, 8, 15), from: "Bosphorus Systems", id: "c2", preview: "Attached is the signed order form for the extra floor.", subject: "Order form", unread: true },
  { at: day(-1, 17, 2), from: "Karim Haddad", id: "c3", label: "Facilities", preview: "The heating in Canal Studio is fixed, the engineer left at 4.", subject: "Heating update" },
  { at: day(-2, 10, 20), from: "Lotus Commerce", id: "c4", preview: "Thanks for the tour. We'll come back to you after our board meeting.", subject: "Tour follow-up" },
  { at: day(-5, 13, 0), from: "Inès Laurent", id: "c5", label: "Billing", preview: "November close is done; three invoices are still open.", subject: "Month-end close" },
];

/** Headline numbers for the overview. */
export const kpis = [
  { format: { currency: "USD", maximumFractionDigits: 0, style: "currency" as const }, hint: "+4.1% this month", label: "MRR", tone: "positive" as const, trend: [142, 146, 145, 150, 151, 156, 158, 163], value: 163_400 },
  { format: { maximumFractionDigits: 0, style: "percent" as const }, hint: "+3 pts this week", label: "Desk occupancy", tone: "positive" as const, trend: [74, 77, 76, 80, 82, 81, 84, 86], value: 0.86 },
  { format: { maximumFractionDigits: 0 }, hint: "12 this month", label: "Active members", trend: [780, 784, 789, 795, 801, 806, 812, 821], value: 821 },
  { format: { currency: "USD", maximumFractionDigits: 0, style: "currency" as const }, hint: "$24,600 overdue", label: "Owed to you", tone: "negative" as const, trend: [61, 58, 64, 70, 66, 73, 79, 81], value: 81_120 },
];
