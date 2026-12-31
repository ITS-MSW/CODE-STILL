"use client";

import {
  SliderControl,
  Slider as SliderPrimitive,
  SliderThumb,
  SliderTrack,
  SliderValue as SliderValuePrimitive,
} from "@ui-sdk/react/slider";
import { useReducedMotion, useSpring } from "motion/react";
import * as React from "react";
import { Field, FieldLabel } from "@/components/base/field";
import { cutMask } from "@/lib/caesura";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

type Format = Intl.NumberFormatOptions | ((value: number) => string);

function formatValue(value: number, format?: Format) {
  if (typeof format === "function") return format(value);
  return new Intl.NumberFormat("en-US", format).format(value);
}

/** Half the mark's width: the cut opens this much wider than --cut on each side. */
const MARK_HALF = "1.5px";
/** Follows the pointer closely; gives keys and track presses a short glide. */
const FOLLOW = { damping: 40, mass: 0.5, stiffness: 700 } as const;

type Rail = {
  /** Draw mark `index` at `v` (0 to 100): its cut and the filled run follow. */
  move: (index: number, v: number) => void;
  /** Whether the change just made should glide: a track press or a change from outside. Drags and keys land at once. */
  glides: () => boolean;
  vertical: boolean;
};
const RailContext = React.createContext<Rail>({ glides: () => false, move: () => {}, vertical: false });
const LANDS_AT_ONCE = new Set(["drag", "step-key", "accessibility-adjust"]);

/** One cut per thumb, intersected, so every mark sits in its own gap. */
function railMask(thumbs: number, vertical: boolean): React.CSSProperties {
  const layers = Array.from({ length: thumbs }, (_, i) =>
    cutMask(vertical ? `calc(100% - var(--at-${i}, 0) * 1%)` : `calc(var(--at-${i}, 0) * 1%)`, { extra: MARK_HALF, vertical }),
  );
  return { maskComposite: "intersect", maskImage: layers.join(", ") };
}

/**
 * Pick a number or a range by dragging. Pass an array as the value for a
 * range; one thumb is drawn per value.
 *
 * Caesura trial: the track is cut where each thumb sits, and the thumb is
 * a slim upright mark standing in that cut. The run you picked is violet,
 * the rest quiet. Presses and keys glide the mark and its cut together;
 * a drag stays under the finger. While a mark is held or focused by keys,
 * its value rides above it and the label's own value steps aside.
 */
export function Slider({
  className,
  children,
  thumbs = 1,
  bubble = true,
  format,
  orientation,
  onValueChange,
  min = 0,
  max = 100,
  ...props
}: WithChildren<typeof SliderPrimitive> & { thumbs?: number; bubble?: boolean }) {
  const rail = React.useRef<HTMLSpanElement>(null);
  const fill = React.useRef<HTMLSpanElement>(null);
  const at = React.useRef<number[]>([]);
  const vertical = orientation === "vertical";
  const move = React.useCallback(
    (index: number, v: number) => {
      at.current[index] = v;
      rail.current?.style.setProperty(`--at-${index}`, String(v));
      // The filled run: up to the one mark, or between the first and last.
      const lo = thumbs > 1 ? (at.current[0] ?? 0) : 0;
      const size = Math.max(0, (at.current[thumbs - 1] ?? 0) - lo) / 100;
      if (fill.current)
        fill.current.style.transform = vertical ? `translateY(${-lo}%) scaleY(${size})` : `translateX(${lo}%) scaleX(${size})`;
    },
    [thumbs, vertical],
  );
  const reason = React.useRef("");
  // Read once by the mark that moved, so a later change from outside glides.
  const glides = React.useCallback(() => {
    const last = reason.current;
    reason.current = "";
    return !LANDS_AT_ONCE.has(last);
  }, []);
  const context = React.useMemo(() => ({ glides, move, vertical }), [glides, move, vertical]);
  const mask = React.useMemo(() => railMask(thumbs, vertical), [thumbs, vertical]);
  // The first frame, before the marks take over: drawn from the starting value, so a server render is already right.
  const [first] = React.useState(() => {
    const start = props.value ?? props.defaultValue ?? min;
    const values = (Array.isArray(start) ? start : [start]).map((v) => (max > min ? ((v - min) / (max - min)) * 100 : 0));
    const lo = thumbs > 1 ? (values[0] ?? 0) : 0;
    const size = Math.max(0, (values[thumbs - 1] ?? 0) - lo) / 100;
    return {
      fill: { transform: vertical ? `translateY(${-lo}%) scaleY(${size})` : `translateX(${lo}%) scaleX(${size})` },
      rail: Object.fromEntries(values.map((v, i) => [`--at-${i}`, String(v)])) as React.CSSProperties,
    };
  });

  return (
    <RailContext value={context}>
      <SliderPrimitive
        className={cn("group/slider flex w-full flex-col gap-2 data-disabled:opacity-50", className)}
        data-bubble={bubble ? "" : undefined}
        format={format}
        max={max}
        min={min}
        onValueChange={(value, details) => {
          reason.current = details.reason;
          onValueChange?.(value, details);
        }}
        orientation={orientation}
        {...props}
      >
        {children}
        <SliderControl className="flex h-6 w-full cursor-grab touch-none select-none items-center data-[orientation=vertical]:h-full data-[orientation=vertical]:w-6 data-[orientation=vertical]:justify-center data-dragging:cursor-grabbing data-disabled:cursor-not-allowed">
          <SliderTrack
            className="relative h-1 w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1"
            style={{ containerType: vertical ? "size" : "inline-size" }}
          >
            <span aria-hidden className="absolute inset-0 overflow-hidden rounded-full bg-muted" ref={rail} style={{ ...first.rail, ...mask }}>
              <span
                className={cn("absolute inset-0 bg-primary", vertical ? "origin-bottom" : "origin-left")}
                ref={fill}
                style={first.fill}
              />
            </span>
            {Array.from({ length: thumbs }, (_, index) => (
              <SliderThumb
                className="group/thumb flex h-6 w-5 items-center justify-center outline-none data-[orientation=vertical]:h-5 data-[orientation=vertical]:w-6"
                index={index}
                // Thumbs are positional: the n-th thumb holds the n-th value.
                // oxlint-disable-next-line react/no-array-index-key
                key={index}
              >
                {(state) => (
                  <Mark
                    bubble={bubble}
                    index={index}
                    label={formatValue(state.thumbValue, format)}
                    percent={state.percent}
                  />
                )}
              </SliderThumb>
            ))}
          </SliderTrack>
        </SliderControl>
      </SliderPrimitive>
    </RailContext>
  );
}

function Mark({ percent, label, bubble, index }: { percent: number; label: string; bubble: boolean; index: number }) {
  const { glides, move, vertical } = React.use(RailContext);
  const reduce = useReducedMotion();
  const smooth = useSpring(percent, FOLLOW);
  const body = React.useRef<HTMLSpanElement>(null);
  const tag = React.useRef<HTMLSpanElement>(null);
  const target = React.useRef(percent);

  // The primitive moves the thumb at once; the mark is drawn where the
  // spring is, offset from the thumb in track units, so it can glide.
  const place = React.useCallback(
    (v: number) => {
      move(index, v);
      const off = v - target.current;
      if (body.current) body.current.style.translate = vertical ? `0 ${-off}cqh` : `${off}cqw 0`;
      // The value leans away from the ends: left-aligned at the start, right-aligned at the end.
      if (tag.current && !vertical) tag.current.style.translate = `${-v}% 0`;
    },
    [index, move, vertical],
  );

  React.useLayoutEffect(() => smooth.on("change", place), [place, smooth]);

  React.useLayoutEffect(() => {
    target.current = percent;
    // A drag stays under the finger and keys land at once; a track press glides.
    if (reduce || !glides()) smooth.jump(percent);
    else smooth.set(percent);
    place(smooth.get());
  }, [glides, percent, place, reduce, smooth]);

  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center" ref={body}>
      <span
        className={cn(
          "h-4 w-[3px] rounded-full bg-foreground transition-[scale,background-color] duration-(--duration-base) ease-out group-data-dragging/thumb:duration-(--duration-fast) motion-reduce:transition-none",
          "group-data-[orientation=vertical]/thumb:h-[3px] group-data-[orientation=vertical]/thumb:w-4",
          "group-has-focus-visible/thumb:bg-primary group-data-dragging/thumb:[scale:1_1.25]",
          "group-data-[orientation=vertical]/thumb:group-data-dragging/thumb:[scale:1.25_1]",
        )}
      />
      {bubble && (
        <span
          aria-hidden
          className="absolute bottom-full left-1/2 mb-1 group-data-[orientation=vertical]/thumb:bottom-auto group-data-[orientation=vertical]/thumb:left-full group-data-[orientation=vertical]/thumb:mb-0 group-data-[orientation=vertical]/thumb:ml-1"
          ref={tag}
        >
          <span
            className={cn(
              "block whitespace-nowrap font-mono text-foreground text-xs tabular-nums",
              "translate-y-1 opacity-0 transition-[translate,opacity] duration-(--duration-fast) ease-out motion-reduce:translate-y-0",
              "group-has-focus-visible/thumb:translate-y-0 group-has-focus-visible/thumb:opacity-100",
              "group-data-dragging/thumb:translate-y-0 group-data-dragging/thumb:opacity-100",
            )}
          >
            {label}
          </span>
        </span>
      )}
    </span>
  );
}

/** The value beside the label. It steps aside while a mark carries its own. */
export function SliderValue({ className, ...props }: React.ComponentProps<typeof SliderValuePrimitive>) {
  return (
    <SliderValuePrimitive
      className={cn(
        "font-mono text-muted-foreground text-xs tabular-nums transition-opacity duration-(--duration-fast)",
        "[[data-bubble][data-dragging]_&]:opacity-0 [[data-bubble]:has([data-slot=slider-thumb]_:focus-visible)_&]:opacity-0",
        className,
      )}
      {...props}
    />
  );
}

export function SliderTrialDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8">
      <Field>
        <Slider defaultValue={0.25} format={{ maximumFractionDigits: 0, style: "percent" }} max={1} step={0.01}>
          <div className="flex items-center justify-between">
            <FieldLabel>Win probability</FieldLabel>
            <SliderValue />
          </div>
        </Slider>
      </Field>
      <Field>
        <Slider
          defaultValue={[240, 480]}
          format={{ currency: "USD", maximumFractionDigits: 0, style: "currency" }}
          max={600}
          min={100}
          step={10}
          thumbs={2}
        >
          <div className="flex items-center justify-between">
            <FieldLabel>Budget per seat</FieldLabel>
            <SliderValue />
          </div>
        </Slider>
      </Field>
    </div>
  );
}
