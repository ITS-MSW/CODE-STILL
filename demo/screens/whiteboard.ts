import type { WhiteboardProps } from "@/components/screens/whiteboard";

/** Boards the Meridian Works team plans on, late December 2026. */
export const whiteboard: Omit<WhiteboardProps, "className"> = {
  boards: [
    {
      id: "b-canal-3",
      items: [
        { h: 40, id: "t1", kind: "text", text: "Canal Studio · floor 3", w: 360, x: 40, y: 0 },
        { h: 300, id: "s1", kind: "rect", text: "West wing", w: 380, x: 40, y: 70 },
        { h: 300, id: "s2", kind: "rect", text: "East wing", w: 380, x: 500, y: 70 },
        { h: 150, id: "s3", kind: "ellipse", text: "Lounge", tone: "lavender", w: 220, x: 350, y: 420 },
        { h: 132, id: "n1", kind: "note", text: "Quiet desks along the canal windows. 18 seats, no calls.", tone: "sage", w: 168, x: 70, y: 130 },
        { h: 132, id: "n2", kind: "note", text: "Four phone booths by the stairs", tone: "paper", w: 168, x: 230, y: 200 },
        { h: 132, id: "n3", kind: "note", text: "Kitchen moves to the east wall, bigger table for Friday lunch", tone: "sand", w: 168, x: 530, y: 130 },
        { h: 132, id: "n4", kind: "note", text: "Halcyon Bio wants one closed office for 12", tone: "lavender", w: 168, x: 690, y: 200 },
        { h: 132, id: "n5", kind: "note", text: "Budget check with Inès before 15 Jan", tone: "ink", w: 168, x: 660, y: 440 },
        { h: 132, id: "n6", kind: "note", text: "Lockers or a bike room?", tone: "mist", w: 168, x: 100, y: 440 },
      ],
      links: [
        { from: "n2", id: "l1", to: "s3" },
        { from: "n4", id: "l2", to: "n5" },
        { from: "n3", id: "l3", to: "s3" },
        { from: "n6", id: "l4", to: "s3" },
      ],
      name: "Canal Studio 3rd floor layout",
      owner: "Karim Haddad",
    },
    {
      id: "b-q1-events",
      items: [
        { h: 40, id: "t1", kind: "text", text: "Q1 events", w: 240, x: 0, y: 0 },
        { h: 160, id: "e1", kind: "ellipse", text: "Community", tone: "lavender", w: 220, x: 300, y: 200 },
        { h: 132, id: "n1", kind: "note", text: "Members breakfast at Atlas House, 14 Jan", tone: "sand", w: 168, x: 0, y: 80 },
        { h: 132, id: "n2", kind: "note", text: "Founders night with Fjord Robotics as hosts", tone: "lavender", w: 168, x: 620, y: 70 },
        { h: 132, id: "n3", kind: "note", text: "Wellness week: yoga on the Riverside roof", tone: "sage", w: 168, x: 40, y: 330 },
        { h: 132, id: "n4", kind: "note", text: "Demo day for the Halden Health team", tone: "mist", w: 168, x: 640, y: 330 },
        { h: 132, id: "n5", kind: "note", text: "Ask members what they want in a survey first", tone: "ink", w: 168, x: 320, y: 420 },
        { h: 90, id: "r1", kind: "rect", text: "Budget €4,800", w: 180, x: 320, y: 40 },
      ],
      links: [
        { from: "n1", id: "l1", to: "e1" },
        { from: "n2", id: "l2", to: "e1" },
        { from: "n3", id: "l3", to: "e1" },
        { from: "n4", id: "l4", to: "e1" },
        { from: "r1", id: "l5", to: "e1" },
      ],
      name: "Q1 events brainstorm",
      owner: "Lena Fischer",
    },
    {
      id: "b-riverside",
      items: [
        { h: 132, id: "n1", kind: "note", text: "Keys and badges for Northwind, 9 people", tone: "paper", w: 168, x: 0, y: 0 },
        { h: 132, id: "n2", kind: "note", text: "Wi-Fi accounts ready the day before", tone: "mist", w: 168, x: 240, y: 0 },
        { h: 132, id: "n3", kind: "note", text: "Welcome lunch on day one", tone: "sage", w: 168, x: 480, y: 0 },
      ],
      links: [
        { from: "n1", id: "l1", to: "n2" },
        { from: "n2", id: "l2", to: "n3" },
      ],
      name: "Riverside move-in",
      owner: "Salma Idrissi",
    },
    { id: "b-front-desk", items: [], links: [], name: "Front desk rota", owner: "Inès Laurent" },
  ],
  initialBoardId: "b-canal-3",
};
