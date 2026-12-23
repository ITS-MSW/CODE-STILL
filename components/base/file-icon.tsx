import { FileIcon as FileGlyph } from "@/components/base/icons";
import type * as React from "react";
import { cn } from "@/lib/utils";
import { type StatusTone, statusTone } from "./status-pill";

const typeTone: Record<string, StatusTone> = {
  pdf: "red",
  doc: "blue",
  docx: "blue",
  xls: "green",
  xlsx: "green",
  csv: "teal",
  ppt: "orange",
  pptx: "orange",
  fig: "violet",
  json: "amber",
  zip: "gray",
  png: "pink",
  jpg: "pink",
};

/** Reads the extension from a file name: "report.final.PDF" -> "pdf". */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** A document glyph tinted by file type, with the type as a tiny badge. */
export function FileIcon({
  className,
  name,
  showType = false,
  ...props
}: Omit<React.ComponentProps<"span">, "children"> & { name: string; showType?: boolean }) {
  const ext = fileExtension(name);
  const tone = typeTone[ext] ?? "gray";
  return (
    <span
      className={cn("relative inline-flex shrink-0 text-(--tone)", statusTone[tone], className)}
      data-slot="file-icon"
      title={ext ? ext.toUpperCase() : "File"}
      {...props}
    >
      <FileGlyph aria-hidden className="size-4" strokeWidth={1.75} />
      {showType && ext && (
        <span className="absolute -right-1.5 -bottom-1 rounded-[3px] bg-(--tone) px-0.5 font-semibold text-[0.5rem] text-background uppercase leading-3">
          {ext.slice(0, 4)}
        </span>
      )}
    </span>
  );
}
