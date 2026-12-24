import type { MemberInboxProps } from "@/components/screens/member-inbox";

/** Requests waiting at the front desk on Thursday Dec 24, 2026. */
export const memberInbox: Omit<MemberInboxProps, "className"> = {
  messages: [
    {
      at: "10:52",
      body: "Hi! My badge stopped opening the 4th floor this morning. I can still get into the building, just not our office. Could you take a look before our 2pm?\n\nThanks,\nTomás",
      company: "Quantum Innovations",
      from: "Tomás Reyes",
      id: "m1",
      location: "Atlas House",
      subject: "Badge won't open the 4th floor",
      topic: "access",
    },
    {
      at: "10:15",
      body: "We were charged for 18 seats on the December invoice but we went down to 15 at the start of the month. Can you check and send a corrected one?",
      company: "Fjord Robotics",
      from: "Karin Solberg",
      id: "m2",
      location: "Canal Studio",
      subject: "December invoice has 18 seats, we have 15",
      topic: "billing",
    },
    {
      at: "09:40",
      body: "Three investors are visiting tomorrow at 10. Can you add them to the guest list? Names: Daniel Ortega, Priya Nair, Lucas Weber.",
      company: "Synergy Tech",
      from: "Mei Lin",
      id: "m3",
      location: "Atlas House",
      subject: "Three guests tomorrow at 10",
      topic: "guests",
    },
    {
      at: "Yesterday",
      body: "The heating in our office has been off since Monday. It's about 17 degrees in here. Is someone able to come by?",
      company: "Lotus Commerce",
      from: "Ana Ferreira",
      id: "m4",
      location: "Riverside",
      subject: "Heating off in office 3.2",
      topic: "space",
    },
    {
      at: "Yesterday",
      body: "We're growing and would love two more dedicated desks near our team from January. Is anything free on the 2nd floor?",
      company: "Vistula Software",
      from: "Piotr Nowak",
      id: "m5",
      location: "Riverside",
      subject: "Two more desks from January",
      topic: "space",
    },
  ],
  replies: {
    access: ["Thanks for flagging it. I've reset your badge for the 4th floor, it should work now.", "Could you swing by the front desk? We'll reissue your badge in two minutes."],
    billing: ["You're right, sorry about that. A corrected invoice for 15 seats is on its way today.", "Thanks, I'm checking with our finance team and will come back to you by tomorrow."],
    guests: ["All three are on the list for tomorrow at 10. They'll get a pass at the front desk.", "Done. Could you send me their companies too, for the passes?"],
    space: ["Thanks for telling us. Someone from building operations will come by this afternoon.", "Good news, we have room for that. I'll send you a few options to choose from."],
  },
};
