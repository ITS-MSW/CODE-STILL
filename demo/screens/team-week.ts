import type { TeamWeekProps } from "@/components/screens/team-week";

const h = (hours: number, minutes = 0) => hours * 60 + minutes;

/** The Riverside team's week of Dec 21, 2026, seen on Thursday. */
export const teamWeek: Omit<TeamWeekProps, "className"> = {
  closes: h(19),
  days: ["Mon 21", "Tue 22", "Wed 23", "Thu 24", "Fri 25"],
  events: [
    { day: 0, end: h(9, 30), id: "e1", kind: "meeting", people: ["Noah Berger", "Inès Laurent", "Karim Haddad"], start: h(9), title: "Week ahead" },
    { day: 0, end: h(12), id: "e2", kind: "tour", people: ["Noah Berger"], start: h(11), title: "Tour: Saffron Foods" },
    { day: 0, end: h(16), id: "e3", kind: "focus", people: ["Inès Laurent"], start: h(14), title: "Invoices" },
    { day: 1, end: h(11), id: "e4", kind: "meeting", people: ["Karim Haddad", "Lena Fischer"], start: h(10), title: "Heating contractor" },
    { day: 1, end: h(15), id: "e5", kind: "tour", people: ["Inès Laurent"], start: h(14), title: "Tour: Oakline Studio" },
    { day: 2, end: h(10), id: "e6", kind: "meeting", people: ["Noah Berger", "Lena Fischer"], start: h(9), title: "Renewals review" },
    { day: 2, end: h(13, 30), id: "e7", kind: "event", people: ["Inès Laurent", "Karim Haddad", "Lena Fischer"], start: h(12, 30), title: "Members' lunch" },
    { day: 2, end: h(17), id: "e8", kind: "focus", people: ["Noah Berger"], start: h(15), title: "Contracts" },
    { day: 3, end: h(10, 30), id: "e9", kind: "tour", people: ["Noah Berger"], start: h(9, 30), title: "Tour: Vistula Software" },
    { day: 3, end: h(12), id: "e10", kind: "meeting", people: ["Inès Laurent", "Lena Fischer"], start: h(11), title: "Front desk rota" },
    { day: 3, end: h(19), id: "e11", kind: "event", people: ["Inès Laurent", "Karim Haddad", "Noah Berger", "Lena Fischer"], start: h(17), title: "Winter drinks" },
    { day: 4, end: h(11), id: "e12", kind: "meeting", people: ["Karim Haddad"], start: h(10), title: "Lisbon fire check" },
  ],
  away: [
    { day: 4, note: "Off for the holiday", person: "Lena Fischer" },
    { day: 4, note: "Off for the holiday", person: "Inès Laurent" },
    { day: 1, note: "At Canal Studio", person: "Noah Berger" },
  ],
  now: h(11, 20),
  opens: h(8),
  team: ["Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer"],
  today: 3,
  week: "Dec 21 to 25",
  you: "Inès Laurent",
};
