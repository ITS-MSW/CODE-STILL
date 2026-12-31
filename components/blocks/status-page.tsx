"use client";

import * as React from "react";
import { type UptimeDay, UptimeStrip } from "@/components/charts/uptime-strip";
import { CircleCheckIcon, TriangleAlertIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export interface StatusService {
  name: string;
  /** Places that depend on it. */
  places: string[];
  now: "up" | "slow" | "down";
  days: UptimeDay[];
}

export interface StatusPageProps {
  company: string;
  places: string[];
  services: StatusService[];
  className?: string;
}

const word = { down: "Down", slow: "Slow", up: "Working" } as const;
const dot = { down: "bg-destructive", slow: "bg-warning", up: "bg-success" } as const;

/** Where an arrow, Home or End lands in a row of `count` radios, wrapping at the ends; null for any other key. */
function radioStep(key: string, from: number, count: number) {
  if (key === "ArrowRight" || key === "ArrowDown") return (from + 1) % count;
  if (key === "ArrowLeft" || key === "ArrowUp") return (from - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

/**
 * A status page that answers "does this affect me?" first. Pick your
 * place and the headline speaks for it alone, the services you rely on
 * come to the top and the rest step back, with each one's last 60 days
 * a keystroke away.
 */
export function StatusPage({ company, places, services, className }: StatusPageProps) {
  const [place, setPlace] = React.useState<string | null>(null);
  const mine = (s: StatusService) => !place || s.places.includes(place);
  const relevant = services.filter(mine);
  const worst = relevant.some((s) => s.now === "down") ? "down" : relevant.some((s) => s.now === "slow") ? "slow" : "up";
  const ordered = services.toSorted((a, b) => Number(mine(b)) - Number(mine(a)));
  const trouble = relevant.filter((s) => s.now !== "up");

  return (
    <div className={cn("flex flex-col gap-5", className)}>
      <div
        aria-live="polite"
        className={cn(
          "flex items-center gap-3 rounded-2xl border p-5 transition-colors duration-(--duration-slow)",
          worst === "up" ? "border-success/30 bg-success/8" : worst === "slow" ? "border-warning/40 bg-warning/8" : "border-destructive/40 bg-destructive/8",
        )}
      >
        {worst === "up" ? <CircleCheckIcon className="size-6 shrink-0 text-success" /> : <TriangleAlertIcon className={cn("size-6 shrink-0", worst === "slow" ? "text-warning" : "text-destructive")} />}
        <div className="flex flex-col gap-0.5">
          <p className="font-semibold tracking-tight">
            {place ?? company}: {worst === "up" ? "everything is working" : `${trouble.map((s) => s.name.toLowerCase()).join(" and ")} ${trouble.length === 1 ? "is" : "are"} ${word[worst].toLowerCase()}`}
          </p>
          <p className="text-muted-foreground text-sm">{place ? `${relevant.length} ${relevant.length === 1 ? "service matters" : "services matter"} here.` : "Pick your location to see only what affects you."}</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Your location">
        {[null, ...places].map((p, i, all) => (
          <button
            aria-checked={place === p}
            className={cn(
              "focus-ring rounded-full border px-3 py-1 text-sm transition-colors",
              place === p ? "border-foreground bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
            )}
            key={p ?? "all"}
            onClick={() => setPlace(p)}
            onKeyDown={(event) => {
              // A radio group moves the pick with the arrows; Tab enters and leaves on the picked chip.
              const to = radioStep(event.key, i, all.length);
              if (to === null) return;
              event.preventDefault();
              setPlace(all[to] ?? null);
              const chips = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
              chips?.[to]?.focus();
            }}
            role="radio"
            tabIndex={place === p ? 0 : -1}
            type="button"
          >
            {p ?? "Everywhere"}
          </button>
        ))}
      </div>

      <ul className="flex flex-col divide-y rounded-2xl border bg-card">
        {ordered.map((s) => (
          <li className={cn("flex flex-col gap-2 p-4 transition-opacity duration-(--duration-base)", !mine(s) && "opacity-40")} key={s.name}>
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium" title={s.name}>
                {s.name}
              </span>
              <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-muted-foreground text-xs">
                <span className={cn("size-2 shrink-0 rounded-full", dot[s.now])} />
                {word[s.now]}
              </span>
            </div>
            <UptimeStrip days={s.days} service="Last 60 days" />
          </li>
        ))}
      </ul>
    </div>
  );
}
