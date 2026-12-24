import type { TeamChatProps } from "@/components/screens/team-chat";

/** The Meridian team chat on Thursday Dec 24, 2026. Inès is signed in. */
export const teamChat: Omit<TeamChatProps, "className"> = {
  channels: [
    {
      answer: { author: "Lena Fischer", text: "On it. The contractor is here early, heating should be back in an hour." },
      id: "riverside",
      kind: "channel",
      messages: [
        { at: "17:40", author: "Noah Berger", day: "Yesterday", id: "m0", text: "Booth 2 is booked every weekday morning by Lotus from January." },
        { at: "09:02", author: "Lena Fischer", day: "Today", id: "m1", reactions: { "👀": ["Karim Haddad"] }, text: "Heating in 3.2 is off again. Lotus Commerce are working in coats." },
        {
          at: "09:05",
          author: "Karim Haddad",
          day: "Today",
          id: "m2",
          pinned: true,
          replies: [
            { at: "09:12", author: "Lena Fischer", id: "r1", text: "They can come at 14:00. I'll let Ana know." },
            { at: "09:14", author: "Noah Berger", id: "r2", text: "I can offer Lotus the Library until then." },
          ],
          text: "Called the contractor, they're sending someone today.",
        },
        { at: "09:40", author: "Noah Berger", day: "Today", id: "m3", reactions: { "🎉": ["Salma Idrissi", "Lena Fischer", "Inès Laurent"] }, text: "Saffron Foods signed for 4 private office seats from January!" },
        { at: "09:41", author: "Noah Berger", day: "Today", id: "m4", text: "Contract is in the system, first invoice goes out Jan 1." },
        { at: "10:15", author: "Inès Laurent", day: "Today", id: "m5", text: "Reminder: winter drinks tonight at 17:00 in the Atrium. Snacks are on the way." },
        { at: "10:18", author: "Salma Idrissi", day: "Today", id: "m6", text: "@Inès can you add the drinks to the members' newsletter too?" },
      ],
      name: "riverside",
      topic: "Day-to-day at Riverside",
      unreadFrom: 6,
    },
    {
      id: "atlas",
      kind: "channel",
      messages: [
        { at: "08:30", author: "Salma Idrissi", day: "Today", id: "a1", text: "Product lunch in the Atrium at 12:30, 40 seats. Synergy Tech is hosting." },
        { at: "08:34", author: "Karim Haddad", day: "Today", id: "a2", text: "Projector is acting up again, I'll bring the spare." },
      ],
      name: "atlas-house",
      topic: "Atlas House front desk",
      unreadFrom: 0,
    },
    {
      id: "ops",
      kind: "channel",
      messages: [{ at: "16:02", author: "Karim Haddad", day: "Yesterday", id: "o1", text: "Canal Studio side door reader is acting up again. Ticket OPS-482." }],
      name: "building-ops",
      unreadFrom: 0,
    },
    {
      id: "dm-salma",
      kind: "dm",
      messages: [{ at: "09:55", author: "Salma Idrissi", day: "Today", id: "d1", text: "Thanks for sorting the drinks. Can you send me the headcount by noon?" }],
      name: "Salma Idrissi",
      unreadFrom: 0,
    },
    {
      id: "dm-yuki",
      kind: "dm",
      messages: [{ at: "17:10", author: "Yuki Tanaka", day: "Yesterday", id: "d2", text: "Fjord asked about a second studio, I'll forward the email." }],
      name: "Yuki Tanaka",
    },
  ],
  me: "Inès Laurent",
  online: ["Salma Idrissi", "Lena Fischer", "Karim Haddad"],
  team: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"],
};
