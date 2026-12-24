import type { AccountSetupProps } from "@/components/screens/account-setup";

/** A new member company joining Meridian. The demo code is 428193. */
export const accountSetup: Omit<AccountSetupProps, "className"> = {
  code: "428193",
  host: "Meridian Works",
  industries: ["Software", "Design", "Finance", "Robotics", "Food", "Consulting", "Media", "Other"],
  locations: [
    { id: "atlas", name: "Atlas House", note: "Old town, next to the station", open: "7:00 to 22:00" },
    { id: "riverside", name: "Riverside", note: "Two floors on the river, quiet Library", open: "7:00 to 22:00" },
    { id: "canal", name: "Canal Studio", note: "Small studio space with a bike room", open: "8:00 to 20:00" },
  ],
  plans: [
    { id: "hot", name: "Hot desk", note: "Any free desk, any day", price: 290 },
    { id: "dedicated", name: "Dedicated desk", note: "Your own desk and locker", price: 420 },
    { id: "office", name: "Private office", note: "A lockable room for the team", price: 560 },
  ],
  startFrom: "2026-12-28",
  takenCompanies: ["northwind", "bosphorus", "fjord"],
};
