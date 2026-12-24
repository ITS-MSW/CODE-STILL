"use client";

import { StatusPage } from "@/components/blocks/status-page";
import { uptimeDays } from "@/demo/charts";

const services = [
  { days: uptimeDays({ 21: { minutes: 12, note: "Slow page loads during the invoice run.", status: "slow" } }), name: "Member app", now: "up" as const, places: ["Atlas House", "Riverside", "Canal Yard"] },
  {
    days: uptimeDays({ 9: { minutes: 42, note: "Readers offline after a firmware update.", status: "down" }, 59: { minutes: 34, note: "Unlocks take up to 10 seconds.", status: "slow" } }),
    name: "Door access",
    now: "slow" as const,
    places: ["Atlas House", "Riverside"],
  },
  { days: uptimeDays({ 40: { minutes: 90, note: "Provider outage on the canal side.", status: "down" } }), name: "Wi-Fi", now: "up" as const, places: ["Canal Yard"] },
  { days: uptimeDays({}), name: "Room booking", now: "up" as const, places: ["Atlas House", "Riverside", "Canal Yard"] },
];

export default function StatusPagePreview() {
  return <StatusPage className="w-full max-w-2xl" company="Meridian" places={["Atlas House", "Riverside", "Canal Yard"]} services={services} />;
}
