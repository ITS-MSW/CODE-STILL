"use client";

import { PlayIcon } from "@/components/base/icons";
import * as React from "react";
import { Button } from "@/components/base/button";

const curves = [
  { points: [0.23, 1, 0.32, 1], token: "--ease-out", use: "Enter, exit, press, popovers" },
  { points: [0.77, 0, 0.175, 1], token: "--ease-in-out", use: "Moving on screen: tab and segment indicators" },
  { points: [0.32, 0.72, 0, 1], token: "--ease-drawer", use: "Sheets and drawers" },
];

const durations = [
  { ms: 100, token: "--duration-instant", use: "Press feedback" },
  { ms: 150, token: "--duration-fast", use: "Hover, tooltips" },
  { ms: 200, token: "--duration-base", use: "Popovers, dialogs, accordions" },
  { ms: 300, token: "--duration-slow", use: "Progress, steppers" },
  { ms: 400, token: "--duration-panel", use: "Sheets, meters" },
];

function Curve({ points }: { points: number[] }) {
  const [x1, y1, x2, y2] = points;
  const s = 88;
  const p = (x: number, y: number) => `${6 + x * s},${6 + (1 - y) * s}`;
  return (
    <svg aria-hidden className="size-25 shrink-0 overflow-visible" viewBox="0 0 100 100">
      <rect className="fill-none stroke-border" height={s} rx="4" width={s} x="6" y="6" />
      <line className="stroke-border-strong" strokeDasharray="2 3" x1="6" x2={6 + x1 * s} y1="94" y2={6 + (1 - y1) * s} />
      <line className="stroke-border-strong" strokeDasharray="2 3" x1="94" x2={6 + x2 * s} y1="6" y2={6 + (1 - y2) * s} />
      <path className="fill-none stroke-foreground" d={`M${p(0, 0)} C${p(x1, y1)} ${p(x2, y2)} ${p(1, 1)}`} strokeWidth="2" />
    </svg>
  );
}

export default function MotionPreview() {
  const [played, setPlayed] = React.useState(false);
  return (
    <div className="flex w-full max-w-4xl flex-col gap-8">
      <div className="flex items-center justify-between">
        <p className="max-w-lg text-muted-foreground text-sm">
          Transform and opacity only. UI motion stays under 300ms; sheets and toasts are the exceptions. Reduced
          motion keeps the fades and drops the movement.
        </p>
        <Button onClick={() => setPlayed((p) => !p)} size="sm" variant="outline">
          <PlayIcon />
          Play
        </Button>
      </div>
      <section className="grid gap-4 sm:grid-cols-3">
        {curves.map((c) => (
          <div className="flex flex-col gap-3 rounded-xl border bg-background p-4" key={c.token}>
            <div className="flex items-center gap-4">
              <Curve points={c.points} />
              <div className="min-w-0">
                <div className="font-mono text-xs">{c.token}</div>
                <div className="text-muted-foreground text-xs">{c.use}</div>
              </div>
            </div>
            <div className="relative h-3 rounded-full bg-muted">
              <div
                className="absolute inset-y-0 right-3 left-0 transition-transform duration-700 motion-reduce:transition-none"
                style={{ transform: `translateX(${played ? "100%" : "0"})`, transitionTimingFunction: `var(${c.token})` }}
              >
                <span className="absolute top-0 left-0 size-3 rounded-full bg-foreground" />
              </div>
            </div>
          </div>
        ))}
      </section>
      <section className="flex flex-col divide-y rounded-xl border bg-background">
        {durations.map((d) => (
          <div className="grid items-center gap-3 px-4 py-3 sm:grid-cols-[11rem_1fr_6rem]" key={d.token}>
            <div>
              <div className="font-mono text-xs">{d.token}</div>
              <div className="text-muted-foreground text-xs">{d.use}</div>
            </div>
            <div className="relative h-2 rounded-full bg-muted">
              <span
                className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-highlight transition-transform ease-out motion-reduce:transition-none"
                style={{ transform: `scaleX(${played ? 1 : 0})`, transitionDuration: `${d.ms}ms` }}
              />
            </div>
            <span className="font-mono text-muted-foreground text-xs tabular-nums sm:text-right">{d.ms}ms</span>
          </div>
        ))}
      </section>
    </div>
  );
}
