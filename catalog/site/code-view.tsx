"use client";

import * as React from "react";
import { ScrollArea } from "@/components/base/scroll-area";
import { cn } from "@/lib/utils";
import { CopyButton } from "./copy-button";
import type { HighlightedFile } from "./highlight";

/** Highlighted source with a file tab per file and a copy button. */
export function CodeView({ files, className }: { files: HighlightedFile[]; className?: string }) {
  const [active, setActive] = React.useState(0);
  const file = files[active] ?? files[0];
  if (!file) return null;

  return (
    <div className={cn("flex min-h-0 flex-col bg-code", className)}>
      <div className="flex items-center gap-1 border-b px-2 py-1.5">
        <div className="scrollbar-none flex min-w-0 flex-1 gap-1 overflow-x-auto">
          {files.map((f, i) => (
            <button
              className={cn(
                "shrink-0 cursor-pointer rounded-md px-2 py-1 font-mono text-xs transition-colors duration-(--duration-fast)",
                i === active ? "bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
              key={f.file}
              onClick={() => setActive(i)}
              type="button"
            >
              {f.file.split("/").pop()}
            </button>
          ))}
        </div>
        <CopyButton label="Copy code" value={file.code} />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div
          className="p-4 font-mono text-xs leading-5 [&_pre]:outline-none"
          dangerouslySetInnerHTML={{ __html: file.html }}
        />
      </ScrollArea>
    </div>
  );
}
