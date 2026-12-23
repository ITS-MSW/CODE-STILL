import type * as React from "react";
import { cn } from "@/lib/utils";

/**
 * Step progress as segments, for wizards: ▬▬▬▭▭  3/5.
 * Filled segments ease in as the step advances.
 */
export function SegmentedProgress({
  className,
  steps,
  current,
  showCount = true,
  ...props
}: Omit<React.ComponentProps<"div">, "children"> & {
  steps: number;
  /** 1-based index of the active step. */
  current: number;
  showCount?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-3", className)} data-slot="segmented-progress" {...props}>
      <div
        aria-label={`Step ${current} of ${steps}`}
        aria-valuemax={steps}
        aria-valuemin={1}
        aria-valuenow={current}
        className="flex flex-1 gap-1"
        role="progressbar"
      >
        {Array.from({ length: steps }, (_, i) => (
          <span className="relative h-[3px] flex-1 overflow-hidden rounded-full bg-border" key={i}>
            <span
              className={cn(
                "absolute inset-0 origin-left rounded-full bg-foreground transition-transform duration-(--duration-slow) ease-out",
                i < current ? "scale-x-100" : "scale-x-0",
              )}
            />
          </span>
        ))}
      </div>
      {showCount && (
        <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
          {current}/{steps}
        </span>
      )}
    </div>
  );
}
