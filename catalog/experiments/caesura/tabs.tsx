"use client";

import { TabsList as TabsListPrimitive, Tabs as TabsPrimitive } from "@ui-sdk/react/tabs";
import { type MotionStyle, type MotionValue, motion, useTransform } from "motion/react";
import * as React from "react";
import { CountBadge } from "@/components/base/count-badge";
import { useGlidePill } from "@/components/base/glide-pill";
import { TabsPanel, TabsTab } from "@/components/base/tabs";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cutMask } from "@/lib/caesura";
import type { WithChildren } from "@/lib/types";
import { cn } from "@/lib/utils";

export { TabsPanel, TabsTab };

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
 * Caesura trial: on `underline` the baseline is cut where the picked tab
 * sits, and its mark stands in that cut; moving between tabs moves the cut
 * with it. The pill is drawn in three slices, so only its straight middle
 * stretches. Everything moves by transform; nothing is resized.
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
  return (
    <>
      <motion.span
        aria-hidden
        className={cn("pointer-events-none absolute bg-border", vertical ? "inset-y-0 right-0 w-px" : "inset-x-0 bottom-0 h-px")}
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

const TABS = [
  { count: undefined, label: "Overview" },
  { count: 2, label: "Contracts" },
  { count: 6, label: "Invoices" },
  { count: 14, label: "Emails" },
];

export function TabsTrialDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-6">
      <Tabs defaultValue="Overview">
        <TabsList variant="underline">
          {TABS.map((t) => (
            <TabsTab key={t.label} value={t.label}>
              {t.label}
              {t.count !== undefined && <CountBadge count={t.count} variant="plain" />}
            </TabsTab>
          ))}
        </TabsList>
        {TABS.map((t) => (
          <TabsPanel className="py-4 text-muted-foreground text-sm" key={t.label} value={t.label}>
            {t.label} for Northwind Analytics.
          </TabsPanel>
        ))}
      </Tabs>
      <Tabs defaultValue="open">
        <TabsList variant="pill">
          <TabsTab value="open">Open</TabsTab>
          <TabsTab value="due">Due now</TabsTab>
          <TabsTab value="done">Done</TabsTab>
        </TabsList>
      </Tabs>
    </div>
  );
}
