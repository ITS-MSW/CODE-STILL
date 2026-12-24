"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Field, FieldLabel } from "@/components/base/field";
import { FileIcon } from "@/components/base/file-icon";
import { Kbd } from "@/components/base/kbd";
import { Slider } from "@/components/base/slider";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type MediaKind = "photo" | "plan" | "video" | "document";

export interface MediaFile {
  id: string;
  name: string;
  kind: MediaKind;
  /** Size in kilobytes. */
  size: number;
  location: string;
  added: string;
  by: string;
  /** Picks the generated thumbnail's colours and shapes. */
  seed: number;
}

export interface MediaLibraryProps {
  files: MediaFile[];
  className?: string;
}

const KINDS: { id: MediaKind | "all"; name: string }[] = [
  { id: "all", name: "All" },
  { id: "photo", name: "Photos" },
  { id: "plan", name: "Floor plans" },
  { id: "video", name: "Videos" },
  { id: "document", name: "Documents" },
];

const size = (kb: number) => (kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`);

/**
 * Photos, floor plans and videos for the three locations. Click to pick,
 * Shift-click for a range, ⌘-click to add one. Arrow keys move, ⌘A takes
 * everything in view, and the slider sets how big the thumbnails are.
 */
export function MediaLibrary({ files, className }: MediaLibraryProps) {
  const [kind, setKind] = React.useState<MediaKind | "all">("all");
  const [cols, setCols] = React.useState(4);
  const [picked, setPicked] = React.useState<string[]>([files[0]?.id ?? ""]);
  const [anchor, setAnchor] = React.useState(files[0]?.id);
  const grid = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const shown = files.filter((f) => kind === "all" || f.kind === kind);
  const chosen = shown.filter((f) => picked.includes(f.id));

  const select = (id: string, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => {
    if (event.shiftKey && anchor) {
      const a = shown.findIndex((f) => f.id === anchor);
      const b = shown.findIndex((f) => f.id === id);
      setPicked(shown.slice(Math.min(a, b), Math.max(a, b) + 1).map((f) => f.id));
      return;
    }
    setAnchor(id);
    if (event.metaKey || event.ctrlKey) setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
    else setPicked([id]);
  };

  const onKey = (event: React.KeyboardEvent) => {
    const at = shown.findIndex((f) => f.id === document.activeElement?.getAttribute("data-id"));
    if ((event.metaKey || event.ctrlKey) && event.key === "a") {
      event.preventDefault();
      setPicked(shown.map((f) => f.id));
      return;
    }
    const step = { ArrowDown: cols, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols }[event.key];
    if (step === undefined || at < 0) return;
    event.preventDefault();
    const next = shown[Math.max(0, Math.min(shown.length - 1, at + step))];
    if (!next) return;
    grid.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
    select(next.id, { ctrlKey: false, metaKey: false, shiftKey: event.shiftKey });
  };

  return (
    <div className={cn("grid h-[34rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[1fr_16rem]", className)}>
      <div className="flex min-h-0 flex-col">
        <header className="flex flex-wrap items-center gap-3 border-b px-4 py-2.5">
          <div className="flex gap-1">
            {KINDS.map((k) => (
              <button
                aria-pressed={kind === k.id}
                className={cn("focus-ring rounded-full border px-2.5 py-0.5 text-xs transition-colors", kind === k.id ? "border-foreground/30 bg-card shadow-xs" : "border-transparent text-muted-foreground hover:text-foreground")}
                key={k.id}
                onClick={() => setKind(k.id)}
                type="button"
              >
                {k.name}
              </button>
            ))}
          </div>
          <Field className="ml-auto w-32 max-sm:hidden">
            <FieldLabel className="sr-only">Thumbnail size</FieldLabel>
            <Slider max={6} min={2} onValueChange={(v) => setCols(8 - (Array.isArray(v) ? (v[0] ?? 4) : v))} step={1} value={8 - cols} />
          </Field>
        </header>
        {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- focus lives on the options, which use a roving tabindex */}
        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto p-4" onKeyDown={onKey} ref={grid} role="listbox" aria-multiselectable aria-label="Files" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
          <LayoutGroup>
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((f) => {
                const on = picked.includes(f.id);
                return (
                  <motion.button
                    animate={{ opacity: 1, scale: 1 }}
                    aria-selected={on}
                    className="group flex flex-col gap-1.5 rounded-xl text-left outline-none"
                    data-id={f.id}
                    exit={{ opacity: 0, scale: 0.96 }}
                    initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                    key={f.id}
                    layout={!reduce}
                    onClick={(event) => select(f.id, event)}
                    role="option"
                    tabIndex={f.id === (picked.at(-1) ?? shown[0]?.id) ? 0 : -1}
                    transition={spring.snappy}
                    type="button"
                  >
                    <span className={cn("relative block aspect-[4/3] overflow-hidden rounded-xl border transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-ring", on && "ring-2 ring-primary")}>
                      <Thumb file={f} />
                      {on && <span className="absolute top-1.5 left-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] text-primary-foreground">✓</span>}
                    </span>
                    {cols <= 5 && <span className="truncate px-0.5 text-xs">{f.name}</span>}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </LayoutGroup>
        </div>
      </div>

      <aside aria-label="Details" className="flex flex-col gap-4 border-l bg-sunken p-4 max-md:hidden">
        {chosen.length === 1 && chosen[0] ? (
          <>
            <span className="block aspect-[4/3] overflow-hidden rounded-xl border">
              <Thumb file={chosen[0]} />
            </span>
            <div className="flex items-center gap-2">
              <FileIcon className="shrink-0" name={chosen[0].name} />
              <p className="min-w-0 truncate font-medium text-sm">{chosen[0].name}</p>
            </div>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
              {[
                ["Size", size(chosen[0].size)],
                ["Location", chosen[0].location],
                ["Added", chosen[0].added],
                ["By", chosen[0].by],
              ].map(([k, v]) => (
                <React.Fragment key={k}>
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="text-right">{v}</dd>
                </React.Fragment>
              ))}
            </dl>
          </>
        ) : chosen.length > 1 ? (
          <>
            <div className="relative mx-auto mt-4 h-28 w-36">
              {chosen.slice(0, 3).map((f, i) => (
                <motion.span
                  animate={{ rotate: (i - 1) * 6, x: (i - 1) * 10 }}
                  className="absolute inset-0 overflow-hidden rounded-xl border shadow-sm"
                  key={f.id}
                  transition={spring.snappy}
                >
                  <Thumb file={f} />
                </motion.span>
              ))}
            </div>
            <p className="text-center font-medium text-sm">
              {chosen.length} files · {size(chosen.reduce((n, f) => n + f.size, 0))}
            </p>
          </>
        ) : (
          <p className="m-auto text-muted-foreground text-sm">Nothing selected</p>
        )}
        {chosen.length > 0 && (
          <div className="mt-auto flex flex-col gap-2">
            <Button size="sm" variant="outline">
              Download
            </Button>
            <Button onClick={() => setPicked([])} size="sm" variant="ghost">
              Clear
            </Button>
          </div>
        )}
        <p className="flex items-center gap-1 text-muted-foreground text-xs">
          <Kbd>⇧</Kbd> range <Kbd>⌘</Kbd> add <Kbd>⌘A</Kbd> all
        </p>
      </aside>
    </div>
  );
}

const FILLS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];

/** A generated picture: no image files, just shapes drawn from the seed. */
function Thumb({ file }: { file: MediaFile }) {
  const s = file.seed;
  const a = FILLS[s % 5];
  const b = FILLS[(s + 2) % 5];
  if (file.kind === "plan") {
    return (
      <svg aria-hidden className="size-full bg-card text-muted-foreground" viewBox="0 0 40 30">
        <rect fill="none" height="22" stroke="currentColor" strokeWidth="0.6" width="32" x="4" y="4" />
        <path d={`M${12 + (s % 6)} 4v${8 + (s % 5)}M4 ${15 + (s % 4)}h${14 + (s % 7)}M${24 + (s % 5)} 26V${14 + (s % 6)}h12`} fill="none" stroke="currentColor" strokeWidth="0.6" />
        <rect className="fill-primary/20" height="6" width="8" x={6 + (s % 3) * 8} y={6 + (s % 2) * 12} />
      </svg>
    );
  }
  if (file.kind === "document") {
    return (
      <span className="flex size-full flex-col gap-1 bg-card p-[12%]">
        <span className={cn("h-1.5 w-1/2 rounded-full opacity-70", a)} />
        {[90, 75, 85, 60, 80].map((w) => (
          <span className="h-1 rounded-full bg-muted" key={w} style={{ width: `${w - (s % 3) * 5}%` }} />
        ))}
      </span>
    );
  }
  return (
    <span className="relative block size-full bg-card">
      <span className={cn("absolute inset-0 opacity-45", a)} />
      <span className={cn("absolute rounded-full opacity-55", b)} style={{ height: "70%", left: `${(s * 13) % 50}%`, top: `${20 + (s % 4) * 8}%`, width: "70%" }} />
      <span className="absolute inset-x-0 bottom-0 h-1/3 bg-foreground/10" />
      {file.kind === "video" && (
        <span className="absolute inset-0 m-auto flex size-7 items-center justify-center rounded-full bg-background/80 text-[10px] text-foreground">▶</span>
      )}
    </span>
  );
}
