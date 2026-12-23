"use client";

import { CheckIcon, PaletteIcon } from "lucide-react";
import { ACCENTS, DENSITIES, useAppearance } from "@/components/providers/appearance";
import { Button } from "@/components/base/button";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { cn } from "@/lib/utils";

/** Accent and density switches for the whole catalog and its previews. */
export function AppearanceMenu() {
  const { accent, density, setAccent, setDensity } = useAppearance();
  return (
    <Popover>
      <PopoverTrigger render={<Button aria-label="Appearance" size="icon-sm" variant="ghost" />}>
        <PaletteIcon />
      </PopoverTrigger>
      <PopoverPopup align="end" className="w-64">
        <PopoverTitle className="mb-3 text-sm">Appearance</PopoverTitle>
        <div className="mb-1.5 text-muted-foreground text-xs">Accent</div>
        <div className="mb-4 flex flex-wrap gap-1.5">
          {ACCENTS.map((a) => (
            <button
              aria-label={a}
              aria-pressed={accent === a}
              className={cn(
                "grid size-7 cursor-pointer place-items-center rounded-full outline-none ring-offset-2 ring-offset-popover transition-transform duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
                a === "neutral" ? "bg-foreground" : "bg-primary",
              )}
              data-accent={a === "neutral" ? undefined : a}
              key={a}
              onClick={() => setAccent(a)}
              title={a[0].toUpperCase() + a.slice(1)}
              type="button"
            >
              {accent === a && <CheckIcon className="size-3.5 text-primary-foreground" />}
            </button>
          ))}
        </div>
        <div className="mb-1.5 text-muted-foreground text-xs">Density</div>
        <SegmentedControl className="w-full" size="sm">
          {DENSITIES.map((d) => (
            <SegmentedControlItem
              className="flex-1 capitalize"
              data-pressed={density === d ? "" : undefined}
              key={d}
              onClick={() => setDensity(d)}
            >
              {d}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </PopoverPopup>
    </Popover>
  );
}
