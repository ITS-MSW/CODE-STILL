"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { MaximizeIcon, MinimizeIcon } from "@/components/base/icons";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** side: the narrow peek. half: half the container. full: the whole container. */
export type PeekPanelSize = "side" | "half" | "full";
/** How much the content holds: auto measures it when the panel expands. */
export type PeekPanelDensity = "auto" | "light" | "dense";

const SIZES: PeekPanelSize[] = ["side", "half", "full"];
const LABEL: Record<PeekPanelSize, string> = { full: "Full", half: "Half", side: "Side" };
/** Gap between the panel and the container's edges, as inset-2. */
const INSET = 8;
/** Below this container width the panel is a bottom sheet. */
const NARROW = 640;
/** How far past its smallest size a drag must go to close it. */
const CLOSE_PAST = 72;
const NO_BOX = { h: 0, w: 0 };

interface PeekPanelContextValue {
  expanded: boolean;
  narrow: boolean;
  toggle: () => void;
  register: (el: HTMLElement | null) => void;
}
const PeekPanelContext = React.createContext<PeekPanelContextValue | null>(null);

export interface PeekPanelProps extends Omit<React.HTMLAttributes<HTMLElement>, "children" | "onAnimationEnd" | "onAnimationIteration" | "onAnimationStart" | "onDrag" | "onDragEnd" | "onDragStart" | "style"> {
  open: boolean;
  /** Close was asked for: Escape at side size, or a drag past the edge. */
  onClose: () => void;
  /** The size, controlled. */
  size?: PeekPanelSize;
  defaultSize?: PeekPanelSize;
  /** The size changed (expand button, E, Escape or a drag), for a host that remembers it. */
  onSizeChange?: (size: PeekPanelSize) => void;
  /** What expanding opens: light content goes half, dense goes full. auto measures it. */
  density?: PeekPanelDensity;
  /** A grip on the inner edge resizes it live and snaps on release; past the edge it closes. */
  draggable?: boolean;
  /** Width at side size, in px. */
  sideWidth?: number;
  /** Moves focus into the panel when it opens, so the host's keys still reach it. */
  focusOnOpen?: boolean;
  ref?: React.Ref<HTMLElement>;
  children: React.ReactNode;
}

const typingIn = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest("input, textarea, select, [contenteditable=true]");

/**
 * A floating detail panel over a list, inside a `relative` container. It
 * sits at the side, and expands to half or full by how much it holds;
 * E toggles it, Escape steps back down. With `draggable`, its edge can be
 * dragged to any size and snaps to the nearest; dragged away, it closes.
 * Below 640px it becomes a bottom sheet that expands to full height.
 */
export function PeekPanel({ open, onClose, size: sizeProp, defaultSize = "side", onSizeChange, density = "auto", draggable, sideWidth = 320, focusOnOpen, ref, className, children, ...rest }: PeekPanelProps) {
  const reduce = useReducedMotion();
  const anchor = React.useRef<HTMLSpanElement>(null);
  const panel = React.useRef<HTMLElement | null>(null);
  const body = React.useRef<HTMLElement | null>(null);
  const [box, setBox] = React.useState(NO_BOX);
  const [inner, setInner] = React.useState(defaultSize);
  const size = sizeProp ?? inner;
  const [drag, setDrag] = React.useState<number | null>(null);
  /** The extent a resize animates from; null at rest. */
  const [from, setFrom] = React.useState<number | null>(null);
  const cut = useMotionValue(0);
  const fade = useMotionValue(1);

  /* The container is the anchor's parent: measured always, so the panel opens at the right size. */
  React.useLayoutEffect(() => {
    const host = anchor.current?.parentElement;
    if (!host) return;
    const read = () => setBox((b) => (b.w === host.clientWidth && b.h === host.clientHeight ? b : { h: host.clientHeight, w: host.clientWidth }));
    read();
    const watch = new ResizeObserver(read);
    watch.observe(host);
    return () => watch.disconnect();
  }, []);

  const narrow = box.w > 0 && box.w < NARROW;
  const room = Math.max(0, (narrow ? box.h : box.w) - INSET * 2);
  const side = narrow ? Math.min(room, Math.max(280, Math.round(box.h * 0.6))) : Math.min(sideWidth, room);
  const half = narrow ? room : Math.min(room, Math.max(side, Math.round(box.w / 2) - INSET));
  const extentOf = (s: PeekPanelSize) => (s === "side" ? side : s === "half" ? half : room);
  const target = drag ?? extentOf(size);
  const extent = from === null ? target : Math.max(from, target);

  /** Where the panel's edge is now, mid-sweep included, so a new resize starts from there. */
  const visible = () => (from === null ? (drag ?? extentOf(size)) : extent - cut.get());
  const setSize = (next: PeekPanelSize, animated: boolean, start = visible()) => {
    if (next !== size) {
      if (sizeProp === undefined) setInner(next);
      onSizeChange?.(next);
    }
    setFrom(animated && !reduce && Math.abs(start - extentOf(next)) > 1 ? start : null);
  };

  /* A resize keeps the content at its new size and sweeps the panel's edge to it. */
  React.useLayoutEffect(() => {
    if (from === null) return;
    cut.jump(extent - from);
    let live = true;
    const run = animate(cut, extent - target, { duration: duration.slow, ease: ease.drawer });
    run.then(() => {
      if (!live) return;
      cut.jump(0);
      setFrom(null);
    });
    return () => {
      live = false;
      run.stop();
    };
  }, [from, extent, target, cut]);

  /** Light content opens half; dense, wide or overflowing content opens full. */
  const expandedSize = (): PeekPanelSize => {
    if (narrow || half - side < 160) return "full";
    if (density !== "auto") return density === "dense" ? "full" : "half";
    const el = body.current ?? panel.current;
    if (!el) return "half";
    const dense = el.scrollHeight > el.clientHeight * 1.1 || el.scrollWidth > el.clientWidth + 1 || !!el.querySelector("table, [role=grid]");
    return dense ? "full" : "half";
  };
  const toggle = (animated = true) => setSize(size === "side" ? expandedSize() : "side", animated);

  /* E toggles and Escape steps down from anywhere in the container; keys never animate. */
  const keys = React.useRef<(e: KeyboardEvent) => void>(() => {});
  const toggleLatest = React.useRef(() => {});
  React.useLayoutEffect(() => {
    toggleLatest.current = () => toggle(true);
    keys.current = (e) => {
      if (!open || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target)) return;
      if (e.key === "e" || e.key === "E") {
        e.preventDefault();
        toggle(false);
      } else if (e.key === "Escape" && size !== "side") {
        e.preventDefault();
        e.stopPropagation();
        setSize("side", false);
      }
    };
  });
  React.useEffect(() => {
    const host = anchor.current?.parentElement;
    if (!host) return;
    const listen = (e: KeyboardEvent) => keys.current(e);
    host.addEventListener("keydown", listen);
    return () => host.removeEventListener("keydown", listen);
  }, []);

  /* Dragging the grip: live size, then the nearest size, or closed when thrown past the edge. */
  const track = React.useRef<{ start: number; at: number; samples: { t: number; v: number }[] } | null>(null);
  const along = (e: React.PointerEvent) => (narrow ? -e.clientY : -e.clientX);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    cut.jump(0);
    setFrom(null);
    const start = extentOf(size);
    track.current = { at: along(e), samples: [{ t: e.timeStamp, v: start }], start };
    setDrag(start);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = track.current;
    if (!t) return;
    const raw = t.start + along(e) - t.at;
    const next = Math.round(Math.min(room, Math.max(side - CLOSE_PAST * 1.5, raw)));
    t.samples = [...t.samples.filter((s) => e.timeStamp - s.t < 100), { t: e.timeStamp, v: next }];
    fade.set(next >= side ? 1 : Math.max(0.4, 1 - (side - next) / (CLOSE_PAST * 2.5)));
    setDrag(next);
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const t = track.current;
    if (!t || drag === null) return;
    track.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const first = t.samples[0];
    const speed = e.timeStamp > first.t ? (drag - first.v) / (e.timeStamp - first.t) : 0;
    if (drag < side - CLOSE_PAST || (speed < -0.6 && drag <= side + 24)) {
      setDrag(null);
      onClose();
      return;
    }
    fade.set(1);
    const aim = drag + speed * 160;
    const next = SIZES.reduce((best, s) => (Math.abs(extentOf(s) - aim) < Math.abs(extentOf(best) - aim) ? s : best), "side" as PeekPanelSize);
    setDrag(null);
    setSize(next, true, drag);
  };
  const onGripKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const at = SIZES.indexOf(size);
    const grow = narrow ? "ArrowUp" : "ArrowLeft";
    const shrink = narrow ? "ArrowDown" : "ArrowRight";
    const next = e.key === grow ? SIZES[Math.min(2, at + 1)] : e.key === shrink ? SIZES[Math.max(0, at - 1)] : e.key === "Home" ? "side" : e.key === "End" ? "full" : null;
    if (!next) return;
    e.preventDefault();
    e.stopPropagation();
    setSize(narrow && next === "half" ? (e.key === grow ? "full" : "side") : next, false);
  };

  const edgeShown = useTransform(cut, (c) => (c > 0 ? 1 : 0));
  const clip = useTransform(cut, (c) => (c <= 0 ? "none" : narrow ? `inset(${c}px -24px 0 -24px round var(--radius-xl))` : `inset(0 -24px 0 ${c}px round var(--radius-xl))`));
  /* Stable, so focus moves in once when the panel mounts and never again on a re-render. */
  const setRef = React.useCallback(
    (el: HTMLElement | null) => {
      panel.current = el;
      if (typeof ref === "function") ref(el);
      else if (ref) ref.current = el;
      if (el && focusOnOpen) el.focus({ preventScroll: true });
    },
    [ref, focusOnOpen],
  );
  const expanded = size !== "side";
  const context = React.useMemo<PeekPanelContextValue>(
    () => ({
      expanded,
      narrow,
      register: (el) => {
        body.current = el;
      },
      toggle: () => toggleLatest.current(),
    }),
    [expanded, narrow],
  );
  const shift = narrow ? "y" : "x";
  React.useEffect(() => {
    if (open) fade.jump(1);
  }, [open, fade]);

  return (
    <>
      <span aria-hidden className="hidden" ref={anchor} />
      <AnimatePresence>
        {open && box.w > 0 && (
          <motion.aside
            animate={{ opacity: 1, [shift]: 0 }}
            className={cn("absolute z-20 overflow-hidden rounded-xl border bg-popover shadow-lg outline-none", narrow ? "inset-x-2 bottom-2" : "inset-y-2 right-2", className)}
            data-size={size}
            data-slot="peek-panel"
            exit={{ opacity: 0, transition: { duration: duration.fast }, ...(!reduce && { [shift]: 16 }) }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, [shift]: 16 }}
            ref={setRef}
            style={narrow ? { clipPath: clip, height: extent, width: "auto" } : { clipPath: clip, height: "auto", width: extent }}
            tabIndex={-1}
            transition={{ duration: duration.slow, ease: ease.out }}
            {...rest}
          >
            {/* The border's moving edge while a resize sweeps; the clip hides the real one. */}
            <motion.span aria-hidden className={cn("pointer-events-none absolute z-10 bg-border", narrow ? "inset-x-0 top-0 h-px" : "inset-y-0 left-0 w-px")} style={narrow ? { opacity: edgeShown, y: cut } : { opacity: edgeShown, x: cut }} />
            <PeekPanelContext value={context}>
              <motion.div className={cn("@container absolute flex flex-col", narrow ? "inset-x-0 bottom-0" : "inset-y-0 right-0", narrow && draggable && "pt-3")} style={narrow ? { height: target, opacity: fade, width: "auto" } : { height: "auto", opacity: fade, width: target }}>
                {draggable && (
                  <div
                    aria-label="Resize"
                    aria-orientation={narrow ? "horizontal" : "vertical"}
                    aria-valuemax={2}
                    aria-valuemin={0}
                    aria-valuenow={SIZES.indexOf(size)}
                    aria-valuetext={LABEL[size]}
                    className={cn(
                      "group/grip absolute z-10 flex touch-none items-center justify-center outline-none",
                      narrow ? "inset-x-0 top-0 h-3 cursor-ns-resize" : "inset-y-0 left-0 w-3 cursor-ew-resize",
                    )}
                    data-dragging={drag !== null || undefined}
                    onKeyDown={onGripKey}
                    onLostPointerCapture={() => {
                      if (!track.current) return;
                      track.current = null;
                      fade.set(1);
                      setDrag(null);
                    }}
                    onPointerCancel={onPointerUp}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    role="separator"
                    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a focusable separator is the ARIA window splitter
                    tabIndex={0}
                  >
                    <span
                      className={cn(
                        "rounded-full bg-border transition-colors duration-(--duration-fast) group-hover/grip:bg-muted-foreground/40 group-focus-visible/grip:bg-primary group-data-dragging/grip:bg-muted-foreground/60",
                        narrow ? "mt-1.5 h-1 w-10" : "h-10 w-1",
                      )}
                    />
                  </div>
                )}
                {children}
              </motion.div>
            </PeekPanelContext>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

/** The panel's scrolling area; expand measures it to pick half or full. */
export function PeekPanelBody({ className, ref, ...props }: React.ComponentProps<"div">) {
  const ctx = React.useContext(PeekPanelContext);
  const setRef = (el: HTMLDivElement | null) => {
    ctx?.register(el);
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  return <div className={cn("min-h-0 flex-1 overflow-y-auto", className)} data-slot="peek-panel-body" ref={setRef} {...props} />;
}

/** Expands the panel to half or full, or back to the side. Goes in its header. */
export function PeekPanelExpand({ className, size = "icon-xs" }: { className?: string; size?: "icon-xs" | "icon-sm" }) {
  const ctx = React.useContext(PeekPanelContext);
  if (!ctx) return null;
  const Icon = ctx.expanded ? MinimizeIcon : MaximizeIcon;
  const label = ctx.expanded ? "Collapse" : "Expand";
  return (
    <Tooltip>
      <TooltipTrigger render={<Button aria-keyshortcuts="E" aria-label={label} className={className} onClick={ctx.toggle} size={size} variant="ghost" />}>
        <Icon className="size-3.5" variant="stroke" />
      </TooltipTrigger>
      <TooltipContent>
        {label} <TooltipShortcut>E</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}
