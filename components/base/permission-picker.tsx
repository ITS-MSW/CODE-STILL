"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/base/collapsible";
import {
  ChevronDownIcon,
  ChevronsUpDownIcon,
  LinkIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
} from "@/components/base/icons";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface PermissionArea {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

export interface PermissionCapability {
  id: string;
  /** The id of the area it sits under. */
  area: string;
  label: string;
  /** Capabilities this one can't work without. Turning it on turns them on. */
  requires?: string[];
  /** Marks it as sensitive. A string says why, in its tooltip. */
  sensitive?: boolean | string;
}

export interface PermissionRole {
  id: string;
  label: string;
  capabilities: string[];
}

export interface PermissionLocation {
  value: string;
  label: string;
}

export interface PermissionPickerProps {
  areas: PermissionArea[];
  capabilities: PermissionCapability[];
  /** Presets. Picking one sets every capability at once. */
  roles?: PermissionRole[];
  value: string[];
  onValueChange: (value: string[]) => void;
  /** What the changes are counted against. Defaults to `value` on mount. */
  baseline?: string[];
  /** Shows the location scope when given. */
  locations?: PermissionLocation[];
  /** The picked locations, or `null` for all of them. */
  scope?: string[] | null;
  onScopeChange?: (scope: string[] | null) => void;
  /** Areas open on mount. Defaults to all. */
  defaultOpenAreas?: string[];
  disabled?: boolean;
  className?: string;
  "aria-label"?: string;
}

type Note = { text: string; token: number };
type Wave = { delays: Map<string, number>; token: number };

const CUSTOM = "__custom";
const NO_ROLES: PermissionRole[] = [];
const NOTE_MS = 1400;
const WAVE_SPAN_MS = 280;
const WAVE_STEP_MS = 34;

function sameSet(a: Set<string>, b: string[]) {
  const unique = new Set(b);
  if (unique.size !== a.size) return false;
  for (const id of unique) if (!a.has(id)) return false;
  return true;
}

/** Follows `edges` from each id, returning every id reached, the starts included. */
function reach(start: string[], edges: Map<string, string[]>) {
  const seen = new Set<string>();
  const stack = [...start];
  while (stack.length) {
    const id = stack.pop() as string;
    if (seen.has(id)) continue;
    seen.add(id);
    for (const next of edges.get(id) ?? []) stack.push(next);
  }
  return seen;
}

function scopeLabel(scope: string[] | null | undefined, locations: PermissionLocation[]) {
  if (!scope || scope.length === locations.length) return "All locations";
  if (scope.length === 1) return locations.find((l) => l.value === scope[0])?.label ?? "1 location";
  return `${scope.length} locations`;
}

/**
 * Sets what one person or group may do on one thing. Capabilities sit in
 * areas that fold, each with an all/none box. A role preset sets them in a
 * quick wave down the list; any single change makes it Custom, with a way
 * back. Turning a capability on brings what it needs; turning one off
 * takes what needs it, and the rows that moved because of it light up.
 * The footer counts changes against `baseline` and lists them.
 */
export function PermissionPicker({
  areas,
  capabilities,
  roles = NO_ROLES,
  value,
  onValueChange,
  baseline: baselineProp,
  locations,
  scope,
  onScopeChange,
  defaultOpenAreas,
  disabled,
  className,
  "aria-label": ariaLabel = "Permissions",
}: PermissionPickerProps) {
  const reduce = useReducedMotion();
  const uid = React.useId();
  const [mountValue] = React.useState(value);
  const baseline = baselineProp ?? mountValue;

  const byId = React.useMemo(() => new Map(capabilities.map((c) => [c.id, c])), [capabilities]);
  const order = React.useMemo(() => {
    const rank = new Map(areas.map((a, i) => [a.id, i]));
    return capabilities.toSorted((a, b) => (rank.get(a.area) ?? 0) - (rank.get(b.area) ?? 0)).map((c) => c.id);
  }, [areas, capabilities]);
  const needs = React.useMemo(() => new Map(capabilities.map((c) => [c.id, c.requires ?? []])), [capabilities]);
  const neededBy = React.useMemo(() => {
    const map = new Map<string, string[]>();
    for (const c of capabilities) for (const r of c.requires ?? []) map.set(r, [...(map.get(r) ?? []), c.id]);
    return map;
  }, [capabilities]);

  const on = React.useMemo(() => new Set(value), [value]);
  const base = React.useMemo(() => new Set(baseline), [baseline]);
  const matched = roles.find((r) => sameSet(on, r.capabilities));
  const [baseRole, setBaseRole] = React.useState<string | undefined>(
    () => (roles.find((r) => sameSet(new Set(value), r.capabilities)) ?? roles.find((r) => sameSet(new Set(baseline), r.capabilities)))?.id,
  );
  const resetRole = matched ? undefined : roles.find((r) => r.id === baseRole);

  const [open, setOpen] = React.useState(() => new Set(defaultOpenAreas ?? areas.map((a) => a.id)));
  const [notes, setNotes] = React.useState<Record<string, Note>>({});
  const [wave, setWave] = React.useState<Wave | null>(null);
  const token = React.useRef(0);
  const timers = React.useRef(new Set<ReturnType<typeof setTimeout>>());

  React.useEffect(() => {
    const pending = timers.current;
    return () => {
      for (const t of pending) clearTimeout(t);
    };
  }, []);

  const later = (fn: () => void, ms: number) => {
    const t = setTimeout(() => {
      timers.current.delete(t);
      fn();
    }, ms);
    timers.current.add(t);
  };

  const emit = (next: Set<string>) => onValueChange(order.filter((id) => next.has(id)));

  const note = (ids: string[], text: string) => {
    if (!ids.length) return;
    const t = ++token.current;
    setNotes((prev) => {
      const out = { ...prev };
      for (const id of ids) out[id] = { text, token: t };
      return out;
    });
    later(() => {
      setNotes((prev) => {
        const out = { ...prev };
        for (const id of ids) if (out[id]?.token === t) delete out[id];
        return out;
      });
    }, NOTE_MS);
  };

  /** Sets a whole new value, flipping the changed rows top to bottom. */
  const setAll = (target: Iterable<string>) => {
    const next = reach([...target].filter((id) => byId.has(id)), needs);
    const changed = order.filter((id) => on.has(id) !== next.has(id));
    if (!reduce && changed.length > 1) {
      const step = Math.min(WAVE_STEP_MS, WAVE_SPAN_MS / (changed.length - 1));
      const t = ++token.current;
      setWave({ delays: new Map(changed.map((id, i) => [id, Math.round(i * step)])), token: t });
      later(() => setWave((w) => (w?.token === t ? null : w)), WAVE_SPAN_MS + duration.base * 1000 + 60);
    } else {
      setWave(null);
    }
    emit(next);
  };

  const pickRole = (id: string) => {
    const role = roles.find((r) => r.id === id);
    if (!role) return;
    setBaseRole(role.id);
    setAll(role.capabilities);
  };

  const toggle = (id: string, turnOn: boolean) => {
    setWave(null);
    const next = new Set(on);
    const cap = byId.get(id);
    if (turnOn) {
      const brought = [...reach([id], needs)].filter((x) => !on.has(x));
      for (const x of brought) next.add(x);
      note(brought.filter((x) => x !== id), `Needed by ${cap?.label}`);
    } else {
      const taken = [...reach([id], neededBy)].filter((x) => on.has(x));
      for (const x of taken) next.delete(x);
      note(taken.filter((x) => x !== id), `Needs ${cap?.label}`);
    }
    emit(next);
  };

  const toggleArea = (area: PermissionArea, turnOn: boolean) => {
    setWave(null);
    const own = order.filter((id) => byId.get(id)?.area === area.id);
    const next = new Set(on);
    if (turnOn) {
      const brought = [...reach(own, needs)].filter((x) => !on.has(x));
      for (const x of brought) next.add(x);
      note(brought.filter((x) => byId.get(x)?.area !== area.id), `Needed by ${area.label}`);
    } else {
      const taken = [...reach(own, neededBy)].filter((x) => on.has(x));
      for (const x of taken) next.delete(x);
      note(taken.filter((x) => byId.get(x)?.area !== area.id), `Needs ${area.label}`);
    }
    emit(next);
  };

  const added = order.filter((id) => on.has(id) && !base.has(id));
  const removed = order.filter((id) => !on.has(id) && base.has(id));
  const sensitiveOn = order.filter((id) => on.has(id) && byId.get(id)?.sensitive);

  return (
    <div
      aria-label={ariaLabel}
      className={cn("flex w-full flex-col rounded-xl border bg-card text-card-foreground shadow-xs", className)}
      data-slot="permission-picker"
      role="group"
    >
      {(roles.length > 0 || (locations && locations.length > 0)) && (
        <div className="flex flex-col gap-1.5 border-b p-2">
          {roles.length > 0 && (
            <SegmentedControl
              aria-label="Role"
              className="w-full overflow-x-auto overflow-y-hidden scrollbar-none"
              disabled={disabled}
              onValueChange={(v) => v && v !== CUSTOM && pickRole(v)}
              value={matched?.id ?? CUSTOM}
            >
              {roles.map((r) => (
                <SegmentedControlItem key={r.id} value={r.id}>
                  {r.label}
                </SegmentedControlItem>
              ))}
              <SegmentedControlItem className="data-disabled:opacity-40" disabled={disabled || Boolean(matched)} value={CUSTOM}>
                Custom
              </SegmentedControlItem>
            </SegmentedControl>
          )}
          <div className="flex h-7 items-center gap-2">
            {locations && locations.length > 0 && (
              <ScopePicker disabled={disabled} locations={locations} onScopeChange={onScopeChange} scope={scope} />
            )}
            <AnimatePresence initial={false}>
              {resetRole && (
                <motion.div
                  animate={{ opacity: 1, x: 0 }}
                  className="ms-auto"
                  exit={{ opacity: 0, x: reduce ? 0 : 4, transition: { duration: duration.instant } }}
                  initial={{ opacity: 0, x: reduce ? 0 : 4 }}
                  key="reset"
                  transition={{ duration: duration.base, ease: ease.out }}
                >
                  <Button disabled={disabled} onClick={() => pickRole(resetRole.id)} size="sm" variant="ghost">
                    <RotateCcwIcon className="size-3.5 text-muted-foreground" />
                    Reset to {resetRole.label}
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div className="flex flex-col p-1">
        {areas.map((area) => {
          const own = order.filter((id) => byId.get(id)?.area === area.id);
          if (!own.length) return null;
          const count = own.filter((id) => on.has(id)).length;
          const isOpen = open.has(area.id);
          const hiddenNote = !isOpen && own.some((id) => notes[id]);
          return (
            <Collapsible
              key={area.id}
              onOpenChange={(o) =>
                setOpen((prev) => {
                  const next = new Set(prev);
                  if (o) next.add(area.id);
                  else next.delete(area.id);
                  return next;
                })
              }
              open={isOpen}
            >
              <div className="relative flex h-9 items-center gap-2 rounded-lg pr-2.5 pl-1">
                <Flash show={hiddenNote} />
                <CollapsibleTrigger className="relative flex h-7 min-w-0 flex-1 items-center gap-2 px-1.5 text-left">
                  <ChevronDownIcon
                    className={cn(
                      "size-3 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast) ease-out",
                      !isOpen && "-rotate-90",
                    )}
                    variant="stroke"
                  />
                  {area.icon && <span className="flex shrink-0 text-muted-foreground [&_svg]:size-4">{area.icon}</span>}
                  <span className="truncate font-medium text-sm">{area.label}</span>
                  <Pips ids={own} on={on} sensitive={(id) => Boolean(byId.get(id)?.sensitive)} wave={wave} />
                  <span className="ms-auto shrink-0 text-muted-foreground text-xs tabular-nums">
                    {count} of {own.length}
                  </span>
                </CollapsibleTrigger>
                <Checkbox
                  aria-label={`All of ${area.label}`}
                  checked={count === own.length ? true : count === 0 ? false : "indeterminate"}
                  disabled={disabled}
                  onCheckedChange={(c) => toggleArea(area, c === true)}
                />
              </div>
              <CollapsiblePanel>
                <ul aria-label={area.label} className="flex flex-col pb-1">
                  {own.map((id) => {
                    const cap = byId.get(id) as PermissionCapability;
                    const delta = on.has(id) === base.has(id) ? undefined : on.has(id) ? "added" : "removed";
                    return (
                      <Row
                        cap={cap}
                        checked={on.has(id)}
                        delay={wave?.delays.get(id)}
                        delta={delta}
                        disabled={disabled}
                        id={`${uid}-${id}`}
                        key={id}
                        needs={(cap.requires ?? []).map((r) => byId.get(r)?.label).filter(Boolean).join(", ")}
                        note={notes[id]}
                        onToggle={(next) => toggle(id, next)}
                        reduce={Boolean(reduce)}
                      />
                    );
                  })}
                </ul>
              </CollapsiblePanel>
            </Collapsible>
          );
        })}
        {capabilities.length === 0 && <p className="px-3 py-6 text-center text-muted-foreground text-sm">No capabilities</p>}
      </div>

      <div className="flex h-11 items-center gap-3 border-t pr-2 pl-3.5">
        <Summary added={added.length} removed={removed.length} />
        {sensitiveOn.length > 0 && (
          <Tooltip>
            <TooltipTrigger
              render={
                <span
                  aria-label={`${sensitiveOn.length} sensitive on`}
                  className="flex items-center gap-1 text-warning-foreground text-xs tabular-nums"
                  role="img"
                />
              }
            >
              <ShieldAlertIcon className="size-3.5" />
              {sensitiveOn.length}
            </TooltipTrigger>
            <TooltipContent>{sensitiveOn.map((id) => byId.get(id)?.label).join(", ")}</TooltipContent>
          </Tooltip>
        )}
        <div className="ms-auto flex items-center gap-1">
          <Popover>
            <PopoverTrigger render={<Button disabled={!added.length && !removed.length} size="sm" variant="ghost" />}>
              Review
            </PopoverTrigger>
            <PopoverContent align="end" className="w-64 p-1">
              <DiffList added={added} byId={byId} areas={areas} removed={removed} />
            </PopoverContent>
          </Popover>
          <Button
            disabled={disabled || (!added.length && !removed.length)}
            onClick={() => {
              setBaseRole(roles.find((r) => sameSet(base, r.capabilities))?.id ?? baseRole);
              setAll(baseline);
            }}
            size="sm"
            variant="outline"
          >
            <RotateCcwIcon className="size-3.5" />
            Revert
          </Button>
        </div>
      </div>
    </div>
  );
}

function Row({
  cap,
  checked,
  delay,
  delta,
  disabled,
  id,
  needs,
  note,
  onToggle,
  reduce,
}: {
  cap: PermissionCapability;
  checked: boolean;
  delay?: number;
  delta?: "added" | "removed";
  disabled?: boolean;
  id: string;
  needs: string;
  note?: Note;
  onToggle: (on: boolean) => void;
  reduce: boolean;
}) {
  const labelId = `${id}-label`;
  const wave = delay === undefined ? undefined : ({ "--wave": `${delay}ms` } as React.CSSProperties);
  return (
    <li className="group/row relative">
      <Flash show={Boolean(note)} token={note?.token} />
      <div
        className={cn(
          "relative flex min-h-8 items-center gap-2 rounded-md pr-2.5 pl-8 transition-colors duration-(--duration-fast) hover:bg-accent",
          disabled && "pointer-events-none opacity-60",
        )}
      >
        <AnimatePresence initial={false}>
          {delta && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              aria-hidden
              className={cn(
                "absolute top-1/2 left-4 size-1.5 -translate-y-1/2 rounded-full",
                delta === "added" ? "bg-success" : "bg-destructive",
              )}
              exit={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
              key={delta}
              transition={spring.snappy}
            />
          )}
        </AnimatePresence>
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 self-stretch py-1.5 text-sm" htmlFor={id} id={labelId}>
          <span className="truncate">{cap.label}</span>
          {delta && <span className="sr-only">{delta === "added" ? "(added)" : "(removed)"}</span>}
        </label>
        {cap.sensitive && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  aria-label={typeof cap.sensitive === "string" ? `Sensitive: ${cap.sensitive}` : "Sensitive"}
                  className="focus-ring -ms-1 flex shrink-0 rounded-sm text-warning-foreground"
                  type="button"
                />
              }
            >
              <ShieldAlertIcon className="size-3.5" />
            </TooltipTrigger>
            <TooltipContent>{typeof cap.sensitive === "string" ? cap.sensitive : "Sensitive"}</TooltipContent>
          </Tooltip>
        )}
        {needs && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  aria-label={`Needs ${needs}`}
                  className="focus-ring flex shrink-0 rounded-sm text-subtle-foreground opacity-0 transition-opacity duration-(--duration-fast) focus-visible:opacity-100 group-hover/row:opacity-100"
                  type="button"
                />
              }
            >
              <LinkIcon className="size-3" />
            </TooltipTrigger>
            <TooltipContent>Needs {needs}</TooltipContent>
          </Tooltip>
        )}
        <span aria-live="polite" className="ms-auto flex min-w-0 justify-end">
          <AnimatePresence initial={false}>
            {note && (
              <motion.span
                animate={{ opacity: 1, x: 0 }}
                className="truncate text-highlight text-xs"
                exit={{ opacity: 0, transition: { duration: duration.base } }}
                initial={{ opacity: 0, x: reduce ? 0 : 4 }}
                key={note.token}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                {note.text}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <Switch
          aria-labelledby={labelId}
          checked={checked}
          className="delay-(--wave) *:delay-(--wave)"
          disabled={disabled}
          id={id}
          onCheckedChange={(c) => onToggle(c)}
          style={wave}
        />
      </div>
    </li>
  );
}

/** A soft wash that rises fast and fades, for a row that changed by itself. */
function Flash({ show, token }: { show: boolean; token?: number }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          animate={{ opacity: 1 }}
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-md bg-selected"
          exit={{ opacity: 0, transition: { duration: 0.6, ease: ease.out } }}
          initial={{ opacity: 0 }}
          key={token ?? "flash"}
          transition={{ duration: duration.fast, ease: ease.out }}
        />
      )}
    </AnimatePresence>
  );
}

/** One tick per capability, filled when on. Follows the wave. */
function Pips({
  ids,
  on,
  sensitive,
  wave,
}: {
  ids: string[];
  on: Set<string>;
  sensitive: (id: string) => boolean;
  wave: Wave | null;
}) {
  return (
    <span aria-hidden className="flex shrink-0 items-center gap-0.5 ps-1">
      {ids.map((id) => {
        const delay = wave?.delays.get(id);
        return (
          <span
            className={cn(
              "h-2.5 w-1 rounded-full transition-[background-color,scale] delay-(--wave) duration-(--duration-base) ease-out",
              on.has(id) ? (sensitive(id) ? "scale-y-100 bg-warning" : "scale-y-100 bg-primary") : "scale-y-60 bg-border-strong",
            )}
            key={id}
            style={delay === undefined ? undefined : ({ "--wave": `${delay}ms` } as React.CSSProperties)}
          />
        );
      })}
    </span>
  );
}

/** "+2 −1", each number popping as it changes. */
function Summary({ added, removed }: { added: number; removed: number }) {
  const reduce = useReducedMotion();
  if (!added && !removed) return <span className="text-muted-foreground text-xs">No changes</span>;
  const pop = { animate: { opacity: 1, scale: 1 }, initial: reduce ? false : { opacity: 0.4, scale: 0.85 }, transition: spring.snappy };
  return (
    <span aria-live="polite" className="flex items-center gap-2 font-medium text-xs tabular-nums">
      {added > 0 && (
        <motion.span className="inline-block text-success-foreground" key={`a${added}`} {...pop}>
          <span className="sr-only">Added </span>+{added}
        </motion.span>
      )}
      {removed > 0 && (
        <motion.span className="inline-block text-destructive-foreground" key={`r${removed}`} {...pop}>
          <span className="sr-only">Removed </span>−{removed}
        </motion.span>
      )}
    </span>
  );
}

function DiffList({
  added,
  removed,
  byId,
  areas,
}: {
  added: string[];
  removed: string[];
  byId: Map<string, PermissionCapability>;
  areas: PermissionArea[];
}) {
  const areaLabel = (id: string) => areas.find((a) => a.id === byId.get(id)?.area)?.label;
  const items = [...added.map((id) => ({ id, kind: "added" as const })), ...removed.map((id) => ({ id, kind: "removed" as const }))];
  return (
    <ul aria-label="Changes" className="flex flex-col">
      {items.map(({ id, kind }) => {
        const cap = byId.get(id);
        return (
          <li className="flex min-h-7 items-center gap-2 rounded-sm px-2 text-sm" key={id}>
            {kind === "added" ? (
              <PlusIcon aria-label="Added" className="size-3.5 shrink-0 text-success-foreground" variant="stroke" />
            ) : (
              <MinusIcon aria-label="Removed" className="size-3.5 shrink-0 text-destructive-foreground" variant="stroke" />
            )}
            <span className={cn("truncate", kind === "removed" && "text-muted-foreground line-through decoration-border-strong")}>
              {cap?.label}
            </span>
            {cap?.sensitive && <ShieldAlertIcon aria-label="Sensitive" className="size-3 shrink-0 text-warning-foreground" />}
            <span className="ms-auto shrink-0 text-muted-foreground text-xs">{areaLabel(id)}</span>
          </li>
        );
      })}
    </ul>
  );
}

function ScopePicker({
  locations,
  scope,
  onScopeChange,
  disabled,
}: {
  locations: PermissionLocation[];
  scope?: string[] | null;
  onScopeChange?: (scope: string[] | null) => void;
  disabled?: boolean;
}) {
  const all = !scope || scope.length === locations.length;
  const picked = new Set(all ? locations.map((l) => l.value) : scope);
  const set = (next: Set<string>) =>
    onScopeChange?.(next.size === locations.length ? null : locations.map((l) => l.value).filter((v) => next.has(v)));
  return (
    <Popover>
      <PopoverTrigger render={<Button className="-ms-1" disabled={disabled} size="sm" variant="ghost" />}>
        <MapPinIcon className="size-3.5 text-muted-foreground" />
        {scopeLabel(scope, locations)}
        <ChevronsUpDownIcon className="size-3 text-muted-foreground" variant="stroke" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-56 p-1">
        <div className="flex flex-col">
          <ScopeRow checked={all ? true : "indeterminate"} disabled={all} label="All locations" onChange={() => onScopeChange?.(null)} />
          <div className="-mx-1 my-1 h-px bg-border" />
          {locations.map((l) => {
            const isOn = picked.has(l.value);
            return (
              <ScopeRow
                checked={isOn}
                disabled={isOn && picked.size === 1}
                key={l.value}
                label={l.label}
                onChange={(c) => {
                  const next = new Set(picked);
                  if (c) next.add(l.value);
                  else next.delete(l.value);
                  set(next);
                }}
              />
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

function ScopeRow({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean | "indeterminate";
  disabled?: boolean;
  label: string;
  onChange: (on: boolean) => void;
}) {
  return (
    // oxlint-disable-next-line jsx-a11y/label-has-associated-control
    <label
      className={cn(
        "flex h-7 cursor-pointer items-center gap-2 rounded-sm px-2 text-sm transition-colors duration-(--duration-fast) hover:bg-accent",
        disabled && "cursor-default hover:bg-transparent",
      )}
    >
      <Checkbox checked={checked} disabled={disabled} onCheckedChange={(c) => onChange(c === true)} />
      <span className="truncate">{label}</span>
    </label>
  );
}
