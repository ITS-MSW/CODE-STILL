"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { useControllableState } from "@/hooks/use-controllable-state";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface MoneyInputProps {
  /** The amount in major units (euros, not cents), or null when empty. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** ISO 4217 code, like EUR. */
  currency: string;
  /** What the amount covers, so the field can say what each part costs. */
  per?: { count: number; unit: [string, string]; period?: "month" | "year" };
  min?: number;
  max?: number;
  id?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  /** `sm` matches the height of NumberInput and DatePicker. */
  size?: "sm" | "default";
  className?: string;
}

const groupDigits = (text: string) => {
  const [whole, fraction] = text.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
};

/** Whole amounts stay whole; anything else shows its cents, so a computed 0.1 + 0.2 reads 0.30. */
const show = (amount: number | null) => (amount === null ? "" : groupDigits(Number.isInteger(amount) ? String(amount) : amount.toFixed(2)));

/** Reads the typed text back as an amount. */
const parse = (raw: string) => (raw === "" || raw === "." ? null : Number(raw));

/** Keeps digits and one decimal point with at most two places. */
const clean = (text: string) => {
  const digits = text.replace(/[^\d.]/g, "");
  const [whole, ...rest] = digits.split(".");
  return rest.length ? `${whole}.${rest.join("").slice(0, 2)}` : whole;
};

/**
 * An amount of money. Digits group as you type and the currency sits
 * inside the field. Give `per` and a line under the field breaks the
 * amount down as it changes: "€2,280 a desk a year · €190 a desk a month".
 */
export function MoneyInput({
  value,
  defaultValue = null,
  onValueChange,
  currency,
  per,
  min,
  max,
  size = "default",
  id,
  className,
  ...aria
}: MoneyInputProps) {
  const [amount, setAmount] = useControllableState<number | null>({ defaultValue, onChange: onValueChange, value });
  const [text, setText] = React.useState(() => show(amount));
  // A value set from outside rewrites the text; one that only echoes what
  // was typed leaves it alone, so typing "12." keeps its point.
  const [seen, setSeen] = React.useState(amount);
  if (amount !== seen) {
    setSeen(amount);
    if (parse(clean(text)) !== amount) setText(show(amount));
  }
  const reduce = useReducedMotion();

  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency, style: "currency" }), [currency]);
  const symbol = money.formatToParts(0).find((part) => part.type === "currency")?.value ?? currency;
  const outOfRange = amount !== null && ((min !== undefined && amount < min) || (max !== undefined && amount > max));

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = clean(event.target.value);
    setText(groupDigits(raw));
    setAmount(parse(raw));
  };

  const parts: string[] = [];
  if (amount !== null && per && per.count > 0) {
    const each = amount / per.count;
    const period = per.period ? ` a ${per.period}` : "";
    parts.push(`${money.format(each)} a ${per.unit[0]}${period}`);
    if (per.period === "year") parts.push(`${money.format(each / 12)} a ${per.unit[0]} a month`);
  }
  const line = outOfRange
    ? `Between ${money.format(min ?? 0)} and ${max === undefined ? "any amount" : money.format(max)}`
    : parts.join(" · ");

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className={cn("field-control flex items-center", size === "sm" ? "h-7 gap-1 px-2.5" : "h-9 gap-1.5 px-3", outOfRange && "border-destructive/50")}>
        <span aria-hidden className={cn("text-muted-foreground", size === "sm" ? "text-sm" : "text-base")}>
          {symbol}
        </span>
        <input
          {...aria}
          aria-invalid={outOfRange || undefined}
          className={cn(
            "h-full min-w-0 flex-1 bg-transparent font-medium tabular-nums outline-none placeholder:text-muted-foreground",
            size === "sm" ? "text-sm" : "text-base",
          )}
          id={id}
          inputMode="decimal"
          onBlur={() => amount !== null && setText(groupDigits(amount.toFixed(2)))}
          onChange={onChange}
          placeholder="0.00"
          value={text}
        />
        <span className="font-mono text-2xs text-muted-foreground">{currency}</span>
      </div>
      {per && (
        <div aria-live="polite" className="relative h-4 overflow-hidden text-xs">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.p
              animate={{ opacity: 1, y: 0 }}
              className={cn("tabular-nums", outOfRange ? "text-destructive-foreground" : "text-muted-foreground")}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -8 }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
              key={line || "empty"}
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {line || `Split across ${per.count} ${per.count === 1 ? per.unit[0] : per.unit[1]}`}
            </motion.p>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
