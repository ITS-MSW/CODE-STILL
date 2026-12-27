import type { MemberDirectoryProps } from "@/components/screens/member-directory";

/** Every member company at Meridian Works, late December 2026. */
export const memberDirectory: Omit<MemberDirectoryProps, "className"> = {
  currency: "EUR",
  members: [
    { id: "m1", location: "Atlas House", mrr: 2560, name: "Northwind Analytics", owner: "Salma Idrissi", plan: "Dedicated desk", renews: "2027-03-31", seats: [8, 8], since: "2023-04", status: "Active", tags: ["Analytics", "Key account"] },
    { id: "m2", location: "Riverside", mrr: 4200, name: "Bosphorus Systems", owner: "Noah Berger", plan: "Private office", renews: "2027-01-15", seats: [11, 12], since: "2022-09", status: "Ending", tags: ["Software"] },
    { id: "m3", location: "Canal Studio", mrr: 450, name: "Heritage Manufacturing", owner: "Inès Laurent", plan: "Virtual office", renews: "2027-06-30", seats: [1, 2], since: "2024-02", status: "Paused", tags: ["Industry"] },
    { id: "m4", location: "Atlas House", mrr: 3120, name: "Quantum Innovations", owner: "Salma Idrissi", plan: "Dedicated desk", renews: "2027-02-08", seats: [9, 10], since: "2023-11", status: "Active", tags: ["Research", "Key account"] },
    { id: "m5", location: "Riverside", mrr: 2240, name: "Vistula Software", owner: "Karim Haddad", plan: "Dedicated desk", renews: "2027-01-20", seats: [7, 8], since: "2024-06", status: "Active", tags: ["Software", "Growing"] },
    { id: "m6", location: "Canal Studio", mrr: 980, name: "Fjord Robotics", owner: "Lena Fischer", plan: "Hot desk", renews: "2027-01-05", seats: [4, 6], since: "2025-03", status: "Ending", tags: ["Hardware", "Late payer"] },
    { id: "m7", location: "Atlas House", mrr: 1840, name: "Synergy Tech", owner: "Noah Berger", plan: "Dedicated desk", renews: "2027-04-30", seats: [6, 6], since: "2024-01", status: "Active", tags: ["Software"] },
    { id: "m8", location: "Riverside", mrr: 1180, name: "Lotus Commerce", owner: "Yuki Tanaka", plan: "Hot desk", renews: "2027-05-15", seats: [5, 6], since: "2025-07", status: "Trial", tags: ["Retail", "Growing"] },
    { id: "m9", location: "Canal Studio", mrr: 1560, name: "Oakline Studio", owner: "Inès Laurent", plan: "Dedicated desk", renews: "2027-09-30", seats: [5, 5], since: "2022-05", status: "Active", tags: ["Design"] },
    { id: "m10", location: "Atlas House", mrr: 640, name: "Saffron Foods", owner: "Yuki Tanaka", plan: "Hot desk", renews: "2027-02-28", seats: [2, 4], since: "2025-10", status: "Active", tags: ["Food"] },
    { id: "m11", location: "Riverside", mrr: 5600, name: "Atlas Legal", owner: "Salma Idrissi", plan: "Private office", renews: "2027-08-31", seats: [14, 16], since: "2021-11", status: "Active", tags: ["Legal", "Key account"] },
    { id: "m12", location: "Canal Studio", mrr: 1280, name: "Kestrel Design", owner: "Karim Haddad", plan: "Dedicated desk", renews: "2027-01-31", seats: [4, 4], since: "2024-09", status: "Active", tags: ["Design", "Growing"] },
    { id: "m13", location: "Atlas House", mrr: 3800, name: "Halden Health", owner: "Lena Fischer", plan: "Private office", renews: "2027-07-01", seats: [9, 10], since: "2023-02", status: "Active", tags: ["Health"] },
    { id: "m14", location: "Riverside", mrr: 300, name: "Marlow & Finch", owner: "Noah Berger", plan: "Virtual office", renews: "2027-03-01", seats: [1, 1], since: "2025-12", status: "Trial", tags: ["Legal"] },
    { id: "m15", location: "Canal Studio", mrr: 960, name: "Pine Ledger", owner: "Yuki Tanaka", plan: "Hot desk", renews: "2027-01-10", seats: [3, 6], since: "2024-12", status: "Ending", tags: ["Finance", "Late payer"] },
    { id: "m16", location: "Atlas House", mrr: 2080, name: "Copperline Media", owner: "Inès Laurent", plan: "Dedicated desk", renews: "2027-05-31", seats: [6, 7], since: "2023-08", status: "Active", tags: ["Media"] },
    { id: "m17", location: "Riverside", mrr: 2900, name: "Riviera Labs", owner: "Karim Haddad", plan: "Private office", renews: "2027-10-15", seats: [7, 8], since: "2024-04", status: "Active", tags: ["Research"] },
    { id: "m18", location: "Canal Studio", mrr: 0, name: "Tidewater Analytics", owner: "Lena Fischer", plan: "Hot desk", renews: "2027-01-08", seats: [2, 3], since: "2026-12", status: "Trial", tags: ["Analytics"] },
  ],
  staff: ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"],
  today: "2026-12-27",
  you: "Salma Idrissi",
};
