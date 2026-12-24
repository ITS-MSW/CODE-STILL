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
  className?: string;
}

const groupDigits = (text: string) => {
  const [whole, fraction] = text.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
};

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
  id,
  className,
  ...aria
}: MoneyInputProps) {
  const [amount, setAmount] = useControllableState<number | null>({ defaultValue, onChange: onValueChange, value });
  const [text, setText] = React.useState(() => (amount === null ? "" : groupDigits(String(amount))));
  const reduce = useReducedMotion();

  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency, style: "currency" }), [currency]);
  const symbol = money.formatToParts(0).find((part) => part.type === "currency")?.value ?? currency;
  const outOfRange = amount !== null && ((min !== undefined && amount < min) || (max !== undefined && amount > max));

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = clean(event.target.value);
    setText(groupDigits(raw));
    const next = raw === "" || raw === "." ? null : Number(raw);
    setAmount(next);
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
      <div className={cn("field-control flex h-9 items-center gap-1.5 px-3", outOfRange && "border-destructive/50")}>
        <span aria-hidden className="text-muted-foreground text-base">
          {symbol}
        </span>
        <input
          {...aria}
          aria-invalid={outOfRange || undefined}
          className="h-full min-w-0 flex-1 bg-transparent font-medium text-base tabular-nums outline-none placeholder:text-muted-foreground"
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
