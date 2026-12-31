"use client";

import type * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { RelativeTime } from "@/components/base/relative-time";
import { cn } from "@/lib/utils";

export interface Activity {
  id: string;
  actor: string;
  /** What happened, after the actor's name: "signed the contract". */
  action: React.ReactNode;
  at: Date;
  /** An icon instead of the actor's avatar, for system events. */
  icon?: React.ReactNode;
  /** A quoted note or comment under the line. */
  note?: string;
}

/** A record's history, newest first, on a quiet timeline rail. */
export function ActivityFeed({ items, className }: { items: Activity[]; className?: string }) {
  return (
    <ol className={cn("relative grid w-full gap-5", className)}>
      {items.length > 1 && <span aria-hidden className="absolute top-3 bottom-3 left-3 w-px bg-border" />}
      {items.map((item) => (
        <li className="relative flex gap-3" key={item.id}>
          <span className="relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full bg-card ring-4 ring-card">
            {item.icon ? (
              <span className="flex size-6 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-3.5">
                {item.icon}
              </span>
            ) : (
              <GradientAvatar name={item.actor} size="sm" />
            )}
          </span>
          <div className="grid min-w-0 flex-1 gap-1.5 pt-0.5">
            <p className="text-pretty text-muted-foreground text-sm [overflow-wrap:anywhere]">
              <span className="font-medium text-foreground">{item.actor}</span> {item.action}
              <span aria-hidden> · </span>
              <RelativeTime className="whitespace-nowrap text-xs tabular-nums" date={item.at} />
            </p>
            {item.note && <p className="whitespace-pre-line text-pretty rounded-lg border bg-background px-3 py-2 text-sm [overflow-wrap:anywhere]">
                {item.note}
              </p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
