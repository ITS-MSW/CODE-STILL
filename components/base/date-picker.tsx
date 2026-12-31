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
import { addDays, addMonths, addYears, formatDate, isISODate, parseDate, startOfWeek, toISODate, weekday } from "@ui-sdk/react/date";
import * as React from "react";
import { CalendarMonths, useWeekStart } from "@/components/base/calendar";
import { CalendarIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Reading what people type                                            */
/* ------------------------------------------------------------------ */

const WEEKDAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function shift(from: string, amount: number, unit: string) {
  if (unit === "w") return addDays(from, amount * 7);
  if (unit === "m") return addMonths(from, amount);
  if (unit === "y") return addYears(from, amount);
  return addDays(from, amount);
}

/** The weekday a word names, from two letters on: "fr", "fri", "friday". */
function weekdayOf(word: string) {
  if (word.length < 2) return -1;
  return WEEKDAY_NAMES.findIndex((name) => name.startsWith(word));
}

/**
 * Words and offsets people type for a day, relative to `today`: "today",
 * "tomorrow", "yesterday", "+3d", "-2w", "+1m", "in 3 days", "fri",
 * "next mon", "next week", "next month" and a day of the month, like "12".
 * `undefined` when the text is none of these.
 */
export function parseRelativeDate(text: string, today: string, weekStartsOn = 1): string | undefined {
  const t = text.trim().toLowerCase().replace(/\s+/g, " ");
  if (!t) return undefined;
  if (/^(today|tod|now)$/.test(t)) return today;
  if (/^(tomorrow|tmrw?|tom)$/.test(t)) return addDays(today, 1);
  if (/^(yesterday|yday)$/.test(t)) return addDays(today, -1);

  const offset = t.match(/^([+-]) ?(\d{1,3}) ?([dwmy])?$/);
  if (offset) return shift(today, Number(offset[2]) * (offset[1] === "-" ? -1 : 1), offset[3] ?? "d");

  const inSome = t.match(/^in (\d{1,3}) ?(d|days?|w|weeks?|m|months?|y|years?)$/);
  if (inSome) return shift(today, Number(inSome[1]), inSome[2].charAt(0));

  if (t === "next week") return addDays(startOfWeek(today, weekStartsOn), 7);
  if (t === "next month") return `${addMonths(today, 1).slice(0, 8)}01`;

  const named = t.match(/^(next |this )?([a-z]{2,9})$/);
  if (named) {
    const day = weekdayOf(named[2]);
    if (day < 0) return undefined;
    if (named[1] === "next ") {
      const nextWeek = addDays(startOfWeek(today, weekStartsOn), 7);
      return addDays(nextWeek, (day - weekStartsOn + 7) % 7);
    }
    return addDays(today, (day - weekday(today) + 7) % 7);
  }

  const dayOfMonth = t.match(/^(\d{1,2})(st|nd|rd|th)?$/);
  if (dayOfMonth) {
    const n = Number(dayOfMonth[1]);
    if (n < 1 || n > 31) return undefined;
    const pad = String(n).padStart(2, "0");
    const thisMonth = `${today.slice(0, 8)}${pad}`;
    if (isISODate(thisMonth) && thisMonth >= today) return thisMonth;
    const nextMonth = `${addMonths(`${today.slice(0, 8)}01`, 1).slice(0, 8)}${pad}`;
    return isISODate(nextMonth) ? nextMonth : undefined;
  }
  return undefined;
}

/**
 * A typed day as an ISO date: relative words first (see
 * `parseRelativeDate`), then the locale's own formats, like "12/1",
 * "jan 12" or "2027-01-12". `undefined` when it isn't a date.
 */
export function parseDateText(text: string, { today, locale, weekStartsOn }: { today: string; locale?: string; weekStartsOn?: number }) {
  return parseRelativeDate(text, today, weekStartsOn) ?? parseDate(text, locale ?? "en-US", { referenceDate: today });
}

/** The language to format in: `locale`, else the page's once mounted, so server and client render the same first. */
export function resolveLocale(locale: string | undefined, mounted: boolean) {
  if (locale) return locale;
  if (!mounted || typeof document === "undefined") return undefined;
  return document.documentElement.lang || navigator.language || undefined;
}

/* ------------------------------------------------------------------ */
/* Shared look                                                         */
/* ------------------------------------------------------------------ */

/** The field shell every picker shares: icon button, text, extras, clear. */
export const pickerFieldClass = cn(
  "field-control @container flex h-7 w-full min-w-0 items-center gap-1 ps-0.5 pe-1.5 text-sm",
  "has-[[aria-invalid=true]]:border-destructive",
);

export const pickerInputClass =
  "h-full min-w-0 flex-1 bg-transparent tabular-nums outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed";

export const pickerIconButtonClass = cn(
  "focus-ring flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground",
  "transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground data-open:text-foreground",
  "data-disabled:pointer-events-none [&_svg]:size-3.5",
);

export const pickerClearClass = cn(
  "focus-ring relative flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground after:absolute after:-inset-0.5",
  "transition-[opacity,color] duration-(--duration-fast) hover:text-foreground [&_svg]:size-3",
  "data-empty:pointer-events-none data-empty:opacity-0",
);

export const pickerPresetClass = cn(
  "item-row w-full cursor-pointer justify-between gap-4 text-start",
  "hover:bg-accent focus-visible:bg-accent data-selected:font-medium data-selected:text-foreground",
  "data-disabled:pointer-events-none data-disabled:opacity-40",
);

/* ------------------------------------------------------------------ */
/* Date Picker                                                         */
/* ------------------------------------------------------------------ */

export interface DatePickerQuickPick {
  label: string;
  /** ISO date, or a function of today and the first day of the week (0 for Sunday). */
  value: string | ((today: string, weekStartsOn: number) => string);
  /** A key that picks it while the calendar is open, like "t". */
  shortcut?: string;
}

/** Today, Tomorrow, Next week (its first day) and In 2 weeks. */
export const DEFAULT_QUICK_PICKS: DatePickerQuickPick[] = [
  { label: "Today", shortcut: "t", value: (today) => today },
  { label: "Tomorrow", value: (today) => addDays(today, 1) },
  { label: "Next week", value: (today, first) => addDays(startOfWeek(today, first), 7) },
  { label: "In 2 weeks", value: (today) => addDays(today, 14) },
];

export interface DatePickerProps {
  /** ISO date, `YYYY-MM-DD`, or null for none. Pass it to control the picker. */
  value?: string | null;
  defaultValue?: string | null;
  /** A day was picked, typed, stepped with the arrows or cleared. */
  onValueChange?: (value: string | null) => void;
  /** Today, `YYYY-MM-DD`: the base for quick picks and words like "tomorrow". Defaults to the browser's. */
  today?: string;
  /** Earliest day that can be picked. */
  min?: string;
  /** Latest day that can be picked. */
  max?: string;
  /** Days that can't be picked, like weekends: `{ weekday: [0, 6] }`, ISO dates, `{ from, to }`, `{ before }`, `{ after }` or a function. */
  unavailable?: DateMatchers;
  /** Quick picks beside the calendar. `false` hides them. */
  quickPicks?: DatePickerQuickPick[] | false;
  /** Show the clear button. */
  clearable?: boolean;
  /** Marks the field as wrong, like a Field error. */
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** The name it submits under, as an ISO date. */
  name?: string;
  placeholder?: string;
  /** Language of the field and the calendar. Defaults to the page's. */
  locale?: string;
  /** First day of the week, 0 for Sunday. Defaults to the locale's: Monday for en-IE, Sunday for en-US. */
  weekStartsOn?: number;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  className?: string;
}

/**
 * A day, typed or picked. Typing understands the locale's formats and
 * words like "tomorrow", "+3d" or "next mon", and shows the day it reads
 * before you commit. ↑ and ↓ move a day (Shift: a week), Alt+↓ opens
 * the calendar, T picks today in it and Esc closes it.
 */
export function DatePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  today: todayProp,
  min,
  max,
  unavailable,
  quickPicks = DEFAULT_QUICK_PICKS,
  clearable = true,
  invalid,
  disabled,
  readOnly,
  required,
  name,
  placeholder,
  locale: localeProp,
  weekStartsOn: weekStartsOnProp,
  open,
  onOpenChange,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  className,
}: DatePickerProps) {
  const [value, setValue] = useControllableState<string | null>({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });
  const [controller] = React.useState(createDatePickerController);
  const [anchor, setAnchor] = React.useState<HTMLElement | null>(null);
  const [draft, setDraft] = React.useState<string | null>(null);
  const now = useNow();
  const today = todayProp ?? (now ? toISODate(now) : undefined);
  const locale = resolveLocale(localeProp, now !== null);
  const weekStartsOn = useWeekStart(weekStartsOnProp, locale);
  const label = (date: string, options: Intl.DateTimeFormatOptions) => formatDate(date, locale ?? "en-US", options);

  // What the typed text reads as, shown at the end of the field before it's committed.
  const reading = draft && today ? parseDateText(draft, { locale, today, weekStartsOn }) : undefined;

  /** Commits typed text the SDK can't read itself, like "next mon". */
  const commitWords = (event: React.SyntheticEvent<HTMLInputElement>) => {
    const text = event.currentTarget.value;
    setDraft(null);
    if (!today || !text.trim()) return;
    const parsed = parseRelativeDate(text, today, weekStartsOn);
    if (!parsed) return;
    // The picker is controlled, so a change is accepted when it's asked for, not yet held.
    if (controller.setValue(parsed) || parsed === value) event.preventDefault();
  };

  /** Moves the day by `days`, past days that can't be picked, up to a year. */
  const step = (days: number) => {
    const base = (draft !== null ? reading : undefined) ?? value;
    let next = base ? addDays(base, days) : today;
    if (!next) return;
    for (let tries = 0; tries < 366; tries++) {
      if ((min && next < min) || (max && next > max)) return;
      if (controller.setValue(next)) {
        setDraft(null);
        return;
      }
      next = addDays(next, Math.sign(days));
    }
  };

  const picks = quickPicks && today ? quickPicks.map((pick) => ({ ...pick, date: typeof pick.value === "function" ? pick.value(today, weekStartsOn) : pick.value })) : [];

  return (
    <DatePickerPrimitive
      className={cn(pickerFieldClass, className)}
      controller={controller}
      disabled={disabled}
      locale={locale}
      max={max}
      min={min}
      name={name}
      onOpenChange={onOpenChange && ((next) => onOpenChange(next))}
      onValueChange={(next) => setValue(typeof next === "string" ? next : null)}
      open={open}
      readOnly={readOnly}
      ref={setAnchor}
      required={required}
      today={today}
      unavailable={unavailable}
      value={value}
      weekStartsOn={weekStartsOn}
    >
      <DatePickerTrigger aria-label={value ? undefined : "Choose a date"} className={pickerIconButtonClass}>
        <CalendarIcon />
      </DatePickerTrigger>
      <DatePickerInput
        aria-describedby={ariaDescribedBy}
        aria-invalid={invalid || undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={pickerInputClass}
        id={id}
        onBlur={commitWords}
        onChange={(event) => setDraft(event.currentTarget.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") return commitWords(event);
          if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !event.altKey && !controller.isOpen() && !readOnly) {
            event.preventDefault();
            step((event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 7 : 1));
          }
        }}
        placeholder={placeholder}
      />
      {now && (draft !== null ? reading : value) && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none shrink-0 text-xs tabular-nums transition-colors duration-(--duration-fast) @max-[12rem]:hidden",
            draft !== null ? "text-highlight" : "text-muted-foreground",
          )}
        >
          {draft !== null && reading ? label(reading, { day: "numeric", month: "short", weekday: "short" }) : value ? label(value, { weekday: "short" }) : null}
        </span>
      )}
      {clearable && !readOnly && (
        <DatePickerClear aria-label="Clear date" className={pickerClearClass}>
          <XIcon variant="stroke" />
        </DatePickerClear>
      )}
      <DatePickerContent
        align="start"
        anchor={anchor}
        className="surface-popup motion-popup flex max-w-(--available-width) outline-none max-sm:flex-col"
        onKeyDown={(event) => {
          const pick = picks.find((p) => p.shortcut && p.shortcut === event.key.toLowerCase());
          if (!pick || event.metaKey || event.ctrlKey || event.altKey) return;
          event.preventDefault();
          if (controller.setValue(pick.date) || pick.date === value) controller.close();
        }}
        sideOffset={6}
      >
        <div className="p-2">
          <CalendarMonths locale={locale} />
        </div>
        {picks.length > 0 && (
          <div className="flex w-40 flex-col gap-0.5 border-s p-1.5 max-sm:w-auto max-sm:border-s-0 max-sm:border-t">
            {picks.map((pick) => (
              <DatePickerPreset className={pickerPresetClass} key={pick.label} value={pick.date}>
                <span className="flex items-center gap-1.5">
                  {pick.label}
                  {pick.shortcut && <Kbd className="max-sm:hidden">{pick.shortcut.toUpperCase()}</Kbd>}
                </span>
                <span className="text-muted-foreground text-xs tabular-nums">{label(pick.date, { day: "numeric", month: "short" })}</span>
              </DatePickerPreset>
            ))}
          </div>
        )}
      </DatePickerContent>
    </DatePickerPrimitive>
  );
}
