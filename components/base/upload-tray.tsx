"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { FileIcon } from "@/components/base/file-icon";
import { CheckIcon, CloudUploadIcon, RotateCcwIcon, XIcon } from "@/components/base/icons";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Sends one file. Report progress from 0 to 1; throw to fail; stop on abort. */
export type UploadFn = (
  file: UploadSource,
  report: (fraction: number) => void,
  signal: AbortSignal,
) => Promise<void>;

/** What the tray uploads: a real File, or a name and size for demos. */
export type UploadSource = File | { name: string; size: number };

type Status = "uploading" | "done" | "error";

interface Upload {
  id: string;
  source: UploadSource;
  progress: number;
  status: Status;
  startedAt: number;
  /** Seconds left, estimated from the speed so far. */
  remaining: number;
  tilt: number;
  controller: AbortController;
}

export interface UploadTrayProps {
  /** Sends a file. Defaults to a simulated upload, for previews. */
  upload?: UploadFn;
  /** Files to start with, added one after another. */
  initialFiles?: UploadSource[];
  accept?: string;
  hint?: string;
  className?: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
}

function formatEta(seconds: number) {
  if (!Number.isFinite(seconds) || seconds <= 0) return "starting…";
  const s = Math.max(1, Math.ceil(seconds));
  if (s < 60) return `${s}s left`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s left`;
}

/**
 * A pretend upload for previews: a steady speed with a little jitter.
 * Files whose names contain "fail" drop out once, partway through.
 */
export const simulateUpload: UploadFn = (file, report, signal) => {
  const speed = (0.4 + Math.random() * 0.9) * 1024 ** 2;
  const failAt = file.name.includes("fail") && !failedOnce.has(file.name) ? 0.35 + Math.random() * 0.3 : null;
  return new Promise((resolve, reject) => {
    let progress = 0;
    const timer = window.setInterval(() => {
      progress = Math.min(1, progress + (speed * (0.7 + Math.random() * 0.6) * 0.12) / Math.max(file.size, 200_000));
      if (failAt !== null && progress >= failAt) {
        window.clearInterval(timer);
        failedOnce.add(file.name);
        reject(new Error("Connection lost"));
        return;
      }
      report(progress);
      if (progress >= 1) {
        window.clearInterval(timer);
        resolve();
      }
    }, 120);
    signal.addEventListener("abort", () => {
      window.clearInterval(timer);
      reject(signal.reason);
    });
  });
};
const failedOnce = new Set<string>();

let nextId = 0;
const NO_FILES: UploadSource[] = [];

/**
 * A drop zone with a live list of uploads. Files tumble in from the zone,
 * fill a progress bar with speed and time left, then collapse to a check.
 * A failed file stays, tinted, with Retry. Works with any uploader: pass
 * `upload` and report progress.
 */
export function UploadTray({
  upload = simulateUpload,
  initialFiles = NO_FILES,
  accept,
  hint = "PDF, images, spreadsheets or archives, up to 50 MB",
  className,
}: UploadTrayProps) {
  const [uploads, setUploads] = React.useState<Upload[]>([]);
  const [over, setOver] = React.useState(false);
  const depth = React.useRef(0);
  const reduce = useReducedMotion();
  const inputId = React.useId();
  const uploadRef = React.useRef(upload);
  const controllers = React.useRef(new Set<AbortController>());
  React.useLayoutEffect(() => {
    uploadRef.current = upload;
  }, [upload]);

  const patch = React.useCallback((id: string, change: Partial<Upload>) => {
    setUploads((list) => list.map((item) => (item.id === id ? { ...item, ...change } : item)));
  }, []);

  const run = React.useCallback(
    (item: Upload) => {
      controllers.current.add(item.controller);
      const report = (fraction: number) => {
        const elapsed = (performance.now() - item.startedAt) / 1000;
        patch(item.id, { progress: fraction, remaining: fraction > 0 ? (elapsed / fraction) * (1 - fraction) : Number.NaN });
      };
      uploadRef
        .current(item.source, report, item.controller.signal)
        .then(() => patch(item.id, { progress: 1, status: "done" }))
        .catch(() => {
          if (!item.controller.signal.aborted) patch(item.id, { status: "error" });
        });
    },
    [patch],
  );

  const add = React.useCallback(
    (sources: UploadSource[]) => {
      const items = sources.map((source) => ({
        controller: new AbortController(),
        id: `upload-${++nextId}`,
        progress: 0,
        remaining: Number.NaN,
        source,
        startedAt: performance.now(),
        status: "uploading" as const,
        tilt: (Math.random() - 0.5) * 12,
      }));
      setUploads((list) => [...items, ...list]);
      for (const item of items) run(item);
    },
    [run],
  );

  // Seed once: a new array on each render must not add the files again.
  const [seed] = React.useState(initialFiles);
  React.useEffect(() => {
    const timers = seed.map((file, index) => window.setTimeout(() => add([file]), 250 + index * 260));
    return () => timers.forEach(window.clearTimeout);
  }, [add, seed]);

  React.useEffect(() => {
    const live = controllers.current;
    return () => live.forEach((controller) => controller.abort());
  }, []);

  const retry = (id: string) => {
    const item = uploads.find((u) => u.id === id);
    if (!item) return;
    const fresh = {
      ...item,
      controller: new AbortController(),
      progress: 0,
      remaining: Number.NaN,
      startedAt: performance.now(),
      status: "uploading" as const,
    };
    patch(id, fresh);
    run(fresh);
  };

  const remove = (id: string) => {
    const item = uploads.find((u) => u.id === id);
    item?.controller.abort();
    if (item) controllers.current.delete(item.controller);
    setUploads((list) => list.filter((u) => u.id !== id));
  };

  const take = (files: FileList | null) => {
    if (files?.length) add([...files]);
  };

  const onDrag = (event: React.DragEvent, kind: "enter" | "leave" | "over" | "drop") => {
    event.preventDefault();
    if (kind === "enter") {
      depth.current += 1;
      setOver(true);
    } else if (kind === "leave") {
      depth.current = Math.max(0, depth.current - 1);
      if (depth.current === 0) setOver(false);
    } else if (kind === "drop") {
      depth.current = 0;
      setOver(false);
      take(event.dataTransfer.files);
    }
  };

  const finished = uploads.filter((u) => u.status === "done").length;

  return (
    <div className={cn("grid w-full max-w-md gap-3", className)}>
      {/* Dropping is a pointer shortcut; the file input inside is the keyboard path. */}
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <label
        className={cn(
          "relative flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-dashed bg-card px-6 py-8 text-center transition-[border-color,background-color] duration-(--duration-base) ease-out has-focus-visible:ring-2 has-focus-visible:ring-ring",
          over ? "border-primary bg-selected" : "border-border-strong hover:border-ring/50",
        )}
        htmlFor={inputId}
        onDragEnter={(event) => onDrag(event, "enter")}
        onDragLeave={(event) => onDrag(event, "leave")}
        onDragOver={(event) => onDrag(event, "over")}
        onDrop={(event) => onDrag(event, "drop")}
      >
        <motion.span
          animate={over && !reduce ? { scale: 1.08, y: [-2, -7, -2] } : { scale: 1, y: 0 }}
          className={cn(
            "flex size-10 items-center justify-center rounded-full transition-colors duration-(--duration-base) [&_svg]:size-5",
            over ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
          transition={
            over ? { y: { duration: 1.1, ease: "easeInOut", repeat: Number.POSITIVE_INFINITY } } : { damping: 18, stiffness: 300, type: "spring" }
          }
        >
          <CloudUploadIcon />
        </motion.span>
        <span className="font-medium text-sm">
          {over ? (
            "Let go to upload"
          ) : (
            <>
              Drop files here or <span className="text-primary underline-offset-4 hover:underline">browse</span>
            </>
          )}
        </span>
        <span className="text-muted-foreground text-xs">{hint}</span>
        <input
          accept={accept}
          className="sr-only"
          id={inputId}
          multiple
          onChange={(event) => {
            take(event.target.files);
            event.target.value = "";
          }}
          type="file"
        />
      </label>

      {uploads.length > 0 && (
        <div className="flex items-center justify-between px-1 text-muted-foreground text-xs">
          <span>
            <span className="text-foreground tabular-nums">{finished}</span> of{" "}
            <span className="tabular-nums">{uploads.length}</span> uploaded
          </span>
          {finished > 0 && (
            <button
              className="focus-ring cursor-pointer rounded-sm underline-offset-4 hover:text-foreground hover:underline"
              onClick={() => setUploads((list) => list.filter((u) => u.status !== "done"))}
              type="button"
            >
              Clear finished
            </button>
          )}
        </div>
      )}

      <ul className="grid gap-2">
        <AnimatePresence initial={false}>
          {uploads.map((item) => (
            <UploadRow item={item} key={item.id} onRemove={() => remove(item.id)} onRetry={() => retry(item.id)} />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}

function UploadRow({ item, onRetry, onRemove }: { item: Upload; onRetry: () => void; onRemove: () => void }) {
  const reduce = useReducedMotion();
  const { name, size } = item.source;
  const percent = Math.round(item.progress * 100);

  return (
    <motion.li
      animate={{ opacity: 1, rotate: 0, scale: 1, y: 0 }}
      className={cn(
        "relative flex items-center gap-3 rounded-lg border bg-card p-3 shadow-xs transition-colors duration-(--duration-base)",
        item.status === "error" && "border-destructive/40 bg-destructive/5",
      )}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.18, ease: ease.out }, x: 24 }}
      initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: item.tilt, scale: 0.95, y: -24 }}
      layout={!reduce}
      transition={{ damping: 32, stiffness: 420, type: "spring" }}
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted">
        <FileIcon className="[&>svg]:size-5" name={name} showType />
      </span>
      <div className="grid min-w-0 flex-1 gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="truncate font-medium text-sm">{name}</span>
          {item.status === "uploading" && (
            <span className="shrink-0 font-mono text-muted-foreground text-xs tabular-nums">{percent}%</span>
          )}
        </div>
        <div
          aria-label={`${name} upload progress`}
          aria-valuemax={100}
          aria-valuemin={0}
          aria-valuenow={percent}
          className={cn(
            "h-1.5 overflow-hidden rounded-full bg-muted transition-[height,opacity,margin] duration-(--duration-panel) ease-out",
            item.status === "done" && "-my-0.75 h-0 opacity-0",
          )}
          role="progressbar"
        >
          <motion.div
            animate={{ width: `${item.progress * 100}%` }}
            className={cn("h-full rounded-full", item.status === "error" ? "bg-destructive" : "bg-primary")}
            initial={false}
            transition={reduce ? { duration: 0 } : { damping: 20, stiffness: 120, type: "spring" }}
          />
        </div>
        <span aria-live="polite" className="-mt-0.5 text-muted-foreground text-xs tabular-nums">
          {item.status === "uploading" && `${formatBytes(size * item.progress)} of ${formatBytes(size)} · ${formatEta(item.remaining)}`}
          {item.status === "done" && `Uploaded · ${formatBytes(size)}`}
          {item.status === "error" && <span className="text-destructive-foreground">Connection lost at {percent}%</span>}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <AnimatePresence initial={false} mode="popLayout">
          {item.status === "done" && (
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="flex size-6 items-center justify-center rounded-full bg-success text-primary-foreground [&_svg]:size-3.5"
              exit={{ opacity: 0, scale: 0.6 }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              key="done"
              transition={{ damping: 26, stiffness: 520, type: "spring" }}
            >
              <CheckIcon variant="fill" />
            </motion.span>
          )}
          {item.status === "error" && (
            <motion.button
              animate={{ opacity: 1, scale: 1 }}
              aria-label={`Retry ${name}`}
              className="focus-ring flex h-7 cursor-pointer items-center gap-1 rounded-md border bg-popover px-2 font-medium text-xs transition-[background-color,scale] duration-(--duration-fast) hover:bg-accent active:scale-[0.97] [&_svg]:size-3.5"
              exit={{ opacity: 0, scale: 0.9 }}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
              key="retry"
              onClick={onRetry}
              transition={{ duration: 0.18, ease: ease.out }}
              type="button"
            >
              <RotateCcwIcon />
              Retry
            </motion.button>
          )}
        </AnimatePresence>
        <button
          aria-label={`Remove ${name}`}
          className="focus-ring flex size-7 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-[background-color,color,scale] duration-(--duration-fast) hover:bg-accent hover:text-foreground active:scale-[0.97] [&_svg]:size-3.5"
          onClick={onRemove}
          type="button"
        >
          <XIcon />
        </button>
      </div>
    </motion.li>
  );
}
