import { worstCompany, worstNames, worstNumbers, worstTags } from "@/demo/worst";

export type CompanyStatus = "Active" | "Onboarding" | "Renewing" | "Paused" | "Ending";
export type CompanyHealth = "Thriving" | "Steady" | "Watch" | "At risk";

/** A member company as the back office lists it. */
export interface MemberCompany {
  id: string;
  name: string;
  location: "Atlas House" | "Riverside" | "Canal Studio";
  plan: "Hot desk" | "Dedicated desk" | "Private office" | "Enterprise suite" | "Virtual office";
  owner: string;
  health: CompanyHealth;
  /** Seats in use. */
  seats: number;
  /** Seats paid for. */
  paid: number;
  /** Monthly revenue in EUR. */
  mrr: number;
  /** YYYY-MM-DD. */
  renews: string;
  tags: string[];
  status: CompanyStatus;
}

export const dataViewToday = "2026-12-28";
export const dataViewStaff = ["Salma Idrissi", "Noah Berger", "Inès Laurent", "Karim Haddad", "Lena Fischer", "Yuki Tanaka"];
export const companyStatuses: CompanyStatus[] = ["Onboarding", "Active", "Renewing", "Paused", "Ending"];
export const companyHealth: CompanyHealth[] = ["Thriving", "Steady", "Watch", "At risk"];

/** Member companies at Meridian Works, late December 2026. */
export const memberCompanies: MemberCompany[] = [
  { health: "Thriving", id: "c01", location: "Atlas House", mrr: 9600, name: "Northwind Analytics", owner: "Salma Idrissi", paid: 24, plan: "Private office", renews: "2027-03-31", seats: 24, status: "Active", tags: ["Analytics", "Key account"] },
  { health: "Steady", id: "c02", location: "Riverside", mrr: 41300, name: "Bosphorus Systems", owner: "Lena Fischer", paid: 120, plan: "Enterprise suite", renews: "2027-01-15", seats: 118, status: "Renewing", tags: ["Enterprise", "Fintech"] },
  { health: "Watch", id: "c03", location: "Canal Studio", mrr: 3840, name: "Heritage Manufacturing", owner: "Noah Berger", paid: 12, plan: "Dedicated desk", renews: "2027-06-30", seats: 9, status: "Onboarding", tags: ["Industry"] },
  { health: "Thriving", id: "c04", location: "Atlas House", mrr: 16000, name: "Quantum Innovations", owner: "Salma Idrissi", paid: 40, plan: "Private office", renews: "2027-02-08", seats: 40, status: "Active", tags: ["Research", "Key account"] },
  { health: "At risk", id: "c05", location: "Riverside", mrr: 1080, name: "Vistula Software", owner: "Karim Haddad", paid: 6, plan: "Hot desk", renews: "2027-01-20", seats: 3, status: "Active", tags: ["Software", "Late payer"] },
  { health: "At risk", id: "c06", location: "Canal Studio", mrr: 5760, name: "Fjord Robotics", owner: "Lena Fischer", paid: 18, plan: "Dedicated desk", renews: "2027-01-05", seats: 11, status: "Paused", tags: ["Hardware"] },
  { health: "Steady", id: "c07", location: "Atlas House", mrr: 30100, name: "Synergy Tech", owner: "Inès Laurent", paid: 86, plan: "Enterprise suite", renews: "2027-04-30", seats: 81, status: "Active", tags: ["Enterprise", "Software"] },
  { health: "Steady", id: "c08", location: "Riverside", mrr: 6000, name: "Lotus Commerce", owner: "Noah Berger", paid: 15, plan: "Private office", renews: "2027-01-31", seats: 14, status: "Renewing", tags: ["Retail", "Growing"] },
  { health: "Thriving", id: "c09", location: "Canal Studio", mrr: 1560, name: "Oakline Studio", owner: "Inès Laurent", paid: 5, plan: "Dedicated desk", renews: "2027-09-30", seats: 5, status: "Active", tags: ["Design"] },
  { health: "Watch", id: "c10", location: "Atlas House", mrr: 640, name: "Saffron Foods", owner: "Yuki Tanaka", paid: 4, plan: "Hot desk", renews: "2027-02-28", seats: 2, status: "Active", tags: ["Food"] },
  { health: "Thriving", id: "c11", location: "Riverside", mrr: 5600, name: "Atlas Legal", owner: "Salma Idrissi", paid: 16, plan: "Private office", renews: "2027-08-31", seats: 14, status: "Active", tags: ["Legal", "Key account"] },
  { health: "Steady", id: "c12", location: "Canal Studio", mrr: 1280, name: "Kestrel Design", owner: "Karim Haddad", paid: 4, plan: "Dedicated desk", renews: "2027-01-31", seats: 4, status: "Renewing", tags: ["Design", "Growing"] },
  { health: "Steady", id: "c13", location: "Atlas House", mrr: 3800, name: "Halden Health", owner: "Lena Fischer", paid: 10, plan: "Private office", renews: "2027-07-01", seats: 9, status: "Active", tags: ["Health"] },
  { health: "Watch", id: "c14", location: "Riverside", mrr: 300, name: "Marlow & Finch", owner: "Noah Berger", paid: 1, plan: "Virtual office", renews: "2027-03-01", seats: 1, status: "Onboarding", tags: ["Legal"] },
  { health: "At risk", id: "c15", location: "Canal Studio", mrr: 960, name: "Pine Ledger", owner: "Yuki Tanaka", paid: 6, plan: "Hot desk", renews: "2027-01-10", seats: 3, status: "Ending", tags: ["Finance", "Late payer"] },
  { health: "Steady", id: "c16", location: "Atlas House", mrr: 2080, name: "Copperline Media", owner: "Inès Laurent", paid: 7, plan: "Dedicated desk", renews: "2027-05-31", seats: 6, status: "Active", tags: ["Media"] },
  { health: "Thriving", id: "c17", location: "Riverside", mrr: 2900, name: "Riviera Labs", owner: "Karim Haddad", paid: 8, plan: "Private office", renews: "2027-10-15", seats: 8, status: "Active", tags: ["Research", "Growing"] },
  { health: "Watch", id: "c18", location: "Canal Studio", mrr: 0, name: "Tidewater Analytics", owner: "Lena Fischer", paid: 3, plan: "Hot desk", renews: "2027-01-08", seats: 2, status: "Onboarding", tags: ["Analytics"] },
  { health: "At risk", id: "c19", location: "Atlas House", mrr: 2240, name: "Corvid Security", owner: "Yuki Tanaka", paid: 8, plan: "Dedicated desk", renews: "2027-01-02", seats: 5, status: "Ending", tags: ["Software"] },
  { health: "Steady", id: "c20", location: "Riverside", mrr: 12400, name: "Meltwater Bio", owner: "Salma Idrissi", paid: 31, plan: "Private office", renews: "2027-11-30", seats: 28, status: "Active", tags: ["Health", "Research"] },
  { health: "Thriving", id: "c21", location: "Canal Studio", mrr: 18900, name: "Grafton & Wilde", owner: "Inès Laurent", paid: 54, plan: "Enterprise suite", renews: "2027-12-31", seats: 54, status: "Active", tags: ["Enterprise", "Media"] },
  { health: "Watch", id: "c22", location: "Atlas House", mrr: 450, name: "Juniper Coffee Co.", owner: "Noah Berger", paid: 2, plan: "Virtual office", renews: "2027-02-14", seats: 1, status: "Paused", tags: ["Food"] },
];

/**
 * The break-ui pass: a German company name, a name with no spaces to wrap,
 * a one-letter name, a huge enterprise, a zero row, a long tag list and
 * a renewal already in the past.
 */
export const worstMemberCompanies: MemberCompany[] = [
  { ...memberCompanies[0], id: "w1", name: worstCompany, owner: worstNames[0], tags: worstTags },
  { ...memberCompanies[1], id: "w2", mrr: worstNumbers.money, name: "Bosphorus Systems International Holdings", paid: worstNumbers.thousands, seats: worstNumbers.thousands, status: "Renewing" },
  { ...memberCompanies[2], id: "w3", mrr: worstNumbers.zero, name: "Jo", owner: worstNames[2], paid: worstNumbers.one, seats: worstNumbers.zero, tags: [] },
  { ...memberCompanies[3], id: "w4", name: worstNames[3], owner: worstNames[1], renews: "2026-11-30", status: "Ending" },
  { ...memberCompanies[4], id: "w5", name: worstNames[4], owner: worstNames[4], tags: ["Software"] },
  { ...memberCompanies[5], id: "w6", name: worstNames[5], owner: worstNames[6] },
  ...memberCompanies.slice(6, 10),
];
