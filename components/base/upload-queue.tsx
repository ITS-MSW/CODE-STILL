"use client";

import { AnimatePresence, motion, Reorder, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { FileIcon } from "@/components/base/file-icon";
import { FileDropZone, FileTrigger } from "@/components/base/file-trigger";
import { CheckIcon, CloudUploadIcon, GripVerticalIcon, RotateCcwIcon, XIcon } from "@/components/base/icons";
import { Progress } from "@/components/base/progress";
import { caesura } from "@/lib/caesura";
import { duration } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type UploadStatus = "waiting" | "uploading" | "done" | "failed";

export interface UploadItem {
  id: string;
  name: string;
  /** Size in bytes. */
  size: number;
  status: UploadStatus;
  /** 0 to 1 while uploading. */
  progress?: number;
  error?: string;
}

export interface UploadQueueProps {
  items: UploadItem[];
  /** New order of the waiting files, top first. The top one uploads next. */
  onReorder: (waitingIds: string[]) => void;
  onAdd: (files: File[]) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  accept?: string;
  hint?: string;
  className?: string;
}

/** A finished upload stays in place this long: its bar's held cut, then the settle into ink. */
const LAND_MS = caesura.beatMs + caesura.settle.duration * 1000;

const size = (bytes: number) =>
  bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : bytes >= 1e3 ? `${Math.round(bytes / 1e3)} KB` : `${bytes} B`;

/**
 * Files on their way up, as a queue you can steer.
 *
 * Waiting files can be dragged into a new order, and the top one goes
 * next, so the contract can jump ahead of the photos. A file on its way
 * breathes the ‖ and its bar is cut where it has got to. When it lands it
 * holds in place for a beat, then folds into a small stack at the bottom
 * that opens on click, so the list only ever shows what still needs
 * attention.
 */
export function UploadQueue({ items, onReorder, onAdd, onRetry, onRemove, accept, hint, className }: UploadQueueProps) {
  const [open, setOpen] = React.useState(false);
  const reduce = useReducedMotion();
  const landing = useLanding(items);
  const active = items.filter((i) => i.status === "uploading" || i.status === "failed" || landing.includes(i.id));
  const waiting = items.filter((i) => i.status === "waiting");
  const done = items.filter((i) => i.status === "done" && !landing.includes(i.id));

  const row = (item: UploadItem, draggable: boolean) => {
    const moving = item.status === "uploading" || (item.status === "done" && landing.includes(item.id));
    const percent = item.status === "done" ? 100 : Math.round((item.progress ?? 0) * 100);
    return (
      <div className="flex items-center gap-2.5 px-2 py-1.5">
        {draggable ? (
          <GripVerticalIcon aria-hidden className="size-3.5 shrink-0 cursor-grab text-muted-foreground active:cursor-grabbing" variant="stroke" />
        ) : moving ? (
          <BreathingMark breathing={item.status === "uploading"} className="text-muted-foreground" />
        ) : (
          <span className="w-3.5 shrink-0" />
        )}
        <FileIcon name={item.name} showType />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="truncate">{item.name}</span>
            <span className={cn("shrink-0 text-xs tabular-nums", item.status === "failed" ? "text-destructive-foreground" : "text-muted-foreground")}>
              {item.status === "failed" ? (item.error ?? "Failed") : moving ? `${percent}%` : size(item.size)}
            </span>
          </div>
          {moving && <Progress aria-label={`Uploading ${item.name}`} value={percent} />}
        </div>
        {item.status === "failed" && (
          <button aria-label={`Retry ${item.name}`} className="focus-ring flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground" onClick={() => onRetry(item.id)} type="button">
            <RotateCcwIcon className="size-3.5" variant="stroke" />
          </button>
        )}
        <button aria-label={`Remove ${item.name}`} className="focus-ring flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground" onClick={() => onRemove(item.id)} type="button">
          <XIcon className="size-3.5" variant="stroke" />
        </button>
      </div>
    );
  };

  const enter = reduce ? false : { opacity: 0, y: -6 };

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <FileTrigger accept={accept} multiple onSelect={onAdd}>
        {({ open: choose }) => (
          <FileDropZone>
            {({ dragging: over }) => (
              <button
                className={cn(
                  "focus-ring flex w-full flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-5 text-center transition-colors duration-(--duration-fast)",
                  over ? "border-primary bg-primary/6" : "hover:bg-accent/40",
                )}
                onClick={choose}
                type="button"
              >
                <CloudUploadIcon className={cn("size-5 transition-transform duration-(--duration-base) motion-reduce:translate-y-0 motion-reduce:transition-none", over ? "-translate-y-0.5 text-primary" : "text-muted-foreground")} />
                <span className="font-medium text-sm">{over ? "Drop to add to the queue" : "Drop files or click to choose"}</span>
                {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
              </button>
            )}
          </FileDropZone>
        )}
      </FileTrigger>

      <ul className="flex flex-col">
        <AnimatePresence initial={false}>
          {active.map((item) => (
            <motion.li animate={{ opacity: 1, y: 0 }} exit={{ height: 0, opacity: 0, transition: { duration: duration.slow, ease: caesura.settle.ease } }} initial={enter} key={item.id} layout={!reduce} transition={caesura.settle}>
              {row(item, false)}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>

      {waiting.length > 0 && (
        <div className="flex flex-col gap-0.5">
          <p className="px-2 text-2xs text-muted-foreground uppercase tracking-wide">Up next</p>
          <Reorder.Group as="ul" axis="y" className="flex flex-col" onReorder={(next: UploadItem[]) => onReorder(next.map((i) => i.id))} values={waiting}>
            {waiting.map((item) => (
              <Reorder.Item
                className="cursor-grab rounded-md bg-card active:cursor-grabbing data-[dragging]:shadow-md"
                dragTransition={{ bounceDamping: 30, bounceStiffness: 500 }}
                key={item.id}
                value={item}
                whileDrag={{ scale: 1.02 }}
              >
                {row(item, true)}
              </Reorder.Item>
            ))}
          </Reorder.Group>
        </div>
      )}

      {done.length > 0 && (
        <div className="flex flex-col">
          <button
            aria-expanded={open}
            className="focus-ring group relative mx-2 mt-1 flex cursor-pointer items-center gap-2 rounded-md border bg-card px-2.5 py-1.5 text-start text-sm shadow-xs transition-colors duration-(--duration-fast) hover:border-border-strong"
            onClick={() => setOpen((o) => !o)}
            type="button"
          >
            {/* The cards behind the top one make the stack. */}
            {!open && done.length > 1 && (
              <>
                <span aria-hidden className="absolute inset-x-1.5 -bottom-1 -z-10 h-full rounded-md border bg-card" />
                {done.length > 2 && <span aria-hidden className="absolute inset-x-3 -bottom-2 -z-20 h-full rounded-md border bg-card" />}
              </>
            )}
            <CheckIcon className="size-3.5 text-success-foreground" variant="stroke" />
            <span className="flex-1 tabular-nums">
              {done.length} uploaded
            </span>
            <span className="text-muted-foreground text-xs">{open ? "Hide" : "Show"}</span>
          </button>
          <AnimatePresence initial={false}>
            {open && (
              <motion.ul
                animate={{ height: "auto", opacity: 1 }}
                className="overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                transition={reduce ? { duration: 0 } : caesura.settle}
              >
                {done.map((item) => (
                  <li key={item.id}>{row(item, false)}</li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/**
 * Ids of uploads that have just finished, for one landing: from the
 * moment a file turns done until its bar has held and settled.
 */
function useLanding(items: UploadItem[]) {
  const [landing, setLanding] = React.useState<string[]>([]);
  const last = React.useRef(new Map<string, UploadStatus>());
  const timers = React.useRef(new Map<string, ReturnType<typeof setTimeout>>());
  React.useEffect(() => {
    const fresh = items.filter((i) => i.status === "done" && last.current.get(i.id) === "uploading").map((i) => i.id);
    last.current = new Map(items.map((i) => [i.id, i.status]));
    if (fresh.length === 0) return;
    setLanding((ids) => [...ids, ...fresh]);
    for (const id of fresh) {
      timers.current.set(
        id,
        setTimeout(() => {
          timers.current.delete(id);
          setLanding((ids) => ids.filter((x) => x !== id));
        }, LAND_MS),
      );
    }
  }, [items]);
  React.useEffect(() => {
    const all = timers.current;
    return () => {
      for (const t of all.values()) clearTimeout(t);
    };
  }, []);
  return landing;
}
