import type { ContractBuilderProps } from "@/components/screens/contract-builder";

/** Saffron Foods moving into Riverside from January 2027. */
export const contractBuilder: Omit<ContractBuilderProps, "className"> = {
  addons: [
    { id: "lockers", name: "Lockers", price: 15, unit: "locker" },
    { id: "parking", name: "Parking", price: 120, unit: "space" },
    { id: "rooms", name: "Meeting room hours", price: 25, unit: "hour" },
  ],
  approver: "Salma Idrissi",
  currency: "€",
  customer: "Saffron Foods",
  location: "Riverside",
  months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  plans: [
    { id: "hot", name: "Hot desk", note: "Any free desk, any day", perSeat: 180 },
    { id: "dedicated", name: "Dedicated desk", note: "Their own desk and locker", perSeat: 320 },
    { id: "office", name: "Private office", note: "A lockable room for the team", perSeat: 400 },
  ],
  seats: 4,
  signers: [
    { name: "Noah Berger", role: "Meridian, Riverside" },
    { name: "Amara Okafor", role: "Saffron Foods, founder" },
  ],
  start: "January 1, 2027",
  terms: [
    { discount: 0, months: 12 },
    { discount: 0.08, months: 24 },
    { discount: 0.15, months: 36 },
  ],
};
