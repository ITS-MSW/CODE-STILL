import type { AuthProps } from "@/components/screens/auth";

/** Signing in to Meridian Works as a member of staff. */
export const auth: Omit<AuthProps, "className"> = {
  account: { email: "salma@meridianworks.com", name: "Salma Idrissi", password: "atlas-house-7" },
  invite: { email: "lena.fischer@meridianworks.com", from: "Noah Berger", role: "Community team" },
  product: "Meridian Works",
  workspaces: [
    { id: "atlas", members: 214, name: "Atlas House" },
    { id: "riverside", members: 168, name: "Riverside" },
    { id: "canal", members: 92, name: "Canal Studio" },
  ],
};
