"use client";

import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/** Three syncs that finish one after another, with the wait before each and what it brought in. */
const JOBS = [
  { id: "atlas", label: "Atlas House calendar", ms: 1800, result: "214 events" },
  { id: "riverside", label: "Riverside door log", ms: 3400, result: "1,082 entries" },
  { id: "canal", label: "Canal Studio invoices", ms: 5200, result: "36 invoices" },
] as const;

export default function BreathingMarkPreview() {
  const [done, setDone] = React.useState<ReadonlySet<string>>(() => new Set());
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const schedule = React.useCallback(() => {
    for (const t of timers.current) clearTimeout(t);
    timers.current = JOBS.map((job) => setTimeout(() => setDone((d) => new Set(d).add(job.id)), job.ms));
  }, []);
  React.useEffect(() => {
    schedule();
    const pending = timers;
    return () => {
      for (const t of pending.current) clearTimeout(t);
    };
  }, [schedule]);
  const replay = () => {
    setDone(new Set());
    schedule();
  };

  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <ul className="flex flex-col gap-2.5">
        {JOBS.map((job) => {
          const finished = done.has(job.id);
          return (
            <li className="flex items-center gap-2.5 text-sm" key={job.id}>
              <BreathingMark
                breathing={!finished}
                className={cn("text-muted-foreground transition-opacity duration-(--duration-base)", finished && "opacity-40")}
                label={finished ? undefined : `Syncing ${job.label}`}
              />
              <span className={cn("min-w-0 flex-1 truncate", finished ? "text-muted-foreground" : "text-foreground")}>{job.label}</span>
              <span
                className={cn(
                  "shrink-0 text-muted-foreground text-xs tabular-nums transition-opacity duration-(--duration-base) ease-out",
                  finished ? "opacity-100" : "opacity-0",
                )}
              >
                {job.result}
              </span>
            </li>
          );
        })}
      </ul>
      <Button aria-label="Replay" className="self-end text-muted-foreground" onClick={replay} size="icon-xs" variant="ghost">
        <RotateCcwIcon />
      </Button>
    </div>
  );
}
