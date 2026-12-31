"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { ChevronDownIcon, TriangleAlertIcon, XIcon } from "@/components/base/icons";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface IncidentUpdate {
  at: string;
  text: string;
}

export interface IncidentBannerProps {
  title: string;
  /** Minutes since it started, when the page opened. It counts on from there. */
  minutesAgo: number;
  /** Places or services affected. */
  affected: string[];
  /** Newest first. */
  updates: IncidentUpdate[];
  className?: string;
}

const since = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

/**
 * A banner for something going wrong right now, that you can put away
 * without losing track of it. Dismiss it and it shrinks into a small pill
 * in the corner that keeps the clock running; if a new update arrives,
 * the pill gets a dot until you open it again.
 */
export function IncidentBanner({ title, minutesAgo, affected, updates, className }: IncidentBannerProps) {
  const [mode, setMode] = React.useState<"banner" | "open" | "pill">("banner");
  const [minutes, setMinutes] = React.useState(minutesAgo);
  const [seen, setSeen] = React.useState(updates.length);
  const reduce = useReducedMotion();
  const unseen = mode === "pill" && updates.length > seen;

  React.useEffect(() => {
    const id = setInterval(() => setMinutes((m) => m + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const expand = () => {
    setSeen(updates.length);
    setMode("open");
  };

  return (
    <div className={cn("relative", className)}>
      <AnimatePresence initial={false} mode="popLayout">
        {mode === "pill" ? (
          <motion.button
            animate={{ opacity: 1, scale: 1 }}
            className="ml-auto flex items-center gap-2 rounded-full border border-warning/40 bg-card py-1 pr-3 pl-2 text-xs shadow-sm"
            exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
            initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
            key="pill"
            layoutId="incident"
            onClick={expand}
            transition={spring.snappy}
            type="button"
          >
            <span className="relative flex size-2">
              <span className="absolute inset-0 animate-ping rounded-full bg-warning/60 motion-reduce:animate-none" />
              <span className="relative size-2 rounded-full bg-warning" />
            </span>
            Incident · {since(minutes)}
            {unseen && <span className="rounded-full bg-chart-1 px-1.5 text-[10px] text-primary-foreground">New</span>}
          </motion.button>
        ) : (
          <motion.div
            animate={{ opacity: 1 }}
            className="overflow-hidden rounded-xl border border-warning/40 bg-warning/8"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            key="banner"
            layoutId="incident"
            transition={spring.snappy}
          >
            <div className="flex items-center gap-3 px-4 py-2.5">
              <TriangleAlertIcon className="size-4 shrink-0 text-warning" />
              <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-medium">{title}</span>
                <span className="text-muted-foreground text-xs">
                  {since(minutes)} · {affected.join(", ")}
                </span>
              </div>
              <button
                aria-expanded={mode === "open"}
                className="focus-ring flex h-6 items-center gap-1 rounded text-muted-foreground text-xs tabular-nums transition-colors hover:text-foreground"
                onClick={() => (mode === "open" ? setMode("banner") : expand())}
                type="button"
              >
                {updates.length} {updates.length === 1 ? "update" : "updates"}
                <ChevronDownIcon className={cn("size-3.5 transition-transform duration-(--duration-fast)", mode === "open" && "rotate-180")} variant="stroke" />
              </button>
              <button
                aria-label="Put the incident away"
                className="focus-ring -m-1 rounded p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                onClick={() => {
                  setSeen(updates.length);
                  setMode("pill");
                }}
                type="button"
              >
                <XIcon className="size-3.5" variant="stroke" />
              </button>
            </div>
            <AnimatePresence initial={false}>
              {mode === "open" && (
                <motion.ol
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden border-warning/30 border-t"
                  exit={{ height: 0, opacity: 0 }}
                  initial={{ height: 0, opacity: 0 }}
                  transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }}
                >
                  {updates.map((u, i) => (
                    <li className={cn("flex gap-3 px-4 py-2 text-sm", i > 0 && "text-muted-foreground")} key={`${u.at}-${u.text}`}>
                      <span className="w-12 shrink-0 font-mono text-xs tabular-nums">{u.at}</span>
                      <span>{u.text}</span>
                    </li>
                  ))}
                </motion.ol>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
