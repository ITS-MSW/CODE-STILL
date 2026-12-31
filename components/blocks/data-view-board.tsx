"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Checkbox } from "@/components/base/checkbox";
import { GripVerticalIcon } from "@/components/base/icons";
import type { DataViewColumn } from "@/components/blocks/data-view";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface DataViewLane<T> {
  /** The column value this lane holds; "" for rows with none. */
  key: string;
  rows: T[];
}

interface Grab {
  ids: string[];
  from: string;
  x: number;
  y: number;
  ox: number;
  oy: number;
  w: number;
  moved: boolean;
  over: string | null;
}

/**
 * The board layout of a Data View: one lane per value of a groupable
 * column. Cards drag between lanes (a selected card takes the whole
 * selection with it); the card stays in its place while a copy follows
 * the pointer, so the pointer is never lost. On touch, drag by the grip.
 */
export function DataViewBoard<T>({
  lanes,
  column,
  primary,
  fields,
  getId,
  nameOf,
  cell,
  picked,
  cursor,
  peekId,
  dense,
  summary,
  onPress,
  onChoose,
  onDrop,
}: {
  lanes: DataViewLane<T>[];
  column: DataViewColumn<T>;
  primary: DataViewColumn<T>;
  fields: DataViewColumn<T>[];
  getId: (row: T) => string;
  nameOf: (row: T) => string;
  cell: (column: DataViewColumn<T>, row: T) => React.ReactNode;
  picked: ReadonlySet<string>;
  cursor: string | null;
  peekId: string | null;
  dense: boolean;
  summary?: (rows: readonly T[]) => React.ReactNode;
  onPress: (row: T) => (e: React.MouseEvent) => void;
  onChoose: (id: string, range: boolean) => void;
  /** Rows were dropped on another lane. Missing when the host can't move rows. */
  onDrop?: (ids: string[], key: string) => void;
}) {
  const reduce = useReducedMotion();
  const area = React.useRef<HTMLDivElement>(null);
  const strip = React.useRef<HTMLDivElement>(null);
  const grab = React.useRef<Grab | null>(null);
  const dragged = React.useRef(false);
  const [drag, setDrag] = React.useState<{ ids: string[]; from: string; x: number; y: number; w: number; over: string | null } | null>(null);
  const rowsById = new Map(lanes.flatMap((l) => l.rows.map((r) => [getId(r), r] as const)));
  const lead = drag ? rowsById.get(drag.ids[0]) : undefined;

  const handlers = (r: T, lane: string) => {
    const id = getId(r);
    const start = (e: React.PointerEvent<HTMLElement>, card: HTMLElement) => {
      const box = card.getBoundingClientRect();
      const ids = picked.has(id) ? lanes.flatMap((l) => l.rows.map(getId)).filter((x) => picked.has(x)) : [id];
      grab.current = { from: lane, ids, moved: false, over: null, ox: e.clientX - box.left, oy: e.clientY - box.top, w: box.width, x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
    };
    return {
      onClick: (e: React.MouseEvent) => {
        if (!dragged.current) onPress(r)(e);
      },
      /** Mouse and pen drag from anywhere on the card; touch scrolls, so it drags by the grip. */
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (!onDrop || e.button !== 0 || e.pointerType === "touch" || (e.target as HTMLElement).closest("[role=checkbox], button, a")) return;
        start(e, e.currentTarget);
      },
      grip: (e: React.PointerEvent<HTMLElement>) => {
        if (!onDrop) return;
        e.stopPropagation();
        start(e, e.currentTarget.closest("[data-row]") as HTMLElement);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        const g = grab.current;
        const box = area.current?.getBoundingClientRect();
        if (!g || !box || !g.ids.includes(id)) return;
        if (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
        g.moved = true;
        const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.lane !== undefined) as HTMLElement | undefined;
        g.over = hit ? (hit.dataset.lane as string) : null;
        const s = strip.current?.getBoundingClientRect();
        if (s && strip.current) {
          if (e.clientX > s.right - 56) strip.current.scrollLeft += 14;
          else if (e.clientX < s.left + 56) strip.current.scrollLeft -= 14;
        }
        setDrag({ from: g.from, ids: g.ids, over: g.over, w: g.w, x: e.clientX - box.left - g.ox, y: e.clientY - box.top - g.oy });
      },
      onPointerUp: () => {
        const g = grab.current;
        grab.current = null;
        if (!g?.moved) return;
        dragged.current = true;
        setDrag(null);
        if (g.over !== null && g.over !== g.from) onDrop?.(g.ids, g.over);
        requestAnimationFrame(() => {
          dragged.current = false;
        });
      },
      onPointerCancel: () => {
        grab.current = null;
        setDrag(null);
      },
    };
  };

  return (
    <div className={cn("relative h-full", drag && "cursor-grabbing select-none")} ref={area}>
      <div className={cn("scrollbar-none flex h-full gap-3 overflow-x-auto overflow-y-hidden p-3 sm:p-4", !drag && "max-sm:snap-x")} ref={strip}>
        {lanes.map((lane) => {
          const target = drag && drag.over === lane.key && drag.from !== lane.key;
          return (
            <section
              aria-label={lane.key || "None"}
              className={cn(
                "flex w-72 shrink-0 snap-start flex-col rounded-xl border border-transparent bg-muted/50 transition-[background-color,border-color] duration-(--duration-fast) max-sm:w-[82%]",
                target && "border-primary/40 bg-selected/40",
              )}
              data-lane={lane.key}
              key={lane.key || "none"}
            >
              <header className="flex flex-wrap items-center gap-x-2 gap-y-0.5 px-3 pt-2.5 pb-2 text-xs">
                <span className="min-w-0 max-w-full shrink-0 truncate font-medium" title={lane.key || undefined}>{lane.key ? (column.renderValue?.(lane.key) ?? lane.key) : "None"}</span>
                <span className="text-muted-foreground tabular-nums">{lane.rows.length}</span>
                {summary && lane.rows.length > 0 && <span className="basis-full truncate text-muted-foreground tabular-nums">{summary(lane.rows)}</span>}
              </header>
              <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-2 pb-2">
                {lane.rows.map((r) => {
                  const id = getId(r);
                  const h = handlers(r, lane.key);
                  const on = picked.has(id);
                  const lifted = drag?.ids.includes(id);
                  return (
                    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the view's own keys drive cards
                    <div
                      className={cn(
                        "group/card relative scroll-my-2 rounded-lg border bg-card shadow-xs transition-[opacity,border-color,box-shadow] duration-(--duration-fast)",
                        dense ? "px-2.5 py-1.5" : "p-2.5",
                        onDrop ? "cursor-grab active:cursor-grabbing" : "cursor-pointer",
                        on ? "border-primary/50 bg-selected/40" : "hover:border-border-strong",
                        (id === cursor || id === peekId) && !on && "border-border-strong shadow-sm",
                        lifted && "border-dashed opacity-40 shadow-none",
                      )}
                      data-row={id}
                      key={id}
                      onClick={h.onClick}
                      onPointerCancel={h.onPointerCancel}
                      onPointerDown={h.onPointerDown}
                      onPointerMove={h.onPointerMove}
                      onPointerUp={h.onPointerUp}
                    >
                      {id === cursor && <span aria-hidden className="absolute inset-y-2 -left-px w-0.5 rounded-full bg-primary" />}
                      <div className="flex items-start gap-2">
                        <div className="min-w-0 flex-1 truncate font-medium text-sm">{cell(primary, r)}</div>
                        <DataViewRowCheck
                          className={cn("pt-0.5 transition-opacity duration-(--duration-fast)", on || picked.size > 0 ? "opacity-100" : "opacity-0 group-hover/card:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100")}
                          label={nameOf(r)}
                          on={on}
                          onChoose={(range) => onChoose(id, range)}
                        />
                      </div>
                      {fields.length > 0 && !dense && <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">{fields.map((f) => <React.Fragment key={f.id}>{cell(f, r)}</React.Fragment>)}</div>}
                      {onDrop && (
                        <span
                          aria-hidden
                          className="absolute right-1 bottom-1 hidden size-6 touch-none place-items-center rounded text-muted-foreground pointer-coarse:grid"
                          onPointerDown={h.grip}
                        >
                          <GripVerticalIcon className="size-3.5" variant="stroke" />
                        </span>
                      )}
                    </div>
                  );
                })}
                <AnimatePresence initial={false}>
                  {target && (
                    <motion.div
                      animate={{ opacity: 1 }}
                      className="h-12 shrink-0 rounded-lg border border-primary/40 border-dashed"
                      exit={{ opacity: 0, transition: { duration: duration.instant } }}
                      initial={{ opacity: 0 }}
                      transition={{ duration: duration.fast, ease: ease.out }}
                    />
                  )}
                </AnimatePresence>
                {lane.rows.length === 0 && !target && <div className="h-12 shrink-0 rounded-lg border border-dashed" />}
              </div>
            </section>
          );
        })}
      </div>

      {drag && lead && (
        <motion.div
          animate={reduce ? { opacity: 1 } : { opacity: 1, rotate: 1.5, scale: 1.02 }}
          className="pointer-events-none absolute top-0 left-0 z-40 rounded-lg border bg-card p-2.5 shadow-lg"
          initial={{ opacity: 0.6, rotate: 0, scale: 1 }}
          style={{ width: drag.w, x: drag.x, y: drag.y }}
          transition={{ duration: duration.fast, ease: ease.out }}
        >
          <div className="truncate font-medium text-sm">{cell(primary, lead)}</div>
          {drag.ids.length > 1 && <span className="absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 font-medium text-2xs text-primary-foreground tabular-nums">{drag.ids.length}</span>}
        </motion.div>
      )}
    </div>
  );
}

/**
 * A row's checkbox. Shift-click picks a range; a click here never opens
 * the row it sits in.
 */
export function DataViewRowCheck({ label, on, onChoose, className }: { label: string; on: boolean; onChoose: (range: boolean) => void; className?: string }) {
  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- only keeps the row from opening
    <span
      className={cn("relative flex", className)}
      onClick={(e) => e.stopPropagation()}
      onClickCapture={(e) => {
        if (!e.shiftKey) return;
        e.stopPropagation();
        onChoose(true);
      }}
    >
      <Checkbox aria-label={`Select ${label}`} checked={on} onCheckedChange={() => onChoose(false)} />
    </span>
  );
}
