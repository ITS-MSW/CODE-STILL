"use client";

import * as React from "react";
import { CaesuraButton } from "@/components/base/caesura-button";
import { CheckIcon, RotateCcwIcon } from "@/components/base/icons";

export default function CaesuraButtonPreview() {
  const [log, setLog] = React.useState<{ id: number; text: string; undo?: boolean }[]>([]);
  const note = (text: string, undo = false) => setLog((l) => [{ id: Date.now(), text, undo }, ...l].slice(0, 3));
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2">
        <CaesuraButton done="Sent to Fjord Robotics" onAct={() => note("Reminder sent to Fjord Robotics")} onUndo={() => note("Reminder taken back", true)} pending="Sending">
          Send reminder
        </CaesuraButton>
        <CaesuraButton done="Paid" onAct={() => note("Invoice MW-2412 paid, €2,480")} onUndo={() => note("Payment cancelled", true)} pending="Paying €2,480">
          Pay invoice
        </CaesuraButton>
        <CaesuraButton done="Deleted" onAct={() => note("Saffron Foods tour deleted")} onUndo={() => note("Tour restored", true)} pending="Deleting" variant="destructive">
          Delete tour
        </CaesuraButton>
      </div>
      <ul aria-label="What happened" className="flex min-h-14 flex-col items-center gap-0.5 text-muted-foreground text-xs">
        {log.length === 0 && <li>Press one, then press again or hit Escape before it fills.</li>}
        {log.map((l, i) => (
          <li className="flex items-center gap-1.5" key={l.id} style={{ opacity: 1 - i * 0.3 }}>
            {l.undo ? <RotateCcwIcon className="size-3" variant="stroke" /> : <CheckIcon className="size-3 text-success" variant="stroke" />}
            {l.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
