import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * EXPERIMENT: the Still Mark cut. Its child loses its top-right corner on
 * the diagonal, and a short stroke floats just outside the cut, the way
 * the MSW symbol keeps its diagonal opening. `tone` colours the stroke.
 * Shown on /experiments only; not used by the library yet.
 */
export function StillCut({
  children,
  size = 8,
  tone = "accent",
  className,
}: {
  children: React.ReactNode;
  size?: number;
  tone?: "accent" | "muted" | "none";
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex", className)} style={{ "--still-cut": `${size}px` } as React.CSSProperties}>
      <span className="still-cut inline-flex w-full">{children}</span>
      {tone !== "none" && (
        <span
          aria-hidden
          className={cn("pointer-events-none absolute h-[1.5px] origin-center rotate-45 rounded-full", tone === "accent" ? "bg-primary" : "bg-muted-foreground/50")}
          style={{ right: -size * 0.32, top: size * 0.42, width: size * 1.15 }}
        />
      )}
    </span>
  );
}
