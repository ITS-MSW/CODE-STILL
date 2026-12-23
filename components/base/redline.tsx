"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CheckCheckIcon, CheckIcon, SparklesIcon, UndoIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** A change in the text: delete `del`, insert `ins`, or both for a swap. */
export interface RedlineChange {
  del?: string;
  ins?: string;
  reason?: string;
}

/** Plain text, or a change to review. */
export type RedlineSegment = string | RedlineChange;

type Decision = "accepted" | "rejected";

export interface RedlineProps {
  segments: RedlineSegment[];
  title?: string;
  /** Called once every change has a decision, with the resulting text. */
  onComplete?: (text: string) => void;
  className?: string;
}

/** A number that rolls up or down when it changes. */
function RollingCount({ value }: { value: number }) {
  const reduce = useReducedMotion();
  // Roll up when the number grows, down when it shrinks.
  const [previous, setPrevious] = React.useState(value);
  const [up, setUp] = React.useState(false);
  if (value !== previous) {
    setUp(value > previous);
    setPrevious(value);
  }
  return (
    <span className="relative inline-flex h-4 min-w-[1ch] justify-center overflow-hidden tabular-nums">
      <AnimatePresence custom={up} initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          custom={up}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: up ? "100%" : "-100%" }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: up ? "-100%" : "100%" }}
          key={value}
          transition={spring.snappy}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function describe(change: RedlineChange) {
  if (change.del && change.ins) return `Replace “${change.del}” with “${change.ins}”`;
  if (change.ins) return `Insert “${change.ins}”`;
  return `Delete “${change.del}”`;
}

/**
 * Suggested edits to review one by one, like an assistant's rewrite of a
 * contract clause. Hover or focus a change to get accept and reject, with
 * the reason beside them. Keys: Enter or A accepts, Backspace or R
 * rejects, arrows move, ⌘Z undoes. Accept all resolves the rest in a
 * quick cascade, and one undo takes the whole batch back.
 */
export function Redline({ segments, title = "Suggested edits", onComplete, className }: RedlineProps) {
  const reduce = useReducedMotion();
  const [decisions, setDecisions] = React.useState<Record<number, Decision>>({});
  const [history, setHistory] = React.useState<number[][]>([]);
  const [active, setActive] = React.useState<number | null>(null);
  const [chip, setChip] = React.useState<{ index: number; x: number; y: number } | null>(null);
  const changeRefs = React.useRef(new Map<number, HTMLSpanElement>());
  const bodyRef = React.useRef<HTMLDivElement>(null);
  const chipRef = React.useRef<HTMLSpanElement>(null);
  const undoRef = React.useRef<HTMLButtonElement>(null);
  const openTimer = React.useRef<number | undefined>(undefined);
  // Once one chip has shown, moving to the next change shows its chip at once.
  const warm = React.useRef(false);
  const coolTimer = React.useRef<number | undefined>(undefined);

  const changes = segments.flatMap((segment, index) => (typeof segment === "string" ? [] : [index]));
  const pending = changes.filter((index) => !decisions[index]);
  const accepted = changes.filter((index) => decisions[index] === "accepted").length;
  const done = pending.length === 0;
  const text = segments
    .map((segment, index) => {
      if (typeof segment === "string") return segment;
      return decisions[index] === "rejected" ? (segment.del ?? "") : (segment.ins ?? "");
    })
    .join("");

  const reported = React.useRef(false);
  React.useEffect(() => {
    if (done && !reported.current) onComplete?.(text);
    reported.current = done;
  }, [done, onComplete, text]);

  React.useEffect(
    () => () => {
      window.clearTimeout(openTimer.current);
      window.clearTimeout(coolTimer.current);
    },
    [],
  );

  const show = (index: number, now = false) => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(coolTimer.current);
    if (now || warm.current) {
      warm.current = true;
      setActive(index);
    } else {
      openTimer.current = window.setTimeout(() => {
        warm.current = true;
        setActive(index);
      }, 120);
    }
  };

  const hide = (index: number) => {
    window.clearTimeout(openTimer.current);
    setActive((current) => (current === index ? null : current));
    coolTimer.current = window.setTimeout(() => {
      warm.current = false;
    }, 400);
  };

  // Sit the chip above the first line of the change, kept inside the card.
  React.useLayoutEffect(() => {
    if (active === null) return;
    const first = changeRefs.current.get(active)?.getClientRects()[0];
    const body = bodyRef.current;
    if (!first || !body) return;
    const box = body.getBoundingClientRect();
    const half = (chipRef.current?.offsetWidth ?? 0) / 2;
    const center = first.left - box.left + first.width / 2;
    setChip({ index: active, x: Math.min(Math.max(center, half + 8), box.width - half - 8), y: first.top - box.top });
  }, [active]);

  const focusNext = (from: number, direction: 1 | -1, list = pending) => {
    const ordered = direction === 1 ? list : list.toReversed();
    const next =
      ordered.find((index) => (direction === 1 ? index > from : index < from)) ?? ordered.find((index) => index !== from);
    // With nothing left to review, keep focus in the card, on Undo.
    if (next === undefined) requestAnimationFrame(() => undoRef.current?.focus());
    else changeRefs.current.get(next)?.focus();
  };

  const decide = (index: number, decision: Decision) => {
    setDecisions((current) => ({ ...current, [index]: decision }));
    setHistory((current) => [...current, [index]]);
    focusNext(
      index,
      1,
      pending.filter((other) => other !== index),
    );
  };

  const acceptAll = () => {
    if (done) return;
    const batch = pending;
    setHistory((current) => [...current, batch]);
    requestAnimationFrame(() => undoRef.current?.focus());
    if (reduce) {
      setDecisions((current) => ({ ...current, ...Object.fromEntries(batch.map((index) => [index, "accepted"])) }));
      return;
    }
    // A short cascade reads as "each one was applied", not a jump cut.
    batch.forEach((index, order) => {
      window.setTimeout(() => setDecisions((current) => ({ ...current, [index]: "accepted" })), order * 45);
    });
  };

  const undo = () => {
    const last = history.at(-1);
    if (!last) return;
    setHistory((current) => current.slice(0, -1));
    setDecisions((current) => {
      const next = { ...current };
      for (const index of last) delete next[index];
      return next;
    });
    requestAnimationFrame(() => changeRefs.current.get(last[0])?.focus());
  };

  const onChangeKey = (event: React.KeyboardEvent, index: number) => {
    const key = event.key.toLowerCase();
    const run = (action: () => void) => {
      event.preventDefault();
      action();
    };
    if (key === "enter" || key === "a") run(() => decide(index, "accepted"));
    else if (key === "backspace" || key === "delete" || key === "r") run(() => decide(index, "rejected"));
    else if (key === "arrowright" || key === "arrowdown") run(() => focusNext(index, 1));
    else if (key === "arrowleft" || key === "arrowup") run(() => focusNext(index, -1));
  };

  return (
    // The shortcut covers the whole card; the changes and buttons inside are the focusable parts.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      aria-label={title}
      className={cn("w-full max-w-lg rounded-xl border bg-card text-card-foreground shadow-sm", className)}
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
          event.preventDefault();
          undo();
        }
      }}
    >
      <header className="flex items-center gap-2 border-b px-4 py-2.5">
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground max-sm:hidden">
          <SparklesIcon className="size-3" variant="fill" />
        </span>
        <h2 className="truncate font-medium text-sm">{title}</h2>
        <span className="flex shrink-0 items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-muted-foreground text-xs">
          <RollingCount value={pending.length} /> left
        </span>
        <div className="ms-auto flex shrink-0 items-center gap-1">
          <Button aria-label="Undo last decision" ref={undoRef} disabled={history.length === 0} onClick={undo} size="icon-sm" variant="ghost">
            <UndoIcon />
          </Button>
          <Button disabled={done} onClick={acceptAll} size="sm" variant="outline">
            <CheckCheckIcon className="max-sm:hidden" />
            Accept all
          </Button>
        </div>
      </header>

      <div className="relative" ref={bodyRef}>
        <p className="px-5 py-5 text-[0.9375rem] text-foreground/90 leading-[1.9]">
          {segments.map((segment, index) => {
            // Segments never reorder; the index is their identity.
            // oxlint-disable-next-line react/no-array-index-key
            if (typeof segment === "string") return <React.Fragment key={index}>{segment}</React.Fragment>;
            const decision = decisions[index];
            if (decision) {
              const result = decision === "accepted" ? segment.ins : segment.del;
              if (!result) return null;
              return (
                <motion.span
                  animate={{ filter: "blur(0px)", opacity: 1 }}
                  className={cn(decision === "accepted" && "underline decoration-2 decoration-success/40 underline-offset-4")}
                  initial={reduce ? false : { filter: "blur(3px)", opacity: 0 }}
                  // oxlint-disable-next-line react/no-array-index-key
                  key={`${index}-${decision}`}
                  transition={{ duration: 0.25, ease: ease.out }}
                >
                  {result}
                </motion.span>
              );
            }
            return (
              <span
                aria-label={[describe(segment), segment.reason, "Enter to accept, Backspace to reject"].filter(Boolean).join(". ")}
                className="cursor-default rounded-md outline-none [box-decoration-break:clone] focus-visible:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                // oxlint-disable-next-line react/no-array-index-key
                key={index}
                onBlur={() => hide(index)}
                onFocus={() => show(index, true)}
                onKeyDown={(event) => onChangeKey(event, index)}
                onMouseEnter={() => show(index)}
                onMouseLeave={() => hide(index)}
                ref={(element) => {
                  if (element) changeRefs.current.set(index, element);
                  else changeRefs.current.delete(index);
                }}
                role="button"
                tabIndex={0}
              >
                {segment.del && (
                  <del className="rounded-sm bg-destructive/10 px-0.5 text-destructive-foreground decoration-[1.5px] decoration-destructive/60">
                    {segment.del}
                  </del>
                )}
                {segment.del && segment.ins && " "}
                {segment.ins && (
                  <ins className="rounded-sm bg-success/12 px-0.5 text-success-foreground no-underline">{segment.ins}</ins>
                )}
                <AnimatePresence>
                  {active === index && (
                    <motion.span
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      className={cn(
                        "absolute z-10 border bg-popover text-popover-foreground shadow-md -mt-1 flex -translate-x-1/2 -translate-y-full items-center gap-0.5 whitespace-nowrap rounded-full p-0.5 leading-none",
                        chip?.index !== index && "invisible",
                      )}
                      exit={{ opacity: 0, transition: { duration: 0.1 } }}
                      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 3 }}
                      ref={chipRef}
                      style={{ left: chip?.x ?? 0, top: chip?.y ?? 0, transformOrigin: "50% 100%" }}
                      transition={reduce ? { duration: 0.1 } : { damping: 38, stiffness: 600, type: "spring" }}
                    >
                      <ChipButton label="Accept change" onPress={() => decide(index, "accepted")} tone="success">
                        <CheckIcon className="size-3.5" />
                      </ChipButton>
                      <ChipButton label="Reject change" onPress={() => decide(index, "rejected")} tone="destructive">
                        <XIcon className="size-3.5" />
                      </ChipButton>
                      {segment.reason && (
                        <span className="max-w-48 truncate px-1.5 text-muted-foreground text-xs">{segment.reason}</span>
                      )}
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            );
          })}
        </p>
      </div>

      <footer className="flex min-h-11 items-center gap-3 border-t px-4 py-2.5 text-muted-foreground text-xs">
        <AnimatePresence initial={false} mode="popLayout">
          {done ? (
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2"
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key="done"
              transition={spring.snappy}
            >
              <span className="flex size-4 items-center justify-center rounded-full bg-success text-primary-foreground">
                <CheckIcon className="size-2.5" variant="fill" />
              </span>
              <span className="font-medium text-foreground">All changes reviewed</span>
              <span className="tabular-nums">
                {accepted} accepted · {changes.length - accepted} rejected
              </span>
            </motion.span>
          ) : (
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-wrap items-center gap-x-3 gap-y-1"
              initial={reduce ? false : { opacity: 0, y: 6 }}
              key="keys"
              transition={spring.snappy}
            >
              <span className="flex items-center gap-1">
                <Kbd>↵</Kbd> accept
              </span>
              <span className="flex items-center gap-1">
                <Kbd>⌫</Kbd> reject
              </span>
              <span className="flex items-center gap-1">
                <Kbd>←</Kbd>
                <Kbd>→</Kbd> move
              </span>
              <span className="flex items-center gap-1">
                <Kbd>⌘Z</Kbd> undo
              </span>
            </motion.span>
          )}
        </AnimatePresence>
      </footer>
    </section>
  );
}

function ChipButton({
  label,
  tone,
  onPress,
  children,
}: {
  label: string;
  tone: "success" | "destructive";
  onPress: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      aria-label={label}
      className={cn(
        "relative flex size-7 cursor-pointer items-center justify-center rounded-full transition-[background-color,scale] duration-(--duration-fast) ease-out after:absolute after:-inset-0.5 active:scale-[0.97]",
        tone === "success" ? "text-success-foreground hover:bg-success/12" : "text-destructive-foreground hover:bg-destructive/10",
      )}
      onClick={onPress}
      // Keep focus on the change so the keys keep working after a click.
      onMouseDown={(event) => event.preventDefault()}
      tabIndex={-1}
      type="button"
    >
      {children}
    </button>
  );
}
