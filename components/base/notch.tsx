"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { CheckIcon, CircleAlertIcon, SparklesIcon, XIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/*
 * The Notch: one home at the top centre for everything the app wants to
 * tell you in passing. It hangs from the top edge like a laptop's notch:
 * a flat top flush with the edge, shoulders that flare out into it, and
 * rounded corners below. It rests small and closed. When something
 * happens (a save, an upload, an agent at work, a message) it grows out to
 * say it, and folds back when it's done. Nothing pops up in the corners.
 *
 * Motion rule: it only moves when something changes, then it is still.
 * It grows and folds without overshoot. Work in progress breathes the ‖,
 * and a progress bar is cut where it has got to.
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
  if (item.kind === "saving" || item.kind === "progress") return <BreathingMark />;
  return <span className="size-1.5 rounded-full bg-background/70" />;
};

/** The body growing and folding: the same response as before, with no overshoot. */
const GROW = { bounce: 0, duration: 0.5, type: "spring" } as const;

/**
 * A progress run inside the notch: done and left are two strips with the
 * cut between them, slid into place by one transform, never resized.
 */
function NotchRun({ value }: { value: number }) {
  const v = Math.min(1, Math.max(0, value));
  return (
    <span className="relative mt-1 h-0.5 overflow-hidden">
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 flex w-[calc(200%+2*var(--cut))] gap-[calc(2*var(--cut))] transition-[translate] duration-(--duration-base) ease-out motion-reduce:transition-none"
        style={{ translate: `calc(${v} * (50% - 3 * var(--cut)) - 50% + var(--cut)) 0` }}
      >
        <span className="h-full flex-1 rounded-full bg-background" />
        <span className="h-full flex-1 rounded-full bg-background/20" />
      </span>
    </span>
  );
}

/** How far the shoulders flare out into the top edge, in px. */
const SHOULDER = 10;
const REST = { h: 30, w: 124 };

/**
 * The notch's outline for a body `w` wide and `h` tall: a flat top flush
 * with the edge, concave shoulders that meet it tangentially, straight
 * sides and rounded bottom corners. Redrawn as the body grows, so the
 * shape itself morphs rather than a box being rounded.
 */
function outline(w: number, h: number): string {
  const s = SHOULDER;
  const r = Math.min(22, h / 2, w / 2);
  return [
    "M0 0",
    `Q${s} 0 ${s} ${s}`,
    `L${s} ${h - r}`,
    `Q${s} ${h} ${s + r} ${h}`,
    `L${s + w - r} ${h}`,
    `Q${s + w} ${h} ${s + w} ${h - r}`,
    `L${s + w} ${s}`,
    `Q${s + w} 0 ${2 * s + w} 0`,
    "Z",
  ].join(" ");
}

/**
 * The surface itself. Hover or focus it to see everything that's going
 * on, not just the newest; Escape folds the newest away. Press Alt and N
 * anywhere to reach it from the keyboard. Place it in the element whose
 * top edge it should hang from (`position="absolute"`), or at the top of
 * the viewport (the default).
 */
export function Notch({
  className,
  position = "fixed",
  rest,
}: {
  className?: string;
  position?: "fixed" | "absolute";
  /** Shown while there's nothing to say, like a clock or a step count. The notch grows to fit it; changes to it aren't read out. */
  rest?: React.ReactNode;
}) {
  const context = React.use(NotchContext);
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  const content = React.useRef<HTMLDivElement>(null);
  const items = context?.items ?? [];
  const newest = items.at(-1);
  const shown = open ? items.toReversed() : newest ? [newest] : [];
  const urgent = items.some((i) => i.kind === "error");

  const w = useMotionValue(REST.w);
  const h = useMotionValue(REST.h);
  const d = useTransform(() => outline(w.get(), h.get()));
  const outer = useTransform(() => w.get() + 2 * SHOULDER);

  // The body follows its content's size; the outline is redrawn every frame on the way.
  React.useEffect(() => {
    const el = content.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry?.borderBoxSize[0];
      if (!box) return;
      const t = reduce ? { duration: 0 } : GROW;
      animate(w, Math.max(REST.w, box.inlineSize), t);
      animate(h, Math.max(REST.h, box.blockSize), t);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [h, reduce, w]);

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

  return (
    <div className={cn(position, "top-0 left-1/2 z-50 -translate-x-1/2", className)}>
      {/* A live region: messages are read out as they arrive. */}
      <motion.div
        aria-label={items.length ? `${items.length} ${items.length === 1 ? "update" : "updates"}. Escape dismisses the newest.` : "No updates"}
        aria-live={urgent ? "assertive" : "polite"}
        className="group/notch relative text-background outline-none"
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
        style={{ height: h, width: outer }}
        tabIndex={0}
      >
        <svg aria-hidden className="absolute inset-0 size-full overflow-visible drop-shadow-[0_6px_14px_rgb(0_0_0/0.18)]">
          <motion.path
            className="fill-foreground stroke-0 group-focus-visible/notch:stroke-2 group-focus-visible/notch:stroke-ring"
            d={d}
          />
        </svg>
        <div className="absolute inset-y-0 overflow-hidden" style={{ left: SHOULDER, right: SHOULDER }}>
          <div className="absolute top-0 left-1/2 w-max -translate-x-1/2" ref={content}>
            <AnimatePresence initial={false} mode="popLayout">
              {shown.length === 0 ? (
                <motion.div
                  animate={{ opacity: 1 }}
                  aria-live="off"
                  className={cn("flex items-center px-4", rest ? "w-max justify-center" : "justify-end")}
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  key="rest"
                  style={{ height: REST.h, minWidth: REST.w }}
                  transition={{ duration: 0.15 }}
                >
                  {rest ?? <span className="size-1.5 rounded-full bg-background/15 ring-1 ring-background/10" />}
                </motion.div>
              ) : (
                <motion.ul
                  animate={{ opacity: 1 }}
                  className="flex w-[min(22rem,calc(100vw-3rem))] flex-col pt-1.5 pb-2"
                  exit={{ opacity: 0 }}
                  initial={{ opacity: 0 }}
                  key="list"
                  transition={{ delay: reduce ? 0 : 0.1, duration: 0.18 }}
                >
                  {shown.map((item) => (
                    <li className="flex items-center gap-2.5 px-4 py-1.5" key={item.id}>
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
                        {item.kind === "progress" && item.progress !== undefined && !item.done && <NotchRun value={item.progress} />}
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
                  {!open && items.length > 1 && <li className="px-4 text-[10px] opacity-50">+{items.length - 1} more · hover to see all</li>}
                </motion.ul>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
