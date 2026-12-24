import type * as React from "react";
import { cn } from "@/lib/utils";
import type { Entry } from "../types";

/** Positions a preview: centered for small parts, padded or full-bleed for blocks. */
export function PreviewCanvas({
  layout = "center",
  className,
  children,
}: {
  layout?: Entry["layout"];
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex min-h-0 w-full flex-1",
        layout === "center" && "items-center justify-center p-6 sm:p-10",
        layout === "padded" && "items-start justify-center p-4 sm:p-8",
        layout === "fill" && "items-stretch overflow-hidden rounded-[inherit]",
        className,
      )}
    >
      {children}
    </div>
  );
}
