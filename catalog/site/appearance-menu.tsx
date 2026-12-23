"use client";

import { Button } from "@/components/base/button";
import { CheckIcon, PaletteIcon } from "@/components/base/icons";
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { ACCENTS, DENSITIES, type Density, useAppearance } from "@/components/providers/appearance";
import { cn } from "@/lib/utils";

/** Accent and density switches for the whole catalog and its previews. */
export function AppearanceMenu() {
  const { accent, density, setAccent, setDensity } = useAppearance();
  return (
    <Popover>
      <PopoverTrigger render={<Button aria-label="Appearance" size="icon-sm" variant="ghost" />}>
        <PaletteIcon />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64">
        <PopoverTitle className="mb-3">Appearance</PopoverTitle>
        <div className="mb-1.5 text-muted-foreground text-xs">Accent</div>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {ACCENTS.map((a) => (
            <button
              aria-label={a}
              aria-pressed={accent === a}
              className="focus-ring grid size-7 cursor-pointer place-items-center rounded-full bg-primary transition-transform duration-(--duration-fast) active:scale-95"
              data-accent={a === "brand" ? undefined : a}
              key={a}
              onClick={() => setAccent(a)}
              title={a[0].toUpperCase() + a.slice(1)}
              type="button"
            >
              <CheckIcon className={cn("size-3.5 text-primary-foreground", accent !== a && "invisible")} variant="stroke" />
            </button>
          ))}
        </div>
        <div className="mb-1.5 text-muted-foreground text-xs">Density</div>
        <SegmentedControl
          aria-label="Density"
          className="w-full"
          onValueChange={(v) => v && setDensity(v as Density)}
          value={density}
        >
          {DENSITIES.map((d) => (
            <SegmentedControlItem className="capitalize" key={d} size="sm" value={d}>
              {d}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </PopoverContent>
    </Popover>
  );
}
