"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { CheckIcon, CircleAlertIcon, SparklesIcon, XIcon } from "@/components/base/icons";
import { Spinner } from "@/components/base/spinner";
import { cn } from "@/lib/utils";

/*
 * The Notch: one home at the top centre for everything the app wants to
 * tell you in passing. It rests as a small closed capsule. When something
 * happens (a save, an upload, an agent at work, a message) it grows out to
 * say it, and folds back when it's done. Nothing pops up in the corners.
 *
 * Motion rule: it only moves when something changes, then it is still.
 */

export type NotchKind = "message" | "error" | "progress" | "saving" | "agent";

export interface NotchItem {
  id: string;
  kind: NotchKind;
  title: string;
  /** A second, quieter line. For agents, what it is doing right now. */
  detail?: string;
  /** 0 to 1, for `progress`. */
  progress?: number;
  /** Settled: a saving or progress item that finished. Folds away soon after. */
  done?: boolean;
  action?: { label: string; onAction: () => void };
  /** Ms before it folds away on its own. Messages default to 4000; the rest stay until done. */
  duration?: number;
}

type Show = Omit<NotchItem, "id"> & { id?: string };

interface NotchApi {
  show: (item: Show) => string;
  update: (id: string, patch: Partial<Omit<NotchItem, "id">>) => void;
  dismiss: (id: string) => void;
}

const NotchContext = React.createContext<(NotchApi & { items: NotchItem[] }) | null>(null);

let counter = 0;
const SETTLE_MS = 1400;

/** Holds what the Notch is showing. Put it once near the root. */
export function NotchProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<NotchItem[]>([]);
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const dismiss = React.useCallback((id: string) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((all) => all.filter((i) => i.id !== id));
  }, []);

  const arm = React.useCallback(
    (item: NotchItem) => {
      clearTimeout(timers.current.get(item.id));
      const wait = item.done ? SETTLE_MS : (item.duration ?? (item.kind === "message" || item.kind === "error" ? 4000 : 0));
      if (wait > 0) timers.current.set(item.id, setTimeout(() => dismiss(item.id), wait));
    },
    [dismiss],
  );

  const show = React.useCallback(
    (input: Show) => {
      counter += 1;
      const item = { ...input, id: input.id ?? `notch-${counter}` } as NotchItem;
      setItems((all) => [...all.filter((i) => i.id !== item.id), item]);
      arm(item);
      return item.id;
    },
    [arm],
  );

  const update = React.useCallback(
    (id: string, patch: Partial<Omit<NotchItem, "id">>) => {
      setItems((all) =>
        all.map((i) => {
          if (i.id !== id) return i;
          const next = { ...i, ...patch };
          arm(next);
          return next;
        }),
      );
    },
    [arm],
  );

  React.useEffect(() => {
    const all = timers.current;
    return () => {
      for (const t of all.values()) clearTimeout(t);
    };
  }, []);

  const value = React.useMemo(() => ({ dismiss, items, show, update }), [dismiss, items, show, update]);
  return <NotchContext value={value}>{children}</NotchContext>;
}

/** Tell the Notch something: `show`, then `update` or `dismiss` by id. */
export function useNotch(): NotchApi {
  const context = React.use(NotchContext);
  if (!context) throw new Error("useNotch needs a <NotchProvider> above it.");
  return context;
}

const glyph = (item: NotchItem) => {
  if (item.done) return <CheckIcon className="size-3.5 text-success" variant="stroke" />;
  if (item.kind === "error") return <CircleAlertIcon className="size-3.5 text-destructive" />;
  if (item.kind === "agent") return <SparklesIcon className="size-3.5 text-chart-5" />;
  if (item.kind === "saving" || item.kind === "progress") return <Spinner className="size-3.5" />;
  return <span className="size-1.5 rounded-full bg-background/70" />;
};

/**
 * The surface itself. Hover or focus it to see everything that's going
 * on, not just the newest; Escape folds the newest away. Press Alt and N
 * anywhere to reach it from the keyboard.
 */
export function Notch({ className, position = "fixed" }: { className?: string; position?: "fixed" | "absolute" }) {
  const context = React.use(NotchContext);
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const items = context?.items ?? [];
  const newest = items.at(-1);
  const shown = open ? items.toReversed() : newest ? [newest] : [];
  const urgent = items.some((i) => i.kind === "error");

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey && event.code === "KeyN") {
        event.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const spring = reduce ? { duration: 0 } : { bounce: 0.18, duration: 0.45, type: "spring" as const };

  return (
    <div className={cn(position, "top-2 left-1/2 z-50 -translate-x-1/2", className)}>
      {/* A live region: messages are read out as they arrive. */}
      <motion.div
        aria-label={items.length ? `${items.length} ${items.length === 1 ? "update" : "updates"}. Escape dismisses the newest.` : "No updates"}
        aria-live={urgent ? "assertive" : "polite"}
        className="overflow-hidden rounded-[1.25rem] bg-foreground text-background shadow-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        layout={!reduce}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && newest) context?.dismiss(newest.id);
        }}
        onPointerEnter={() => setOpen(true)}
        onPointerLeave={() => setOpen(false)}
        ref={ref}
        role="status"
        style={{ borderRadius: 20 }}
        tabIndex={0}
        transition={spring}
      >
        <AnimatePresence initial={false} mode="popLayout">
          {shown.length === 0 ? (
            <motion.div
              animate={{ opacity: 1 }}
              className="flex h-7 w-28 items-center justify-center"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="rest"
              transition={{ duration: 0.15 }}
            >
              <span className="h-1 w-6 rounded-full bg-background/20" />
            </motion.div>
          ) : (
            <motion.ul
              animate={{ opacity: 1 }}
              className="flex w-[min(22rem,calc(100vw-2rem))] flex-col py-1"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
              key="list"
              transition={{ delay: reduce ? 0 : 0.08, duration: 0.18 }}
            >
              {shown.map((item) => (
                <li className="flex items-center gap-2.5 px-3.5 py-1.5" key={item.id}>
                  <span className="flex size-4 shrink-0 items-center justify-center">{glyph(item)}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-sm">{item.title}</span>
                    {item.detail && (
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                          animate={{ opacity: 0.6, y: 0 }}
                          className="truncate text-xs"
                          exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                          key={item.detail}
                          transition={{ duration: 0.2 }}
                        >
                          {item.detail}
                        </motion.span>
                      </AnimatePresence>
                    )}
                    {item.kind === "progress" && item.progress !== undefined && !item.done && (
                      <span className="mt-1 h-0.5 overflow-hidden rounded-full bg-background/20">
                        <span className="block h-full origin-left rounded-full bg-background transition-transform duration-(--duration-base)" style={{ transform: `scaleX(${item.progress})` }} />
                      </span>
                    )}
                  </span>
                  {item.action && (
                    <button
                      className="shrink-0 rounded-full bg-background/15 px-2.5 py-0.5 font-medium text-xs transition-colors hover:bg-background/25"
                      onClick={() => {
                        item.action?.onAction();
                        context?.dismiss(item.id);
                      }}
                      type="button"
                    >
                      {item.action.label}
                    </button>
                  )}
                  {open && (
                    <button
                      aria-label={`Dismiss ${item.title}`}
                      className="shrink-0 rounded-full p-0.5 opacity-60 transition-opacity hover:opacity-100"
                      onClick={() => context?.dismiss(item.id)}
                      type="button"
                    >
                      <XIcon className="size-3" variant="stroke" />
                    </button>
                  )}
                </li>
              ))}
              {!open && items.length > 1 && <li className="px-3.5 pb-1 text-[10px] opacity-50">+{items.length - 1} more · hover to see all</li>}
            </motion.ul>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
