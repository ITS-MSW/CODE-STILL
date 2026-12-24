"use client";

import { StillDither } from "@/components/base/still-dither";
import { cn } from "@/lib/utils";

/**
 * EXPERIMENT: the Blunting. Behind a dialog, the page is blunted into the
 * Still dither instead of blurred: the content is still there, but it
 * stops asking for attention. `open` fades it in and out.
 * Shown on /experiments only; dialogs still use the plain backdrop.
 */
export function BluntedBackdrop({ open, className }: { open: boolean; className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 bg-background/75 transition-opacity duration-(--duration-slow) ease-out",
        open ? "opacity-100" : "opacity-0",
        className,
      )}
    >
      <StillDither className="text-foreground/20" density={0.5} />
    </div>
  );
}
