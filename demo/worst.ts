/**
 * Worst-case values for the break-ui pass. Every value is something a real
 * member, teammate or import could produce. Previews swap these in through
 * the "Worst case" toggle to prove components hold up.
 */
export const worstNames = [
  "Aleksandra Wiśniewska-Kowalczyk",
  "Christopher Alexander Montgomery III",
  "Jo",
  "Đặng Thị Ngọc Hân",
  "王秀英",
  "🦊 Fox",
  "Seán O'Brien-Ó Súilleabháin",
  "María José de la Cruz y Fernández",
] as const;

export const worstEmail = "bartholomew.fitzgerald@northwind-industries-holdings.example.com";

export const worstCompany = "Konstantin Oberhauser-Wettstein Industrieverwaltungsgesellschaft mbH";

export const worstTitle = "Senior Product Design Engineer, Platform Infrastructure";

export const worstLabel = "Benachrichtigungseinstellungen";

export const worstFile = "Q3 Board Deck — FINAL (revised) v12 [approved by legal].pdf";

export const worstTags = [
  "customer-feedback-from-enterprise-onboarding",
  "Enterprise",
  "B2B",
  "Renewal",
  "Needs review",
  "Q3",
  "Urgent",
  "Fintech",
];

export const worstNumbers = {
  zero: 0,
  one: 1,
  thousands: 1284,
  million: 1_000_000,
  money: 12_345_678.9,
  negative: -42.5,
  over: 1.42,
} as const;
