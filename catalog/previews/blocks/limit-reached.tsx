"use client";

import { LimitReached } from "@/components/blocks/limit-reached";

export default function LimitReachedPreview() {
  return (
    <LimitReached
      className="w-full max-w-xl"
      daysLeft={8}
      limit={40}
      onAdd={() => new Promise((r) => setTimeout(r, 700))}
      pricePerUnit={12}
      resetsOn="Jan 1"
      unit={["hour", "hours"]}
      used={40}
      what="Meeting room hours"
    />
  );
}
