"use client";

import {
  TabsList as TabsListPrimitive,
  TabsPanel as TabsPanelPrimitive,
  Tabs as TabsPrimitive,
  TabsTab as TabsTabPrimitive,
} from "@ui-sdk/react/tabs";
import { type MotionStyle, type MotionValue, motion, useTransform } from "motion/react";
import * as React from "react";
import { useGlidePill } from "@/components/base/glide-pill";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cutMask } from "@/lib/caesura";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

type TabsContextValue = { pick: (value: string) => void; vertical: boolean };
const TabsContext = React.createContext<TabsContextValue>({ pick: () => {}, vertical: false });

type TabsProps = Omit<React.ComponentProps<typeof TabsPrimitive>, "value" | "defaultValue" | "onValueChange"> & {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
};

/** Switches between panels of one page, like a record's Overview and Activity. */
export function Tabs({
  className,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  orientation,
  ...props
}: TabsProps) {
  const [value, setValue] = useControllableState({ defaultValue, onChange: onValueChange, value: valueProp });
  const context = React.useMemo(() => ({ pick: setValue, vertical: orientation === "vertical" }), [setValue, orientation]);
  return (
    <TabsContext value={context}>
      <TabsPrimitive
        className={cn("flex flex-col gap-3 data-[orientation=vertical]:flex-row", className)}
        onValueChange={(next) => setValue(next as string | null)}
        orientation={orientation}
        value={value}
        {...props}
      />
    </TabsContext>
  );
}

type Pill = ReturnType<typeof useGlidePill>["pill"];

/** The pill's rounded ends are this wide; only the straight middle is ever stretched. */
const CAP = 6;

/**
 * `underline` sits on a page's edge; `pill` sits inside a card or toolbar.
 * The picked tab can be dragged across, and the mark reaches toward the
 * next tab and settles with a soft spring.
 *
 * On `underline` the baseline is cut where the picked tab sits (the
 * Caesura cut), and its mark stands in that cut; moving between tabs moves
 * the cut with it. A list given `border-b-0` (or `border-e-0` when
 * vertical) drops the baseline, for a header that draws its own edge. The
 * pill is drawn in three slices, so only its straight middle stretches.
 * Everything moves by transform; nothing is resized.
 */
export function TabsList({
  className,
  children,
  variant = "underline",
  ...props
}: WithChildren<typeof TabsListPrimitive> & { variant?: "underline" | "pill" }) {
  const { pick, vertical } = React.use(TabsContext);
  const { pill, track } = useGlidePill<HTMLDivElement>({ onPick: pick, vertical });
  return (
    <TabsListPrimitive
      className={cn(
        "group/tabs-list relative flex w-fit touch-pan-y items-center gap-1 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch",
        variant === "underline" && "w-full data-[orientation=vertical]:w-fit",
        variant === "pill" && "rounded-lg bg-muted p-0.5",
        className,
      )}
      data-variant={variant}
      {...track}
      {...props}
    >
      {variant === "underline" ? <CutLine pill={pill} /> : <SlicedPill pill={pill} />}
      {children}
    </TabsListPrimitive>
  );
}

/** The baseline with its cut, and the mark standing in the cut. */
function CutLine({ pill }: { pill: Pill }) {
  const { lo, hi, shown, vertical } = pill;
  const edges = [lo, hi] as MotionValue<number>[];
  const mid = useTransform(edges, ([a, b]: number[]) => `${(a + b) / 2}px`);
  const half = useTransform(edges, ([a, b]: number[]) => `${Math.max(0, b - a) / 2}px`);
  const size = useTransform(edges, ([a, b]: number[]) => Math.max(0, b - a));
  const at = vertical ? "calc(100% - var(--mid))" : "var(--mid)";
  const line = (shown ? { "--half": half, "--mid": mid, maskImage: cutMask(at, { extra: "calc(var(--half) + 3px)", vertical }) } : {}) as MotionStyle;
  const base = React.useRef<HTMLSpanElement>(null);
  // A list that scrolls sideways keeps its baseline under every tab, not just the ones in view.
  React.useLayoutEffect(() => {
    const el = base.current;
    const list = el?.parentElement;
    if (!el || !list) return;
    const fit = () => {
      const over = vertical ? list.scrollHeight > list.clientHeight : list.scrollWidth > list.clientWidth;
      const extent = `${vertical ? list.scrollHeight : list.scrollWidth}px`;
      el.style.setProperty(vertical ? "height" : "width", over ? extent : "");
    };
    const watch = new ResizeObserver(fit);
    const follow = () => {
      watch.disconnect();
      watch.observe(list);
      for (const item of list.children) watch.observe(item);
      fit();
    };
    follow();
    // Tabs added or removed later are measured too.
    const added = new MutationObserver(follow);
    added.observe(list, { childList: true });
    return () => {
      added.disconnect();
      watch.disconnect();
    };
  }, [vertical]);
  return (
    <>
      <motion.span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bg-border",
          vertical ? "inset-y-0 right-0 w-px group-[.border-e-0]/tabs-list:hidden" : "inset-x-0 bottom-0 h-px group-[.border-b-0]/tabs-list:hidden",
        )}
        ref={base}
        style={line}
      />
      <motion.span
        aria-hidden
        className={cn(
          "pointer-events-none absolute bg-foreground",
          vertical ? "top-0 right-0 h-px w-0.5 origin-top" : "bottom-0 left-0 h-0.5 w-px origin-left",
          !shown && "opacity-0",
        )}
        data-slot="glide-pill"
        style={vertical ? { scaleY: size, y: lo } : { scaleX: size, x: lo }}
      />
    </>
  );
}

/** Two fixed rounded ends and a straight middle that scales between them. */
function SlicedPill({ pill }: { pill: Pill }) {
  const { lo, hi, press, shown, vertical } = pill;
  const edges = [lo, hi] as MotionValue<number>[];
  // Half a pixel of overlap at each seam, so no hairline shows between slices.
  const start = useTransform(lo, (a) => a + CAP - 0.5);
  const span = useTransform(edges, ([a, b]: number[]) => Math.max(0, b - a - 2 * CAP + 1));
  const end = useTransform(hi, (b) => b - CAP);
  const slice = "absolute bg-card dark:bg-popover";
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

export function TabsTab({ className, value, ...props }: React.ComponentProps<typeof TabsTabPrimitive>) {
  return (
    <TabsTabPrimitive
      className={cn(
        "focus-ring relative z-10 inline-flex h-7 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 font-medium text-muted-foreground text-sm",
        "transition-colors duration-(--duration-fast) hover:not-data-disabled:text-foreground data-selected:text-foreground",
        "in-data-gliding:data-selected:text-muted-foreground in-data-gliding:data-glide-over:text-foreground in-data-gliding:cursor-grabbing",
        "group-data-[variant=underline]/tabs-list:mb-1.5 data-disabled:cursor-not-allowed data-disabled:opacity-50",
        "[&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0",
        className,
      )}
      data-glide-item=""
      data-value={String(value)}
      value={value}
      {...props}
    />
  );
}

export function TabsPanel({ className, ...props }: React.ComponentProps<typeof TabsPanelPrimitive>) {
  return <TabsPanelPrimitive className={cn("focus-ring flex-1 rounded-md", className)} {...props} />;
}
