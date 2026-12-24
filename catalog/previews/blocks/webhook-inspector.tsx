"use client";

import { type Delivery, WebhookInspector } from "@/components/blocks/webhook-inspector";

const deliveries: Delivery[] = [
  {
    at: "09:41",
    event: "booking.created",
    id: "wh_3",
    ms: 182,
    payload: { amount: 4800, booking: { desk: "Riverside · F1-12", from: "2027-01-04", until: "2027-01-29" }, currency: "EUR", member: "Fjord Robotics" },
    status: 200,
  },
  {
    at: "09:12",
    event: "invoice.payment_failed",
    id: "wh_2",
    ms: 3021,
    payload: { amount: 5760, attempt: 2, currency: "EUR", invoice: "INV-2026-1188", member: "Vistula Software" },
    status: 504,
  },
  {
    at: "08:55",
    event: "door.unlocked",
    id: "wh_1",
    ms: 64,
    payload: { badge: 40812, door: "Atlas House · main", member: "Northwind Analytics" },
    status: 200,
  },
];

let replays = 0;

export default function WebhookInspectorPreview() {
  return (
    <WebhookInspector
      className="w-full max-w-3xl"
      deliveries={deliveries}
      endpoint="https://hooks.meridian.works/portal"
      onReplay={async (from, payload) => {
        await new Promise((r) => setTimeout(r, 700));
        replays++;
        return { at: "now", event: from.event, id: `wh_r${replays}`, ms: 140 + replays * 7, payload, replayOf: from.id, status: 200 };
      }}
    />
  );
}
