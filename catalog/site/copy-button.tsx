"use client";

import { CheckIcon, CopyIcon } from "@/components/base/icons";
import * as React from "react";
import { Button } from "@/components/base/button";
import { cn } from "@/lib/utils";
import { Hint } from "./hint";

/** Copies text and morphs its icon into a check for a moment. */
export function CopyButton({ value, label = "Copy", className }: { value: string; label?: string; className?: string }) {
  const [copied, setCopied] = React.useState(false);
  React.useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(t);
  }, [copied]);

  return (
    <Hint
      label={copied ? "Copied" : label}
      render={
          <Button
            aria-label={label}
            className={cn("relative", className)}
            onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}
            size="icon-sm"
            variant="ghost"
          />
      }
    >
        <CopyIcon variant="stroke"
          className={cn(
            "transition-[opacity,scale,filter] duration-(--duration-fast) ease-out",
            copied && "scale-50 opacity-0 blur-[2px]",
          )}
        />
        <CheckIcon
          className={cn(
            "absolute transition-[opacity,scale,filter] duration-(--duration-fast) ease-out",
            copied ? "scale-100 opacity-100" : "scale-50 opacity-0 blur-[2px]",
          )}
        />
    </Hint>
  );
}
