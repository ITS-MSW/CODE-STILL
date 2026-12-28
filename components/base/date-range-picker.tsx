"use client";

import {
  createDatePickerController,
  DatePickerClear,
  DatePickerContent,
  DatePickerInput,
  DatePickerPreset,
  DatePicker as DatePickerPrimitive,
  DatePickerTrigger,
  type DateMatchers,
} from "@ui-sdk/react/date-picker";
import { addDays, addMonths, daysBetween, endOfMonth, endOfWeek, startOfMonth, startOfWeek, toISODate } from "@ui-sdk/react/date";
import * as React from "react";
import { CalendarMonths, useWeekStart } from "@/components/base/calendar";
import {
  parseRelativeDate,
  pickerClearClass,
  pickerFieldClass,
  pickerIconButtonClass,
  pickerInputClass,
  pickerPresetClass,
  resolveLocale,
} from "@/components/base/date-picker";
import { CalendarIcon, XIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";

/** A span of days, both ends included, as ISO dates. */
export interface DateRange {
  start: string;
  end: string;
}

export interface DateRangePreset {
  label: string;
  /** The range, worked out from today. */
  range: (today: string, weekStartsOn: number) => DateRange;
}

const quarterStart = (today: string) => {
  const month = Number(today.slice(5, 7));
  return `${today.slice(0, 5)}${String(month - ((month - 1) % 3)).padStart(2, "0")}-01`;
};

/** This week, Last 7 days, This month, Last month and This quarter. */
export const DEFAULT_RANGE_PRESETS: DateRangePreset[] = [
  { label: "This week", range: (today, first) => ({ end: endOfWeek(today, first), start: startOfWeek(today, first) }) },
  { label: "Last 7 days", range: (today) => ({ end: today, start: addDays(today, -6) }) },
  { label: "This month", range: (today) => ({ end: endOfMonth(today), start: startOfMonth(today) }) },
  {
    label: "Last month",
    range: (today) => {
      const start = addMonths(startOfMonth(today), -1);
      return { end: endOfMonth(start), start };
    },
  },
  { label: "This quarter", range: (today) => ({ end: endOfMonth(addMonths(quarterStart(today), 2)), start: quarterStart(today) }) },
];

const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia("(min-width: 40rem)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** Two months side by side from the sm breakpoint up, one below it and on the server. */
function useMonths() {
  return React.useSyncExternalStore(
    subscribeWide,
    () => (window.matchMedia("(min-width: 40rem)").matches ? 2 : 1),
    () => 1,
  );
}

/** Types into a field as a person would, so the picker reads the text itself. */
function retype(input: HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, text);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

export interface DateRangePickerProps {
  /** `{ start, end }` as ISO dates, or null for none. Pass it to control the picker. */
  value?: DateRange | null;
  defaultValue?: DateRange | null;
  /** Both ends were picked, typed, chosen from a preset, or cleared. */
  onValueChange?: (value: DateRange | null) => void;
  /** Today, `YYYY-MM-DD`: the base for presets and words like "today". Defaults to the browser's. */
  today?: string;
  min?: string;
  max?: string;
  unavailable?: DateMatchers;
  /** Fewest days a range can span, counting both ends. */
  minDays?: number;
  /** Most days a range can span, counting both ends. */
  maxDays?: number;
  /** Presets beside the calendar; a Custom row follows them. `false` hides them. */
  presets?: DateRangePreset[] | false;
  /** First day of the week, for the calendar and "This week", 0 for Sunday. Defaults to the locale's: Monday for en-IE, Sunday for en-US. */
  weekStartsOn?: number;
  clearable?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Names the two ends submit under, as ISO dates. */
  startName?: string;
  endName?: string;
  locale?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  /** Names the start field, when no Field label does; the end is called "End date". */
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  className?: string;
}

/**
 * A span of days: two months side by side (one on phones) that preview
 * the range as you hover, presets beside them, and a typed start and end
 * that read the locale's formats and words like "today" or "-2w". ↑ and
 * ↓ move the focused end a day, Alt+↓ opens the calendar, Esc closes it.
 */
export function DateRangePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  today: todayProp,
  min,
  max,
  unavailable,
  minDays,
  maxDays,
  presets = DEFAULT_RANGE_PRESETS,
  weekStartsOn: weekStartsOnProp,
  clearable = true,
  invalid,
  disabled,
  readOnly,
  required,
  startName,
  endName,
  locale: localeProp,
  open,
  onOpenChange,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  className,
}: DateRangePickerProps) {
  const [value, setValue] = useControllableState<DateRange | null>({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });
  const [controller] = React.useState(createDatePickerController);
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const months = useMonths();
  const now = useNow();
  const today = todayProp ?? (now ? toISODate(now) : undefined);
  const locale = resolveLocale(localeProp, now !== null);
  const weekStartsOn = useWeekStart(weekStartsOnProp, locale);

  // A preset never reaches past the bounds, so "This month" still works when max is today.
  const clamp = ({ start, end }: DateRange): DateRange => ({
    end: max && end > max ? max : end,
    start: min && start < min ? min : start,
  });
  const choices = presets && today ? presets.map((p) => ({ label: p.label, range: clamp(p.range(today, weekStartsOn)) })) : [];
  const custom = value !== null && !choices.some((c) => c.range.start === value.start && c.range.end === value.end);

  /** Words like "today" or "-2w" become a date the picker reads itself. */
  const readWords = (event: React.SyntheticEvent<HTMLInputElement>) => {
    const parsed = today ? parseRelativeDate(event.currentTarget.value, today, weekStartsOn) : undefined;
    if (parsed) retype(event.currentTarget, parsed);
  };

  /** Moves one end a day, while the range stays a range. */
  const step = (end: boolean, days: number) => {
    if (!value) return;
    const next = end ? { ...value, end: addDays(value.end, days) } : { ...value, start: addDays(value.start, days) };
    if (next.start <= next.end) controller.setValue([next.start, next.end]);
  };

  const input = (end: boolean) => (
    <DatePickerInput
      aria-describedby={ariaDescribedBy}
      aria-invalid={invalid || undefined}
      aria-label={end ? "End date" : ariaLabel}
      aria-labelledby={end ? undefined : ariaLabelledBy}
      className={cn(pickerInputClass, "w-0")}
      end={end}
      id={end ? undefined : id}
      onBlur={readWords}
      onKeyDown={(event) => {
        if (event.key === "Enter") return readWords(event);
        if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !event.altKey && !controller.isOpen() && !readOnly) {
          event.preventDefault();
          step(end, (event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 7 : 1));
        }
      }}
    />
  );

  return (
    <DatePickerPrimitive
      className={cn(pickerFieldClass, className)}
      controller={controller}
      disabled={disabled}
      endName={endName}
      locale={locale}
      max={max}
      maxDays={maxDays}
      min={min}
      minDays={minDays}
      mode="range"
      monthFormat="long"
      months={months}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
      onValueChange={(next) => setValue(Array.isArray(next) ? { end: next[1], start: next[0] } : null)}
      open={open}
      pageBy="page"
      readOnly={readOnly}
      ref={setAnchor}
      required={required}
      startName={startName}
      today={today}
      unavailable={unavailable}
      value={value ? [value.start, value.end] : null}
      weekStartsOn={weekStartsOn}
    >
      <DatePickerTrigger aria-label={value ? undefined : "Choose dates"} className={pickerIconButtonClass}>
        <CalendarIcon />
      </DatePickerTrigger>
      {input(false)}
      <span aria-hidden className="shrink-0 text-muted-foreground">
        –
      </span>
      {input(true)}
      {value && (
        <span aria-hidden className="pointer-events-none shrink-0 text-muted-foreground text-xs tabular-nums @max-[15rem]:hidden">
          {daysBetween(value.start, value.end) + 1}d
        </span>
      )}
      {clearable && !readOnly && (
        <DatePickerClear aria-label="Clear dates" className={pickerClearClass}>
          <XIcon variant="stroke" />
        </DatePickerClear>
      )}
      <DatePickerContent
        align="start"
        anchor={anchor}
        className="surface-popup motion-popup flex max-w-(--available-width) outline-none max-sm:flex-col"
        sideOffset={6}
      >
        {choices.length > 0 && (
          <div className="scrollbar-none flex w-36 shrink-0 flex-col gap-0.5 border-e p-1.5 max-sm:w-auto max-sm:flex-row max-sm:overflow-x-auto max-sm:overflow-y-hidden max-sm:border-e-0 max-sm:border-b">
            {choices.map((choice) => (
              <DatePickerPreset
                className={cn(pickerPresetClass, "max-sm:w-auto max-sm:shrink-0")}
                key={choice.label}
                value={[choice.range.start, choice.range.end]}
              >
                {choice.label}
              </DatePickerPreset>
            ))}
            <button
              aria-pressed={custom}
              className={cn(pickerPresetClass, "max-sm:w-auto max-sm:shrink-0 aria-pressed:font-medium")}
              onClick={() => controller.focus(value?.start ?? today)}
              type="button"
            >
              Custom
            </button>
          </div>
        )}
        <div className="p-2">
          <CalendarMonths locale={locale} months={months} />
        </div>
      </DatePickerContent>
    </DatePickerPrimitive>
  );
}
