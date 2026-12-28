import type { TaskBoardProps, TaskRecord } from "@/components/screens/task-board";

const northwind: TaskRecord = { id: "c-northwind", kind: "client", name: "Northwind Analytics" };
const bosphorus: TaskRecord = { id: "c-bosphorus", kind: "client", name: "Bosphorus Systems" };
const fjord: TaskRecord = { id: "c-fjord", kind: "client", name: "Fjord Robotics" };
const halcyon: TaskRecord = { id: "l-halcyon", kind: "lead", name: "Halcyon Bio" };
const tidewater: TaskRecord = { id: "l-tidewater", kind: "lead", name: "Tidewater Analytics" };
const vistulaRenewal: TaskRecord = { id: "ct-1042", kind: "contract", name: "CT-1042 · Vistula Software" };
const atlasLegal: TaskRecord = { id: "ct-1051", kind: "contract", name: "CT-1051 · Atlas Legal" };
const boardroom: TaskRecord = { id: "bk-3307", kind: "booking", name: "Boardroom · Halden Health" };

/** Meridian Works staff tasks, Monday 28 December 2026. */
export const taskBoard: Omit<TaskBoardProps, "className"> = {
  records: [northwind, bosphorus, fjord, halcyon, tidewater, vistulaRenewal, atlasLegal, boardroom],
  staff: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"],
  tasks: [
    {
      comments: [{ at: "2026-12-23T16:20", author: "Inès Laurent", id: "cm1", text: "Second reminder bounced, try the finance inbox." }],
      due: "2026-12-24",
      id: "t1",
      owner: "Inès Laurent",
      priority: "urgent",
      record: fjord,
      subtasks: [
        { done: true, id: "s1", title: "Resend invoice INV-2291" },
        { done: false, id: "s2", title: "Call their office manager" },
        { done: false, id: "s3", title: "Offer a payment plan" },
      ],
      title: "Chase overdue December invoice",
    },
    { due: "2026-12-26", id: "t2", owner: "Salma Idrissi", priority: "high", record: halcyon, title: "Send revised quote for 12 desks" },
    {
      due: "2026-12-28",
      id: "t3",
      notes: "Door closer on the Canal Studio side entrance slams. Supplier said a part is in stock.",
      owner: "Yuki Tanaka",
      priority: "high",
      subtasks: [
        { done: true, id: "s4", title: "Order replacement closer" },
        { done: false, id: "s5", title: "Book the fitter" },
      ],
      title: "Fix the side entrance door at Canal Studio",
    },
    { due: "2026-12-28", id: "t4", owner: "Salma Idrissi", priority: "normal", record: tidewater, title: "Follow up after Friday's tour" },
    { due: "2026-12-28", id: "t5", owner: "Noah Berger", priority: "normal", record: boardroom, title: "Confirm catering numbers for the board meeting" },
    {
      comments: [
        { at: "2026-12-22T10:02", author: "Salma Idrissi", id: "cm2", text: "They asked for two more seats from February." },
        { at: "2026-12-22T11:40", author: "Karim Haddad", id: "cm3", text: "Riverside has room on the third floor." },
      ],
      due: "2026-12-30",
      id: "t6",
      owner: "Karim Haddad",
      priority: "high",
      record: vistulaRenewal,
      title: "Draft renewal with two extra seats",
    },
    { due: "2026-12-31", id: "t7", owner: "Lena Fischer", priority: "normal", record: bosphorus, title: "Exit interview before they move out" },
    { due: "2027-01-02", id: "t8", owner: "Salma Idrissi", priority: "low", record: northwind, title: "Quarterly check-in: ask about the new team" },
    { due: "2026-12-29", id: "t9", owner: "Yuki Tanaka", priority: "normal", title: "Replace badge reader batteries at Atlas House" },
    { due: "2027-01-08", id: "t10", owner: "Inès Laurent", priority: "normal", record: atlasLegal, title: "Index the rent for 2027" },
    { due: "2027-01-15", id: "t11", owner: "Noah Berger", priority: "low", title: "Plan the January member breakfast" },
    { due: null, id: "t12", owner: "Lena Fischer", priority: "low", title: "Refresh the welcome pack" },
    { done: true, due: "2026-12-23", id: "t13", owner: "Salma Idrissi", priority: "normal", record: northwind, title: "Send the year-end thank-you note" },
    { done: true, due: "2026-12-24", id: "t14", owner: "Karim Haddad", priority: "high", title: "Heating check before the holidays" },
  ],
  today: "2026-12-28",
  you: "Salma Idrissi",
};
