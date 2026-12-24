"use client";

import { RevenueStory } from "@/components/screens/revenue-overview";
import { channels, days, moments } from "@/demo/screens/revenue-overview";

export default function RevenueOverviewPreview() {
  return (
    <RevenueStory
      channels={channels}
      currency="EUR"
      days={days}
      defaultRange="30d"
      moments={moments}
      store={{ name: "Meridian Works", plan: "Three locations" }}
      user={{ email: "maya@meridianworks.co", name: "Maya Okafor" }}
    />
  );
}
