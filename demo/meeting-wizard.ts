import type { MeetingWizardProps } from "@/components/blocks/meeting-wizard";

/** A renewal meeting with Vistula Software, planned on Monday 28 December 2026. */
export const meetingWizard: Omit<MeetingWizardProps, "open" | "onOpenChange" | "onCreate" | "className"> = {
  me: "u1",
  people: [
    { busy: [{ date: "2026-12-29", end: "10:30", start: "09:00" }, { date: "2026-12-30", end: "15:00", start: "13:00" }], group: "contact", id: "c1", name: "Marta Kowalska", role: "Head of Operations" },
    { busy: [{ date: "2026-12-29", end: "12:00", start: "11:00" }], group: "contact", id: "c2", name: "Tomasz Wiśniewski", role: "CFO" },
    { busy: [{ date: "2026-12-29", end: "14:00", start: "13:00" }, { date: "2026-12-30", end: "11:00", start: "09:30" }], group: "staff", id: "u1", name: "Salma Idrissi", role: "Head of Sales" },
    { busy: [{ date: "2026-12-29", end: "10:00", start: "08:30" }], group: "staff", id: "u2", name: "Noah Berger", role: "Community Manager" },
    { busy: [{ date: "2026-12-29", end: "16:30", start: "14:00" }], group: "staff", id: "u3", name: "Inès Laurent", role: "Finance Lead" },
    { busy: [{ date: "2026-12-29", end: "11:30", start: "10:00" }, { date: "2026-12-29", end: "17:00", start: "15:30" }], group: "staff", id: "u4", name: "Karim Haddad", role: "Operations" },
    { group: "staff", id: "u5", name: "Lena Fischer", role: "Member Success" },
    { busy: [{ date: "2026-12-29", end: "13:00", start: "08:00" }], group: "staff", id: "u6", name: "Yuki Tanaka", role: "Facilities" },
  ],
  record: { id: "ct-1042", kind: "contract", name: "Vistula Software" },
  rooms: [
    { busy: [{ date: "2026-12-29", end: "12:00", start: "09:00" }], id: "r1", location: "Atlas House", name: "Boardroom", screen: true, seats: 14 },
    { id: "r2", location: "Atlas House", name: "Lantern", seats: 4 },
    { busy: [{ date: "2026-12-29", end: "15:00", start: "14:00" }], id: "r3", location: "Riverside", name: "Wharf", screen: true, seats: 8 },
    { id: "r4", location: "Riverside", name: "Ferry", seats: 2 },
    { id: "r5", location: "Canal Studio", name: "Lock Keeper", screen: true, seats: 6 },
  ],
  today: "2026-12-28",
};
