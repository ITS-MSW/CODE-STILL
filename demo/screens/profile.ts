import type { ProfileArt, ProfilePost, ProfileSuggestion, ProfileUser } from "@/components/screens/profile";

/** Lina Haddad, community lead at Meridian Works, on the members' community feed. */
export const user: ProfileUser = {
  bio: "Community lead at Meridian Works. I run the Friday breakfasts, the founders' circle and too many group chats. Ask me which room has the good light.",
  followers: 2418,
  following: 312,
  followsYou: true,
  handle: "lina.meridian",
  joined: "Joined March 2021",
  location: "Atlas House, Lisbon",
  name: "Lina Haddad",
  posts: 864,
  verified: true,
  website: "meridianworks.co/community",
};

export const posts: ProfilePost[] = [
  {
    id: "p1",
    likes: 318,
    media: [{ caption: "Canal Yard · opening night poster", glyph: "C", hue: "violet" }],
    pinned: true,
    replies: 48,
    reposts: 62,
    text: "Canal Yard opens on March 2. Founding members get the first month free and a say in what the lounge becomes. Tours start next week.",
    time: "Oct 22",
    views: "6.1K",
  },
  { id: "p2", likes: 142, replies: 26, reposts: 14, text: "Friday breakfast count: 61 people, 9 dozen pastries, 0 left. We're ordering more next week.", time: "3h", views: "2.8K" },
  {
    id: "p3",
    likes: 96,
    link: { domain: "meridianworks.co", hue: "orange", title: "How we pick the art for every floor" },
    replies: 12,
    reposts: 18,
    text: "Wrote up how we choose the art on each floor: local artists, rotated every season, and every piece is for sale with nothing taken by us.",
    time: "Oct 20",
    views: "1.9K",
  },
  {
    id: "p4",
    liked: true,
    likes: 204,
    media: [
      { caption: "Roof terrace, morning", glyph: "", hue: "rose" },
      { caption: "Same terrace, after the members' party", glyph: "", hue: "indigo" },
    ],
    replies: 31,
    reposts: 9,
    text: "The roof terrace at 8am, and the same terrace at 8pm after the members' party. Both are good.",
    time: "Oct 18",
    views: "3.4K",
  },
  { id: "p5", likes: 77, replies: 9, reposts: 21, text: "Reminder that @tomas.builds is running a free pitch practice on Thursday in room B. Bring a deck, leave with notes.", time: "Oct 16", views: "1.2K" },
];

export const replies: ProfilePost[] = [
  {
    id: "r1",
    likes: 29,
    replies: 4,
    replyTo: { handle: "mira.castell", hue: "teal", name: "Mira Castell", text: "Can members bring a guest to the founders' circle?" },
    reposts: 3,
    text: "Yes, one guest each time. Add them on the booking so the front desk has a pass ready.",
    time: "1h",
    views: "640",
  },
  {
    id: "r2",
    likes: 51,
    replies: 12,
    replyTo: { handle: "otto.brennan", hue: "sky", name: "Otto Brennan", text: "Is there a quiet floor at Canal Yard, or is it all open plan?" },
    reposts: 8,
    text: "The whole third floor is quiet: phone booths, no calls at desks, and a library corner by the windows.",
    time: "Oct 21",
    views: "1.1K",
  },
  {
    id: "r3",
    likes: 38,
    replies: 6,
    replyTo: { handle: "priya.nair", hue: "fuchsia", name: "Priya Nair", text: "Do events get posted anywhere besides here?" },
    reposts: 2,
    text: "They're all in the members' calendar, and the Monday email lists the week. We'll add a printed board in each lobby too.",
    time: "Oct 19",
    views: "820",
  },
];

export const media: ProfileArt[] = [
  { caption: "Canal Yard · opening poster", glyph: "C", hue: "violet" },
  { caption: "Founders' circle · October", glyph: "F", hue: "amber" },
  { caption: "Friday breakfast · week 40", glyph: "B", hue: "teal" },
  { caption: "Pitch practice · room B", glyph: "P", hue: "rose" },
  { caption: "Members' party · roof", glyph: "&", hue: "sky" },
  { caption: "Quiet floor · map", glyph: "Q", hue: "orange" },
  { caption: "Art rotation · autumn", glyph: "A", hue: "emerald" },
  { caption: "Book swap · lobby", glyph: "S", hue: "fuchsia" },
  { caption: "Riverside · first birthday", glyph: "1", hue: "indigo" },
];

export const suggestions: ProfileSuggestion[] = [
  { handle: "mira.castell", hue: "teal", name: "Mira Castell", note: "Follows you" },
  { handle: "tomas.builds", hue: "sky", name: "Tomás Reyes", note: "Founder at Halyard" },
  { handle: "meridianworks", hue: "indigo", name: "Meridian Works", note: "Lina’s team" },
];

export const mutuals = ["Mira Castell", "Tomás Reyes"];

/** The last 60 days: in the space on weekdays, a few days off, today last. */
export const streak = {
  days: Array.from({ length: 60 }, (_, i): "on" | "off" | "today" => (i === 59 ? "today" : i % 7 === 5 || i % 7 === 6 || i === 23 ? "off" : "on")),
  note: "The last 60 days. Weekends off, and one day at the Riverside open house.",
  title: "Days in the space",
  total: "41 of 60",
};
