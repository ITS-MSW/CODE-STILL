"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CalendarDaysIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  HouseIcon,
  InboxIcon,
  LogOutIcon,
  MenuIcon,
  PanelsTopLeftIcon,
  PlusIcon,
  ReceiptIcon,
  SearchIcon,
  SettingsIcon,
  StarIcon,
  UserIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuItemIcon, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { type AppNotification, NotificationCenter } from "@/components/blocks/notification-center";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ShellLayout = "sidebar" | "topbar" | "split";

export interface ShellRow {
  id: string;
  title: string;
  meta: string;
  trailing?: string;
}

export interface ShellPlace {
  id: string;
  name: string;
  icon: "home" | "inbox" | "members" | "bookings" | "invoices" | "settings";
  count?: number;
  rows?: ShellRow[];
}

export interface ShellRecord {
  id: string;
  title: string;
  meta: string;
}

export interface AppShellProps {
  workspace: string;
  /** Every workspace the person belongs to, for the switcher. */
  workspaces: string[];
  user: string;
  places: ShellPlace[];
  records: ShellRecord[];
  /** Record ids pinned to the sidebar. */
  favorites: string[];
  notifications: AppNotification[];
  className?: string;
}

const ICON = { bookings: CalendarDaysIcon, home: HouseIcon, inbox: InboxIcon, invoices: ReceiptIcon, members: UsersIcon, settings: SettingsIcon };
const MIN_W = 184;
const MAX_W = 320;
const RAIL_W = 56;

type Command = { id: string; group: string; label: string; hint?: string; run: () => void; Icon?: typeof HouseIcon };

/**
 * One app, three shells: a sidebar, a top bar, or a split list and detail,
 * with the same regions moving to their new places. The sidebar resizes by
 * its edge, folds to a rail with ⌘B and keeps pinned records; ⌘K opens a
 * command menu, G then a letter jumps to a place, and back and forward
 * remember where you were. On a phone the sidebar becomes a drawer.
 */
export function AppShell({ workspace: initialWorkspace, workspaces, user, places, records, favorites: initialFavorites, notifications, className }: AppShellProps) {
  const reduce = useReducedMotion();
  const t = reduce ? { duration: 0 } : spring.smooth;
  const [layout, setLayout] = React.useState<ShellLayout>("sidebar");
  const [rail, setRail] = React.useState(false);
  const [width, setWidth] = React.useState(224);
  const [dragging, setDragging] = React.useState(false);
  const [workspace, setWorkspace] = React.useState(initialWorkspace);
  const [history, setHistory] = React.useState<string[]>([places[1]?.id ?? places[0]?.id ?? ""]);
  const [at, setAt] = React.useState(0);
  const [record, setRecord] = React.useState(records[0]?.id);
  const [open, setOpen] = React.useState<string | null>(null);
  const [favorites, setFavorites] = React.useState(initialFavorites);
  const [favOpen, setFavOpen] = React.useState(true);
  const [palette, setPalette] = React.useState(false);
  const [paletteQuery, setPaletteQuery] = React.useState("");
  const [paletteAt, setPaletteAt] = React.useState(0);
  const [drawer, setDrawer] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [chord, setChord] = React.useState(false);
  const [notice, setNotice] = React.useState<{ id: number; text: string } | null>(null);
  const root = React.useRef<HTMLDivElement>(null);

  const place = history[at] ?? places[0]?.id ?? "";
  const currentPlace = places.find((p) => p.id === place);
  const side = layout !== "topbar";
  const narrow = side && rail;
  const current = records.find((r) => r.id === record);
  const openRow = currentPlace?.rows?.find((r) => r.id === open);

  const say = (text: string) => setNotice((n) => ({ id: (n?.id ?? 0) + 1, text }));

  // One go-to letter per place: the first letter of its name not taken yet.
  const goKeys = new Map<string, string>();
  for (const p of places) {
    const letter = [...p.name.toLowerCase()].find((ch) => /[a-z]/.test(ch) && ![...goKeys.values()].includes(ch));
    if (letter) goKeys.set(p.id, letter);
  }

  const goTo = (id: string) => {
    setDrawer(false);
    setOpen(null);
    if (id === place) return;
    setHistory((h) => [...h.slice(0, at + 1), id]);
    setAt((a) => a + 1);
    setLoading(true);
  };
  const back = () => at > 0 && (setAt(at - 1), setLoading(true));
  const forward = () => at < history.length - 1 && (setAt(at + 1), setLoading(true));

  React.useEffect(() => {
    if (!loading) return;
    const id = setTimeout(() => setLoading(false), 320);
    return () => clearTimeout(id);
  }, [loading]);

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 2800);
    return () => clearTimeout(id);
  }, [notice]);

  React.useEffect(() => {
    if (!chord) return;
    const id = setTimeout(() => setChord(false), 1200);
    return () => clearTimeout(id);
  }, [chord]);

  /* ----- resizing the sidebar by its edge ----- */
  const startResize = (event: React.PointerEvent) => {
    if (narrow) return;
    event.preventDefault();
    const startX = event.clientX;
    const startW = width;
    setDragging(true);
    const onMove = (e: PointerEvent) => {
      const next = startW + e.clientX - startX;
      // Dragging well past the minimum folds it to a rail, like most desktop apps.
      if (next < MIN_W - 60) {
        setRail(true);
        return;
      }
      setRail(false);
      setWidth(Math.max(MIN_W, Math.min(MAX_W, next)));
    };
    const onUp = () => {
      setDragging(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  /* ----- commands ----- */
  const commands: Command[] = [
    ...places.map((p) => ({ group: "Go to", hint: `G ${(goKeys.get(p.id) ?? "").toUpperCase()}`, Icon: ICON[p.icon], id: `go-${p.id}`, label: p.name, run: () => goTo(p.id) })),
    ...records.map((r) => ({
      group: "Members",
      id: `rec-${r.id}`,
      label: r.title,
      run: () => {
        setLayout("split");
        setRecord(r.id);
      },
    })),
    { group: "Actions", hint: "C", Icon: PlusIcon, id: "new-booking", label: "New booking", run: () => say("New booking") },
    { group: "Actions", hint: "⌘B", Icon: PanelsTopLeftIcon, id: "rail", label: rail ? "Expand sidebar" : "Fold sidebar", run: () => setRail((r) => !r) },
    ...(["sidebar", "topbar", "split"] as ShellLayout[])
      .filter((l) => l !== layout)
      .map((l) => ({ group: "Actions", id: `layout-${l}`, label: `Switch to ${l === "topbar" ? "top bar" : l} layout`, run: () => setLayout(l) })),
  ];
  const pq = paletteQuery.trim().toLowerCase();
  const shownCommands = commands.filter((c) => !pq || c.label.toLowerCase().includes(pq) || c.group.toLowerCase().includes(pq));

  const closePalette = () => {
    setPalette(false);
    // Hand focus back to the shell so its shortcuts keep working.
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };

  const runCommand = (c: Command | undefined) => {
    if (!c) return;
    closePalette();
    setPaletteQuery("");
    c.run();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const mod = event.metaKey || event.ctrlKey;
    const key = event.key.toLowerCase();
    if (mod && key === "k") {
      event.preventDefault();
      setPalette((p) => !p);
      setPaletteAt(0);
    } else if (mod && key === "b") {
      event.preventDefault();
      setRail((r) => !r);
    } else if (mod && event.key === "[") {
      event.preventDefault();
      back();
    } else if (mod && event.key === "]") {
      event.preventDefault();
      forward();
    } else if (typing(event.target) || mod || palette) {
      return;
    } else if (chord) {
      const target = places.find((p) => goKeys.get(p.id) === key);
      setChord(false);
      if (target) {
        event.preventDefault();
        goTo(target.id);
      }
    } else if (key === "g") {
      setChord(true);
    } else if (key === "c") {
      event.preventDefault();
      say("New booking");
    } else if (event.key === "Escape") {
      if (open) setOpen(null);
      else if (drawer) setDrawer(false);
    }
  };

  const favRecords = favorites.map((id) => records.find((r) => r.id === id)).filter((r): r is ShellRecord => !!r);

  const navBody = (compact: boolean) => (
    <>
      {/* Workspace switcher */}
      <Menu>
        <MenuTrigger
          render={
            <button
              className={cn("focus-ring flex h-9 shrink-0 items-center gap-2 rounded-md px-1.5 text-left hover:bg-background/60", compact && "justify-center px-0")}
              title={compact ? workspace : undefined}
              type="button"
            />
          }
        >
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary font-semibold text-primary-foreground text-xs">{workspace[0]}</span>
          {!compact && (
            <>
              <span className="min-w-0 flex-1 truncate font-semibold text-sm">{workspace}</span>
              <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" variant="stroke" />
            </>
          )}
        </MenuTrigger>
        <MenuContent className="w-56">
          <MenuGroup>
            <MenuGroupLabel>Workspaces</MenuGroupLabel>
            {workspaces.map((w) => (
              <MenuItem
                key={w}
                onSelect={() => {
                  setWorkspace(w);
                  if (w !== workspace) say(`Switched to ${w}`);
                }}
              >
                <MenuItemIcon>
                  <span className="flex size-4 items-center justify-center rounded bg-primary/15 font-semibold text-[10px] text-primary">{w[0]}</span>
                </MenuItemIcon>
                {w}
                {w === workspace && <CheckIcon className="ml-auto size-3.5" variant="stroke" />}
              </MenuItem>
            ))}
          </MenuGroup>
          <MenuSeparator />
          <MenuItem onSelect={() => say("New workspace")}>
            <MenuItemIcon>
              <PlusIcon />
            </MenuItemIcon>
            New workspace
          </MenuItem>
        </MenuContent>
      </Menu>

      {/* Search and new */}
      <div className={cn("flex shrink-0 gap-1", compact ? "flex-col" : "items-center")}>
        <button
          className={cn("focus-ring flex h-8 items-center gap-2 rounded-md border bg-background px-2 text-muted-foreground text-sm hover:text-foreground", compact ? "justify-center" : "min-w-0 flex-1")}
          onClick={() => {
            setPalette(true);
            setPaletteAt(0);
            setDrawer(false);
          }}
          title={compact ? "Search ⌘K" : undefined}
          type="button"
        >
          <SearchIcon className="size-3.5 shrink-0" variant="stroke" />
          {!compact && (
            <>
              <span className="truncate">Search</span>
              <Kbd className="ml-auto">⌘K</Kbd>
            </>
          )}
        </button>
        <Menu>
          <MenuTrigger render={<Button aria-label="New" className={cn("shrink-0", compact && "w-full")} size="icon-sm" title="New (C)" variant="outline" />}>
            <PlusIcon className="size-3.5" variant="stroke" />
          </MenuTrigger>
          <MenuContent className="w-48">
            {["Booking", "Member", "Invoice", "Doc"].map((n) => (
              <MenuItem key={n} onSelect={() => say(`New ${n.toLowerCase()}`)}>
                {n}
                {n === "Booking" && <Kbd className="ml-auto">C</Kbd>}
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
      </div>

      {/* Places */}
      <div className="flex flex-col gap-0.5">
        {places.map((p) => {
          const Icon = ICON[p.icon];
          const on = place === p.id;
          return (
            <button
              aria-current={on ? "page" : undefined}
              aria-label={compact ? p.name : undefined}
              className={cn("focus-ring relative flex h-8 shrink-0 items-center gap-2 rounded-md px-2 text-sm transition-colors", on ? "text-foreground" : "text-muted-foreground hover:text-foreground", compact && "justify-center px-0")}
              key={p.id}
              onClick={() => goTo(p.id)}
              title={compact ? p.name : undefined}
              type="button"
            >
              {on && <motion.span className="absolute inset-0 rounded-md bg-background shadow-xs" layoutId="shell-place" transition={t} />}
              <Icon className="relative size-4 shrink-0" />
              {!compact && <span className="relative truncate">{p.name}</span>}
              {p.count ? (
                compact ? (
                  <span className="absolute top-1 right-1 size-1.5 rounded-full bg-primary" />
                ) : (
                  <span className="relative ml-auto font-mono text-2xs tabular-nums">{p.count}</span>
                )
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Favorites */}
      {!compact && (
        <div className="flex flex-col gap-0.5">
          <button className="flex h-6 items-center gap-1 px-2 text-muted-foreground text-xs hover:text-foreground" onClick={() => setFavOpen((o) => !o)} type="button">
            <ChevronRightIcon className={cn("size-3 transition-transform duration-(--duration-fast)", favOpen && "rotate-90")} variant="stroke" />
            Favorites
          </button>
          <AnimatePresence initial={false}>
            {favOpen && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="flex flex-col gap-0.5 overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                {favRecords.length === 0 && <p className="px-2 py-1 text-muted-foreground text-xs">Star a member to pin it here.</p>}
                {favRecords.map((r) => (
                  <div className="group flex items-center" key={r.id}>
                    <button
                      className={cn("focus-ring flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 text-left text-sm", layout === "split" && record === r.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                      onClick={() => {
                        setLayout("split");
                        setRecord(r.id);
                        setDrawer(false);
                      }}
                      type="button"
                    >
                      <GradientAvatar name={r.title} size="xs" />
                      <span className="truncate">{r.title}</span>
                    </button>
                    <Button
                      aria-label={`Unpin ${r.title}`}
                      className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                      onClick={() => setFavorites((f) => f.filter((x) => x !== r.id))}
                      size="icon-xs"
                      variant="ghost"
                    >
                      <XIcon className="size-3" variant="stroke" />
                    </Button>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* You */}
      <Menu>
        <MenuTrigger
          render={<button className={cn("focus-ring mt-auto flex h-9 shrink-0 items-center gap-2 rounded-md px-1.5 text-left hover:bg-background/60", compact && "justify-center px-0")} type="button" />}
        >
          <GradientAvatar name={user} size="sm" />
          {!compact && <span className="truncate text-sm">{user}</span>}
        </MenuTrigger>
        <MenuContent className="w-52">
          <MenuItem onSelect={() => say("Your profile")}>
            <MenuItemIcon>
              <UserIcon />
            </MenuItemIcon>
            Profile
          </MenuItem>
          <MenuItem onSelect={() => goTo("settings")}>
            <MenuItemIcon>
              <SettingsIcon />
            </MenuItemIcon>
            Settings
            <Kbd className="ml-auto">G S</Kbd>
          </MenuItem>
          <MenuSeparator />
          <MenuItem onSelect={() => say("Signed out")}>
            <MenuItemIcon>
              <LogOutIcon />
            </MenuItemIcon>
            Sign out
          </MenuItem>
        </MenuContent>
      </Menu>
    </>
  );

  // Place-specific content, with a short skeleton while it "loads".
  const content = (
    <AnimatePresence initial={false} mode="wait">
      {loading ? (
        <motion.div animate={{ opacity: 1 }} className="flex flex-col gap-2" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0 }} key="loading" transition={{ duration: duration.fast }}>
          {[0, 1, 2, 3].map((i) => (
            <div className="flex items-center gap-3 rounded-lg px-3 py-2.5" key={i}>
              <span className="size-7 animate-pulse rounded-full bg-muted" />
              <span className="h-2.5 animate-pulse rounded-full bg-muted" style={{ width: `${46 - i * 6}%` }} />
              <span className="ml-auto h-2.5 w-12 animate-pulse rounded-full bg-muted" />
            </div>
          ))}
        </motion.div>
      ) : (
        <motion.div animate={{ opacity: 1, y: 0 }} className="flex flex-col" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0, y: 4 }} key={place} transition={{ duration: duration.fast, ease: ease.out }}>
          {(currentPlace?.rows ?? []).length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <SettingsIcon className="size-6 text-muted-foreground" />
              <p className="text-sm">Nothing here yet</p>
              <Button onClick={() => goTo(places[0]?.id ?? "")} size="xs" variant="outline">
                Back to {places[0]?.name}
              </Button>
            </div>
          ) : (
            <ul className="flex flex-col divide-y rounded-xl border bg-card">
              {currentPlace?.rows?.map((r) => (
                <li key={r.id}>
                  <button
                    className={cn("focus-ring flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors first:rounded-t-xl last:rounded-b-xl", open === r.id ? "bg-selected/60" : "hover:bg-accent/40")}
                    onClick={() => setOpen(open === r.id ? null : r.id)}
                    type="button"
                  >
                    <GradientAvatar name={r.meta.split(" · ").pop() ?? r.title} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm">{r.title}</span>
                      <span className="block truncate text-muted-foreground text-xs">{r.meta}</span>
                    </span>
                    {r.trailing && <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{r.trailing}</span>}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <SegmentedControl aria-label="Shell" onValueChange={(v) => v && setLayout(v as ShellLayout)} value={layout}>
          <SegmentedControlItem value="sidebar">Sidebar</SegmentedControlItem>
          <SegmentedControlItem value="topbar">Top bar</SegmentedControlItem>
          <SegmentedControlItem value="split">Split</SegmentedControlItem>
        </SegmentedControl>
        <p className="flex items-center gap-1.5 text-muted-foreground text-xs max-sm:hidden">
          <Kbd>⌘K</Kbd> commands <Kbd className="ml-2">⌘B</Kbd> fold <Kbd className="ml-2">G</Kbd>
          <span>then a letter</span>
        </p>
      </div>

      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the shell's shortcuts work while focus is inside it */}
      <div
        className={cn("relative grid min-h-[28rem] flex-1 overflow-hidden rounded-2xl border bg-background outline-none", side ? "md:grid-cols-[auto_1fr] md:bg-sidebar" : "grid-rows-[auto_1fr]", dragging && "cursor-col-resize select-none")}
        onKeyDown={onKeyDown}
        ref={root}
        tabIndex={-1}
      >
        <LayoutGroup>
          {side ? (
            <motion.nav
              animate={{ width: narrow ? RAIL_W : width }}
              aria-label="Places"
              className="relative flex flex-col gap-3 overflow-hidden bg-sidebar p-2 max-md:hidden"
              initial={false}
              key="side"
              transition={dragging ? { duration: 0 } : t}
            >
              {navBody(narrow)}
              {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- a pointer handle; ⌘B does the same from the keyboard */}
              <div
                aria-hidden
                className={cn("absolute inset-y-0 right-0 w-1.5 cursor-col-resize transition-colors hover:bg-primary/30", dragging && "bg-primary/40", narrow && "hidden")}
                onDoubleClick={() => setWidth(224)}
                onPointerDown={startResize}
                title="Drag to resize, double-click to reset"
              />
            </motion.nav>
          ) : (
            <motion.nav aria-label="Places" className="flex min-w-0 items-center gap-1 overflow-x-auto overflow-y-hidden border-b bg-sunken px-2 py-1.5" key="top" layout transition={t}>
              <span className="mr-2 flex shrink-0 items-center gap-2 px-1.5">
                <span className="flex size-6 items-center justify-center rounded-md bg-primary font-semibold text-primary-foreground text-xs">{workspace[0]}</span>
                <span className="font-semibold text-sm max-sm:hidden">{workspace}</span>
              </span>
              {places.map((p) => {
                const on = place === p.id;
                return (
                  <button
                    aria-current={on ? "page" : undefined}
                    className={cn("focus-ring relative flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm", on ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                    key={p.id}
                    onClick={() => goTo(p.id)}
                    type="button"
                  >
                    {on && <motion.span className="absolute inset-0 rounded-md bg-background shadow-xs" layoutId="shell-place" transition={t} />}
                    <span className="relative">{p.name}</span>
                    {p.count ? <span className="relative font-mono text-2xs text-muted-foreground tabular-nums">{p.count}</span> : null}
                  </button>
                );
              })}
              <button
                className="focus-ring ml-auto flex h-8 shrink-0 items-center gap-2 rounded-md px-2 text-muted-foreground text-sm hover:text-foreground"
                onClick={() => {
                  setPalette(true);
                  setPaletteAt(0);
                }}
                type="button"
              >
                <SearchIcon className="size-3.5" variant="stroke" />
                <Kbd className="max-sm:hidden">⌘K</Kbd>
              </button>
              <GradientAvatar className="shrink-0" name={user} size="sm" />
            </motion.nav>
          )}

          <motion.main className={cn("relative grid min-h-0 min-w-0", side && "md:my-1.5 md:mr-1.5 md:overflow-hidden md:rounded-xl md:border md:bg-background md:shadow-xs", layout === "split" ? "md:grid-cols-[15rem_1fr]" : "grid-cols-1")} layout transition={t}>
            {layout === "split" && (
              <motion.ul animate={{ opacity: 1 }} className="flex flex-col gap-0.5 overflow-y-auto border-r p-2 max-md:hidden" initial={reduce ? false : { opacity: 0 }}>
                {records.map((r) => (
                  <li className="group relative" key={r.id}>
                    <button
                      className={cn("focus-ring flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 pr-8 text-left", record === r.id ? "bg-selected/60" : "hover:bg-accent/60")}
                      onClick={() => setRecord(r.id)}
                      type="button"
                    >
                      <GradientAvatar name={r.title} size="sm" />
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-sm">{r.title}</span>
                        <span className="block truncate text-muted-foreground text-xs">{r.meta}</span>
                      </span>
                    </button>
                    <button
                      aria-label={favorites.includes(r.id) ? `Unpin ${r.title}` : `Pin ${r.title}`}
                      aria-pressed={favorites.includes(r.id)}
                      className={cn("absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 transition-opacity", favorites.includes(r.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-visible:opacity-100")}
                      onClick={() => setFavorites((f) => (f.includes(r.id) ? f.filter((x) => x !== r.id) : [...f, r.id]))}
                      type="button"
                    >
                      <StarIcon className={cn("size-3.5", favorites.includes(r.id) ? "text-status-amber" : "text-muted-foreground")} variant={favorites.includes(r.id) ? "fill" : "duotone"} />
                    </button>
                  </li>
                ))}
              </motion.ul>
            )}

            <motion.section className="flex min-h-0 min-w-0 flex-col" layout="position" transition={t}>
              <header className="flex h-12 shrink-0 items-center gap-1.5 border-b px-3">
                {side && (
                  <Button aria-label="Open menu" className="md:hidden" onClick={() => setDrawer(true)} size="icon-sm" variant="ghost">
                    <MenuIcon className="size-4" />
                  </Button>
                )}
                <Button aria-label="Back" disabled={at === 0} onClick={back} size="icon-sm" title="Back ⌘[" variant="ghost">
                  <ArrowLeftIcon className="size-3.5" variant="stroke" />
                </Button>
                <Button aria-label="Forward" disabled={at >= history.length - 1} onClick={forward} size="icon-sm" title="Forward ⌘]" variant="ghost">
                  <ArrowRightIcon className="size-3.5" variant="stroke" />
                </Button>
                <nav aria-label="Breadcrumb" className="ml-1 flex min-w-0 items-center gap-1 text-sm">
                  <span className="shrink-0 text-muted-foreground max-sm:hidden">{workspace}</span>
                  <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground/60 max-sm:hidden" variant="stroke" />
                  {layout === "split" ? (
                    <>
                      <span className="shrink-0 text-muted-foreground">Members</span>
                      <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground/60" variant="stroke" />
                      <span className="truncate">{current?.title}</span>
                    </>
                  ) : (
                    <span className="truncate">{currentPlace?.name}</span>
                  )}
                </nav>
                <div className="ml-auto flex items-center gap-1">
                  <NotificationCenter className="size-8" notifications={notifications} />
                </div>
              </header>

              <div className="relative min-h-0 flex-1 overflow-y-auto p-5">
                {layout === "split" ? (
                  <AnimatePresence initial={false} mode="wait">
                    <motion.div animate={{ opacity: 1, x: 0 }} className="flex flex-col gap-4" exit={{ opacity: 0 }} initial={reduce ? false : { opacity: 0, x: 8 }} key={record} transition={{ duration: duration.fast, ease: ease.out }}>
                      <div className="flex items-center gap-3">
                        <GradientAvatar name={current?.title ?? ""} size="xl" />
                        <div className="min-w-0">
                          <h1 className="truncate font-semibold text-lg tracking-tight">{current?.title}</h1>
                          <p className="text-muted-foreground text-sm">{current?.meta}</p>
                        </div>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {["Desks in use", "Bookings this month", "Open requests"].map((label, i) => (
                          <div className="rounded-xl border bg-card p-3" key={label}>
                            <p className="text-muted-foreground text-xs">{label}</p>
                            <p className="font-semibold text-lg tabular-nums">{[(current?.meta.match(/\d+/)?.[0] ?? "0"), 14, 2][i]}</p>
                          </div>
                        ))}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                ) : (
                  <>
                    <div className="mb-4 flex items-baseline gap-2">
                      <h1 className="font-semibold text-lg tracking-tight">{currentPlace?.name}</h1>
                      {currentPlace?.rows?.length ? <span className="text-muted-foreground text-sm tabular-nums">{currentPlace.rows.length}</span> : null}
                    </div>
                    {content}
                  </>
                )}
              </div>

              {/* Detail peek for a row */}
              <AnimatePresence>
                {openRow && layout !== "split" && (
                  <motion.aside
                    animate={{ opacity: 1, x: 0 }}
                    aria-label={openRow.title}
                    className="absolute inset-y-0 right-0 z-20 flex w-full max-w-xs flex-col gap-3 border-l bg-background p-4 shadow-xl"
                    exit={{ opacity: 0, x: 24 }}
                    initial={reduce ? false : { opacity: 0, x: 24 }}
                    transition={{ duration: duration.base, ease: ease.out }}
                  >
                    <div className="flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate font-medium text-sm">{openRow.title}</p>
                      <Button aria-label="Close" onClick={() => setOpen(null)} size="icon-xs" variant="ghost">
                        <XIcon className="size-3" variant="stroke" />
                      </Button>
                    </div>
                    <p className="text-muted-foreground text-sm">{openRow.meta}</p>
                    {openRow.trailing && <p className="font-semibold text-xl tabular-nums tracking-tight">{openRow.trailing}</p>}
                    <p className="mt-auto flex items-center gap-1 text-muted-foreground text-xs">
                      <Kbd>Esc</Kbd> close
                    </p>
                  </motion.aside>
                )}
              </AnimatePresence>
            </motion.section>
          </motion.main>
        </LayoutGroup>

        {/* Phone drawer */}
        <AnimatePresence>
          {drawer && side && (
            <>
              <motion.button
                animate={{ opacity: 1 }}
                aria-label="Close menu"
                className="absolute inset-0 z-30 bg-overlay md:hidden"
                exit={{ opacity: 0 }}
                initial={reduce ? false : { opacity: 0 }}
                onClick={() => setDrawer(false)}
                transition={{ duration: duration.fast }}
                type="button"
              />
              <motion.nav
                animate={{ x: 0 }}
                aria-label="Places"
                className="absolute inset-y-0 left-0 z-40 flex w-64 flex-col gap-3 border-r bg-sunken p-2 shadow-xl md:hidden"
                exit={{ x: "-100%" }}
                initial={reduce ? false : { x: "-100%" }}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                {navBody(false)}
              </motion.nav>
            </>
          )}
        </AnimatePresence>

        {/* Command menu */}
        <AnimatePresence>
          {palette && (
            <motion.div
              animate={{ opacity: 1 }}
              className="absolute inset-0 z-50 flex items-start justify-center bg-overlay/60 p-4 pt-16"
              exit={{ opacity: 0 }}
              initial={reduce ? false : { opacity: 0 }}
              onClick={(event) => event.target === event.currentTarget && closePalette()}
              onKeyDown={(event) => event.key === "Escape" && closePalette()}
              role="presentation"
              transition={{ duration: duration.fast }}
            >
              <motion.div
                animate={{ opacity: 1, scale: 1 }}
                aria-label="Commands"
                aria-modal
                className="flex max-h-80 w-full max-w-md flex-col overflow-hidden rounded-xl border bg-popover shadow-xl"
                exit={{ opacity: 0, scale: 0.98 }}
                initial={reduce ? false : { opacity: 0, scale: 0.98 }}
                role="dialog"
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <label className="flex items-center gap-2 border-b px-3">
                  <SearchIcon className="size-4 text-muted-foreground" variant="stroke" />
                  <input
                    aria-label="Search commands"
                    className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                    onChange={(event) => {
                      setPaletteQuery(event.target.value);
                      setPaletteAt(0);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                        event.preventDefault();
                        if (shownCommands.length) setPaletteAt((i) => (i + (event.key === "ArrowDown" ? 1 : shownCommands.length - 1)) % shownCommands.length);
                      } else if (event.key === "Enter") {
                        event.preventDefault();
                        runCommand(shownCommands[paletteAt]);
                      } else if (event.key === "Escape") {
                        event.preventDefault();
                        closePalette();
                      }
                    }}
                    placeholder="Go to, find a member, or run an action"
                    ref={focusOnMount}
                    value={paletteQuery}
                  />
                  <Kbd>Esc</Kbd>
                </label>
                <div className="min-h-0 overflow-y-auto p-1" role="listbox">
                  {shownCommands.length === 0 && <p className="px-3 py-6 text-center text-muted-foreground text-sm">No commands match “{paletteQuery}”</p>}
                  {shownCommands.map((c, i) => (
                    <React.Fragment key={c.id}>
                      {(i === 0 || shownCommands[i - 1]?.group !== c.group) && <p className="px-2 pt-2 pb-1 text-muted-foreground text-xs">{c.group}</p>}
                      <button
                        aria-selected={i === paletteAt}
                        className={cn("flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-left text-sm", i === paletteAt ? "bg-accent" : "hover:bg-accent/60")}
                        onClick={() => runCommand(c)}
                        onMouseEnter={() => setPaletteAt(i)}
                        role="option"
                        type="button"
                      >
                        {c.Icon ? <c.Icon className="size-3.5 text-muted-foreground" /> : <GradientAvatar name={c.label} size="xs" />}
                        <span className="truncate">{c.label}</span>
                        {c.hint && <span className="ml-auto font-mono text-muted-foreground text-xs">{c.hint}</span>}
                      </button>
                    </React.Fragment>
                  ))}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Go-to chord hint and notices */}
        <AnimatePresence>
          {(chord || notice) && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-3 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
              exit={{ opacity: 0, y: 6 }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key={chord ? "chord" : notice?.id}
              role="status"
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {chord ? (
                <>
                  <Kbd>G</Kbd> then{" "}
                  {places.map((p) => (
                    <span className="text-muted-foreground" key={p.id}>
                      <Kbd>{(goKeys.get(p.id) ?? "").toUpperCase()}</Kbd> {p.name.toLowerCase()}
                    </span>
                  ))}
                </>
              ) : (
                notice?.text
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));
const focusOnMount = (el: HTMLInputElement | null) => el?.focus();
