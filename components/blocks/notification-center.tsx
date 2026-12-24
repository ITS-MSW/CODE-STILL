"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { BellIcon } from "@/components/base/icons";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AppNotification {
  id: string;
  who: string;
  /** What happened, after the person's name. */
  text: string;
  at: string;
  /** Groups the list, like "Today" or "Earlier". */
  day: string;
  mention?: boolean;
  read?: boolean;
}

export interface NotificationCenterProps {
  notifications: AppNotification[];
  onOpenItem?: (id: string) => void;
  className?: string;
}

/**
 * The bell and what's behind it. The badge counts what's unread; opening it
 * shows everything grouped by day, or only mentions. Opening an item marks
 * it read, and Mark all read clears the dots one after another.
 */
export function NotificationCenter({ notifications, onOpenItem, className }: NotificationCenterProps) {
  const [items, setItems] = React.useState(notifications);
  const [view, setView] = React.useState<"all" | "mentions">("all");
  const reduce = useReducedMotion();
  const unread = items.filter((n) => !n.read).length;
  const shown = items.filter((n) => view === "all" || n.mention);
  const days = [...new Set(shown.map((n) => n.day))];

  const read = (id: string) => setItems((all) => all.map((n) => (n.id === id ? { ...n, read: true } : n)));
  const readAll = () => {
    const ids = items.filter((n) => !n.read).map((n) => n.id);
    ids.forEach((id, i) => setTimeout(() => read(id), reduce ? 0 : i * 60));
  };

  return (
    <Popover>
      <PopoverTrigger render={<Button aria-label={`Notifications, ${unread} unread`} className={cn("relative", className)} size="icon-lg" variant="ghost" />}>
        <BellIcon />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              animate={{ scale: 1 }}
              className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-medium text-[10px] text-primary-foreground tabular-nums ring-2 ring-background"
              exit={{ scale: 0 }}
              initial={reduce ? false : { scale: 0 }}
              key="badge"
              transition={spring.snappy}
            >
              {unread}
            </motion.span>
          )}
        </AnimatePresence>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-[22rem] flex-col gap-0 p-0">
        <header className="flex items-center gap-2 border-b px-4 py-2.5">
          <PopoverTitle className="font-semibold text-sm">Notifications</PopoverTitle>
          <button className="focus-ring ml-auto rounded text-muted-foreground text-xs hover:text-foreground disabled:opacity-40" disabled={unread === 0} onClick={readAll} type="button">
            Mark all read
          </button>
        </header>
        <div className="px-4 pt-2.5">
          <SegmentedControl aria-label="Show" className="w-full" onValueChange={(v) => v && setView(v as typeof view)} value={view}>
            <SegmentedControlItem className="flex-1" size="sm" value="all">
              All
            </SegmentedControlItem>
            <SegmentedControlItem className="flex-1" size="sm" value="mentions">
              Mentions
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {days.map((d) => (
            <section key={d}>
              <h3 className="px-2 pt-2 pb-1 text-muted-foreground text-xs">{d}</h3>
              <ul>
                {shown
                  .filter((n) => n.day === d)
                  .map((n) => (
                    <li key={n.id}>
                      <button
                        className="flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left hover:bg-accent/60"
                        onClick={() => {
                          read(n.id);
                          onOpenItem?.(n.id);
                        }}
                        type="button"
                      >
                        <GradientAvatar name={n.who} size="md" />
                        <span className="min-w-0 flex-1 text-sm">
                          <span className={cn(!n.read && "font-medium")}>{n.who}</span> <span className="text-muted-foreground">{n.text}</span>
                          <span className="block text-muted-foreground text-xs">{n.at}</span>
                        </span>
                        <AnimatePresence initial={false}>
                          {!n.read && (
                            <motion.span animate={{ scale: 1 }} aria-label="Unread" className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" exit={{ opacity: 0, scale: 0 }} initial={false} role="img" transition={spring.snappy} />
                          )}
                        </AnimatePresence>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
          {shown.length === 0 && <p className="py-8 text-center text-muted-foreground text-sm">Nothing here</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
