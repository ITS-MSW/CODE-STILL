export interface Person {
  id: string;
  name: string;
  email: string;
  role: string;
  presence?: "online" | "away" | "busy" | "offline";
}

/** Meridian Works staff. */
export const team: Person[] = [
  { id: "u1", name: "Salma Idrissi", email: "salma@meridian.works", role: "Head of Sales", presence: "online" },
  { id: "u2", name: "Noah Berger", email: "noah@meridian.works", role: "Community Manager", presence: "away" },
  { id: "u3", name: "Inès Laurent", email: "ines@meridian.works", role: "Finance Lead", presence: "online" },
  { id: "u4", name: "Karim Haddad", email: "karim@meridian.works", role: "Operations", presence: "busy" },
  { id: "u5", name: "Lena Fischer", email: "lena@meridian.works", role: "Member Success", presence: "offline" },
  { id: "u6", name: "Yuki Tanaka", email: "yuki@meridian.works", role: "Facilities", presence: "online" },
];

export const me = team[0];
