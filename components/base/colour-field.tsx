"use client";

import * as React from "react";
import { CheckIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cn } from "@/lib/utils";

export interface Swatch {
  name: string;
  /** A hex colour, like #7024F5. */
  value: string;
}

export interface ColourFieldProps {
  /** The colours to offer first, like the brand palette. */
  swatches: Swatch[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The light and dark backgrounds the colour will sit on, to check contrast against. */
  backgrounds: [Swatch, Swatch];
  /** What the colour is for, drawn live in the preview. */
  sample?: string;
  className?: string;
}

const HEX = /^#?([\da-f]{6})$/i;

const channel = (c: number) => {
  const v = c / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};

function luminance(hex: string) {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

/** WCAG contrast ratio between two hex colours, from 1 to 21. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const grade = (ratio: number) => (ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "large only" : "too low");

/**
 * Picks a colour, palette first. Hover a swatch and the preview wears it
 * before you commit, and two readouts say how it reads on your light and
 * dark backgrounds, so an accent that fails on one of them shows up before
 * it ships. A hex field takes anything else.
 */
export function ColourField({ swatches, value, defaultValue, onValueChange, backgrounds, sample = "Book a tour", className }: ColourFieldProps) {
  const [colour, setColour] = useControllableState({ defaultValue: defaultValue ?? swatches[0]?.value ?? "#000000", onChange: onValueChange, value });
  const [peek, setPeek] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState(colour);
  const shown = peek ?? colour;
  // Text on the sample uses whichever of the two backgrounds reads best on it.
  const ink = (on: string) => backgrounds.map((b) => b.value).toSorted((a, b) => contrast(b, on) - contrast(a, on))[0];
  const named = swatches.find((s) => s.value.toLowerCase() === shown.toLowerCase());

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <div aria-label="Palette" className="flex flex-wrap gap-1.5" role="radiogroup">
        {swatches.map((s) => {
          const picked = s.value.toLowerCase() === colour.toLowerCase();
          return (
            <button
              aria-checked={picked}
              aria-label={s.name}
              className="focus-ring relative size-7 rounded-full shadow-xs ring-1 ring-border ring-inset transition-[scale] duration-(--duration-fast) ease-out hover:scale-110 motion-reduce:hover:scale-100"
              key={s.value}
              onBlur={() => setPeek(null)}
              onClick={() => {
                setColour(s.value);
                setDraft(s.value);
              }}
              onFocus={() => setPeek(s.value)}
              onPointerEnter={() => setPeek(s.value)}
              onPointerLeave={() => setPeek(null)}
              role="radio"
              style={{ backgroundColor: s.value }}
              title={s.name}
              type="button"
            >
              {picked && <CheckIcon className="absolute inset-0 m-auto size-3.5 mix-blend-difference text-white" variant="stroke" />}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {backgrounds.map((bg) => {
          const ratio = contrast(shown, bg.value);
          return (
            <div className="flex flex-col gap-2 rounded-lg border p-2.5" key={bg.name} style={{ backgroundColor: bg.value }}>
              <span
                className="inline-flex h-7 w-fit items-center rounded-md px-2.5 font-medium text-sm transition-colors duration-(--duration-base)"
                style={{ backgroundColor: shown, color: ink(shown) }}
              >
                {sample}
              </span>
              <span className="font-mono text-2xs opacity-75" style={{ color: ink(bg.value) }}>
                {bg.name} {ratio.toFixed(1)}:1 · {grade(ratio)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2">
        <span aria-hidden className="size-7 shrink-0 rounded-md ring-1 ring-border ring-inset" style={{ backgroundColor: shown }} />
        <label className="field-control flex h-7 flex-1 items-center gap-1 px-2 font-mono text-xs">
          <span className="sr-only">Hex colour</span>
          <span aria-hidden className="text-muted-foreground">#</span>
          <input
            className="min-w-0 flex-1 bg-transparent uppercase outline-none"
            maxLength={7}
            onChange={(event) => {
              setDraft(event.target.value);
              const match = HEX.exec(event.target.value.trim());
              if (match) setColour(`#${match[1]}`);
            }}
            spellCheck={false}
            value={draft.replace("#", "")}
          />
        </label>
        <span className="min-w-20 truncate text-end text-muted-foreground text-xs">{named?.name ?? "Custom"}</span>
      </div>
    </div>
  );
}
