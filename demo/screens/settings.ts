import type { SettingsProps } from "@/components/screens/settings";

/** Salma's account and the Meridian workspace. */
export const settings: Omit<SettingsProps, "className"> = {
  billing: { card: "Visa ending 4242", plan: "Team", price: "€29", renews: "Jan 14", seats: 12 },
  invites: [{ email: "amira.benali@meridian.works", role: "Member", sent: "2 days ago" }],
  invoices: [
    { amount: "€348.00", date: "Dec 14", id: "INV-2412", status: "Paid" },
    { amount: "€348.00", date: "Nov 14", id: "INV-2411", status: "Paid" },
    { amount: "€290.00", date: "Oct 14", id: "INV-2410", status: "Paid" },
    { amount: "€290.00", date: "Sep 14", id: "INV-2409", status: "Refunded" },
  ],
  members: [
    { email: "salma@meridian.works", name: "Salma Idrissi", role: "Owner", seen: "Now" },
    { email: "noah@meridian.works", name: "Noah Berger", role: "Admin", seen: "5 min ago" },
    { email: "ines@meridian.works", name: "Inès Laurent", role: "Member", seen: "1h ago" },
    { email: "karim@meridian.works", name: "Karim Haddad", role: "Member", seen: "Yesterday" },
    { email: "lena@meridian.works", name: "Lena Fischer", role: "Member", seen: "3 days ago" },
    { email: "yuki@meridian.works", name: "Yuki Tanaka", role: "Guest", seen: "2 weeks ago" },
  ],
  passkeys: [
    { added: "Oct 3", id: "pk1", name: "MacBook Pro Touch ID" },
    { added: "Nov 21", id: "pk2", name: "iPhone" },
  ],
  sessions: [
    { current: true, device: "MacBook Pro · Chrome", id: "s1", place: "Atlas House", seen: "Now" },
    { device: "iPhone · Meridian app", id: "s2", place: "Riverside", seen: "2 hours ago" },
    { device: "Front desk iPad", id: "s3", place: "Canal Studio", seen: "Yesterday" },
  ],
  takenSlugs: ["meridian", "atlas", "riverside"],
  timeZones: ["Europe/Paris", "Europe/London", "Europe/Berlin", "Europe/Istanbul", "Africa/Casablanca", "America/New_York", "Asia/Tokyo"],
  values: {
    bio: "Runs the three Meridian locations. Ask me about contracts and private offices.",
    dateFormat: "24 Dec 2026",
    email: "salma@meridian.works",
    location: "Atlas House",
    locations: ["Atlas House", "Riverside", "Canal Studio"],
    name: "Salma Idrissi",
    notify: {
      bookings: ["push"],
      contracts: ["email"],
      digest: ["email"],
      mentions: ["email", "push"],
      payments: ["email", "push"],
    },
    quietFrom: "20:00",
    quietHours: true,
    quietTo: "08:00",
    slug: "meridian-works",
    timeZone: "Europe/Paris",
    twoFactor: true,
    weekStart: "Monday",
    workspace: "Meridian Works",
  },
};
