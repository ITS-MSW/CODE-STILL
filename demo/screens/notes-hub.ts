import type { NoteRecord, NotesHubProps } from "@/components/screens/notes-hub";

const northwind: NoteRecord = { id: "c-northwind", kind: "client", name: "Northwind Analytics" };
const bosphorus: NoteRecord = { id: "c-bosphorus", kind: "client", name: "Bosphorus Systems" };
const fjord: NoteRecord = { id: "c-fjord", kind: "client", name: "Fjord Robotics" };
const halden: NoteRecord = { id: "c-halden", kind: "client", name: "Halden Health" };
const halcyon: NoteRecord = { id: "l-halcyon", kind: "lead", name: "Halcyon Bio" };
const tidewater: NoteRecord = { id: "l-tidewater", kind: "lead", name: "Tidewater Analytics" };
const kestrel: NoteRecord = { id: "l-kestrel", kind: "lead", name: "Kestrel Design" };
const vistula: NoteRecord = { id: "ct-1042", kind: "contract", name: "CT-1042 · Vistula Software" };

/** Notes the Meridian Works team keeps, Monday 28 December 2026. */
export const notesHub: Omit<NotesHubProps, "className"> = {
  notes: [
    {
      author: "Salma Idrissi",
      body: "Twelve people now, eighteen by March. They want one floor, quiet rooms and a kitchen they can use for Friday lunches.\n- Budget is around €5,000 a month\n- Decision by mid January\n- @Karim Haddad to check the third floor at Riverside",
      id: "n1",
      kind: "discovery",
      pinned: true,
      record: halcyon,
      title: "Discovery call with Halcyon Bio",
      updated: "2026-12-28T09:40",
    },
    {
      author: "Lena Fischer",
      body: "Moving out end of January. They loved the community, the reason is a merger with a team in Lyon.\n- Keep them on a virtual office\n- Ask for a testimonial\n- Return 11 badges and the storage key",
      id: "n2",
      kind: "meeting",
      record: bosphorus,
      title: "Exit meeting notes",
      updated: "2026-12-27T16:10",
    },
    {
      author: "Inès Laurent",
      body: "Spoke to their office manager. December invoice is approved, payment goes out on the 4th.\n- No payment plan needed\n- Update the reminder to the finance inbox",
      id: "n3",
      kind: "call",
      record: fjord,
      title: "Payment call with Fjord Robotics",
      updated: "2026-12-27T11:25",
    },
    {
      author: "Karim Haddad",
      body: "Renewal for 2027 with two more dedicated desks from February. They asked to keep the same price per desk.\n- Draft at €320 per desk, 12-month term\n- Riverside third floor has room",
      id: "n4",
      kind: "meeting",
      pinned: true,
      record: vistula,
      title: "Renewal check-in: Vistula Software",
      updated: "2026-12-23T14:30",
    },
    {
      author: "Salma Idrissi",
      body: "Tour went well, they liked the light at Canal Studio. Small team of four, trial until 8 January.\n- Send the hot desk pricing\n- Follow up after the trial",
      id: "n5",
      kind: "meeting",
      record: tidewater,
      title: "Tour with Tidewater Analytics",
      updated: "2026-12-26T10:05",
    },
    {
      author: "Noah Berger",
      body: "Board meeting on the 30th: 14 people, lunch for 16, screen and a whiteboard. Arrive at 8:30 for setup.",
      id: "n6",
      kind: "internal",
      record: halden,
      title: "Boardroom setup for Halden Health",
      updated: "2026-12-22T17:45",
    },
    {
      author: "Salma Idrissi",
      body: "How they like to work: mornings in the quiet zone, afternoons in the project room. Their CEO is in on Tuesdays and Thursdays.",
      id: "n7",
      kind: "internal",
      record: northwind,
      title: "How Northwind likes to work",
      updated: "2026-12-18T09:12",
    },
    {
      author: "Yuki Tanaka",
      body: "Heating at Atlas House cuts out after 22:00 on weekends. Facilities contractor is booked for 4 January.\n- Warn late-night members\n- Space heaters in the phone booths until then",
      id: "n8",
      kind: "internal",
      title: "Weekend heating at Atlas House",
      updated: "2026-12-21T08:30",
    },
    {
      author: "Lena Fischer",
      body: "Design studio of six, coming from a home office setup. Want a wall to pin things on and a big table.\n- Budget unknown\n- Interested in a private office for summer",
      id: "n9",
      kind: "discovery",
      record: kestrel,
      title: "First call with Kestrel Design",
      updated: "2026-12-15T15:00",
    },
  ],
  now: "2026-12-28T10:30",
  records: [northwind, bosphorus, fjord, halden, halcyon, tidewater, kestrel, vistula],
  staff: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"],
  you: "Salma Idrissi",
};
