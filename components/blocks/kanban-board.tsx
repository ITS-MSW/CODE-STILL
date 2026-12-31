"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { CountBadge } from "@/components/base/count-badge";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { PriorityIndicator, type Priority } from "@/components/base/signal-bars";
import { RelativeTime } from "@/components/base/relative-time";
import { StatusDot, type StatusTone } from "@/components/base/status-pill";
import { Tag } from "@/components/base/tag";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface KanbanCard {
  id: string;
  title: string;
  column: string;
  owner: string;
  due: Date;
  priority: Priority;
  tag?: string;
}

export interface KanbanColumn {
  id: string;
  title: string;
  tone: StatusTone;
}

/**
 * Work in columns. Drag a card to another column; the cards around it make
 * room and it settles with a spring. Each card also has a column picker in
 * its keyboard menu: focus it and press the arrow keys.
 */
export function KanbanBoard({ columns, cards: initialCards }: { columns: KanbanColumn[]; cards: KanbanCard[] }) {
  const [cards, setCards] = React.useState(initialCards);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [over, setOver] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);

  const move = (id: string, column: string) =>
    setCards((current) => {
      const card = current.find((c) => c.id === id);
      if (!card || card.column === column) return current;
      // Moved cards go to the top of their new column.
      return [{ ...card, column }, ...current.filter((c) => c.id !== id)];
    });

  const step = (card: KanbanCard, direction: 1 | -1) => {
    const index = columns.findIndex((c) => c.id === card.column);
    const next = columns[index + direction];
    if (!next) return;
    move(card.id, next.id);
    // The card remounts in its new column; keep focus on it.
    // Looked up inside this board only, so a second board with the same ids never takes the focus.
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-card-id="${CSS.escape(card.id)}"]`)?.focus());
  };

  return (
    <div className="scrollbar-none grid w-full auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto overflow-y-hidden" ref={root}>
      {columns.map((column) => {
        const items = cards.filter((card) => card.column === column.id);
        return (
          // A drop target for pointer drags; the cards' arrow keys are the keyboard path.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <section
            aria-label={column.title}
            className={cn(
              "flex min-h-64 flex-col gap-2 rounded-xl border border-transparent bg-sunken p-2 transition-colors duration-(--duration-fast)",
              over === column.id && dragging && "border-primary/40 bg-selected",
            )}
            key={column.id}
            onDragLeave={() => setOver((current) => (current === column.id ? null : current))}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(column.id);
            }}
            onDrop={(event) => {
              event.preventDefault();
              const id = event.dataTransfer.getData("text/plain");
              if (id) move(id, column.id);
              setOver(null);
              setDragging(null);
            }}
          >
            <header className="flex items-center gap-2 px-1.5 py-1">
              <StatusDot tone={column.tone} />
              <h3 className="min-w-0 truncate font-medium text-sm" title={column.title}>
                {column.title}
              </h3>
              <CountBadge count={items.length} variant="plain" />
            </header>
            {items.map((card) => (
              <Card
                card={card}
                dragging={dragging === card.id}
                key={card.id}
                onDragEnd={() => {
                  setDragging(null);
                  setOver(null);
                }}
                onDragStart={() => setDragging(card.id)}
                onStep={(direction) => step(card, direction)}
              />
            ))}
            {items.length === 0 && <div aria-hidden className="h-12 shrink-0 rounded-lg border border-dashed" />}
          </section>
        );
      })}
    </div>
  );
}

function Card({
  card,
  dragging,
  onDragStart,
  onDragEnd,
  onStep,
}: {
  card: KanbanCard;
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onStep: (direction: 1 | -1) => void;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div layout={!reduce} layoutId={card.id} transition={spring.snappy}>
      <div
        aria-keyshortcuts="ArrowLeft ArrowRight"
        aria-label={`${card.title}. Use the left and right arrow keys to move it between columns.`}
        aria-roledescription="card"
        data-card-id={card.id}
        className={cn(
          "focus-ring grid cursor-grab gap-3 rounded-lg border bg-card p-3 shadow-xs transition-[box-shadow,opacity,scale] duration-(--duration-fast) hover:shadow-sm active:cursor-grabbing",
          dragging && "scale-[0.98] opacity-50",
        )}
        draggable
        onDragEnd={onDragEnd}
        onDragStart={(event) => {
          event.dataTransfer.setData("text/plain", card.id);
          event.dataTransfer.effectAllowed = "move";
          onDragStart();
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") onStep(1);
          if (event.key === "ArrowLeft") onStep(-1);
        }}
        role="button"
        tabIndex={0}
      >
        <div className="flex items-start justify-between gap-2">
          <p className="min-w-0 text-pretty font-medium text-sm leading-snug [overflow-wrap:anywhere]">{card.title}</p>
          <PriorityIndicator className="shrink-0" priority={card.priority} />
        </div>
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          {card.tag && (
            <Tag className="min-w-0 shrink" title={card.tag}>
              {card.tag}
            </Tag>
          )}
          <RelativeTime className="ms-auto shrink-0 whitespace-nowrap tabular-nums" date={card.due} />
          <GradientAvatar name={card.owner} size="xs" />
        </div>
      </div>
    </motion.div>
  );
}
