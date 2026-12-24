import type { SearchResultsProps } from "@/components/screens/search-results";

/** Everything Meridian staff can search, as of Dec 24, 2026. */
export const searchResults: Omit<SearchResultsProps, "className"> = {
  initialQuery: "river",
  items: [
    { body: "118 desks across two floors at Riverside. Renews in March. Main contact is Emre Kaya.", facts: [["Plan", "Private office"], ["Seats", "118"], ["Monthly", "€41,300"]], id: "m1", kind: "member", location: "Riverside", meta: "Private office · 118 desks", status: { label: "Active", tone: "green" }, title: "Bosphorus Systems" },
    { body: "15 desks in office 3.2 at Riverside. Heating issue reported this morning.", facts: [["Plan", "Private office"], ["Seats", "15"], ["Monthly", "€6,200"]], id: "m2", kind: "member", location: "Riverside", meta: "Private office · 15 desks", status: { label: "Active", tone: "green" }, title: "Lotus Commerce" },
    { body: "Joins Jan 1 with 4 private office seats at Riverside, next to the Library.", facts: [["Plan", "Private office"], ["Seats", "4"], ["Starts", "Jan 1"]], id: "m3", kind: "member", location: "Riverside", meta: "Starts Jan 1 · 4 seats", status: { label: "Signed", tone: "violet" }, title: "Saffron Foods" },
    { body: "24 desks at Atlas House, on a 2-year term.", facts: [["Plan", "Dedicated desks"], ["Seats", "24"]], id: "m4", kind: "member", location: "Atlas House", meta: "Dedicated desks · 24", status: { label: "Active", tone: "green" }, title: "Northwind Analytics" },
    { body: "Quarterly review with the Riverside team. Projector and coffee for 8.", facts: [["Room", "Library"], ["When", "Dec 28, 10:00"], ["People", "8"]], id: "b1", kind: "booking", location: "Riverside", meta: "Library · Dec 28, 10:00", title: "Bosphorus quarterly review" },
    { body: "Winter drinks for all members, snacks from Saffron Foods.", facts: [["Room", "Atrium"], ["When", "Today, 17:00"], ["People", "60"]], id: "b2", kind: "booking", location: "Atlas House", meta: "Atrium · Today, 17:00", title: "Winter drinks" },
    { body: "Riverside phone booth 2, booked every weekday morning by Lotus Commerce.", facts: [["Room", "Booth 2"], ["Repeats", "Weekdays"]], id: "b3", kind: "booking", location: "Riverside", meta: "Booth 2 · weekdays 9:00", title: "Lotus morning calls" },
    { body: "December invoice for Bosphorus Systems at Riverside, sent Dec 1.", facts: [["Amount", "€41,300"], ["Due", "Dec 31"]], id: "v1", kind: "invoice", location: "Riverside", meta: "INV-2412 · €41,300", status: { label: "Open", tone: "amber" }, title: "INV-2412 · Bosphorus Systems" },
    { body: "November invoice for Fjord Robotics at Canal Studio. Second reminder sent.", facts: [["Amount", "€6,240"], ["Due", "Nov 30"]], id: "v2", kind: "invoice", location: "Canal Studio", meta: "INV-2378 · €6,240", status: { label: "Overdue", tone: "red" }, title: "INV-2378 · Fjord Robotics" },
    { body: "Everything members need to know about working at Riverside: badges, rooms and quiet areas.", facts: [["Edited", "4 min ago"], ["By", "Inès Laurent"]], id: "d1", kind: "doc", location: "Riverside", meta: "Edited 4 min ago", title: "Riverside house rules" },
    { body: "What the front desk does when a member's card is declined, step by step.", facts: [["Edited", "Dec 12"], ["By", "Noah Berger"]], id: "d2", kind: "doc", location: "Atlas House", meta: "Edited Dec 12", title: "Failed payment playbook" },
  ],
};
