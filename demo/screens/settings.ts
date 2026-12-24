import type { SettingsProps } from "@/components/screens/settings";

/** Salma's account and the Meridian workspace. */
export const settings: Omit<SettingsProps, "className"> = {
  locations: ["Atlas House", "Riverside", "Canal Studio"],
  sessions: [
    { current: true, device: "MacBook Pro · Chrome", id: "s1", place: "Atlas House", seen: "Now" },
    { device: "iPhone · Meridian app", id: "s2", place: "Riverside", seen: "2 hours ago" },
    { device: "Front desk iPad", id: "s3", place: "Canal Studio", seen: "Yesterday" },
  ],
  values: {
    bio: "Runs the three Meridian locations. Ask me about contracts and private offices.",
    currency: "EUR",
    digest: true,
    email: "salma@meridian.works",
    location: "Atlas House",
    name: "Salma Idrissi",
    notifyBookings: false,
    notifyMentions: true,
    notifyPayments: true,
    twoFactor: true,
    weekStart: "Monday",
    workspace: "Meridian Works",
  },
};
