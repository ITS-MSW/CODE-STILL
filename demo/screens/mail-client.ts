import type { MailClientProps, MailPerson } from "@/components/screens/mail-client";

const us: MailPerson = { email: "hello@meridianworks.co", name: "Meridian Works" };
const karin: MailPerson = { email: "karin.solberg@fjordrobotics.no", name: "Karin Solberg" };
const marta: MailPerson = { email: "marta.lindqvist@fjordrobotics.no", name: "Marta Lindqvist" };
const elena: MailPerson = { email: "elena@harbourfield.co.uk", name: "Elena Marsh" };
const brightline: MailPerson = { email: "rota@brightline-facilities.com", name: "Brightline Facilities" };
const halden: MailPerson = { email: "accounts@haldenhealth.com", name: "Priya Raman" };
const northwind: MailPerson = { email: "ops@northwind-analytics.com", name: "Tom Ellery" };
const canal: MailPerson = { email: "j.okafor@quantuminnovations.io", name: "Joy Okafor" };
const oakline: MailPerson = { email: "ben@oaklinestudio.com", name: "Ben Hargreaves" };
const parking: MailPerson = { email: "permits@atlasparking.co", name: "Atlas Parking" };
const lumen: MailPerson = { email: "dana@lumenbio.com", name: "Dana Whitfield" };
const beanworks: MailPerson = { email: "service@beanworks.coffee", name: "Beanworks Service" };
const members: MailPerson = { email: "members@meridianworks.co", name: "All members" };

/** The team's shared mailbox on Tuesday Dec 29, 2026, mid-morning. */
export const mailClient: Omit<MailClientProps, "className"> = {
  labels: [
    { id: "renewals", name: "Renewals", tone: "violet" },
    { id: "brokers", name: "Brokers", tone: "teal" },
    { id: "suppliers", name: "Suppliers", tone: "amber" },
    { id: "billing", name: "Billing", tone: "blue" },
    { id: "desk", name: "Front desk", tone: "pink" },
  ],
  mailbox: us,
  me: "Sara Lind",
  now: "2026-12-29T10:24",
  snippets: [
    { body: "Hi {first},\n\nThanks for getting in touch. I've passed this to the right person and you'll hear back today.\n\nBest,\nSara", id: "s1", name: "On it" },
    { body: "Hi {first},\n\nHappy to show you around. Tours run Tuesday and Thursday at 10:00 and 15:00, and take about 30 minutes. Which suits you?\n\nBest,\nSara", id: "s2", name: "Tour times" },
    { body: "Hi {first},\n\nI've attached a corrected invoice. The old one is cancelled, so nothing more is needed on your side.\n\nBest,\nSara", id: "s3", name: "Corrected invoice" },
    { body: "Hi {first},\n\nDay passes are €35 each, or €300 for ten. Guests check in at the front desk with the name you booked them under.\n\nBest,\nSara", id: "s4", name: "Day pass prices" },
    { body: "Hi {first},\n\nOver the holidays we're open 08:00 to 18:00, closed on Jan 1. Badges keep working as usual.\n\nBest,\nSara", id: "s5", name: "Holiday hours" },
  ],
  team: ["Sara Lind", "Noah Berger", "Amara Osei", "Jonas Weber"],
  threads: [
    {
      assignee: "Noah Berger",
      folder: "inbox",
      id: "t1",
      labels: ["renewals"],
      messages: [
        { at: "2026-12-22T14:05", body: "Hi Karin,\n\nAs promised, here are the two ways we could extend your membership for 2027:\n\n1. Stay at 15 desks on the current rate, 12 months.\n2. Grow to 18 desks from March with the 3 new ones at a 10% lower rate, 24 months.\n\nHappy to talk it through.\n\nNoah", by: "Noah Berger", from: us, id: "t1-1", to: [karin], cc: [marta] },
        { at: "2026-12-23T09:40", body: "Thanks Noah, this is clear. Option 2 looks closer to what we need, but our legal team wants to see the break clause first.", from: karin, id: "t1-2", to: [us], cc: [marta] },
        { at: "2026-12-23T11:02", body: "Of course. The break clause sits at month 12 with three months' notice. I've attached the draft so legal can read it in full.", attachments: [{ id: "a1", name: "Fjord-extension-draft-v2.pdf", size: 284_000 }], by: "Noah Berger", from: us, id: "t1-3", to: [karin], cc: [marta] },
        { at: "2026-12-29T09:12", body: "Morning! Marta has gone through the terms and is happy with them. We'll come to Thursday's call ready to agree on 18 desks and a signing date.\n\nKarin", from: karin, id: "t1-4", to: [us], cc: [marta] },
      ],
      record: { id: "CT-1042", kind: "contract", label: "CT-1042 Fjord Robotics" },
      subject: "Contract extension: two options for 2027",
      unread: true,
    },
    {
      folder: "inbox",
      id: "t2",
      labels: ["brokers"],
      messages: [
        { at: "2026-12-29T08:47", body: "Hi team,\n\nI have a biotech client, Lumen Bio, looking for 22 desks plus a lab-adjacent meeting room from February. Riverside looks right. Could we get them in for a tour this week or early next?\n\nThey'd like a private office if one is free.\n\nElena Marsh\nHarbour & Field", from: elena, id: "t2-1", to: [us], cc: [lumen] },
      ],
      record: { id: "L-318", kind: "lead", label: "Lumen Bio" },
      subject: "Tour request: 22 desks at Riverside",
      unread: true,
    },
    {
      folder: "inbox",
      id: "t3",
      labels: ["suppliers"],
      messages: [
        { at: "2026-12-28T16:30", body: "Hello,\n\nPlease find the January cleaning rota for all three sites attached. Canal Studio moves to evening cleans from the 6th as agreed.\n\nBrightline Facilities", attachments: [{ id: "a2", name: "January-rota.xlsx", size: 41_200 }, { id: "a3", name: "Canal-Studio-evening-plan.pdf", size: 1_240_000 }], from: brightline, id: "t3-1", to: [us] },
      ],
      subject: "Cleaning rota for January",
    },
    {
      assignee: "Sara Lind",
      folder: "inbox",
      id: "t4",
      labels: ["billing"],
      messages: [
        { at: "2026-12-24T10:10", body: "Hi,\n\nInvoice INV-2291 shows 14 meeting room hours but our booking log has 9. Could you check?\n\nPriya", from: halden, id: "t4-1", to: [us] },
        { at: "2026-12-24T12:31", body: "Hi Priya, thanks for flagging. Looking into it now and will come back to you after the holidays at the latest.\n\nSara", by: "Sara Lind", from: us, id: "t4-2", to: [halden] },
        { at: "2026-12-28T17:55", body: "Any news on this? We'd like to close the month.", from: halden, id: "t4-3", to: [us] },
      ],
      record: { id: "C-112", kind: "client", label: "Halden Health" },
      subject: "Question about INV-2291",
      unread: true,
    },
    {
      folder: "inbox",
      id: "t5",
      labels: ["desk"],
      messages: [
        { at: "2026-12-27T19:20", body: "Hi! We're bringing 12 people from our Oslo office in for an offsite on January 8. Could we get day passes for them, and is the big room at Atlas House free that day?\n\nTom", from: northwind, id: "t5-1", to: [us] },
      ],
      record: { id: "C-087", kind: "client", label: "Northwind Analytics" },
      starred: true,
      subject: "Day passes for our offsite",
    },
    {
      assignee: "Jonas Weber",
      folder: "inbox",
      id: "t6",
      labels: ["desk"],
      messages: [
        { at: "2026-12-29T07:58", body: "The screen in Harbour room at Canal Studio won't pick up any laptop this morning. We have a client in at 11. Can someone look?", from: canal, id: "t6-1", to: [us] },
      ],
      subject: "Harbour room screen not working",
      unread: true,
    },
    {
      folder: "inbox",
      id: "t7",
      messages: [
        { at: "2026-12-18T15:00", body: "Hi Ben,\n\nGreat to meet you on the tour. Your quote for 6 desks at Atlas House is attached. It's valid until January 15.\n\nSara", attachments: [{ id: "a4", name: "Quote-Q-2207-Oakline.pdf", size: 198_000 }], by: "Sara Lind", from: us, id: "t7-1", to: [oakline] },
        { at: "2026-12-21T10:45", body: "Thanks Sara. We're deciding in the first week of January. One question: can we bring a dog in on Fridays?", from: oakline, id: "t7-2", to: [us] },
      ],
      record: { id: "L-301", kind: "lead", label: "Oakline Studio" },
      subject: "Quote for 6 desks",
    },
    {
      folder: "inbox",
      id: "t8",
      messages: [
        { at: "2026-12-15T09:00", body: "Your 2027 parking permits for Atlas House are ready. Renew before December 31 to keep your bays.", from: parking, id: "t8-1", to: [us] },
      ],
      subject: "Renew your 2027 parking permits",
    },
    {
      folder: "inbox",
      id: "t9",
      labels: ["suppliers"],
      draft: { attachments: [], body: "Hi,\n\nThe grinder on the second floor at Riverside is jamming again. Could you send someone this week?\n\nThanks,\nSara", cc: [], mode: "reply", subject: "Re: Your service visit", to: [beanworks] },
      messages: [{ at: "2026-12-10T11:20", body: "Your quarterly service visit is done. Next visit is due in March.", from: beanworks, id: "t9-1", to: [us] }],
      subject: "Your service visit",
    },
    {
      folder: "sent",
      id: "t10",
      messages: [
        { at: "2026-12-28T09:30", body: "Hi Dana,\n\nWelcome to Riverside! Your badges are ready at the front desk and your desks are on the third floor by the windows.\n\nSara", by: "Sara Lind", from: us, id: "t10-1", to: [lumen] },
      ],
      subject: "Welcome to Riverside",
    },
    {
      folder: "drafts",
      id: "t11",
      draft: { attachments: [], body: "Hi all,\n\nA reminder that we'll ", cc: [], mode: "new", subject: "January community breakfast", to: [members] },
      messages: [],
      subject: "January community breakfast",
    },
    {
      folder: "scheduled",
      id: "t12",
      draft: { attachments: [], body: "Hi everyone,\n\nOver the holidays we're open 08:00 to 18:00, closed on January 1. Badges keep working as usual.\n\nSee you in the new year,\nMeridian Works", cc: [], mode: "new", subject: "Holiday opening hours", to: [members] },
      messages: [],
      scheduledFor: "2026-12-30T09:00",
      subject: "Holiday opening hours",
    },
    {
      folder: "archive",
      id: "t13",
      labels: ["renewals"],
      messages: [
        { at: "2026-12-14T16:12", body: "Signed copy attached. Looking forward to another year!", attachments: [{ id: "a5", name: "Halden-membership-2027-signed.pdf", size: 512_000 }], from: halden, id: "t13-1", to: [us] },
      ],
      record: { id: "CT-1031", kind: "contract", label: "CT-1031 Halden Health" },
      subject: "Signed: membership agreement 2027",
    },
    {
      folder: "archive",
      id: "t14",
      labels: ["desk"],
      messages: [{ at: "2026-12-11T13:40", body: "I think I left a grey scarf in the Atlas House kitchen yesterday. Has anyone handed it in?", from: canal, id: "t14-1", to: [us] }],
      subject: "Lost scarf",
    },
  ],
};
