import type { TeamChatProps } from "@/components/screens/team-chat";

/** The Meridian team chat on Thursday Dec 24, 2026. */
export const teamChat: Omit<TeamChatProps, "className"> = {
  channels: [
    {
      id: "riverside",
      messages: [
        { at: "09:02", author: "Lena Fischer", id: "m1", reactions: { "👀": ["Karim Haddad"] }, text: "Heating in 3.2 is off again. Lotus Commerce are working in coats." },
        {
          at: "09:05",
          author: "Karim Haddad",
          id: "m2",
          replies: [
            { at: "09:12", author: "Lena Fischer", id: "r1", text: "They can come at 14:00. I'll let Ana know." },
            { at: "09:14", author: "Noah Berger", id: "r2", text: "I can offer Lotus the Library until then." },
          ],
          text: "Called the contractor, they're sending someone today.",
        },
        { at: "09:40", author: "Noah Berger", id: "m3", reactions: { "🎉": ["Salma Idrissi", "Lena Fischer"] }, text: "Saffron Foods signed for 4 private office seats from January!" },
        { at: "09:41", author: "Noah Berger", id: "m4", text: "Contract is in the system, first invoice goes out Jan 1." },
        { at: "10:15", author: "Inès Laurent", id: "m5", text: "Reminder: winter drinks tonight at 17:00 in the Atrium. Snacks are on the way." },
      ],
      name: "riverside",
    },
    {
      id: "atlas",
      messages: [{ at: "08:30", author: "Salma Idrissi", id: "a1", text: "Product lunch in the Atrium at 12:30, 40 seats. Synergy Tech is hosting." }],
      name: "atlas-house",
      unread: 2,
    },
    {
      id: "ops",
      messages: [{ at: "Yesterday", author: "Karim Haddad", id: "o1", text: "Canal Studio side door reader is acting up again. Ticket OPS-482." }],
      name: "building-ops",
      unread: 1,
    },
  ],
  me: "Inès Laurent",
  team: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"],
};
