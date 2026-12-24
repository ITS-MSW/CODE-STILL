"use client";

import * as React from "react";
import { DeployPipeline, type PipelineStage } from "@/components/blocks/deploy-pipeline";

const plan = [
  { id: "install", label: "Install", log: ["bun install", "Resolved 412 packages", "Done in 6.1s"], takes: 6100, usualMs: 7000 },
  { id: "build", label: "Build", log: ["next build", "Compiled 214 routes", "Done in 44s"], takes: 11000, usualMs: 8000 },
  { id: "test", label: "Test", log: ["bun test", "holds.test.ts ✓ 3", "bookings.test.ts ✓ 12"], takes: 4200, usualMs: 5000 },
  { id: "preview", label: "Preview", log: ["Deploying to portal-git-feat-desk-holds", "Checks passed"], takes: 3100, usualMs: 3500 },
  { id: "promote", label: "Promote", log: ["Promoting to portal.meridian.works", "Live"], takes: 1500, usualMs: 2000 },
];
const failLog = ["bun test", "holds.test.ts ✓ 2", "✗ keeps one hold per member: expected 1 hold, got 2"];
const TICK = 100;
const SPEED = 4;

function fresh(): PipelineStage[] {
  return plan.map((p) => ({ elapsedMs: 0, id: p.id, label: p.label, log: p.log, status: "waiting", usualMs: p.usualMs }));
}

/** Runs the plan at four times real speed; the test stage fails on the first run. */
export default function DeployPipelinePreview() {
  const [stages, setStages] = React.useState(fresh);
  const [attempt, setAttempt] = React.useState(1);

  React.useEffect(() => {
    const id = setInterval(() => {
      setStages((now) => {
        if (now.some((s) => s.status === "failed") || now.every((s) => s.status === "passed")) return now;
        const at = now.findIndex((s) => s.status !== "passed");
        const step = plan[at];
        const s = now[at];
        const elapsed = s.elapsedMs + TICK * SPEED;
        const fails = attempt === 1 && step.id === "test" && elapsed >= 3400;
        const finished = elapsed >= step.takes;
        return now.map((x, i) =>
          i !== at ? x
          : fails ? { ...x, elapsedMs: elapsed, log: failLog, status: "failed" }
          : { ...x, elapsedMs: Math.min(elapsed, step.takes), status: finished ? "passed" : "running" },
        );
      });
    }, TICK);
    return () => clearInterval(id);
  }, [attempt]);

  return (
    <DeployPipeline
      className="w-full max-w-xl"
      onRetryFrom={(from) => {
        setAttempt((a) => a + 1);
        setStages((now) => {
          const at = now.findIndex((s) => s.id === from);
          return now.map((s, i) => (i < at ? s : { ...fresh()[i] }));
        });
      }}
      stages={stages}
      title="feat/desk-holds → portal.meridian.works"
    />
  );
}
