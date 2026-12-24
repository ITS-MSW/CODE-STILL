import type { AccountSetupProps } from "@/components/screens/account-setup";

/** A new member company joining Meridian. The demo code is 428193. */
export const accountSetup: Omit<AccountSetupProps, "className"> = {
  code: "428193",
  host: "Meridian Works",
  locations: [
    { id: "atlas", name: "Atlas House", note: "Old town, next to the station" },
    { id: "riverside", name: "Riverside", note: "Two floors on the river, quiet Library" },
    { id: "canal", name: "Canal Studio", note: "Small studio space with a bike room" },
  ],
};
