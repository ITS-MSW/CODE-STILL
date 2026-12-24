import type { ReceivablesProps } from "@/components/screens/receivables";

/** Open invoices across the three locations on Dec 24, 2026. */
export const receivables: Omit<ReceivablesProps, "className"> = {
  currency: "€",
  invoices: [
    { amount: 9600, contact: "ap@northwind.io", customer: "Northwind Analytics", id: "i1", late: -12, location: "Atlas House", number: "MW-2431" },
    { amount: 41300, contact: "finance@bosphorus.com.tr", customer: "Bosphorus Systems", id: "i2", late: -4, location: "Riverside", number: "MW-2428" },
    { amount: 3840, contact: "ahmet@heritage-mfg.com", customer: "Heritage Manufacturing", id: "i3", late: 6, location: "Canal Studio", number: "MW-2419", reminded: "Dec 20" },
    { amount: 16000, contact: "billing@quantum.dev", customer: "Quantum Innovations", id: "i4", late: 14, location: "Atlas House", number: "MW-2411" },
    { amount: 1080, contact: "kasia@vistula.pl", customer: "Vistula Software", id: "i5", late: 23, location: "Riverside", number: "MW-2402", reminded: "Dec 12" },
    { amount: 5760, contact: "karin@fjordrobotics.no", customer: "Fjord Robotics", id: "i6", late: 38, location: "Canal Studio", number: "MW-2377", reminded: "Dec 3" },
    { amount: 2480, contact: "accounts@saffronfoods.com", customer: "Saffron Foods", id: "i7", late: 44, location: "Riverside", number: "MW-2368" },
    { amount: 6000, contact: "ops@lotuscommerce.com", customer: "Lotus Commerce", id: "i8", late: 52, location: "Riverside", note: "Says the heating outage should be credited first", number: "MW-2351", reminded: "Nov 30", status: "disputed" },
    { amount: 12900, contact: "pay@synergytech.co", customer: "Synergy Tech", id: "i9", late: 71, location: "Atlas House", number: "MW-2306", reminded: "Dec 1" },
    { amount: 2150, contact: "leila@oaklinestudio.com", customer: "Oakline Studio", id: "i10", late: 96, location: "Canal Studio", number: "MW-2244", reminded: "Nov 18" },
    { amount: 4420, contact: "karin@fjordrobotics.no", customer: "Fjord Robotics", id: "i11", late: 118, location: "Canal Studio", number: "MW-2201", reminded: "Nov 18" },
  ],
  today: "2026-12-24",
};
