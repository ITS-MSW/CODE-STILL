"use client";

import {
  Combobox,
  ComboboxClear,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxItemIndicator,
  ComboboxList,
  ComboboxTrigger,
  createComboboxController,
} from "@ui-sdk/react/combobox";
import * as React from "react";
import {
  pickerClearClass,
  pickerFieldClass,
  pickerIconButtonClass,
  pickerInputClass,
  resolveLocale,
} from "@/components/base/date-picker";
import { CheckIcon, ClockIcon, XIcon } from "@/components/base/icons";
import { listContentClass } from "@/components/base/select";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useNow } from "@/hooks/use-now";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Times as "HH:mm"                                                    */
/* ------------------------------------------------------------------ */

const DAY = 24 * 60;

/** "09:30" as 570 minutes from midnight. `undefined` when it isn't a time. */
export function toMinutes(time: string | null | undefined) {
  const match = time?.match(/^(\d{2}):(\d{2})$/);
  if (!match) return undefined;
  const minutes = Number(match[1]) * 60 + Number(match[2]);
  return Number(match[1]) < 24 && Number(match[2]) < 60 ? minutes : undefined;
}

/** 570 as "09:30". */
export function fromMinutes(minutes: number) {
  const m = ((Math.round(minutes) % DAY) + DAY) % DAY;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** 30 as "30m", 60 as "1h", 90 as "1h 30m". */
export function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h && m ? `${h}h ${m}m` : h ? `${h}h` : `${m}m`;
}

/**
 * A typed time as minutes from midnight: "9", "930", "9:30", "9.30pm",
 * "9p", "21:30", "noon" or "midnight". Without am or pm, an hour that
 * would fall before `after` (an earlier bound, like the start of a range)
 * reads as the afternoon: "3" after 14:00 is 15:00. `undefined` when it
 * isn't a time.
 */
export function parseTimeText(text: string, after?: number) {
  const t = text.trim().toLowerCase().replace(/\s+/g, "");
  if (!t) return undefined;
  if (t === "noon" || t === "midday") return 12 * 60;
  if (t === "midnight") return 0;
  const match = t.match(/^(\d{1,2})(?:[:.h]?(\d{2}))?(a|p|am|pm)?$/);
  if (!match) return undefined;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  const half = match[3]?.charAt(0);
  if (minutes > 59) return undefined;
  if (half) {
    if (hours < 1 || hours > 12) return undefined;
    hours = (hours % 12) + (half === "p" ? 12 : 0);
  } else if (hours > 23) {
    return undefined;
  } else if (after !== undefined && hours < 12 && hours * 60 + minutes <= after && (hours + 12) * 60 + minutes > after) {
    hours += 12;
  }
  return hours * 60 + minutes;
}

/** Formats minutes on the locale's clock, or the one `hourCycle` asks for. */
function timeFormatter(locale: string | undefined, hourCycle: 12 | 24 | undefined) {
  const format = new Intl.DateTimeFormat(locale ?? "en-US", {
    hour: "numeric",
    hourCycle: hourCycle === 12 ? "h12" : hourCycle === 24 ? "h23" : undefined,
    minute: "2-digit",
    timeZone: "UTC",
  });
  return (minutes: number) => format.format(Date.UTC(2000, 0, 1, Math.floor(minutes / 60), minutes % 60));
}

/* ------------------------------------------------------------------ */
/* Time Picker                                                         */
/* ------------------------------------------------------------------ */

export interface TimePickerProps {
  /** "HH:mm" on a 24-hour clock, like "09:30", or null for none. Pass it to control the picker. */
  value?: string | null;
  defaultValue?: string | null;
  /** A time was picked, typed, stepped with the arrows or cleared. */
  onValueChange?: (value: string | null) => void;
  /** Minutes between the times in the list, and what ↑ and ↓ step by. */
  step?: number;
  /** Earliest time, "HH:mm". */
  min?: string;
  /** Latest time, "HH:mm". */
  max?: string;
  /** 12 or 24. Defaults to the locale's clock. */
  hourCycle?: 12 | 24;
  /**
   * The start of a range, "HH:mm", for an end time: the list starts
   * after it and labels each time with its length, like "+30m" or "+1h".
   */
  durationFrom?: string | null;
  /** Show the clear button. */
  clearable?: boolean;
  /** Marks the field as wrong, like a Field error. */
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** The name it submits under, as "HH:mm". */
  name?: string;
  placeholder?: string;
  /** Language of the clock. Defaults to the page's. */
  locale?: string;
  id?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  className?: string;
}

/**
 * A time of day, typed or picked from a list at `step` minutes. Typing
 * understands "930", "9:30", "9.30pm" or "21:30" and highlights the
 * nearest time as you go; Enter keeps exactly what you typed. ↑ and ↓
 * step by `step` while the list is closed, Alt+↓ opens it, scrolled to
 * the current time. Values are "HH:mm" strings.
 */
export function TimePicker({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  step = 15,
  min,
  max,
  hourCycle,
  durationFrom,
  clearable = false,
  invalid,
  disabled,
  readOnly,
  required,
  name,
  placeholder,
  locale: localeProp,
  id,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  className,
}: TimePickerProps) {
  const [value, setValue] = useControllableState<string | null>({
    defaultValue,
    onChange: onValueChange,
    value: valueProp,
  });
  const [controller] = React.useState(() => createComboboxController<string>());
  const [field, setField] = React.useState<HTMLDivElement | null>(null);
  const list = React.useRef<HTMLDivElement>(null);
  // What's typed and not yet committed; null shows the value's own label.
  const [typed, setTyped] = React.useState<string | null>(null);
  const typedRef = React.useRef<string | null>(null);
  const setDraft = (text: string | null) => {
    typedRef.current = text;
    setTyped(text);
  };
  const [wrong, setWrong] = React.useState(false);
  // Arrow keys moved the highlight after typing, so Enter takes the highlighted time.
  const navigated = React.useRef(false);
  const now = useNow();
  const locale = resolveLocale(localeProp, now !== null);
  const format = React.useMemo(() => timeFormatter(locale, hourCycle), [locale, hourCycle]);

  const start = toMinutes(durationFrom);
  const lowest = Math.max(toMinutes(min) ?? 0, start === undefined ? 0 : start + 1);
  const highest = toMinutes(max) ?? DAY - 1;
  const current = toMinutes(value);
  const allowed = (minutes: number) => minutes >= lowest && minutes <= highest;

  const slots = React.useMemo(() => {
    const out: number[] = [];
    const first = Math.ceil(lowest / step) * step;
    for (let m = first; m <= highest; m += step) out.push(m);
    return out;
  }, [lowest, highest, step]);

  const label = (minutes: number | undefined) => (minutes === undefined ? "" : format(minutes));
  const nearest = (minutes: number) =>
    slots.reduce<number | undefined>((best, m) => (best === undefined || Math.abs(m - minutes) < Math.abs(best - minutes) ? m : best), undefined);
  const fallback = () => {
    if (start !== undefined) return start + step;
    if (now) return Math.ceil((now.getHours() * 60 + now.getMinutes()) / step) * step;
    return 9 * 60;
  };

  /** Keeps `minutes` when it's allowed; either way the field shows the value again. */
  const commit = (minutes: number | undefined) => {
    setDraft(null);
    navigated.current = false;
    setWrong(false);
    if (minutes === undefined || !allowed(minutes)) return;
    if (fromMinutes(minutes) !== value) setValue(fromMinutes(minutes));
  };

  /** Commits what's typed, once, when focus leaves. */
  const commitTyped = () => {
    if (typedRef.current !== null) commit(parseTimeText(typedRef.current, start));
  };

  /** Highlights the time nearest `minutes` in the open list and centres it. */
  const reveal = (minutes: number) => {
    const target = nearest(minutes);
    if (target === undefined) return;
    requestAnimationFrame(() => {
      controller.highlight(fromMinutes(target));
      const box = list.current;
      const row = box?.querySelector<HTMLElement>(`[data-time="${fromMinutes(target)}"]`);
      if (box && row) box.scrollTop = row.offsetTop - box.clientHeight / 2 + row.offsetHeight / 2;
    });
  };

  const stepBy = (direction: 1 | -1) => {
    const base = (typed !== null ? parseTimeText(typed, start) : undefined) ?? current;
    const next = base === undefined ? fallback() : direction > 0 ? Math.floor(base / step) * step + step : Math.ceil(base / step) * step - step;
    commit(Math.min(Math.max(next, lowest), highest));
  };

  return (
    <Combobox<string>
      autoHighlight="selected"
      controller={controller}
      disabled={disabled}
      filter={false}
      itemToLabel={(v) => label(toMinutes(v))}
      name={name}
      onHighlight={(_, details) => {
        if (details.event instanceof KeyboardEvent) navigated.current = true;
      }}
      onOpenChange={(open) => open && reveal(typed !== null ? (parseTimeText(typed, start) ?? fallback()) : (current ?? fallback()))}
      onQueryChange={(text, details) => {
        if (details.reason === "input-change") {
          setDraft(text);
          setWrong(false);
          navigated.current = false;
          const reading = parseTimeText(text, start);
          if (reading !== undefined) reveal(reading);
          return;
        }
        if (["focus-out", "outside-press", "window-blur"].includes(details.reason)) return commitTyped();
        if (details.reason !== "item-press") setDraft(null);
      }}
      onValueChange={(next) => {
        if (typeof next === "string") return commit(toMinutes(next));
        setDraft(null);
        setValue(null);
      }}
      query={typed ?? label(current)}
      readOnly={readOnly}
      required={required}
      value={value}
    >
      <div
        className={cn(pickerFieldClass, className)}
        data-disabled={disabled ? "" : undefined}
        ref={setField}
      >
        <ComboboxTrigger aria-label="Show times" className={pickerIconButtonClass}>
          <ClockIcon />
        </ComboboxTrigger>
        <ComboboxInput
          aria-describedby={ariaDescribedBy}
          aria-invalid={invalid || wrong || undefined}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          className={pickerInputClass}
          id={id}
          onBlur={commitTyped}
          onClick={() => !controller.isOpen() && !readOnly && controller.setOpen(true)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && typed !== null && !navigated.current) {
              event.preventDefault();
              const reading = parseTimeText(typed, start);
              if (reading === undefined || !allowed(reading)) return setWrong(true);
              commit(reading);
              controller.close();
              return;
            }
            if ((event.key === "ArrowUp" || event.key === "ArrowDown") && !event.altKey && !controller.isOpen() && !readOnly) {
              event.preventDefault();
              stepBy(event.key === "ArrowUp" ? 1 : -1);
            }
          }}
          placeholder={placeholder}
        />
        {start !== undefined && current !== undefined && current > start && (
          <span aria-hidden className="pointer-events-none shrink-0 text-muted-foreground text-xs tabular-nums @max-[9rem]:hidden">
            {formatDuration(current - start)}
          </span>
        )}
        {clearable && !readOnly && (
          <ComboboxClear aria-label="Clear time" className={pickerClearClass}>
            <XIcon variant="stroke" />
          </ComboboxClear>
        )}
      </div>
      <ComboboxContent
        align="start"
        anchor={field}
        className={cn(listContentClass, "w-max min-w-(--anchor-width) scroll-py-1")}
        ref={list}
        sideOffset={6}
      >
        {slots.length === 0 && <ComboboxEmpty className="px-2 py-3 text-center text-muted-foreground text-sm">No times</ComboboxEmpty>}
        <ComboboxList>
          {slots.map((minutes) => (
            <ComboboxItem<string>
              className="item-row relative cursor-pointer gap-3 pe-8 tabular-nums"
              data-time={fromMinutes(minutes)}
              key={minutes}
              label={format(minutes)}
              value={fromMinutes(minutes)}
            >
              <span className="flex-1">{format(minutes)}</span>
              {start !== undefined && <span className="text-muted-foreground text-xs">+{formatDuration(minutes - start)}</span>}
              <ComboboxItemIndicator className="absolute end-2 flex">
                <CheckIcon className="size-3.5 text-foreground!" variant="stroke" />
              </ComboboxItemIndicator>
            </ComboboxItem>
          ))}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
