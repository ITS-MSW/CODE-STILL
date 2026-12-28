"use client";

import {
  CalendarDay,
  CalendarGrid,
  CalendarHeading,
  CalendarNext,
  CalendarPrevious,
  Calendar as CalendarPrimitive,
  CalendarWeekday,
  CalendarWeekdays,
  CalendarWeeks,
} from "@ui-sdk/react/calendar";
import type * as React from "react";
import { buttonVariants } from "@/components/base/button";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

/** A day cell's look, shared by every calendar in the library. */
export const calendarDayClass = cn(
  "focus-ring relative size-8 cursor-pointer rounded-md p-0 text-center align-middle text-sm tabular-nums transition-colors duration-(--duration-fast)",
  "hover:bg-accent data-outside:text-subtle-foreground data-today:font-semibold data-today:text-highlight",
  "data-selected:bg-primary data-selected:text-primary-foreground data-selected:hover:bg-primary",
  "data-range-middle:rounded-none data-range-middle:bg-accent data-range-middle:text-foreground",
  "data-range-start:rounded-e-none data-range-end:rounded-s-none data-[range-start][data-range-end]:rounded-md",
  "data-preview:bg-accent data-disabled:pointer-events-none data-disabled:opacity-40 data-unavailable:line-through data-unavailable:opacity-50",
);

/**
 * The month grids and their Previous and Next buttons, without a root.
 * Calendar wraps them; Date Picker and Date Range Picker render them in
 * their popups, where the picker itself is the calendar.
 */
export function CalendarMonths({ months = 1 }: { months?: number }) {
  return (
    <div className="relative flex gap-4">
      {Array.from({ length: months }, (_, offset) => (
        <div className="flex flex-col gap-2" key={`month-${offset}`}>
          <div className="flex h-7 items-center justify-center px-8">
            <CalendarHeading className="font-medium text-sm" />
          </div>
          <CalendarGrid className="border-separate border-spacing-y-0.5" offset={offset}>
            <CalendarWeekdays>
              {(index) => <CalendarWeekday className="size-8 font-normal text-muted-foreground text-xs" index={index} />}
            </CalendarWeekdays>
            <CalendarWeeks>{(cell) => <CalendarDay className={calendarDayClass} value={cell.date} />}</CalendarWeeks>
          </CalendarGrid>
        </div>
      ))}
      <CalendarPrevious
        aria-label="Previous month"
        className={cn(buttonVariants({ size: "icon-sm", variant: "ghost" }), "absolute start-0 top-0")}
      >
        <ChevronLeftIcon variant="stroke" />
      </CalendarPrevious>
      <CalendarNext
        aria-label="Next month"
        className={cn(buttonVariants({ size: "icon-sm", variant: "ghost" }), "absolute end-0 top-0")}
      >
        <ChevronRightIcon variant="stroke" />
      </CalendarNext>
    </div>
  );
}

/**
 * A month grid for picking a day or a range. Dates are ISO strings
 * ("2026-12-23"). `months={2}` shows two side by side.
 */
export function Calendar({
  className,
  months = 1,
  ...props
}: React.ComponentProps<typeof CalendarPrimitive>) {
  return (
    <CalendarPrimitive className={cn("w-fit p-2", className)} months={months} {...props}>
      <CalendarMonths months={months} />
    </CalendarPrimitive>
  );
}
