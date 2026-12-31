"use client";

import { animate, type MotionValue, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import * as React from "react";
import { glide } from "@/lib/motion";
import { cn } from "@/lib/utils";

/*
 * The glide pill: the shape behind the chosen item of Tabs and
 * SegmentedControl. UI SDK owns the choice, the roles and the keyboard;
 * this owns how the choice moves.
 *
 * Model: the pill is two edges on one axis. When it travels, the edge in
 * front springs fast and the edge behind springs slow, so it reaches and
 * then gathers. Every arrival, by click, key or drag, ends in a small
 * press across the pill, so you feel where it landed.
 *
 * Dragging (our signature): grab the chosen item and pull. The pill is
 * drawn into notches at each item's centre, so it clicks past the items
 * instead of floating, and each notch it crosses gives a faint press.
 * Past the ends it gives a little and pulls back. Release looks a moment
 * ahead along your throw and settles on that item.
 *
 * Contract: each item carries `data-glide-item` and `data-value`; the
 * chosen one carries UI SDK's `data-checked` or `data-selected`. While a
 * drag is on, the track carries `data-gliding` and the item under the pill
 * carries `data-glide-over`, for styling.
 */

type Edges = { lo: number; hi: number };

const ITEM = "[data-glide-item]:not([data-disabled])";
const isChosen = (el: Element) => el.hasAttribute("data-checked") || el.hasAttribute("data-selected");

function edgesOf(el: HTMLElement, vertical: boolean): Edges {
  const lo = vertical ? el.offsetTop : el.offsetLeft;
  return { hi: lo + (vertical ? el.offsetHeight : el.offsetWidth), lo };
}
const middle = (e: Edges) => (e.lo + e.hi) / 2;

export function useGlidePill<T extends HTMLElement>({
  onPick,
  vertical = false,
  draggable = true,
}: {
  onPick: (value: string) => void;
  vertical?: boolean;
  draggable?: boolean;
}) {
  const trackRef = React.useRef<T>(null);
  const reduce = useReducedMotion();
  const lo = useMotionValue(0);
  const hi = useMotionValue(0);
  const press = useMotionValue(1);
  const [shown, setShown] = React.useState(false);
  const seated = React.useRef(false);
  const grab = React.useRef<{ start: number; live: boolean; last: number; lastT: number; speed: number; over?: HTMLElement } | null>(null);
  const swallowClick = React.useRef(false);

  const list = React.useCallback(() => Array.from(trackRef.current?.querySelectorAll<HTMLElement>(ITEM) ?? []), []);

  const pulse = React.useCallback(
    (depth: number) => {
      if (reduce) return;
      const { duration, times, ease } = glide.land;
      animate(press, [1, 1 - depth, 1], { duration, ease: [...ease], times: [...times] });
    },
    [press, reduce],
  );

  /** Move both edges; the one facing the travel leads. */
  const glideTo = React.useCallback(
    (to: Edges, mode: "spring" | "follow" | "instant") => {
      if (mode === "instant" || reduce || !seated.current) {
        lo.set(to.lo);
        hi.set(to.hi);
        seated.current = true;
        setShown(true);
        return;
      }
      if (mode === "follow") {
        // Under a finger: stay attached, no lag.
        lo.set(to.lo);
        hi.set(to.hi);
        return;
      }
      const forward = middle(to) >= (lo.get() + hi.get()) / 2;
      animate(forward ? hi : lo, forward ? to.hi : to.lo, glide.front);
      animate(forward ? lo : hi, forward ? to.lo : to.hi, glide.back);
    },
    [hi, lo, reduce],
  );

  const seatOnChosen = React.useCallback(
    (mode: "spring" | "instant") => {
      const chosen = list().find(isChosen);
      if (!chosen) return;
      const before = (lo.get() + hi.get()) / 2;
      const target = edgesOf(chosen, vertical);
      glideTo(target, mode);
      if (mode === "spring" && Math.abs(middle(target) - before) > 1) pulse(0.08);
    },
    [glideTo, hi, list, lo, pulse, vertical],
  );

  // Watch the choice and the size; UI SDK changes the attributes for clicks and keys alike.
  React.useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    seatOnChosen("instant");
    const onResize = new ResizeObserver(() => seatOnChosen("instant"));
    onResize.observe(track);
    const onChoice = new MutationObserver(() => {
      if (!grab.current?.live) seatOnChosen("spring");
    });
    onChoice.observe(track, { attributeFilter: ["data-checked", "data-selected"], subtree: true });
    return () => {
      onResize.disconnect();
      onChoice.disconnect();
    };
  }, [seatOnChosen]);

  const along = (event: React.PointerEvent) => {
    const box = trackRef.current?.getBoundingClientRect();
    if (!box) return 0;
    return vertical ? event.clientY - box.top : event.clientX - box.left;
  };

  const closest = (point: number) =>
    list().reduce<{ el?: HTMLElement; gap: number }>(
      (best, el) => {
        const gap = Math.abs(middle(edgesOf(el, vertical)) - point);
        return gap < best.gap ? { el, gap } : best;
      },
      { gap: Number.POSITIVE_INFINITY },
    ).el;

  const highlight = (el?: HTMLElement) => {
    for (const item of list()) {
      if (item === el) item.setAttribute("data-glide-over", "");
      else item.removeAttribute("data-glide-over");
    }
  };

  const onPointerDown = (event: React.PointerEvent<T>) => {
    if (!draggable || event.button !== 0) return;
    const item = (event.target as HTMLElement).closest<HTMLElement>("[data-glide-item]");
    if (!item || !isChosen(item)) return;
    const at = along(event);
    grab.current = { last: at, lastT: event.timeStamp, live: false, speed: 0, start: at };
  };

  const onPointerMove = (event: React.PointerEvent<T>) => {
    const g = grab.current;
    if (!g) return;
    const at = along(event);
    if (!g.live) {
      if (Math.abs(at - g.start) < 5) return;
      g.live = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.setAttribute("data-gliding", "");
    }
    // Smoothed speed, in px per ms, for the throw on release.
    const dt = Math.max(1, event.timeStamp - g.lastT);
    g.speed = g.speed * 0.7 + ((at - g.last) / dt) * 0.3;
    g.last = at;
    g.lastT = event.timeStamp;

    const items = list();
    const under = closest(at);
    if (!under || !items.length) return;
    const home = edgesOf(under, vertical);
    const width = home.hi - home.lo;
    // Notches: the nearer an item's centre, the harder it pulls.
    const off = at - middle(home);
    const pull = glide.notch * Math.max(0, 1 - Math.abs(off) / (width / 2));
    let centre = at - off * pull;
    // Give past the ends, then hold.
    const first = middle(edgesOf(items[0], vertical));
    const end = middle(edgesOf(items[items.length - 1], vertical));
    if (centre < first) centre = first - (first - centre) * glide.edge;
    if (centre > end) centre = end + (centre - end) * glide.edge;
    glideTo({ hi: centre + width / 2, lo: centre - width / 2 }, "follow");
    if (under !== g.over) {
      if (g.over) pulse(0.05);
      g.over = under;
      highlight(under);
    }
  };

  const onRelease = (event: React.PointerEvent<T>) => {
    const g = grab.current;
    grab.current = null;
    event.currentTarget.removeAttribute("data-gliding");
    highlight();
    if (!g?.live) return;
    swallowClick.current = true;
    const landing = closest(along(event) + g.speed * glide.throwMs);
    const value = landing?.dataset.value;
    const changes = landing && !isChosen(landing);
    if (value && changes) onPick(value);
    // The choice may not change (same item, or refused); seat either way.
    requestAnimationFrame(() => seatOnChosen("spring"));
  };

  // The pointer-up that ends a drag also clicks whatever is under it; drop that click.
  const onClickCapture = (event: React.MouseEvent<T>) => {
    if (!swallowClick.current) return;
    swallowClick.current = false;
    event.stopPropagation();
    event.preventDefault();
  };

  return {
    pill: { hi, lo, press, shown, vertical },
    track: {
      onClickCapture,
      onLostPointerCapture: onRelease,
      onPointerCancel: onRelease,
      onPointerDown,
      onPointerMove,
      onPointerUp: onRelease,
      ref: trackRef,
    },
  };
}

/** The pill's rounded ends are this wide (w-1.5, matching rounded-md); only the straight middle is ever stretched. */
const CAP = 6;

/**
 * The moving shape, drawn in three slices: two fixed rounded ends and a
 * straight middle that scales between them, so the pill moves and grows
 * by transform alone and its corners never smear. `className` styles the
 * slices' surface (a card by default); position and press come from the hook.
 */
export function GlidePill({ pill, className }: { pill: ReturnType<typeof useGlidePill>["pill"]; className?: string }) {
  const { lo, hi, press, shown, vertical } = pill;
  // Half a pixel of overlap at each seam, so no hairline shows between slices.
  const start = useTransform(lo, (a) => a + CAP - 0.5);
  const span = useTransform([lo, hi] as MotionValue<number>[], ([a, b]: number[]) => Math.max(0, b - a - 2 * CAP + 1));
  const end = useTransform(hi, (b) => b - CAP);
  const slice = cn("absolute bg-card dark:bg-popover", className);
  return (
    <motion.span
      aria-hidden
      className={cn("pointer-events-none absolute", vertical ? "inset-x-0.5 inset-y-0" : "inset-x-0 inset-y-0.5", !shown && "opacity-0")}
      data-slot="glide-pill"
      style={vertical ? { scaleX: press } : { scaleY: press }}
    >
      {vertical ? (
        <>
          <motion.span className={cn(slice, "inset-x-0 top-0 h-1.5 rounded-t-md")} style={{ y: lo }} />
          <motion.span className={cn(slice, "inset-x-0 top-0 h-px origin-top")} style={{ scaleY: span, y: start }} />
          <motion.span className={cn(slice, "inset-x-0 top-0 h-1.5 rounded-b-md")} style={{ y: end }} />
        </>
      ) : (
        <>
          <motion.span className={cn(slice, "inset-y-0 left-0 w-1.5 rounded-l-md")} style={{ x: lo }} />
          <motion.span className={cn(slice, "inset-y-0 left-0 w-px origin-left")} style={{ scaleX: span, x: start }} />
          <motion.span className={cn(slice, "inset-y-0 left-0 w-1.5 rounded-r-md")} style={{ x: end }} />
        </>
      )}
    </motion.span>
  );
}
