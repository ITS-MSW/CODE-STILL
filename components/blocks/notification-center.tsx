"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArchiveIcon, BellIcon, CheckCheckIcon, MailIcon, MailOpenIcon, RotateCcwIcon } from "@/components/base/icons";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface AppNotification {
  id: string;
  /** Who did it. Leave it out for a notice from the app itself: the text then reads alone. */
  who?: string;
  /** What happened, after the person's name. */
  text: string;
  at: string;
  /** Groups the list, like "Today" or "Earlier". */
  day: string;
  mention?: boolean;
  read?: boolean;
  /** Archived items leave All and Mentions and wait under Archived. */
  archived?: boolean;
  /** Where opening it goes. The item renders as a link and the panel closes. */
  href?: string;
  /** Shown in place of the person's avatar, for notices from the system. */
  icon?: React.ReactNode;
}

export interface NotificationCenterProps {
  /** Pass the host's copy back after each callback: the list follows it whenever an id, read or archived changes. */
  notifications: AppNotification[];
  /** An item was opened, by id. */
  onOpenItem?: (id: string) => void;
  /** An item was opened. With `href`, call `event.preventDefault()` to route in the app instead. */
  onOpen?: (item: AppNotification, event: React.MouseEvent) => void;
  /** Items were marked read or unread: by opening one, its own toggle, or U. */
  onRead?: (ids: string[], read: boolean) => void;
  /** Mark all read: every item, archived ones too, is now read. */
  onReadAll?: () => void;
  /** Items were archived. */
  onArchive?: (ids: string[]) => void;
  /** Archived items came back, from Archived or from Undo. */
  onRestore?: (ids: string[]) => void;
  className?: string;
}

type View = "all" | "mentions" | "archived";

/** What the list follows: a host passing the same state back changes nothing. */
const signature = (list: AppNotification[]) => list.map((n) => `${n.id}:${n.read ? 1 : 0}${n.archived ? 1 : 0}`).join("|");

/** The next or previous row in the panel, for arrow keys and after archiving. */
function rowNear(from: HTMLElement, step: 1 | -1) {
  const rows = [...(from.closest("[data-notifications]")?.querySelectorAll<HTMLElement>("[data-notification]") ?? [])];
  const i = rows.indexOf(from);
  return i < 0 ? null : (rows[i + step] ?? null);
}

/**
 * The bell and what's behind it. The badge counts what's unread; opening it
 * shows everything grouped by day, only mentions, or what was archived.
 * Opening an item marks it read; each row can be marked unread or archived
 * with an undo, and Mark all read clears the dots one after another. In the
 * list, arrow keys move, U toggles read and E archives or restores.
 */
export function NotificationCenter({ notifications, onOpenItem, onOpen, onRead, onReadAll, onArchive, onRestore, className }: NotificationCenterProps) {
  const [items, setItems] = React.useState(notifications);
  const [synced, setSynced] = React.useState(() => signature(notifications));
  const [view, setView] = React.useState<View>("all");
  const [open, setOpen] = React.useState(false);
  const [notice, setNotice] = React.useState<{ key: number; ids: string[] } | null>(null);
  const reduce = useReducedMotion();

  // A host that stores the changes passes them back: follow its copy.
  const incoming = signature(notifications);
  if (incoming !== synced) {
    setSynced(incoming);
    setItems(notifications);
  }

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(id);
  }, [notice]);

  const live = items.filter((n) => !n.archived);
  const unread = live.filter((n) => !n.read).length;
  const archivedCount = items.length - live.length;
  const shown = items.filter((n) => (view === "archived" ? n.archived : !n.archived && (view === "all" || n.mention)));
  const days = [...new Set(shown.map((n) => n.day))];

  const patch = (ids: string[], change: Partial<AppNotification>) => setItems((all) => all.map((n) => (ids.includes(n.id) ? { ...n, ...change } : n)));
  const setRead = (ids: string[], read: boolean) => {
    if (!ids.length) return;
    patch(ids, { read });
    onRead?.(ids, read);
  };
  const readAll = () => {
    const ids = items.filter((n) => !n.read).map((n) => n.id);
    ids.forEach((id, i) => setTimeout(() => patch([id], { read: true }), reduce ? 0 : i * 60));
    onReadAll?.();
  };
  const archive = (ids: string[]) => {
    patch(ids, { archived: true });
    setNotice((n) => ({ ids, key: (n?.key ?? 0) + 1 }));
    onArchive?.(ids);
  };
  const restore = (ids: string[]) => {
    patch(ids, { archived: false });
    onRestore?.(ids);
  };
  /** Archive or restore a row, and keep keyboard focus in the list. */
  const leave = (n: AppNotification, row: HTMLElement | null) => {
    const next = row && (rowNear(row, 1) ?? rowNear(row, -1));
    if (n.archived) restore([n.id]);
    else archive([n.id]);
    if (next) requestAnimationFrame(() => next.focus());
  };

  const openItem = (n: AppNotification, event: React.MouseEvent) => {
    if (!n.read) setRead([n.id], true);
    onOpen?.(n, event);
    onOpenItem?.(n.id);
    if (n.href) setOpen(false);
  };

  const onRowKey = (n: AppNotification) => (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.toLowerCase();
    if (key === "arrowdown" || key === "arrowup") {
      event.preventDefault();
      rowNear(event.currentTarget, key === "arrowdown" ? 1 : -1)?.focus();
    } else if (key === "u" && !n.archived) {
      event.preventDefault();
      setRead([n.id], !n.read);
    } else if (key === "e") {
      event.preventDefault();
      leave(n, event.currentTarget);
    }
  };

  return (
    <Popover
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNotice(null);
      }}
      open={open}
    >
      <PopoverTrigger render={<Button aria-label={`Notifications, ${unread} unread`} className={cn("relative", className)} size="icon-lg" variant="ghost" />}>
        <BellIcon />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-medium text-[10px] text-primary-foreground tabular-nums ring-2 ring-background"
              exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              initial={reduce ? false : { opacity: 0, scale: 0.9 }}
              key="badge"
              transition={spring.snappy}
            >
              {unread > 99 ? "99+" : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </PopoverTrigger>
      <PopoverContent align="end" className="relative flex w-[min(22rem,calc(100vw-1rem))] flex-col gap-0 overflow-hidden p-0">
        <header className="flex items-center gap-2 border-b px-4 py-2.5">
          <PopoverTitle className="font-semibold text-sm">Notifications</PopoverTitle>
          <button className="focus-ring ml-auto flex h-6 items-center gap-1 rounded px-1 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:text-foreground disabled:pointer-events-none disabled:opacity-40" disabled={unread === 0} onClick={readAll} type="button">
            <CheckCheckIcon className="size-3.5" variant="stroke" />
            Mark all read
          </button>
        </header>
        <div className="px-4 pt-2.5">
          <SegmentedControl aria-label="Show" className="w-full" onValueChange={(v) => v && setView(v as View)} value={view}>
            <SegmentedControlItem className="flex-1" size="sm" value="all">
              All
            </SegmentedControlItem>
            <SegmentedControlItem className="flex-1" size="sm" value="mentions">
              Mentions
            </SegmentedControlItem>
            <SegmentedControlItem className="flex-1 gap-1.5" size="sm" value="archived">
              Archived
              {archivedCount > 0 && <span className="text-muted-foreground tabular-nums">{archivedCount > 99 ? "99+" : archivedCount}</span>}
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
        <div className="max-h-80 overflow-y-auto p-2" data-notifications>
          <ContentSwap id={view}>
            {days.map((d) => (
              <section key={d}>
                <h3 className="px-2 pt-2 pb-1 text-muted-foreground text-xs">{d}</h3>
                <ul>
                  <AnimatePresence initial={false}>
                    {shown
                      .filter((n) => n.day === d)
                      .map((n) => (
                        <motion.li
                          animate={{ height: "auto", opacity: 1 }}
                          className="group relative overflow-hidden"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          key={n.id}
                          transition={{ duration: duration.fast, ease: ease.out }}
                        >
                          <Row item={n} onKeyDown={onRowKey(n)} onOpen={(event) => openItem(n, event)} />
                          <span className="absolute top-1.5 right-1.5 flex gap-0.5 opacity-0 transition-opacity duration-(--duration-fast) group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100">
                            {!n.archived && (
                              <Button aria-label={n.read ? "Mark unread" : "Mark read"} onClick={() => setRead([n.id], !n.read)} size="icon-xs" title={n.read ? "Mark unread · U" : "Mark read · U"} variant="ghost">
                                {n.read ? <MailIcon className="size-3.5" /> : <MailOpenIcon className="size-3.5" />}
                              </Button>
                            )}
                            <Button
                              aria-label={n.archived ? "Restore" : "Archive"}
                              onClick={(event) => leave(n, event.currentTarget.closest("li")?.querySelector<HTMLElement>("[data-notification]") ?? null)}
                              size="icon-xs"
                              title={n.archived ? "Restore · E" : "Archive · E"}
                              variant="ghost"
                            >
                              {n.archived ? <RotateCcwIcon className="size-3.5" /> : <ArchiveIcon className="size-3.5" />}
                            </Button>
                          </span>
                        </motion.li>
                      ))}
                  </AnimatePresence>
                </ul>
              </section>
            ))}
            {shown.length === 0 && (
              <p className="flex flex-col items-center gap-2 py-8 text-center text-muted-foreground text-sm">
                {view === "archived" ? <ArchiveIcon className="size-4" /> : <CheckCheckIcon className="size-4" variant="stroke" />}
                {view === "archived" ? "Nothing archived" : "Nothing here"}
              </p>
            )}
          </ContentSwap>
        </div>

        <AnimatePresence>
          {notice && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute inset-x-0 bottom-3 mx-auto flex w-fit items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
              exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : 6 }}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key={notice.key}
              role="status"
              transition={{ duration: duration.base, ease: ease.out }}
            >
              {notice.ids.length === 1 ? "Archived" : `Archived ${notice.ids.length}`}
              <button
                className="focus-ring flex h-6 items-center rounded font-medium text-primary hover:underline"
                onClick={() => {
                  restore(notice.ids);
                  setNotice(null);
                }}
                type="button"
              >
                Undo
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </PopoverContent>
    </Popover>
  );
}

function Row({ item: n, onOpen, onKeyDown }: { item: AppNotification; onOpen: (event: React.MouseEvent) => void; onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => void }) {
  const reduce = useReducedMotion();
  const body = (
    <>
      {n.icon ? (
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&_svg]:size-3.5">{n.icon}</span>
      ) : (
        <GradientAvatar className="shrink-0" name={n.who ?? n.text} size="md" />
      )}
      <span className="min-w-0 flex-1 text-sm">
        {n.who ? (
          <>
            <span className={cn("[overflow-wrap:anywhere]", !n.read && "font-medium")}>{n.who}</span> <span className="text-muted-foreground [overflow-wrap:anywhere]">{n.text}</span>
          </>
        ) : (
          <span className={cn("[overflow-wrap:anywhere]", n.read ? "text-muted-foreground" : "font-medium")}>{n.text}</span>
        )}
        <span className="block text-muted-foreground text-xs tabular-nums">{n.at}</span>
      </span>
      {/* The dot steps aside while the row's own actions show. */}
      <span className="mt-1.5 flex size-2 shrink-0 transition-opacity duration-(--duration-fast) group-focus-within:opacity-0 group-hover:opacity-0">
        <AnimatePresence initial={false}>
          {!n.read && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              aria-label="Unread"
              className="size-2 rounded-full bg-primary"
              exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              role="img"
              transition={spring.snappy}
            />
          )}
        </AnimatePresence>
      </span>
    </>
  );
  const shared = {
    // An inset ring: the row's height animation clips anything drawn outside it.
    className: "flex w-full items-start gap-2.5 rounded-lg px-2 py-2 pr-16 text-left outline-none transition-colors duration-(--duration-fast) hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset",
    "data-notification": "",
    onClick: onOpen,
    onKeyDown,
  };
  return n.href ? (
    <a {...shared} href={n.href}>
      {body}
    </a>
  ) : (
    <button {...shared} type="button">
      {body}
    </button>
  );
}
