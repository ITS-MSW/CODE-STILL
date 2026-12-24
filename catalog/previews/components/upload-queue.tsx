"use client";

import * as React from "react";
import { type UploadItem, UploadQueue } from "@/components/base/upload-queue";

const start: UploadItem[] = [
  { id: "1", name: "floor-plan-canal-yard.pdf", size: 2_400_000, status: "done" },
  { id: "2", name: "lease-riverside-2027.pdf", size: 860_000, status: "done" },
  { id: "3", name: "lounge-photos.zip", size: 48_200_000, status: "uploading", progress: 0.35 },
  { id: "4", name: "insurance-certificate.pdf", size: 310_000, status: "failed", error: "Connection lost" },
  { id: "5", name: "fire-safety-plan.pdf", size: 1_100_000, status: "waiting" },
  { id: "6", name: "fit-out-invoices.xlsx", size: 92_000, status: "waiting" },
  { id: "7", name: "access-cards.csv", size: 14_000, status: "waiting" },
];

/** Uploads one file at a time, in queue order, so reordering changes what goes next. */
export default function UploadQueuePreview() {
  const [items, setItems] = React.useState(start);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setItems((list) => {
        const current = list.find((i) => i.status === "uploading");
        if (current) {
          const progress = Math.min(1, (current.progress ?? 0) + 25_000_000 / Math.max(current.size, 4_000_000) * 0.08);
          return list.map((i) => (i.id === current.id ? { ...i, progress, status: progress >= 1 ? "done" : "uploading" } : i));
        }
        const next = list.find((i) => i.status === "waiting");
        return next ? list.map((i) => (i.id === next.id ? { ...i, progress: 0, status: "uploading" } : i)) : list;
      });
    }, 400);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">Canal Yard documents</p>
        <p className="text-muted-foreground text-xs">Shared with the opening team</p>
      </div>
      <UploadQueue
        hint="PDF, images or spreadsheets, up to 100 MB each"
        items={items}
        onAdd={(files) =>
          setItems((list) => [...list, ...files.map((f, i) => ({ id: `${Date.now()}-${i}`, name: f.name, size: f.size, status: "waiting" as const }))])
        }
        onRemove={(id) => setItems((list) => list.filter((i) => i.id !== id))}
        onReorder={(ids) =>
          setItems((list) => {
            const others = list.filter((i) => i.status !== "waiting");
            const waiting = ids.map((id) => list.find((i) => i.id === id)).filter((i): i is UploadItem => !!i);
            return [...others, ...waiting];
          })
        }
        onRetry={(id) => setItems((list) => list.map((i) => (i.id === id ? { ...i, error: undefined, status: "waiting" } : i)))}
      />
    </div>
  );
}
