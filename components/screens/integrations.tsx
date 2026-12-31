"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/base/alert-dialog";
import { Button } from "@/components/base/button";
import { Field, FieldError, FieldLabel } from "@/components/base/field";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { Highlight } from "@/components/base/highlight";
import { CheckIcon, RotateCwIcon, SearchIcon, ShieldCheckIcon, TriangleAlertIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { PasswordField } from "@/components/base/password-field";
import { Progress } from "@/components/base/progress";
import { RadioCard, RadioCardContent, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusDot } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
import { StepDialog, type StepDialogStep } from "@/components/blocks/step-dialog";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type IntegrationCategory = "access" | "accounting" | "calendar" | "payments" | "chat" | "network" | "crm" | "sensors";

/** One thing an app keeps in step, switched on or off. */
export interface IntegrationSync {
  id: string;
  label: string;
  on: boolean;
}

/** Something the connect flow asks for. No real sign-in: values are only checked for shape. */
export interface IntegrationField {
  id: string;
  label: string;
  /** `secret` hides what is typed, `choice` picks one of `options`. */
  kind: "text" | "secret" | "choice";
  options?: { value: string; label: string }[];
  placeholder?: string;
  /** A regular expression the value must match. */
  pattern?: string;
}

export interface Integration {
  id: string;
  name: string;
  category: IntegrationCategory;
  /** One short line: what it does for the workspace. */
  tagline: string;
  connected?: boolean;
  /** Which account or place it is connected to. */
  account?: string;
  /** Local date and time of the last good sync, "2026-12-29T10:21". */
  lastSync?: string;
  /** What is wrong with a connected app. Shows a warning and a retry. */
  error?: string;
  syncs: IntegrationSync[];
  /** What it may see and do, in a few words each. */
  scopes: string[];
  /** What connecting asks for. Without it, Connect connects in one press. */
  setup?: IntegrationField[];
  popular?: boolean;
}

/** What a finished connect sends back: the values asked for and what to sync. */
export interface IntegrationConnection {
  values: Record<string, string>;
  syncs: Record<string, boolean>;
}

export interface IntegrationsProps {
  apps: Integration[];
  /** The current local date and time, "2026-12-29T10:24", for "synced 3 min ago". */
  now: string;
  /** App whose sheet is open on first render. */
  initialAppId?: string;
  /** The app whose sheet is open, controlled; null closes it. An unknown id closes it and is reported as null. */
  openAppId?: string | null;
  /** An app's sheet opened, or closed by Escape, its close button or after a disconnect. */
  onOpenAppChange?: (appId: string | null) => void;
  /** All apps, only installed ones, or only ones not yet connected. Defaults to all. */
  initialView?: IntegrationView;
  initialCategory?: IntegrationCategory | null;
  /** Fires when the view or the category changes, to restore them later. */
  onViewChange?: (view: IntegrationView, category: IntegrationCategory | null) => void;
  /** Fires when an app is connected. Return a Promise to keep the button busy until it settles; a rejection keeps it unconnected. */
  onConnect?: (appId: string, connection: IntegrationConnection) => void | Promise<void>;
  onDisconnect?: (appId: string) => void;
  /** Every sync switch of a connected app, after one changed. */
  onSettingsChange?: (appId: string, syncs: Record<string, boolean>) => void;
  /** Fires on Sync now and on Retry. Return a Promise and the progress waits for it; a rejection marks the sync failed. */
  onSync?: (appId: string) => void | Promise<void>;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const INTEGRATION_CATEGORIES: Record<IntegrationCategory, string> = {
  access: "Door access",
  accounting: "Accounting",
  calendar: "Calendar",
  chat: "Chat",
  crm: "CRM",
  network: "Wi-Fi",
  payments: "Payments",
  sensors: "Sensors",
};
const CATEGORY_ORDER = Object.keys(INTEGRATION_CATEGORIES) as IntegrationCategory[];

const minutes = (at: string) => {
  const [date = "", time = "00:00"] = at.split("T");
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const [h = 0, mi = 0] = time.split(":").map(Number);
  return Date.UTC(y, m - 1, d, h, mi) / 60_000;
};

/** "Just now", "12 min ago", "3 h ago", "2 days ago". */
export function syncedAgo(at: string, now: string) {
  const m = Math.max(0, Math.round(minutes(now) - minutes(at)));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  const days = Math.round(m / 1440);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName) || Boolean(el.closest("[role=menu], [role=dialog], [role=listbox]")));
const syncMap = (syncs: IntegrationSync[]) => Object.fromEntries(syncs.map((s) => [s.id, s.on]));

/** What the connection is to, in words, from the values a connect flow took: a choice's label or a short field. */
function accountFrom(app: Integration, values: Record<string, string>) {
  for (const f of app.setup ?? []) {
    const v = values[f.id];
    if (!v) continue;
    if (f.kind === "choice") return f.options?.find((o) => o.value === v)?.label ?? v;
    if (f.kind === "text") return v;
  }
  return "Connected";
}

/** Why a field's value won't do, or nothing when it will. */
export function integrationFieldProblem(field: IntegrationField, value: string | undefined) {
  if (!value?.trim()) return "Required";
  if (field.pattern && !new RegExp(field.pattern).test(value.trim())) return field.placeholder ? `Looks like ${field.placeholder}` : "Wrong format";
  return undefined;
}

/** "tb_9f…c21a": enough of a key to recognise it. */
const masked = (v: string) => (v.length > 10 ? `${v.slice(0, 4)}…${v.slice(-4)}` : "••••");

/** A neutral tile with the app's initials: no logos. */
export function AppTile({ name, size = "md", className }: { name: string; size?: "md" | "lg"; className?: string }) {
  const letters = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 select-none items-center justify-center rounded-lg border bg-sunken font-semibold text-subtle-foreground",
        size === "lg" ? "size-11 text-base" : "size-9 text-sm",
        className,
      )}
    >
      {letters}
    </span>
  );
}

export type IntegrationView = "all" | "installed" | "available";
type Toast = { id: number; text: string };

/* ------------------------------------------------------------------ */
/* Integrations                                                        */
/* ------------------------------------------------------------------ */

/**
 * The apps a workspace can plug in: door access, accounting, calendars,
 * payments, chat, Wi-Fi, CRM and sensors. Browse by category or search,
 * see what is installed, and open an app's sheet to choose what it syncs,
 * read what it may touch, connect or disconnect. / searches, arrows or J
 * and K move between apps, Enter opens one.
 */
export function Integrations({ apps, now, initialAppId, openAppId, onOpenAppChange, initialView = "all", initialCategory = null, onViewChange, onConnect, onDisconnect, onSettingsChange, onSync, className }: IntegrationsProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const searchRef = React.useRef<HTMLInputElement>(null);
  const gridRef = React.useRef<HTMLDivElement>(null);

  const [items, setItems] = React.useState(apps);
  const [view, setViewState] = React.useState<IntegrationView>(initialView);
  const [category, setCategoryState] = React.useState<IntegrationCategory | null>(initialCategory);
  const scope = (nextView: IntegrationView, nextCategory: IntegrationCategory | null) => {
    setViewState(nextView);
    setCategoryState(nextCategory);
    if (nextView !== view || nextCategory !== category) onViewChange?.(nextView, nextCategory);
  };
  const setView = (next: IntegrationView) => scope(next, category);
  const setCategory = (next: IntegrationCategory | null) => scope(view, next);
  const [query, setQuery] = React.useState("");
  /* The open sheet: the host's when it passes openAppId, the screen's own otherwise. */
  const [ownOpenId, setOwnOpenId] = React.useState<string | null>(initialAppId ?? null);
  const openId = openAppId !== undefined ? openAppId : ownOpenId;
  const setOpenId = (id: string | null) => {
    if (id === openId) return;
    if (openAppId === undefined) setOwnOpenId(id);
    onOpenAppChange?.(id);
  };
  const [confirming, setConfirming] = React.useState<string | null>(null);
  // The app whose connect flow is open, for apps that ask for a key or a choice.
  // It stays set while the dialog plays its exit; `round` starts every opening fresh.
  const [flow, setFlow] = React.useState<{ id: string; open: boolean; round: number } | null>(null);
  const [toast, setToast] = React.useState<Toast | null>(null);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Syncs running, by app, from 0 to 1. The bar eases towards the end and finishes when the sync settles.
  const [syncing, setSyncing] = React.useState<Record<string, number>>({});
  const timers = React.useRef(new Map<string, ReturnType<typeof setInterval>>());
  React.useEffect(() => {
    const all = timers.current;
    return () => {
      for (const t of all.values()) clearInterval(t);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const installed = items.filter((a) => a.connected);
  const troubled = installed.filter((a) => a.error);
  const pool = view === "installed" ? installed : view === "available" ? items.filter((a) => !a.connected) : items;
  const shown = pool.filter((a) => (!category || a.category === category) && (!q || `${a.name} ${a.tagline} ${INTEGRATION_CATEGORIES[a.category]}`.toLowerCase().includes(q)));
  // Installed apps list problems first; the full library groups by category unless narrowed.
  const grouped = view !== "installed" && !category && !q;
  const sections: { id: string; title?: string; apps: Integration[] }[] = grouped
    ? CATEGORY_ORDER.map((c) => ({ apps: shown.filter((a) => a.category === c), id: c, title: INTEGRATION_CATEGORIES[c] })).filter((s) => s.apps.length)
    : [{ apps: view === "installed" ? shown.toSorted((a, b) => Number(Boolean(b.error)) - Number(Boolean(a.error))) : shown, id: "flat" }];
  const open = items.find((a) => a.id === openId) ?? null;
  // A host's id that names no app is handed back as closed.
  const unknown = openAppId !== undefined && openAppId !== null && open === null;
  const openListener = React.useRef(onOpenAppChange);
  React.useEffect(() => {
    openListener.current = onOpenAppChange;
  });
  React.useEffect(() => {
    if (unknown) openListener.current?.(null);
  }, [unknown]);
  // When the host closes the sheet, focus left inside it goes back to the screen so its keys keep working.
  const hadSheet = React.useRef(open !== null);
  React.useEffect(() => {
    const focus = document.activeElement;
    if (hadSheet.current && !open && (!focus || focus === document.body || focus.closest("[data-app-sheet]"))) root.current?.focus({ preventScroll: true });
    hadSheet.current = open !== null;
  }, [open, hadSheet]);
  const flowApp = items.find((a) => a.id === flow?.id) ?? null;

  const update = (id: string, patch: Partial<Integration>) => setItems((all) => all.map((a) => (a.id === id ? { ...a, ...patch } : a)));
  const say = (text: string) => setToast({ id: Date.now(), text });

  const closeSheet = () => {
    const id = openId;
    setOpenId(null);
    requestAnimationFrame(() => (gridRef.current?.querySelector<HTMLElement>(`[data-app="${id}"]`) ?? root.current)?.focus({ preventScroll: true }));
  };

  const setSync = (app: Integration, syncId: string, on: boolean) => {
    const syncs = app.syncs.map((s) => (s.id === syncId ? { ...s, on } : s));
    update(app.id, { syncs });
    if (app.connected) onSettingsChange?.(app.id, syncMap(syncs));
  };

  const connect = async (app: Integration, values: Record<string, string> = {}, syncs: IntegrationSync[] = app.syncs) => {
    await onConnect?.(app.id, { syncs: syncMap(syncs), values });
    update(app.id, { account: app.account ?? accountFrom(app, values), connected: true, error: undefined, lastSync: now, syncs });
    say(`${app.name} connected`);
  };

  /** Runs a sync with a progress bar, for Sync now and Retry. A success clears the app's problem. */
  const sync = async (app: Integration) => {
    if (syncing[app.id] !== undefined) return;
    setSyncing((s) => ({ ...s, [app.id]: 0.04 }));
    timers.current.set(
      app.id,
      setInterval(() => setSyncing((s) => (s[app.id] === undefined ? s : { ...s, [app.id]: Math.min(0.92, (s[app.id] ?? 0) + (1 - (s[app.id] ?? 0)) * 0.14) })), 120),
    );
    let failed = false;
    try {
      await Promise.all([onSync?.(app.id), new Promise((done) => setTimeout(done, 1400))]);
    } catch {
      failed = true;
    }
    clearInterval(timers.current.get(app.id));
    timers.current.delete(app.id);
    setSyncing((s) => ({ ...s, [app.id]: 1 }));
    setTimeout(() => {
      setSyncing(({ [app.id]: _done, ...rest }) => rest);
      if (failed) {
        update(app.id, { error: app.error ?? "Last sync failed" });
        say(`${app.name} didn't sync`);
      } else {
        update(app.id, { error: undefined, lastSync: now });
        say(`${app.name} synced`);
      }
    }, 260);
  };

  const disconnect = (app: Integration) => {
    update(app.id, { connected: false, error: undefined, lastSync: undefined });
    onDisconnect?.(app.id);
    say(`${app.name} disconnected`);
  };

  /** Moves focus between app cards: left and right in reading order, up and down to the nearest card in the next row. */
  const moveFocus = (from: HTMLElement, key: string) => {
    const cards = [...(gridRef.current?.querySelectorAll<HTMLElement>("[data-app]") ?? [])];
    const at = cards.indexOf(from);
    if (at === -1) return false;
    let next: HTMLElement | undefined;
    if (key === "ArrowRight" || key === "j") next = cards[at + 1];
    else if (key === "ArrowLeft" || key === "k") next = cards[at - 1];
    else {
      const box = from.getBoundingClientRect();
      const down = key === "ArrowDown";
      const rows = cards.filter((c) => {
        const r = c.getBoundingClientRect();
        return down ? r.top > box.top + 4 : r.top < box.top - 4;
      });
      const rowTop = down ? Math.min(...rows.map((c) => c.getBoundingClientRect().top)) : Math.max(...rows.map((c) => c.getBoundingClientRect().top));
      next = rows
        .filter((c) => Math.abs(c.getBoundingClientRect().top - rowTop) < 4)
        .toSorted((a, b) => Math.abs(a.getBoundingClientRect().left - box.left) - Math.abs(b.getBoundingClientRect().left - box.left))[0];
    }
    next?.focus();
    next?.scrollIntoView({ block: "nearest" });
    return true;
  };

  const onKey = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && open && !confirming && !(event.target instanceof HTMLElement && event.target.closest("[role=dialog], [role=menu], [role=listbox]"))) {
      event.preventDefault();
      closeSheet();
      return;
    }
    if (typing(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
    const k = event.key;
    if (k === "/") searchRef.current?.focus();
    else if (["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "j", "k"].includes(k) && event.target instanceof HTMLElement && event.target.dataset.app) moveFocus(event.target, k);
    else if ((k === "j" || k === "ArrowDown") && shown[0]) gridRef.current?.querySelector<HTMLElement>("[data-app]")?.focus();
    else return;
    event.preventDefault();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the library's shortcuts work anywhere inside it
    <div className={cn("relative flex h-[40rem] flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-5 py-3">
        <h1 className="text-balance font-semibold text-lg tracking-tight">Integrations</h1>
        <SegmentedControl aria-label="Show" onValueChange={(v) => v && setView(v as IntegrationView)} value={view}>
          <SegmentedControlItem size="sm" value="all">
            All <span className="ml-1 font-mono text-2xs text-muted-foreground tabular-nums">{items.length}</span>
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="installed">
            Installed <span className="ml-1 font-mono text-2xs text-muted-foreground tabular-nums">{installed.length}</span>
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="available">
            Available <span className="ml-1 font-mono text-2xs text-muted-foreground tabular-nums">{items.length - installed.length}</span>
          </SegmentedControlItem>
        </SegmentedControl>
        {troubled.length > 0 && (
          <button
            className="focus-ring flex h-7 items-center gap-1.5 rounded-md px-2 text-warning-foreground text-xs transition-colors hover:bg-warning/10"
            onClick={() => {
              scope("installed", null);
              setQuery("");
            }}
            type="button"
          >
            <TriangleAlertIcon className="size-3.5" />
            <span className="tabular-nums">{troubled.length}</span> {troubled.length === 1 ? "needs" : "need"} attention
          </button>
        )}
        <label className="ml-auto flex h-8 w-64 items-center gap-2 rounded-md border bg-sunken px-2.5 text-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20 max-sm:w-full">
          <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
          <input
            aria-label="Search apps"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                if (query) setQuery("");
                else root.current?.focus();
              } else if (event.key === "ArrowDown" || event.key === "Enter") {
                event.preventDefault();
                gridRef.current?.querySelector<HTMLElement>("[data-app]")?.focus();
              }
            }}
            placeholder="Search apps"
            ref={searchRef}
            value={query}
          />
          {query ? (
            <button aria-label="Clear search" className="focus-ring -mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground" onClick={() => setQuery("")} type="button">
              <XIcon className="size-3.5" variant="stroke" />
            </button>
          ) : (
            <Kbd>/</Kbd>
          )}
        </label>
      </header>

      <div className="border-b px-5 py-2">
        <FilterChips
          all="All"
          aria-label="Category"
          className="flex-nowrap scrollbar-none overflow-x-auto overflow-y-hidden"
          onValueChange={setCategory}
          options={CATEGORY_ORDER.map((c) => ({ count: pool.filter((a) => a.category === c).length, label: INTEGRATION_CATEGORIES[c], value: c }))}
          value={category}
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4" ref={gridRef}>
        <ContentSwap className="flex flex-col gap-6" id={`${view}-${category ?? "all"}`}>
          {sections.map((s) => (
            <section aria-label={s.title ?? (view === "installed" ? "Installed" : "Apps")} className="flex flex-col gap-2.5" key={s.id}>
              {s.title && <h2 className="font-medium text-muted-foreground text-xs">{s.title}</h2>}
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(16.5rem,1fr))] gap-3">
                {s.apps.map((a) => (
                  <li key={a.id}>
                    <AppCard app={a} now={now} onOpen={() => setOpenId(a.id)} onRetry={() => sync(a)} open={a.id === openId} progress={syncing[a.id]} query={query} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {shown.length === 0 && (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <p className="text-muted-foreground text-sm">{!q && !category ? (view === "installed" ? "Nothing installed" : "Everything is connected") : "No apps match"}</p>
              {q || category ? (
                <Button
                  onClick={() => {
                    setQuery("");
                    setCategory(null);
                  }}
                  size="sm"
                  variant="outline"
                >
                  Clear filters
                </Button>
              ) : (
                <Button onClick={() => setView("all")} size="sm" variant="outline">
                  Browse all
                </Button>
              )}
            </div>
          )}
        </ContentSwap>
      </div>

      <AnimatePresence>
        {open && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label={open.name}
            data-app-sheet=""
            className="absolute inset-y-2 right-2 z-30 flex w-[26rem] flex-col overflow-hidden rounded-xl border bg-popover shadow-lg max-sm:left-2 max-sm:w-auto"
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 16 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <ContentSwap className="flex min-h-0 flex-1 flex-col" id={open.id}>
              <AppSheet
                app={open}
                now={now}
                onClose={closeSheet}
                onConnect={() => (open.setup?.length ? setFlow((f) => ({ id: open.id, open: true, round: (f?.round ?? 0) + 1 })) : connect(open))}
                onDisconnect={() => setConfirming(open.id)}
                onSyncNow={() => sync(open)}
                onToggle={(syncId, on) => setSync(open, syncId, on)}
                progress={syncing[open.id]}
              />
            </ContentSwap>
          </motion.aside>
        )}
      </AnimatePresence>

      {flowApp && (
        <ConnectFlow
          app={flowApp}
          key={`${flowApp.id}-${flow?.round}`}
          onConnect={(values, syncs) => connect(flowApp, values, syncs)}
          onOpenChange={(next) => !next && setFlow((f) => (f ? { ...f, open: false } : f))}
          open={Boolean(flow?.open)}
        />
      )}

      <AlertDialog onOpenChange={(next) => !next && setConfirming(null)} open={confirming !== null}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {items.find((a) => a.id === confirming)?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Syncing stops now. Reconnecting starts from scratch.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button onClick={() => setConfirming(null)} variant="ghost">
              Keep it
            </Button>
            <Button
              onClick={() => {
                const app = items.find((a) => a.id === confirming);
                setConfirming(null);
                if (app) disconnect(app);
              }}
              variant="destructive"
            >
              Disconnect
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-3 z-40 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="max-w-72 truncate">{toast.text}</span>
            <button aria-label="Dismiss" className="focus-ring shrink-0 rounded text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Card                                                                */
/* ------------------------------------------------------------------ */

interface AppCardProps {
  app: Integration;
  now: string;
  open: boolean;
  query: string;
  /** How far a running sync has come, 0 to 1. */
  progress?: number;
  onOpen: () => void;
  onRetry: () => void;
}

function AppCard({ app: a, now, open, query, progress, onOpen, onRetry }: AppCardProps) {
  const reduce = useReducedMotion();
  return (
    <div
      className={cn(
        "group relative flex h-full flex-col gap-2 rounded-xl border bg-card p-3.5 transition-[border-color,box-shadow] duration-(--duration-fast)",
        open ? "border-primary/50 ring-3 ring-primary/10" : a.error ? "border-warning/40 hover:border-warning/60" : "hover:border-border-strong",
      )}
    >
      <div className="flex items-center gap-3">
        <AppTile name={a.name} />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-medium text-sm" title={a.name}>
            <button className="focus-ring rounded-sm text-left outline-none after:absolute after:inset-0 after:rounded-xl" data-app={a.id} onClick={onOpen} type="button">
              <Highlight query={query} text={a.name} />
            </button>
          </h3>
          <p className="truncate text-muted-foreground text-xs">{INTEGRATION_CATEGORIES[a.category]}</p>
        </div>
        {a.connected &&
          (a.error ? (
            <TriangleAlertIcon aria-label="Needs attention" className="size-4 shrink-0 text-warning-foreground" />
          ) : (
            <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground text-xs">
              <StatusDot tone="green" /> On
            </span>
          ))}
      </div>
      <p className="line-clamp-2 text-pretty text-subtle-foreground text-sm">
        <Highlight query={query} text={a.tagline} />
      </p>
      {a.connected && (
        <div className="mt-auto flex h-6 items-center gap-2 text-xs">
          <p className={cn("min-w-0 flex-1 truncate", a.error && progress === undefined ? "text-warning-foreground" : "text-muted-foreground")}>
            {progress !== undefined ? "Syncing" : (a.error ?? (a.lastSync ? `Synced ${syncedAgo(a.lastSync, now).toLowerCase()}` : "Connected"))}
          </p>
          {a.error && progress === undefined && (
            <Button className="relative z-10 -mr-1.5" onClick={onRetry} size="xs" variant="ghost">
              <RotateCwIcon /> Retry
            </Button>
          )}
        </div>
      )}
      {progress !== undefined && (
        <span aria-hidden className="absolute inset-x-3.5 bottom-0 h-0.5 overflow-hidden rounded-full bg-muted">
          <motion.span
            animate={{ scaleX: progress }}
            className="block h-full origin-left rounded-full bg-primary"
            initial={false}
            transition={reduce ? { duration: 0 } : { duration: duration.fast, ease: "linear" }}
          />
        </span>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sheet                                                               */
/* ------------------------------------------------------------------ */

interface AppSheetProps {
  app: Integration;
  now: string;
  onClose: () => void;
  onConnect: () => void | Promise<void>;
  onDisconnect: () => void;
  onToggle: (syncId: string, on: boolean) => void;
  onSyncNow: () => void;
  progress?: number;
}

function AppSheet({ app: a, now, progress, onClose, onConnect, onDisconnect, onToggle, onSyncNow }: AppSheetProps) {
  const closeRef = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => closeRef.current?.focus({ preventScroll: true }), []);
  return (
    <>
      <header className="flex items-start gap-3 border-b p-4">
        <AppTile name={a.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-base tracking-tight">{a.name}</h2>
          <p className="truncate text-muted-foreground text-xs">
            {INTEGRATION_CATEGORIES[a.category]}
            {a.connected && a.account ? ` · ${a.account}` : ""}
          </p>
        </div>
        <Button aria-label="Close" onClick={onClose} ref={closeRef} size="icon-sm" title="Close (Esc)" variant="ghost">
          <XIcon variant="stroke" />
        </Button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        <p className="text-pretty text-sm">{a.tagline}</p>

        {a.connected && (
          <section aria-label="Connection" className={cn("flex flex-col gap-2.5 rounded-lg border px-3 py-2.5 text-sm", a.error && progress === undefined ? "border-warning/40 bg-warning/6" : "bg-card")}>
            <div className="flex items-center gap-2">
              {a.error && progress === undefined ? <TriangleAlertIcon className="size-4 shrink-0 text-warning-foreground" /> : <StatusDot className="mx-[5px]" live={progress !== undefined} tone="green" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{progress !== undefined ? "Syncing" : (a.error ?? "Connected")}</p>
                {a.lastSync && <p className="truncate text-muted-foreground text-xs tabular-nums">Last good sync {syncedAgo(a.lastSync, now).toLowerCase()}</p>}
              </div>
              <Button disabled={progress !== undefined} onClick={onSyncNow} size="sm" variant="outline">
                <RotateCwIcon /> {a.error ? "Retry" : "Sync now"}
              </Button>
            </div>
            {progress !== undefined && (
              <Progress aria-label={`Syncing ${a.name}`} value={Math.round(progress * 100)}>
                <span className="sr-only">Syncing</span>
              </Progress>
            )}
          </section>
        )}

        <section aria-labelledby={`${a.id}-syncs`} className="flex flex-col gap-1">
          <h3 className="pb-1 font-medium text-muted-foreground text-xs" id={`${a.id}-syncs`}>
            Syncs
          </h3>
          {a.syncs.map((s) => (
            <label className="flex min-h-9 cursor-pointer items-center gap-3 rounded-md px-1 text-sm" key={s.id}>
              <span className="min-w-0 flex-1 text-pretty">{s.label}</span>
              <Switch checked={s.on} onCheckedChange={(on) => onToggle(s.id, on)} />
            </label>
          ))}
        </section>

        <section aria-labelledby={`${a.id}-scopes`} className="flex flex-col gap-1.5">
          <h3 className="pb-0.5 font-medium text-muted-foreground text-xs" id={`${a.id}-scopes`}>
            Can
          </h3>
          <ul className="flex flex-col gap-1.5">
            {a.scopes.map((scope) => (
              <li className="flex items-start gap-2 text-sm" key={scope}>
                <ShieldCheckIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                {scope}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <footer className="flex items-center gap-2 border-t px-4 py-3">
        {a.connected ? (
          <Button className="ml-auto" onClick={onDisconnect} variant="destructive-outline">
            Disconnect
          </Button>
        ) : (
          <Button className="ml-auto" onClick={onConnect}>
            <CheckIcon variant="stroke" /> Connect
          </Button>
        )}
      </footer>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Connect flow                                                        */
/* ------------------------------------------------------------------ */

interface ConnectFlowProps {
  app: Integration;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConnect: (values: Record<string, string>, syncs: IntegrationSync[]) => void | Promise<void>;
}

/**
 * Connecting an app that needs something first: the key or code it asks
 * for, any choices, then what to sync. The preview draws the link between
 * the workspace and the app, solid once everything checks out.
 */
function ConnectFlow({ app, open, onOpenChange, onConnect }: ConnectFlowProps) {
  const reduce = useReducedMotion();
  const fields = app.setup ?? [];
  const typed = fields.filter((f) => f.kind !== "choice");
  const choices = fields.filter((f) => f.kind === "choice");
  const [values, setValues] = React.useState<Record<string, string>>(() => Object.fromEntries(choices.map((f) => [f.id, f.options?.[0]?.value ?? ""])));
  const [touched, setTouched] = React.useState<ReadonlySet<string>>(() => new Set());
  const [syncs, setSyncs] = React.useState(app.syncs);
  const [step, setStep] = React.useState(0);

  const problem = (f: IntegrationField) => integrationFieldProblem(f, values[f.id]);
  const typedOk = typed.every((f) => !problem(f));
  const allOk = fields.every((f) => !problem(f));
  const set = (id: string, v: string) => setValues((all) => ({ ...all, [id]: v }));
  const touch = (id: string) => setTouched((t) => new Set([...t, id]));
  const dirty = typed.some((f) => values[f.id]?.trim()) || syncs.some((s, i) => s.on !== app.syncs[i]?.on);
  const syncsOn = syncs.filter((s) => s.on).length;

  const steps: StepDialogStep[] = [];
  if (typed.length)
    steps.push({
      content: (
        <div className="flex flex-col gap-4">
          {typed.map((f, i) => {
            // A problem shows once the field is left, or as a key is typed, never on an empty field before then.
            const shownProblem = touched.has(f.id) || (f.kind === "secret" && values[f.id]) ? problem(f) : undefined;
            return (
              <Field invalid={Boolean(shownProblem)} key={f.id}>
                <FieldLabel>{f.label}</FieldLabel>
                {f.kind === "secret" ? (
                  <PasswordField aria-label={f.label} onValueChange={(v) => set(f.id, v)} value={values[f.id] ?? ""} />
                ) : (
                  <Input
                    autoComplete="off"
                    data-step-focus={i === 0 ? "" : undefined}
                    onBlur={() => touch(f.id)}
                    onChange={(event) => set(f.id, event.target.value)}
                    placeholder={f.placeholder}
                    spellCheck={false}
                    value={values[f.id] ?? ""}
                  />
                )}
                <FieldError match={Boolean(shownProblem)}>{shownProblem}</FieldError>
              </Field>
            );
          })}
        </div>
      ),
      id: "account",
      title: typed.some((f) => f.kind === "secret") ? `Your ${app.name} key` : `Your ${app.name} details`,
      valid: typedOk,
    });
  for (const f of choices)
    steps.push({
      content: (
        <RadioGroup aria-label={f.label} className="grid gap-2" onValueChange={(v) => set(f.id, String(v))} value={values[f.id] || null}>
          {(f.options ?? []).map((o) => (
            <RadioCard key={o.value} value={o.value}>
              <RadioCardContent>
                <RadioCardTitle>{o.label}</RadioCardTitle>
              </RadioCardContent>
            </RadioCard>
          ))}
        </RadioGroup>
      ),
      id: f.id,
      title: f.label,
      valid: !problem(f),
    });
  steps.push({
    content: (
      <ul className="flex flex-col gap-1">
        {syncs.map((s) => (
          <li key={s.id}>
            <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg border bg-background px-3 text-sm">
              <span className="min-w-0 flex-1 text-pretty">{s.label}</span>
              <Switch checked={s.on} onCheckedChange={(on) => setSyncs((all) => all.map((x) => (x.id === s.id ? { ...x, on } : x)))} />
            </label>
          </li>
        ))}
      </ul>
    ),
    id: "syncs",
    title: "What syncs",
    valid: syncsOn > 0,
  });

  const summary = [
    ...typed.map((f) => ({ id: f.id, label: f.label, value: values[f.id]?.trim() ? (f.kind === "secret" ? masked(values[f.id]?.trim() ?? "") : (values[f.id]?.trim() ?? "")) : "", ok: !problem(f) })),
    ...choices.map((f) => ({ id: f.id, label: f.label, ok: !problem(f), value: f.options?.find((o) => o.value === values[f.id])?.label ?? "" })),
    { id: "syncs", label: "Syncs", ok: syncsOn > 0, value: `${syncsOn} of ${syncs.length}` },
  ];

  return (
    <StepDialog
      completeLabel="Connect"
      compactPreview={
        <div className="flex items-center gap-2.5">
          <AppTile name={app.name} />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{app.name}</p>
            <p className="truncate text-muted-foreground text-xs tabular-nums">
              {syncsOn} {syncsOn === 1 ? "sync" : "syncs"}
            </p>
          </div>
          {allOk && <CheckIcon className="size-4 text-success-foreground" variant="stroke" />}
        </div>
      }
      dirty={dirty}
      onComplete={() => onConnect(values, syncs)}
      onOpenChange={onOpenChange}
      onStepChange={(i) => setStep(i)}
      open={open}
      preview={
        <div className="flex w-full max-w-72 flex-col gap-6">
          <div className="flex items-center justify-center gap-0">
            <AppTile className="border-primary/30 bg-primary/8 text-primary" name="Meridian Works" size="lg" />
            <span aria-hidden className="relative mx-1 h-px w-20 overflow-hidden">
              <span className="absolute inset-0 border-border-strong border-t border-dashed" />
              <motion.span
                animate={{ scaleX: allOk ? 1 : (step + 1) / (steps.length + 1) }}
                className="absolute inset-0 origin-left bg-primary"
                initial={false}
                transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
              />
            </span>
            <AppTile name={app.name} size="lg" />
          </div>
          <dl className="flex flex-col divide-y rounded-xl border bg-card text-sm">
            {summary.map((row) => (
              <div className="flex items-center gap-3 px-3 py-2" key={row.id}>
                <dt className="w-24 shrink-0 truncate text-muted-foreground text-xs">{row.label}</dt>
                <dd className={cn("min-w-0 flex-1 truncate font-mono text-xs", !row.value && "text-muted-foreground")}>{row.value || "—"}</dd>
                <CheckIcon className={cn("size-3.5 shrink-0 text-success-foreground transition-opacity duration-(--duration-fast)", row.ok ? "opacity-100" : "opacity-0")} variant="stroke" />
              </div>
            ))}
          </dl>
        </div>
      }
      steps={steps}
      title={`Connect ${app.name}`}
    />
  );
}
