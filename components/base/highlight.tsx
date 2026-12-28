import type * as React from "react";
import { cn } from "@/lib/utils";

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Text with every match of a search marked. Case doesn't matter and the
 * query is trimmed, so pass the search box's value as it is.
 */
export function Highlight({ text, query, className }: { text: string; query: string; className?: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  // A capturing split keeps the matches at the odd places.
  const parts = text.split(new RegExp(`(${escape(q)})`, "giu"));
  if (parts.length === 1) return <>{text}</>;
  const out: React.ReactNode[] = [];
  let at = 0;
  for (const [i, part] of parts.entries()) {
    if (i % 2 === 1)
      out.push(
        <mark className={cn("rounded-sm bg-primary/20 text-foreground", className)} key={at}>
          {part}
        </mark>,
      );
    else if (part) out.push(part);
    at += part.length;
  }
  return <>{out}</>;
}
