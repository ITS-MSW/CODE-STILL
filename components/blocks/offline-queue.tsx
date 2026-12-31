"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { CheckIcon, CloudUploadIcon, WifiOffIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface QueuedChange {
  id: string;
  label: string;
  at: string;
}

export interface OfflineQueueProps {
  /** Whether the connection is up. Leave out to follow the browser. */
  online?: boolean;
  queued: QueuedChange[];
  /** Sends one change. The queue sends them in order, one at a time. */
  send: (change: QueuedChange) => Promise<void>;
  /** Called when the queue has emptied after reconnecting. */
  onDrained?: () => void;
  /** Ask for a connection check now, instead of at the next try. */
  onRetry?: () => void;
  className?: string;
}

const STEPS = [2, 4, 8, 16, 30];

/**
 * What happens to your work while the connection is down. Changes you
 * make offline line up here instead of failing; the card counts down to
 * the next connection check, backing off gently. When the connection
 * returns, the queue sends itself in order, ticking each change off.
 */
export function OfflineQueue({ online: given, queued, send, onDrained, onRetry, className }: OfflineQueueProps) {
  const [browserOnline, setBrowserOnline] = React.useState(true);
  const online = given ?? browserOnline;
  const [sent, setSent] = React.useState<string[]>([]);
  const [sending, setSending] = React.useState<string | null>(null);
  const [attempt, setAttempt] = React.useState(0);
  const [left, setLeft] = React.useState(STEPS[0]);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    if (given !== undefined) return;
    const update = () => setBrowserOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, [given]);

  // Count down to the next check while offline, backing off each time.
  React.useEffect(() => {
    if (online) return;
    const id = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      const next = Math.min(attempt + 1, STEPS.length - 1);
      setAttempt(next);
      setLeft(STEPS[next]);
      onRetry?.();
    }, 1000);
    return () => clearTimeout(id);
  }, [online, left, attempt, onRetry]);

  // Back online: send what waited, one by one, in order.
  React.useEffect(() => {
    if (!online) return;
    let stopped = false;
    const drain = async () => {
      const done: string[] = [];
      // In order on purpose: a later change can depend on an earlier one.
      for (const change of queued) {
        // oxlint-disable-next-line no-await-in-loop
        await Promise.resolve();
        if (stopped) return;
        setSending(change.id);
        // oxlint-disable-next-line no-await-in-loop
        await send(change);
        if (stopped) return;
        done.push(change.id);
        setSent([...done]);
      }
      setSending(null);
      if (queued.length) onDrained?.();
    };
    drain();
    return () => {
      stopped = true;
    };
  }, [online, queued, send, onDrained]);

  const waiting = queued.filter((q) => !sent.includes(q.id)).length;
  const ring = 2 * Math.PI * 9;

  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl border bg-card p-5", className)}>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-(--duration-slow)",
            online ? "bg-success/15 text-success" : "bg-muted text-muted-foreground",
          )}
        >
          {online ? <CloudUploadIcon className="size-5" /> : <WifiOffIcon className="size-5" />}
        </span>
        <div aria-live="polite" className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="font-medium text-sm">
            {online ? (waiting ? `Back online · sending ${waiting} ${waiting === 1 ? "change" : "changes"}` : "Back online · all saved") : "You're offline"}
          </p>
          <p className="text-muted-foreground text-xs">
            {online ? "Everything you did offline is going through in order." : `Keep working. ${waiting} ${waiting === 1 ? "change waits" : "changes wait"} here and send themselves when you reconnect.`}
          </p>
        </div>
        {!online && (
          <button
            aria-label={`Check the connection now. Next check in ${left} ${left === 1 ? "second" : "seconds"}`}
            className="focus-ring relative flex size-9 shrink-0 items-center justify-center rounded-full text-2xs tabular-nums transition-colors hover:bg-muted"
            onClick={() => {
              setLeft(STEPS[attempt]);
              onRetry?.();
            }}
            type="button"
          >
            <svg aria-hidden className="absolute inset-0 size-9 -rotate-90" viewBox="0 0 24 24">
              <circle className="fill-none stroke-muted" cx={12} cy={12} r={9} strokeWidth={2} />
              <circle
                className="fill-none stroke-chart-1 transition-[stroke-dashoffset] duration-1000 ease-linear"
                cx={12}
                cy={12}
                r={9}
                strokeDasharray={ring}
                strokeDashoffset={ring * (1 - left / STEPS[attempt])}
                strokeLinecap="round"
                strokeWidth={2}
              />
            </svg>
            {left}s
          </button>
        )}
      </div>

      <ul className="flex flex-col gap-1">
        <AnimatePresence initial={false}>
          {queued.map((q) => {
            const done = sent.includes(q.id);
            return (
              <motion.li
                animate={{ opacity: done ? 0.55 : 1 }}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm"
                key={q.id}
                layout={!reduce}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                <span className="flex size-4 items-center justify-center">
                  {done ? (
                    <CheckIcon className="size-4 text-success" variant="stroke" />
                  ) : sending === q.id ? (
                    <BreathingMark className="text-muted-foreground" label="Sending" />
                  ) : (
                    <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                  )}
                </span>
                <span className={cn("min-w-0 flex-1 truncate", done && "line-through decoration-muted-foreground/40")}>{q.label}</span>
                <span className="shrink-0 text-muted-foreground text-xs">{q.at}</span>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}
