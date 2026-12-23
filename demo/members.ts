import type { StatusTone } from "@/components/base/status-pill";

export type Plan = "Hot desk" | "Dedicated desk" | "Private office" | "Enterprise suite";
export type Health = "Excellent" | "Good" | "Normal" | "At risk" | "Churning";
export type MemberStatus = "Active" | "Onboarding" | "Renewing" | "Paused" | "Ended";

export interface Member {
  id: string;
  name: string;
  domain: string;
  location: string;
  plan: Plan;
  seats: number;
  mrr: number;
  growth: number;
  health: Health;
  status: MemberStatus;
  owner: string;
  contact: { name: string; role: string; email: string };
  tags: string[];
}

export const healthLevel: Record<Health, number> = {
  Excellent: 4,
  Good: 3,
  Normal: 2,
  "At risk": 1,
  Churning: 0,
};

export const statusTone: Record<MemberStatus, StatusTone> = {
  Active: "green",
  Onboarding: "blue",
  Renewing: "orange",
  Paused: "gray",
  Ended: "red",
};

/** Member companies renting space at Meridian. */
export const members: Member[] = [
  { id: "m1", name: "Northwind Analytics", domain: "northwind.io", location: "Atlas House, Casablanca", plan: "Private office", seats: 24, mrr: 9_600, growth: 0.25, health: "Excellent", status: "Active", owner: "Salma Idrissi", contact: { name: "Veronica Han", role: "Founder & CEO", email: "veronica@northwind.io" }, tags: ["B2B", "Analytics"] },
  { id: "m2", name: "Bosphorus Systems", domain: "bosphorus.dev", location: "Riverside, Lisbon", plan: "Enterprise suite", seats: 118, mrr: 41_300, growth: 0.12, health: "Good", status: "Renewing", owner: "Lena Fischer", contact: { name: "Priya Lindqvist", role: "VP of Operations", email: "priya@bosphorus.dev" }, tags: ["Enterprise", "Fintech"] },
  { id: "m3", name: "Heritage Manufacturing", domain: "heritage.com", location: "Canal Studio, Amsterdam", plan: "Dedicated desk", seats: 12, mrr: 3_840, growth: 0, health: "Normal", status: "Onboarding", owner: "Noah Berger", contact: { name: "John Harry", role: "Office Manager", email: "john@heritage.com" }, tags: ["B2B"] },
  { id: "m4", name: "Quantum Innovations", domain: "quantum.ai", location: "Atlas House, Casablanca", plan: "Private office", seats: 40, mrr: 16_000, growth: 1.5, health: "Excellent", status: "Active", owner: "Salma Idrissi", contact: { name: "Oliver Okafor", role: "COO", email: "oliver@quantum.ai" }, tags: ["AI", "Seed"] },
  { id: "m5", name: "Vistula Software", domain: "vistula.pl", location: "Riverside, Lisbon", plan: "Hot desk", seats: 6, mrr: 1_080, growth: -0.17, health: "At risk", status: "Active", owner: "Karim Haddad", contact: { name: "Marta Kowalska", role: "Founder", email: "marta@vistula.pl" }, tags: ["Agency"] },
  { id: "m6", name: "Fjord Robotics", domain: "fjord.no", location: "Canal Studio, Amsterdam", plan: "Dedicated desk", seats: 18, mrr: 5_760, growth: -0.2, health: "Churning", status: "Paused", owner: "Lena Fischer", contact: { name: "Tomás Lindqvist", role: "Procurement Lead", email: "tomas@fjord.no" }, tags: ["Hardware"] },
  { id: "m7", name: "Synergy Tech", domain: "synergy.tech", location: "Atlas House, Casablanca", plan: "Enterprise suite", seats: 86, mrr: 30_100, growth: 0.4, health: "Good", status: "Active", owner: "Inès Laurent", contact: { name: "Lucas Moreau", role: "VP of Sales", email: "lucas@synergy.tech" }, tags: ["Enterprise", "B2B"] },
  { id: "m8", name: "Lotus Commerce", domain: "lotus.shop", location: "Riverside, Lisbon", plan: "Private office", seats: 15, mrr: 6_000, growth: 0.08, health: "Normal", status: "Renewing", owner: "Noah Berger", contact: { name: "Amara Brennan", role: "Head of People", email: "amara@lotus.shop" }, tags: ["E-commerce"] },
];

export const PLANS: { name: Plan; price: number; description: string }[] = [
  { name: "Hot desk", price: 180, description: "Any free desk, any day" },
  { name: "Dedicated desk", price: 320, description: "Your own desk and locker" },
  { name: "Private office", price: 400, description: "A lockable room for the team" },
  { name: "Enterprise suite", price: 350, description: "A floor, custom terms, SSO" },
];
