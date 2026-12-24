"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { CheckIcon, XIcon } from "@/components/base/icons";
import { CaesuraButton } from "@/components/experiments/caesura-button";
import { cn } from "@/lib/utils";

/**
 * Trials of MSW signature ideas, side by side with what the library does
 * today. Nothing here is used by the library until the owner says yes.
 */
export function Experiments() {
  return (
    <div className="mx-auto flex max-w-[90rem] flex-col gap-12 px-4 py-12 sm:px-6">
      <header className="flex max-w-2xl flex-col gap-3">
        <p className="font-mono text-muted-foreground text-xs uppercase tracking-wider">Experiments · not in the library yet</p>
        <h1 className="font-semibold text-4xl tracking-tight">The Caesura, from the MSW playbook</h1>
        <p className="text-muted-foreground">
          Shown next to what the library does today. Try it, and say whether it should become part of the system.
        </p>
      </header>
      <Trial
        idea="The Caesura"
        line="A pause before a response. Anything that sends, pays or deletes takes a short visible breath you can cut off. Once it happens, a ‖ splits off the button as the way back, and folds back in after five seconds."
      >
        <CaesuraPair />
      </Trial>
    </div>
  );
}

function Trial({ idea, line, children }: { idea: string; line: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t pt-8">
      <div className="flex max-w-2xl flex-col gap-1.5">
        <h2 className="font-semibold text-xl tracking-tight">{idea}</h2>
        <p className="text-muted-foreground text-sm">{line}</p>
      </div>
      {children}
    </section>
  );
}

function Side({ label, trial, children, className }: { label: string; trial?: boolean; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <span className={cn("w-fit rounded-full px-2 py-0.5 text-2xs", trial ? "bg-chart-1/10 text-chart-1" : "bg-muted text-muted-foreground")}>{label}</span>
      <div className="flex flex-1 flex-col rounded-xl border bg-card p-5">{children}</div>
    </div>
  );
}

function CaesuraPair() {
  const [today, setToday] = React.useState<string | null>(null);
  const [log, setLog] = React.useState<string[]>([]);
  const note = (line: string) => setLog((l) => [line, ...l].slice(0, 3));
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Side label="Today: acts at once">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setToday("Reminder sent to Fjord Robotics")}>Send reminder</Button>
            <Button onClick={() => setToday("Booking deleted")} variant="destructive">
              Delete booking
            </Button>
          </div>
          <p className="flex min-h-5 items-center gap-1.5 text-muted-foreground text-xs">
            {today && <CheckIcon className="size-3.5 text-success" variant="stroke" />}
            {today ?? "Press a button. It happens straight away."}
          </p>
        </div>
      </Side>
      <Side label="Trial: the Caesura" trial>
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            <CaesuraButton onAct={() => note("Reminder sent to Fjord Robotics")} onUndo={() => note("Reminder taken back")} done="Sent to Fjord Robotics" pending="Sending">
              Send reminder
            </CaesuraButton>
            <CaesuraButton onAct={() => note("Booking deleted")} onUndo={() => note("Booking restored")} done="Deleted" pending="Deleting" variant="destructive">
              Delete booking
            </CaesuraButton>
          </div>
          <ul className="flex min-h-5 flex-col gap-0.5 text-muted-foreground text-xs">
            {log.length === 0 && <li>Press, then press again or hit Escape before it fills to stop it.</li>}
            {log.map((l, i) => (
              <li className={cn("flex items-center gap-1.5", i > 0 && "opacity-60")} key={`${l}-${log.length - i}`}>
                {l.includes("back") || l.includes("restored") ? <XIcon className="size-3" variant="stroke" /> : <CheckIcon className="size-3 text-success" variant="stroke" />}
                {l}
              </li>
            ))}
          </ul>
        </div>
      </Side>
    </div>
  );
}
