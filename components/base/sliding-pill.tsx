"use client";

import { type MotionValue, motion, useReducedMotion, useSpring, useTransform } from "motion/react";
import * as React from "react";
import { momentumMs, rubberBand, stretch } from "@/lib/motion";
import { cn } from "@/lib/utils";

/*
 * The pill behind the picked item of a SegmentedControl or Tabs, and the
 * drag that moves it. UI SDK keeps the semantics and the keyboard; this
 * adds the feel:
 *
 * - The pill is the union of two springs. The lead edge races ahead and
 *   the trail follows, so the pill stretches toward where it's going and
 *   settles with a little overshoot.
 * - Grab the picked item and drag: the pill rides under the pointer,
 *   resists past the ends, and the label it's over lights up.
 * - Let go and it lands on the item its momentum points at, so a flick
 *   moves on even when it stops short.
 * - Reduced motion: it jumps, nothing slides.
 *
 * Items mark themselves with `data-pill-item` and `data-value`; the picked
 * one carries UI SDK's `data-checked` or `data-selected`.
 */

type Rect = { start: number; size: number };

const ITEM = "[data-pill-item]";
const PICKED = `${ITEM}:is([data-checked],[data-selected])`;

function rectOf(el: HTMLElement, vertical: boolean): Rect {
  return vertical ? { size: el.offsetHeight, start: el.offsetTop } : { size: el.offsetWidth, start: el.offsetLeft };
}

export function useSlidingPill<T extends HTMLElement>({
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
  const leadStart = useSpring(0, stretch.lead);
  const leadSize = useSpring(0, stretch.lead);
  const trailStart = useSpring(0, stretch.trail);
  const trailSize = useSpring(0, stretch.trail);
  const [ready, setReady] = React.useState(false);
  const placed = React.useRef(false);
  const drag = React.useRef<{ origin: number; moved: boolean; samples: { at: number; t: number }[] } | null>(null);
  const suppressClick = React.useRef(false);

  const items = React.useCallback(
    () => Array.from(trackRef.current?.querySelectorAll<HTMLElement>(`${ITEM}:not([data-disabled])`) ?? []),
    [],
  );

  const place = React.useCallback(
    (rect: Rect, follow = rect) => {
      const jump = !placed.current || reduce;
      const targets: [MotionValue<number>, number][] = [
        [leadStart, rect.start],
        [leadSize, rect.size],
        [trailStart, follow.start + follow.size * 0.08],
        [trailSize, follow.size * 0.84],
      ];
      for (const [value, to] of targets) {
        if (jump) value.jump(to);
        else value.set(to);
      }
      placed.current = true;
      setReady(true);
    },
    [leadSize, leadStart, reduce, trailSize, trailStart],
  );

  const settle = React.useCallback(() => {
    const picked = trackRef.current?.querySelector<HTMLElement>(PICKED);
    if (picked) place(rectOf(picked, vertical));
  }, [place, vertical]);

  // Follow the picked item: on every change, and when anything resizes.
  React.useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    settle();
    const resize = new ResizeObserver(() => {
      placed.current = false;
      settle();
    });
    resize.observe(track);
    const picks = new MutationObserver(settle);
    picks.observe(track, { attributeFilter: ["data-checked", "data-selected"], subtree: true });
    return () => {
      resize.disconnect();
      picks.disconnect();
    };
  }, [settle]);

  const nearest = (at: number) => {
    let best: HTMLElement | undefined;
    let distance = Number.POSITIVE_INFINITY;
    for (const item of items()) {
      const r = rectOf(item, vertical);
      const d = Math.abs(r.start + r.size / 2 - at);
      if (d < distance) {
        distance = d;
        best = item;
      }
    }
    return best;
  };

  const local = (event: React.PointerEvent) => {
    const box = trackRef.current?.getBoundingClientRect();
    return vertical ? event.clientY - (box?.top ?? 0) : event.clientX - (box?.left ?? 0);
  };

  const mark = (target?: HTMLElement) => {
    for (const item of items()) item.toggleAttribute("data-pill-over", item === target);
  };

  const onPointerDown = (event: React.PointerEvent<T>) => {
    if (!draggable || event.button !== 0) return;
    // Only the picked item is a handle; a press anywhere else is a click.
    if (!(event.target as HTMLElement).closest(PICKED)) return;
    suppressClick.current = false;
    drag.current = { moved: false, origin: local(event), samples: [{ at: local(event), t: event.timeStamp }] };
  };

  const onPointerMove = (event: React.PointerEvent<T>) => {
    const state = drag.current;
    if (!state) return;
    const at = local(event);
    if (!state.moved) {
      if (Math.abs(at - state.origin) < 4) return;
      state.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.setAttribute("data-dragging", "");
    }
    state.samples = [...state.samples.slice(-4), { at, t: event.timeStamp }];
    const all = items();
    const target = nearest(at);
    if (!target || all.length === 0) return;
    const size = rectOf(target, vertical).size;
    const first = rectOf(all[0], vertical);
    const last = rectOf(all[all.length - 1], vertical);
    const min = first.start;
    const max = last.start + last.size - size;
    let start = at - size / 2;
    if (start < min) start = min - (min - start) * rubberBand;
    if (start > max) start = max + (start - max) * rubberBand;
    place({ size, start }, rectOf(target, vertical));
    mark(target);
  };

  const endDrag = (event: React.PointerEvent<T>) => {
    const state = drag.current;
    drag.current = null;
    event.currentTarget.removeAttribute("data-dragging");
    mark();
    if (!state?.moved) return;
    suppressClick.current = true;
    const [a, b] = [state.samples[0], state.samples[state.samples.length - 1]];
    const velocity = b.t > a.t ? (b.at - a.at) / (b.t - a.t) : 0;
    const target = nearest(local(event) + velocity * momentumMs);
    const value = target?.dataset.value;
    if (value) onPick(value);
    // If the pick didn't change, glide back to where it was.
    requestAnimationFrame(settle);
  };

  // A drag that ends over an item mustn't also click it.
  const onClickCapture = (event: React.MouseEvent<T>) => {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const offset = useTransform([leadStart, trailStart], ([l, t]: number[]) => Math.min(l, t));
  const extent = useTransform([leadStart, leadSize, trailStart, trailSize], ([ls, lz, ts, tz]: number[]) => {
    return Math.max(ls + lz, ts + tz) - Math.min(ls, ts);
  });

  return {
    pill: { extent, offset, ready, vertical },
    track: {
      onClickCapture,
      onLostPointerCapture: endDrag,
      onPointerCancel: endDrag,
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      ref: trackRef,
    },
  };
}

/** The moving shape. Style it with `className`; position comes from the hook. */
export function SlidingPill({
  pill,
  className,
}: {
  pill: ReturnType<typeof useSlidingPill>["pill"];
  className?: string;
}) {
  const style = pill.vertical ? { height: pill.extent, y: pill.offset } : { width: pill.extent, x: pill.offset };
  return (
    <motion.span
      aria-hidden
      className={cn("pointer-events-none absolute", !pill.ready && "opacity-0", className)}
      data-slot="sliding-pill"
      style={style}
    />
  );
}
