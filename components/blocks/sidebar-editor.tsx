"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  Building2Icon,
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
  ScrollTextIcon,
  SettingsIcon,
  TrendingUpIcon,
  UsersIcon,
  WalletIcon,
  WorkflowIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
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

export function SidebarEditor({ groups, items, initialLayout, workspace = "Meridian Works", onChange, className }: SidebarEditorProps) {
  const reduce = useReducedMotion();
  const base = React.useMemo(() => defaultSidebarLayout(groups, items), [groups, items]);
  const [layout, setLayout] = React.useState<SidebarLayout>(() => (initialLayout ? reconcile(initialLayout, base, items) : base));
  const root = React.useRef<HTMLDivElement>(null);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const byId = React.useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const hidden = new Set(layout.hidden);

  const change = (next: SidebarLayout) => {
    setLayout(next);
    onChange?.(next);
  };

  const toggle = (id: string, show: boolean) => {
    if (byId.get(id)?.locked) return;
    change({ ...layout, hidden: show ? layout.hidden.filter((h) => h !== id) : [...layout.hidden, id] });
  };

  const rename = (group: string, label: string) => {
    setRenaming(null);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-se-rename="${group}"]`)?.focus({ preventScroll: true }));
    const clean = label.trim();
    if (!clean || clean === layout.groupLabels[group]) return;
    change({ ...layout, groupLabels: { ...layout.groupLabels, [group]: clean } });
  };

  const t = reduce ? { duration: 0 } : spring.snappy;

  return (
    <div className={cn("relative grid overflow-hidden rounded-2xl border bg-background outline-none md:grid-cols-[1fr_15rem]", className)} ref={root} tabIndex={-1}>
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
                  {ids.length === 0 && <li className="flex h-10 items-center justify-center text-muted-foreground text-xs">Empty</li>}
                  {ids.map((id) => {
                    const item = byId.get(id);
                    if (!item) return null;
                    const Icon = item.icon ? ICON[item.icon] : null;
                    const off = hidden.has(id);
                    return (
                      <motion.li className="flex h-10 items-center gap-2.5 border-b px-3 last:border-b-0" data-se-row={id} key={id} layout="position" layoutId={`se-row-${id}`} transition={t}>
                        {Icon && <Icon className={cn("size-4 shrink-0 transition-opacity", off && "opacity-40")} />}
                        <span className={cn("min-w-0 flex-1 truncate text-sm transition-colors", off && "text-muted-foreground line-through decoration-muted-foreground/40")} title={item.label}>
                          {item.label}
                        </span>
                        {item.locked && <LockIcon aria-label="Always shown" className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />}
                        <Switch aria-label={`Show ${item.label}`} checked={!off} disabled={item.locked} onCheckedChange={(v: boolean) => toggle(id, v)} />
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
