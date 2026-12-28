"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { ChevronDownIcon } from "@/components/base/icons";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface Country {
  /** ISO 3166 code, like FR. */
  code: string;
  name: string;
  dial: string;
  /** Digit groups after the dial code, like [1, 2, 2, 2, 2] for France. */
  groups: number[];
}

export interface PhoneFieldProps {
  countries: Country[];
  defaultCountry: string;
  /** The number in E.164 form, like +33612345678. Leave it out to let the field keep its own. */
  value?: string;
  /** The starting number in E.164 form, when `value` is left out. */
  defaultValue?: string;
  /** Gets the number in E.164 form, like +33612345678. */
  onValueChange?: (e164: string, country: Country) => void;
  id?: string;
  "aria-label"?: string;
  className?: string;
}

const flag = (code: string) => String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));

const group = (digits: string, groups: number[]) => {
  const out: string[] = [];
  let i = 0;
  for (const size of groups) {
    if (i >= digits.length) break;
    out.push(digits.slice(i, i + size));
    i += size;
  }
  if (i < digits.length) out.push(digits.slice(i));
  return out.join(" ");
};

/** Splits an E.164 number into its country and national digits, keeping `prefer` when it shares the dial code. */
const split = (e164: string, byDial: Country[], prefer: Country) => {
  const all = e164.replace(/\D/g, "");
  if (!all) return { country: prefer, digits: "" };
  const match = byDial.find((c) => all.startsWith(c.dial));
  if (!match) return { country: prefer, digits: all };
  return { country: match.dial === prefer.dial ? prefer : match, digits: all.slice(match.dial.length) };
};

const e164Of = (country: Country, digits: string) => `+${country.dial}${digits}`;

/**
 * A phone number with its country. Type a + and a dial code and the
 * country follows on its own, with the flag turning over to the new one;
 * the digits then space themselves the way that country writes them.
 * The country button lets people pick from the list instead.
 */
export function PhoneField({ countries, defaultCountry, value, defaultValue, onValueChange, id, className, ...aria }: PhoneFieldProps) {
  // Longest dial codes first, so +351 wins over +35.
  const byDial = React.useMemo(() => countries.toSorted((a, b) => b.dial.length - a.dial.length), [countries]);
  const [start] = React.useState(() => split(value ?? defaultValue ?? "", byDial, countries.find((c) => c.code === defaultCountry) ?? countries[0]));
  const [country, setCountry] = React.useState(start.country);
  const [digits, setDigits] = React.useState(start.digits);
  const reduce = useReducedMotion();

  // A number set from outside moves the field; one that only echoes what
  // was typed leaves it as it is, country included.
  const [seen, setSeen] = React.useState(value);
  if (value !== seen) {
    setSeen(value);
    if (value !== undefined && value !== e164Of(country, digits)) {
      const next = split(value, byDial, country);
      setCountry(next.country);
      setDigits(next.digits);
    }
  }

  const commit = (nextCountry: Country, nextDigits: string) => {
    setCountry(nextCountry);
    setDigits(nextDigits);
    onValueChange?.(e164Of(nextCountry, nextDigits), nextCountry);
  };

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const raw = event.target.value.trim();
    if (raw.startsWith("+")) {
      const all = raw.replace(/\D/g, "");
      const match = byDial.find((c) => all.startsWith(c.dial));
      if (match) {
        commit(match, all.slice(match.dial.length));
        return;
      }
    }
    // A national number written with its leading 0 drops the 0.
    commit(country, raw.replace(/\D/g, "").replace(/^0/, ""));
  };

  return (
    <div className={cn("field-control flex h-8 items-stretch", className)}>
      <Menu>
        <MenuTrigger
          aria-label={`Country: ${country.name}, +${country.dial}`}
          className="focus-ring flex shrink-0 cursor-pointer items-center gap-1.5 rounded-s-[inherit] border-e px-2 text-sm transition-colors duration-(--duration-fast) hover:bg-accent"
        >
          <span className="relative inline-flex size-5 items-center justify-center overflow-hidden [perspective:200px]">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                animate={{ opacity: 1, rotateX: 0 }}
                aria-hidden
                className="text-base leading-none"
                exit={reduce ? { opacity: 0 } : { opacity: 0, rotateX: 90 }}
                initial={reduce ? { opacity: 0 } : { opacity: 0, rotateX: -90 }}
                key={country.code}
                transition={{ duration: duration.base, ease: ease.out }}
              >
                {flag(country.code)}
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="text-muted-foreground tabular-nums">+{country.dial}</span>
          <ChevronDownIcon className="size-3.5 text-muted-foreground" variant="stroke" />
        </MenuTrigger>
        <MenuContent className="max-h-72 w-60">
          <MenuRadioGroup onValueChange={(code) => commit(countries.find((c) => c.code === code) ?? country, digits)} value={country.code}>
            {countries.map((c) => (
              <MenuRadioItem closeOnSelect key={c.code} value={c.code}>
                <span className="flex w-full items-center gap-2">
                  <span aria-hidden>{flag(c.code)}</span>
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-muted-foreground text-xs tabular-nums">+{c.dial}</span>
                </span>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </MenuContent>
      </Menu>
      <input
        {...aria}
        autoComplete="tel"
        className="min-w-0 flex-1 bg-transparent px-2.5 text-sm tabular-nums outline-none placeholder:text-muted-foreground"
        id={id}
        inputMode="tel"
        onChange={onChange}
        placeholder={group("612345678".slice(0, country.groups.reduce((a, b) => a + b, 0)), country.groups)}
        type="tel"
        value={group(digits, country.groups)}
      />
    </div>
  );
}
