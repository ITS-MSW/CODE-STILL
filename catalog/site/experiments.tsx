"use client";

import * as React from "react";
import { Badge } from "@/components/base/badge";
import { Button } from "@/components/base/button";
import { CheckIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { BluntedBackdrop } from "@/components/experiments/blunted-backdrop";
import { CaesuraButton } from "@/components/experiments/caesura-button";
import { StillCut } from "@/components/experiments/still-cut";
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
        <h1 className="font-semibold text-4xl tracking-tight">Three ideas from the MSW playbook</h1>
        <p className="text-muted-foreground">
          Each one is shown next to what the library does today. Try them, and say which ones should become part of the system.
        </p>
      </header>
      <Trial
        idea="The Blunting"
        line="When a dialog opens, the page behind it is blunted into the Still dither instead of blurred. It's still there, it just stops asking for attention."
      >
        <BackdropPair />
      </Trial>
      <Trial
        idea="The Still Mark cut"
        line="The diagonal opening of the MSW symbol, as the shape of being chosen: the top-right corner is cut, with a short stroke floating just outside it."
      >
        <CutPairs />
      </Trial>
      <Trial
        idea="The Caesura"
        line="A pause before a response. Anything that sends, pays or deletes takes a short visible breath you can cut off, and leaves a ‖ mark as the way back."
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

const rows = [
  ["Northwind Analytics", "Atlas House", "24 desks", "Active"],
  ["Bosphorus Systems", "Riverside", "118 desks", "Renewing"],
  ["Fjord Robotics", "Riverside", "18 desks", "Paused"],
  ["Lotus Commerce", "Riverside", "15 desks", "Renewing"],
  ["Vistula Software", "Riverside", "6 desks", "Active"],
];

function MockPage() {
  return (
    <div className="flex flex-col gap-2 p-4">
      <p className="font-medium text-sm">Members</p>
      {rows.map((r) => (
        <div className="grid grid-cols-4 gap-2 border-b py-1.5 text-xs last:border-b-0" key={r[0]}>
          {r.map((c) => (
            <span className="truncate" key={c}>
              {c}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

function MockDialog({ onClose }: { onClose: () => void }) {
  return (
    <div className="absolute inset-0 z-10 flex items-center justify-center p-4">
      <div className="flex w-64 flex-col gap-3 rounded-xl border bg-popover p-4 shadow-lg">
        <p className="font-medium text-sm">Pause Fjord Robotics?</p>
        <p className="text-muted-foreground text-xs">Their 18 badges stop working at Riverside until you resume.</p>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose} size="sm" variant="ghost">
            Cancel
          </Button>
          <Button onClick={onClose} size="sm">
            Pause
          </Button>
        </div>
      </div>
    </div>
  );
}

function BackdropPair() {
  const [blur, setBlur] = React.useState(true);
  const [blunt, setBlunt] = React.useState(true);
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Side label="Today: blur">
        <div className="relative h-60 overflow-hidden rounded-lg border bg-background">
          <MockPage />
          <div className={cn("absolute inset-0 bg-background/40 backdrop-blur-sm transition-opacity duration-(--duration-slow)", blur ? "opacity-100" : "pointer-events-none opacity-0")} />
          {blur && <MockDialog onClose={() => setBlur(false)} />}
        </div>
        <Button className="mt-3 self-start" onClick={() => setBlur(true)} size="sm" variant="outline">
          Open the dialog
        </Button>
      </Side>
      <Side label="Trial: the Blunting" trial>
        <div className="relative h-60 overflow-hidden rounded-lg border bg-background">
          <MockPage />
          <BluntedBackdrop open={blunt} />
          {blunt && <MockDialog onClose={() => setBlunt(false)} />}
        </div>
        <Button className="mt-3 self-start" onClick={() => setBlunt(true)} size="sm" variant="outline">
          Open the dialog
        </Button>
      </Side>
    </div>
  );
}

function CutPairs() {
  const [picked, setPicked] = React.useState("Dedicated desk");
  const plans = ["Hot desk", "Dedicated desk", "Private office"];
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Side label="Today">
        <div className="flex flex-col gap-5">
          <Row label="Selected card">
            {plans.map((p) => (
              <button
                className={cn("rounded-lg border px-3 py-2 text-left text-sm transition-colors", picked === p ? "border-foreground/70 shadow-sm" : "hover:bg-muted/50")}
                key={p}
                onClick={() => setPicked(p)}
                type="button"
              >
                {p}
              </button>
            ))}
          </Row>
          <Row label="Active tab">
            <div className="flex rounded-lg bg-muted p-0.5 text-sm">
              <span className="rounded-md bg-background px-2.5 py-1 shadow-sm">Week</span>
              <span className="px-2.5 py-1 text-muted-foreground">Month</span>
            </div>
          </Row>
          <Row label="Badge">
            <Badge>Renewing</Badge>
          </Row>
          <Row label="Focus">
            <Input className="ring-2 ring-ring ring-offset-2 ring-offset-card" defaultValue="Riverside" readOnly />
          </Row>
        </div>
      </Side>
      <Side label="Trial: the Still Mark cut" trial>
        <div className="flex flex-col gap-5">
          <Row label="Selected card">
            {plans.map((p) =>
              picked === p ? (
                <StillCut key={p} size={12}>
                  <button className="w-full rounded-lg border border-foreground/70 px-3 py-2 text-left text-sm" onClick={() => setPicked(p)} type="button">
                    {p}
                  </button>
                </StillCut>
              ) : (
                <button className="rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50" key={p} onClick={() => setPicked(p)} type="button">
                  {p}
                </button>
              ),
            )}
          </Row>
          <Row label="Active tab">
            <div className="flex items-center rounded-lg bg-muted p-0.5 text-sm">
              <StillCut size={7}>
                <span className="rounded-md bg-background px-2.5 py-1 shadow-sm">Week</span>
              </StillCut>
              <span className="px-2.5 py-1 text-muted-foreground">Month</span>
            </div>
          </Row>
          <Row label="Badge">
            <StillCut size={6} tone="muted">
              <Badge>Renewing</Badge>
            </StillCut>
          </Row>
          <Row label="Focus">
            <StillCut className="w-full max-w-xs" size={10}>
              <span className="w-full rounded-[calc(var(--radius-md)+3px)] bg-ring p-[2px]">
                <Input className="border-0" defaultValue="Riverside" readOnly />
              </span>
            </StillCut>
          </Row>
        </div>
      </Side>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[6rem_1fr] items-center gap-3">
      <span className="text-muted-foreground text-xs">{label}</span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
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
            <CaesuraButton onAct={() => note("Reminder sent to Fjord Robotics")} onUndo={() => note("Reminder taken back")} pending="Sending">
              Send reminder
            </CaesuraButton>
            <CaesuraButton onAct={() => note("Booking deleted")} onUndo={() => note("Booking restored")} pending="Deleting" variant="destructive">
              Delete booking
            </CaesuraButton>
          </div>
          <ul className="flex min-h-5 flex-col gap-0.5 text-muted-foreground text-xs">
            {log.length === 0 && <li>Press, then press again before the line fills to stop it.</li>}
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
