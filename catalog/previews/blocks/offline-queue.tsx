"use client";

import * as React from "react";
import { Switch } from "@/components/base/switch";
import { OfflineQueue } from "@/components/blocks/offline-queue";

const queued = [
  { at: "10:42", id: "q1", label: "Booked Harbour room, Thu 14:00" },
  { at: "10:44", id: "q2", label: "Invited Mei Chen to Fjord Robotics" },
  { at: "10:45", id: "q3", label: "Note on Lotus Commerce renewal" },
];

export default function OfflineQueuePreview() {
  const [online, setOnline] = React.useState(false);
  const [round, setRound] = React.useState(0);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <OfflineQueue
        key={round}
        online={online}
        onDrained={() => setTimeout(() => setRound((r) => r + 1), 2500)}
        queued={queued}
        send={() => new Promise((r) => setTimeout(r, 650))}
      />
      <span className="flex items-center justify-center gap-2 text-muted-foreground text-xs">
        <span aria-hidden>Pretend the connection is back</span>
        <Switch aria-label="Pretend the connection is back" checked={online} onCheckedChange={setOnline} />
      </span>
    </div>
  );
}
