"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { FileDropZone, FileTrigger } from "@/components/base/file-trigger";
import { FileIcon } from "@/components/base/file-icon";
import { CloudUploadIcon, PaperclipIcon, XIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

const size = (bytes: number) => (bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);

export default function FileTriggerPreview() {
  const [files, setFiles] = React.useState<{ id: string; name: string; size: number }[]>([]);
  const [refused, setRefused] = React.useState(0);
  const reduce = useReducedMotion();
  const add = (picked: File[]) => {
    setRefused(0);
    setFiles((all) => [...all, ...picked.map((f) => ({ id: `${f.name}-${f.size}-${f.lastModified}`, name: f.name, size: f.size }))].filter((f, i, list) => list.findIndex((o) => o.id === f.id) === i));
  };

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <div className="flex items-center gap-2">
        <FileTrigger accept=".pdf" onSelect={add}>
          <Button size="sm" variant="outline">
            Upload contract
          </Button>
        </FileTrigger>
        <FileTrigger multiple onSelect={add}>
          <Button aria-label="Attach files" size="icon-sm" variant="ghost">
            <PaperclipIcon />
          </Button>
        </FileTrigger>
      </div>

      <FileTrigger accept={["image/*", ".pdf"]} maxSize={10e6} multiple onReject={(rejected) => setRefused(rejected.length)} onSelect={add}>
        {({ open }) => (
          <FileDropZone
            className={({ dragging, rejected }) =>
              cn(
                "flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center transition-colors duration-(--duration-fast)",
                dragging && !rejected && "border-primary bg-primary/6",
                rejected && "border-destructive bg-destructive/6",
              )
            }
          >
            {({ dragging, rejected }) => (
              <>
                <CloudUploadIcon className={cn("size-5 transition-transform duration-(--duration-base) ease-out motion-reduce:transition-none", dragging ? "-translate-y-0.5 text-primary" : "text-muted-foreground", rejected && "text-destructive-foreground")} />
                <Button onClick={open} size="sm" variant="secondary">
                  {rejected ? "Images or PDFs only" : dragging ? "Drop to add" : "Drop or choose"}
                </Button>
                {refused > 0 && <span className="text-destructive-foreground text-xs">{refused} left out</span>}
              </>
            )}
          </FileDropZone>
        )}
      </FileTrigger>

      <ul className="flex flex-col">
        <AnimatePresence initial={false}>
          {files.map((f) => (
            <motion.li
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden"
              exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              key={f.id}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <div className="flex items-center gap-2.5 py-1.5">
                <FileIcon name={f.name} showType />
                <span className="min-w-0 flex-1 truncate text-sm" title={f.name}>
                  {f.name}
                </span>
                <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{size(f.size)}</span>
                <Button aria-label={`Remove ${f.name}`} onClick={() => setFiles((all) => all.filter((o) => o.id !== f.id))} size="icon-xs" variant="ghost">
                  <XIcon variant="stroke" />
                </Button>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
