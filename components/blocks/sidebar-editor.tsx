"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  Building2Icon,
  CheckIcon,
  GripVerticalIcon,
  CalendarDaysIcon,
  HandshakeIcon,
  HouseIcon,
  InboxIcon,
  LayoutDashboardIcon,
  LayoutGridIcon,
  ListChecksIcon,
  LockIcon,
  MailIcon,
  MessageCircleIcon,
  ReceiptIcon,
  RotateCcwIcon,
  ScrollTextIcon,
  SettingsIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
  WorkflowIcon,
} from "@/components/base/icons";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Switch } from "@/components/base/switch";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

const ICON = {
  automations: WorkflowIcon,
  bookings: CalendarDaysIcon,
  clients: Building2Icon,
  contracts: ScrollTextIcon,
  dashboard: LayoutDashboardIcon,
  finance: WalletIcon,
  home: HouseIcon,
  inbox: InboxIcon,
  invoices: ReceiptIcon,
  leads: TrendingUpIcon,
  mail: MailIcon,
  members: UsersIcon,
  network: HandshakeIcon,
  settings: SettingsIcon,
  spaces: LayoutGridIcon,
  support: MessageCircleIcon,
  work: ListChecksIcon,
} as const;

export type SidebarIcon = keyof typeof ICON;

export interface SidebarEditorItem {
  id: string;
  label: string;
  icon?: SidebarIcon;
  /** The group it sits in by default. */
  group: string;
  /** Can't be hidden (Settings, say). It can still move. */
  locked?: boolean;
}

export interface SidebarEditorGroup {
  id: string;
  label: string;
}

export interface SidebarLayout {
  /** Item ids per group id, top to bottom. */
  order: Record<string, string[]>;
  hidden: string[];
  groupLabels: Record<string, string>;
}

export interface SidebarEditorProps {
  groups: SidebarEditorGroup[];
  /** Every item, in its default order. */
  items: SidebarEditorItem[];
  /** The saved layout to start from. Defaults come from `groups` and `items`. */
  initialLayout?: SidebarLayout;
  /** Name on the preview's workspace chip. */
  workspace?: string;
  /** Every edit, for a live preview elsewhere. */
  onChange?: (layout: SidebarLayout) => void;
  /** Save, the one primary action. Return a Promise to show progress. */
  onSave?: (layout: SidebarLayout) => void | Promise<void>;
  /** Unsaved edits were thrown away. */
  onCancel?: () => void;
  className?: string;
}

/** The layout `groups` and `items` describe, nothing hidden. */
export function defaultSidebarLayout(groups: SidebarEditorGroup[], items: SidebarEditorItem[]): SidebarLayout {
  const order: Record<string, string[]> = {};
  for (const g of groups) order[g.id] = [];
  for (const i of items) (order[i.group] ??= []).push(i.id);
  return { groupLabels: Object.fromEntries(groups.map((g) => [g.id, g.label])), hidden: [], order };
}

/** Fits a saved layout to today's items: drops ids that are gone, adds new ones to their default group. */
function reconcile(saved: SidebarLayout, base: SidebarLayout, items: SidebarEditorItem[]): SidebarLayout {
  const known = new Set(items.map((i) => i.id));
  const seen = new Set<string>();
  const order: Record<string, string[]> = {};
  for (const g of Object.keys(base.order)) {
    order[g] = (saved.order[g] ?? []).filter((id) => known.has(id) && !seen.has(id) && seen.add(id));
  }
  for (const i of items) if (!seen.has(i.id)) order[i.group].push(i.id);
  const locked = new Set(items.filter((i) => i.locked).map((i) => i.id));
  return {
    groupLabels: { ...base.groupLabels, ...saved.groupLabels },
    hidden: saved.hidden.filter((id) => known.has(id) && !locked.has(id)),
    order,
  };
}

type Drop = { group: string; index: number; row?: string; edge?: "top" | "bottom" };

/** Moves `id` to `index` in `group` (index counted without `id`). */
function moveItem(order: Record<string, string[]>, id: string, group: string, index: number) {
  const next: Record<string, string[]> = {};
  for (const [g, ids] of Object.entries(order)) next[g] = ids.filter((x) => x !== id);
  next[group].splice(Math.max(0, Math.min(index, next[group].length)), 0, id);
  return next;
}

function sameLayout(a: SidebarLayout, b: SidebarLayout) {
  const labels = new Set([...Object.keys(a.groupLabels), ...Object.keys(b.groupLabels)]);
  return sameOrder(a.order, b.order) && a.hidden.toSorted().join() === b.hidden.toSorted().join() && [...labels].every((g) => a.groupLabels[g] === b.groupLabels[g]);
}

function sameOrder(a: Record<string, string[]>, b: Record<string, string[]>) {
  return Object.keys(a).every((g) => a[g].join() === (b[g] ?? []).join());
}

/** Where a pointer at `x, y` would drop `id`. */
function dropAt(x: number, y: number, id: string, order: Record<string, string[]>): Drop | null {
  for (const el of document.elementsFromPoint(x, y)) {
    if (!(el instanceof HTMLElement)) continue;
    const row = el.closest<HTMLElement>("[data-se-row]");
    if (row && row.dataset.seRow !== id) {
      const r = row.dataset.seRow as string;
      const group = row.dataset.seIn as string;
      const box = row.getBoundingClientRect();
      const edge = y < box.top + box.height / 2 ? "top" : "bottom";
      const rest = order[group].filter((x2) => x2 !== id);
      return { edge, group, index: rest.indexOf(r) + (edge === "bottom" ? 1 : 0), row: r };
    }
    if (row) continue;
    const section = el.closest<HTMLElement>("[data-se-group]");
    if (section) {
      const group = section.dataset.seGroup as string;
      return { group, index: order[group].filter((x2) => x2 !== id).length };
    }
  }
  return null;
}

export function SidebarEditor({ groups, items, initialLayout, workspace = "Meridian Works", onChange, onSave, onCancel, className }: SidebarEditorProps) {
  const reduce = useReducedMotion();
  const base = React.useMemo(() => defaultSidebarLayout(groups, items), [groups, items]);
  const [layout, setLayout] = React.useState<SidebarLayout>(() => (initialLayout ? reconcile(initialLayout, base, items) : base));
  const root = React.useRef<HTMLDivElement>(null);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const byId = React.useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const hidden = new Set(layout.hidden);
  const grab = React.useRef<{ id: string; y: number; moved: boolean; over: Drop | null } | null>(null);
  const [drag, setDrag] = React.useState<{ id: string; dy: number; over: Drop | null } | null>(null);
  /** Pointer drops and keyboard moves land at once; only reset and undo glide. */
  const [instant, setInstant] = React.useState(false);
  const [said, setSaid] = React.useState("");
  const [saved, setSaved] = React.useState(layout);
  const [justSaved, setJustSaved] = React.useState(false);
  const history = React.useRef<SidebarLayout[]>([]);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo: SidebarLayout } | null>(null);
  const dirty = !sameLayout(layout, saved);
  const atDefault = sameLayout(layout, base);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  React.useEffect(() => {
    if (!justSaved) return;
    const timer = setTimeout(() => setJustSaved(false), 1600);
    return () => clearTimeout(timer);
  }, [justSaved]);

  const change = (next: SidebarLayout, record = true) => {
    if (record) history.current = [...history.current.slice(-49), layout];
    setLayout(next);
    onChange?.(next);
  };

  const undo = () => {
    const prev = history.current.at(-1);
    if (!prev) return;
    history.current = history.current.slice(0, -1);
    setInstant(true);
    change(prev, false);
    setToast(null);
  };

  /** Swaps the whole layout and offers it back. */
  const replace = (next: SidebarLayout, text: string) => {
    if (sameLayout(next, layout)) return;
    setInstant(false);
    setToast({ id: Date.now(), text, undo: layout });
    change(next);
  };

  const reset = () => replace(base, "Reset to default");

  const cancel = () => {
    replace(saved, "Changes discarded");
    onCancel?.();
  };

  const save = async () => {
    if (!dirty) return;
    const snapshot = layout;
    await onSave?.(snapshot);
    setSaved(snapshot);
    setJustSaved(true);
  };

  const move = (id: string, group: string, index: number, how: "key" | "pointer") => {
    const order = moveItem(layout.order, id, group, index);
    if (sameOrder(order, layout.order)) return;
    setInstant(true);
    change({ ...layout, order });
    const pos = order[group].indexOf(id) + 1;
    setSaid(`${byId.get(id)?.label}, ${layout.groupLabels[group]} ${pos} of ${order[group].length}`);
    if (how === "key") requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-se-row="${id}"] [data-se-grip]`)?.focus({ preventScroll: true }));
  };

  /** Alt+↑/↓ on a row: one step, crossing into the next group at either end. */
  const nudge = (id: string, dir: -1 | 1) => {
    const gi = groups.findIndex((g) => layout.order[g.id]?.includes(id));
    if (gi < 0) return;
    const g = groups[gi].id;
    const at = layout.order[g].indexOf(id);
    const to = at + dir;
    if (to >= 0 && to < layout.order[g].length) return move(id, g, to, "key");
    const ng = groups[gi + dir];
    if (!ng) return;
    move(id, ng.id, dir === 1 ? 0 : (layout.order[ng.id] ?? []).length, "key");
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && drag) {
      grab.current = null;
      setDrag(null);
      return;
    }
    const typing = (e.target as HTMLElement).closest("input, textarea, [contenteditable=true]");
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      void save();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key.toLowerCase() === "z" && !typing) {
      e.preventDefault();
      undo();
      return;
    }
    const row = (e.target as HTMLElement).closest<HTMLElement>("[data-se-row]");
    if (row && e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      nudge(row.dataset.seRow as string, e.key === "ArrowUp" ? -1 : 1);
    }
  };

  const grip = (id: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      grab.current = { id, moved: false, over: null, y: e.clientY };
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      const g = grab.current;
      if (!g || g.id !== id) return;
      if (!g.moved && Math.abs(e.clientY - g.y) < 4) return;
      g.moved = true;
      g.over = dropAt(e.clientX, e.clientY, id, layout.order);
      setDrag({ dy: e.clientY - g.y, id, over: g.over });
    },
    onPointerUp: () => {
      const g = grab.current;
      grab.current = null;
      setDrag(null);
      if (g?.moved && g.over) move(id, g.over.group, g.over.index, "pointer");
    },
    onPointerCancel: () => {
      grab.current = null;
      setDrag(null);
    },
  });

  const toggle = (id: string, show: boolean) => {
    if (byId.get(id)?.locked) return;
    change({
      ...layout,
      hidden: show ? layout.hidden.filter((h) => h !== id) : [...layout.hidden, id],
    });
  };

  const rename = (group: string, label: string) => {
    setRenaming(null);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-se-rename="${group}"]`)?.focus({ preventScroll: true }));
    const clean = label.trim();
    if (!clean || clean === layout.groupLabels[group]) return;
    change({ ...layout, groupLabels: { ...layout.groupLabels, [group]: clean } });
  };

  const t = reduce || instant ? { duration: 0 } : spring.snappy;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={cn("relative grid overflow-hidden rounded-2xl border bg-background outline-none md:grid-cols-[1fr_15rem]", drag && "cursor-grabbing select-none", className)}
      onKeyDown={onKeyDown}
      ref={root}
      tabIndex={-1}
    >
      <span aria-live="polite" className="sr-only">
        {said}
      </span>
      <div className="flex items-center gap-2 border-b px-3 py-2 md:col-span-2">
        <span className="font-medium text-sm">Sidebar</span>
        {layout.hidden.length > 0 && <span className="font-mono text-2xs text-muted-foreground tabular-nums">{layout.hidden.length} hidden</span>}
        <div className="ml-auto flex items-center gap-1.5">
          <Button disabled={atDefault} onClick={reset} size="sm" title="Reset to default" variant="ghost">
            <RotateCcwIcon className="size-3.5" variant="stroke" />
            <span className="max-sm:sr-only">Reset</span>
          </Button>
          <Button disabled={!dirty} onClick={cancel} size="sm" variant="outline">
            Cancel
          </Button>
          <Button className="min-w-18" disabled={!dirty && !justSaved} onClick={save} size="sm" title="Save (⌘S)">
            <ContentSwap className="flex items-center gap-1.5" id={justSaved && !dirty ? "saved" : "save"}>
              {justSaved && !dirty ? (
                <>
                  <CheckIcon className="size-3.5" variant="stroke" /> Saved
                </>
              ) : (
                <>
                  Save <Kbd className="max-sm:hidden">⌘S</Kbd>
                </>
              )}
            </ContentSwap>
          </Button>
        </div>
      </div>
      <LayoutGroup>
        <div className="flex min-w-0 flex-col gap-4 p-3 sm:p-4">
          {groups.map((g) => {
            const ids = layout.order[g.id] ?? [];
            const shown = ids.filter((id) => !hidden.has(id)).length;
            return (
              <section aria-label={layout.groupLabels[g.id]} className="flex flex-col gap-1" data-se-group={g.id} key={g.id}>
                <div className="flex h-7 items-center gap-2 px-1">
                  {renaming === g.id ? (
                    <GroupNameInput onDone={(v) => rename(g.id, v)} value={layout.groupLabels[g.id]} />
                  ) : (
                    <button
                      className="focus-ring -mx-1 min-w-0 truncate rounded-sm px-1 font-medium text-muted-foreground text-xs hover:text-foreground"
                      data-se-rename={g.id}
                      onClick={() => setRenaming(g.id)}
                      title="Rename"
                      type="button"
                    >
                      {layout.groupLabels[g.id]}
                    </button>
                  )}
                  <span className="ml-auto font-mono text-2xs text-muted-foreground tabular-nums">
                    {shown}/{ids.length}
                  </span>
                </div>
                <ul className="flex flex-col rounded-xl border bg-card">
                  {ids.length === 0 && (
                    <li
                      className={cn(
                        "flex h-10 items-center justify-center rounded-xl text-muted-foreground text-xs transition-shadow",
                        drag?.over?.group === g.id && !drag.over.row && "ring-2 ring-primary/40",
                      )}
                    >
                      Empty
                    </li>
                  )}
                  {ids.map((id) => {
                    const item = byId.get(id);
                    if (!item) return null;
                    const Icon = item.icon ? ICON[item.icon] : null;
                    const off = hidden.has(id);
                    const lifted = drag?.id === id;
                    const tail = drag?.over && !drag.over.row && drag.over.group === g.id && id === ids.findLast((x) => x !== drag.id);
                    const line = drag?.over?.row === id ? drag.over.edge : tail ? "bottom" : undefined;
                    return (
                      <motion.li className="relative border-b last:border-b-0" data-se-in={g.id} data-se-row={id} key={id} layout="position" layoutId={`se-row-${id}`} transition={t}>
                        {line && <span className={cn("pointer-events-none absolute inset-x-2 z-10 h-0.5 rounded-full bg-primary", line === "top" ? "-top-px" : "-bottom-px")} />}
                        <div
                          className={cn("flex h-10 items-center gap-2 pr-3 pl-1", lifted && "relative z-20 rounded-lg border bg-popover shadow-md")}
                          style={lifted ? { transform: `translateY(${drag.dy}px)` } : undefined}
                        >
                          <button
                            aria-label={`Move ${item.label}`}
                            className={cn(
                              "focus-ring flex size-7 shrink-0 touch-none items-center justify-center rounded-md text-muted-foreground hover:text-foreground",
                              lifted ? "cursor-grabbing" : "cursor-grab",
                            )}
                            data-se-grip=""
                            title="Drag, or Alt ↑ ↓"
                            type="button"
                            {...grip(id)}
                          >
                            <GripVerticalIcon className="size-3.5" variant="stroke" />
                          </button>
                          {Icon && <Icon className={cn("size-4 shrink-0 transition-opacity", off && "opacity-40")} />}
                          <span className={cn("min-w-0 flex-1 truncate text-sm transition-colors", off && "text-muted-foreground line-through decoration-muted-foreground/40")} title={item.label}>
                            {item.label}
                          </span>
                          {item.locked && <LockIcon aria-label="Always shown" className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />}
                          <Switch aria-label={`Show ${item.label}`} checked={!off} disabled={item.locked} onCheckedChange={(v: boolean) => toggle(id, v)} />
                        </div>
                      </motion.li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </LayoutGroup>
      <SidebarPreview byId={byId} groups={groups} layout={layout} reduce={!!reduce} workspace={workspace} />
      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-1/2 z-40 flex max-w-[calc(100%-1.5rem)] -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="min-w-0 truncate" title={toast.text}>
              {toast.text}
            </span>
            <button
              className="focus-ring flex h-6 shrink-0 items-center rounded-sm font-medium text-primary hover:underline"
              onClick={() => {
                setInstant(false);
                change(toast.undo);
                setToast(null);
                requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
              }}
              type="button"
            >
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function GroupNameInput({ value, onDone }: { value: string; onDone: (v: string) => void }) {
  const [draft, setDraft] = React.useState(value);
  const done = React.useRef(false);
  const field = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => {
    field.current?.focus();
    field.current?.select();
  }, []);
  const finish = (v: string) => {
    if (done.current) return;
    done.current = true;
    onDone(v);
  };
  return (
    <Input
      aria-label="Group name"
      className="h-6 max-w-48 px-1.5 text-xs"
      maxLength={24}
      onBlur={() => finish(draft)}
      onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDraft(e.target.value)}
      onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(draft);
        if (e.key === "Escape") finish(value);
      }}
      ref={field}
      value={draft}
    />
  );
}

/** The sidebar as the app shell draws it, from the layout being edited. */
function SidebarPreview({
  groups,
  layout,
  byId,
  workspace,
  reduce,
}: {
  groups: SidebarEditorGroup[];
  layout: SidebarLayout;
  byId: Map<string, SidebarEditorItem>;
  workspace: string;
  reduce: boolean;
}) {
  const hidden = new Set(layout.hidden);
  const first = groups.flatMap((g) => layout.order[g.id] ?? []).find((id) => !hidden.has(id));
  const t = reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out };
  return (
    <aside aria-label="Preview" className="border-t bg-sunken p-3 md:border-t-0 md:border-l">
      <div className="pointer-events-none mx-auto flex w-full max-w-60 select-none flex-col gap-3 rounded-xl border bg-sidebar p-2 shadow-xs" inert>
        <div className="flex h-9 items-center gap-2 px-1.5">
          <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-primary font-semibold text-primary-foreground text-xs">{workspace[0]}</span>
          <span className="min-w-0 flex-1 truncate font-semibold text-sm">{workspace}</span>
        </div>
        <LayoutGroup id="se-preview">
          {groups.map((g) => {
            const ids = (layout.order[g.id] ?? []).filter((id) => !hidden.has(id));
            return (
              <AnimatePresence initial={false} key={g.id}>
                {ids.length > 0 && (
                  <motion.div animate={{ opacity: 1 }} className="flex flex-col gap-0.5" exit={{ opacity: 0 }} initial={{ opacity: 0 }} layout="position" transition={t}>
                    <span className="flex h-6 items-center truncate px-2 text-muted-foreground text-xs">{layout.groupLabels[g.id]}</span>
                    <AnimatePresence initial={false} mode="popLayout">
                      {ids.map((id) => {
                        const item = byId.get(id);
                        if (!item) return null;
                        const Icon = item.icon ? ICON[item.icon] : null;
                        const on = id === first;
                        return (
                          <motion.span
                            animate={{ opacity: 1, scale: 1 }}
                            className={cn("relative flex h-8 shrink-0 items-center gap-2 rounded-md px-2 text-sm", on ? "bg-background text-foreground shadow-xs" : "text-muted-foreground")}
                            exit={{ opacity: 0, scale: reduce ? 1 : 0.97 }}
                            initial={reduce ? false : { opacity: 0, scale: 0.97 }}
                            key={id}
                            layout="position"
                            layoutId={`se-prev-${id}`}
                            style={{ transformOrigin: "left center" }}
                            transition={t}
                          >
                            {Icon && <Icon className="size-4 shrink-0" />}
                            <span className="truncate">{item.label}</span>
                          </motion.span>
                        );
                      })}
                    </AnimatePresence>
                  </motion.div>
                )}
              </AnimatePresence>
            );
          })}
        </LayoutGroup>
      </div>
    </aside>
  );
}
