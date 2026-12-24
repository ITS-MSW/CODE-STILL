"use client";

import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  CalendarDaysIcon,
  HouseIcon,
  InboxIcon,
  PanelsTopLeftIcon,
  ReceiptIcon,
  SearchIcon,
  SettingsIcon,
  UsersIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ShellLayout = "sidebar" | "topbar" | "split";

export interface ShellPlace {
  id: string;
  name: string;
  icon: "home" | "inbox" | "members" | "bookings" | "invoices" | "settings";
  count?: number;
}

export interface ShellRecord {
  id: string;
  title: string;
  meta: string;
}

export interface AppShellProps {
  workspace: string;
  user: string;
  places: ShellPlace[];
  records: ShellRecord[];
  className?: string;
}

const ICON = { bookings: CalendarDaysIcon, home: HouseIcon, inbox: InboxIcon, invoices: ReceiptIcon, members: UsersIcon, settings: SettingsIcon };

/**
 * One app, three shells. Switch between a sidebar, a top bar and a split
 * view with a list and a detail pane: the same regions move to their new
 * places instead of being redrawn. The sidebar folds to a rail with ⌘B.
 */
export function AppShell({ workspace, user, places, records, className }: AppShellProps) {
  const [layout, setLayout] = React.useState<ShellLayout>("sidebar");
  const [rail, setRail] = React.useState(false);
  const [place, setPlace] = React.useState(places[1]?.id ?? places[0]?.id);
  const [record, setRecord] = React.useState(records[0]?.id);
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : spring.smooth;
  const side = layout !== "topbar";
  const narrow = side && rail;
  const current = records.find((r) => r.id === record);

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl aria-label="Shell" onValueChange={(v) => v && setLayout(v as ShellLayout)} value={layout}>
          <SegmentedControlItem value="sidebar">Sidebar</SegmentedControlItem>
          <SegmentedControlItem value="topbar">Top bar</SegmentedControlItem>
          <SegmentedControlItem value="split">Split</SegmentedControlItem>
        </SegmentedControl>
        {side && (
          <button className="focus-ring flex items-center gap-1.5 rounded-md px-2 py-1 text-muted-foreground text-xs hover:text-foreground" onClick={() => setRail((r) => !r)} type="button">
            {rail ? "Expand" : "Fold to a rail"} <Kbd>⌘B</Kbd>
          </button>
        )}
      </div>

      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- ⌘B folds the sidebar while focus is in the app */}
      <div
        className={cn("grid min-h-[28rem] flex-1 overflow-hidden rounded-2xl border bg-background", side ? "grid-cols-[auto_1fr]" : "grid-rows-[auto_1fr]")}
        onKeyDown={(event) => {
          if (event.key.toLowerCase() === "b" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            setRail((r) => !r);
          }
        }}
      >
        <LayoutGroup>
          <motion.nav
            aria-label="Places"
            className={cn("flex gap-1 bg-sunken p-2", side ? "flex-col border-r" : "items-center border-b")}
            layout
            style={{ width: side ? (narrow ? 56 : 208) : "auto" }}
            transition={t}
          >
            <motion.div className={cn("flex items-center gap-2 px-1.5", side ? "mb-2 h-8" : "mr-3 h-8")} layout="position" transition={t}>
              <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                <PanelsTopLeftIcon className="size-3.5" />
              </span>
              {!narrow && <span className="truncate font-semibold text-sm">{workspace}</span>}
            </motion.div>
            {places.map((p) => {
              const Icon = ICON[p.icon];
              const on = place === p.id;
              return (
                <motion.button
                  aria-current={on ? "page" : undefined}
                  aria-label={narrow ? p.name : undefined}
                  className={cn(
                    "focus-ring relative flex h-8 shrink-0 items-center gap-2 rounded-md px-2 text-sm transition-colors",
                    on ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    narrow && "justify-center",
                  )}
                  key={p.id}
                  layout="position"
                  onClick={() => setPlace(p.id)}
                  title={narrow ? p.name : undefined}
                  transition={t}
                  type="button"
                >
                  {on && <motion.span className="absolute inset-0 rounded-md bg-background shadow-xs" layoutId="shell-place" transition={t} />}
                  <Icon className="relative size-4 shrink-0" />
                  {!narrow && <span className="relative truncate">{p.name}</span>}
                  {!narrow && p.count ? <span className="relative ml-auto font-mono text-2xs tabular-nums">{p.count}</span> : null}
                </motion.button>
              );
            })}
            <motion.div className={cn("flex items-center gap-2 px-1.5", side ? "mt-auto h-8" : "ml-auto h-8")} layout="position" transition={t}>
              <GradientAvatar name={user} size="sm" />
              {!narrow && <span className="truncate text-sm">{user}</span>}
            </motion.div>
          </motion.nav>

          <motion.main className={cn("grid min-h-0 min-w-0", layout === "split" ? "grid-cols-[15rem_1fr]" : "grid-cols-1")} layout transition={t}>
            {layout === "split" && (
              <motion.ul animate={{ opacity: 1 }} className="flex flex-col gap-0.5 overflow-y-auto border-r p-2" initial={reduce ? false : { opacity: 0 }}>
                {records.map((r) => (
                  <li key={r.id}>
                    <button
                      className={cn("focus-ring flex w-full flex-col rounded-md px-2.5 py-2 text-left", record === r.id ? "bg-selected/60" : "hover:bg-accent/60")}
                      onClick={() => setRecord(r.id)}
                      type="button"
                    >
                      <span className="truncate font-medium text-sm">{r.title}</span>
                      <span className="truncate text-muted-foreground text-xs">{r.meta}</span>
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}
            <motion.section className="flex min-w-0 flex-col gap-4 overflow-hidden p-5" layout="position" transition={t}>
              <div className="flex items-center gap-3">
                <h1 className="font-semibold text-lg tracking-tight">{layout === "split" ? current?.title : places.find((p) => p.id === place)?.name}</h1>
                <label className="ml-auto flex h-8 w-56 items-center gap-2 rounded-md border bg-sunken px-2.5 text-muted-foreground text-sm max-md:hidden">
                  <SearchIcon className="size-3.5" variant="stroke" />
                  <input aria-label="Search" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" placeholder="Search" />
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <div className="flex h-20 flex-col justify-between rounded-xl border bg-card p-3" key={i}>
                    <span className="h-2 w-16 rounded-full bg-muted" />
                    <span className="h-4 w-24 rounded-full bg-muted-foreground/20" />
                  </div>
                ))}
              </div>
              <div className="flex flex-1 flex-col gap-2 rounded-xl border bg-card p-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div className="flex items-center gap-3" key={i}>
                    <span className="size-6 rounded-full bg-muted" />
                    <span className="h-2 flex-1 rounded-full bg-muted" style={{ maxWidth: `${70 - i * 8}%` }} />
                    <span className="h-2 w-12 rounded-full bg-muted" />
                  </div>
                ))}
              </div>
            </motion.section>
          </motion.main>
        </LayoutGroup>
      </div>
    </div>
  );
}
