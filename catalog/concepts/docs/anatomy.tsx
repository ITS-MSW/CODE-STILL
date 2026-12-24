"use client";

import Link from "next/link";
import * as React from "react";
import { Switch } from "@/components/base/switch";
import { cn } from "@/lib/utils";
import type { Item } from "../shared";
import { docsHref } from "./href";

interface Box {
  slug: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A block or screen with every component inside it named where it sits.
 * It reads the preview's own DOM (same origin) for elements that mark
 * themselves with `data-slot`, and outlines the ones that are library parts.
 */
export function Anatomy({ item, parts }: { item: Item; parts: { slug: string; name: string }[] }) {
  const [on, setOn] = React.useState(false);
  const [boxes, setBoxes] = React.useState<Box[]>([]);
  const [height, setHeight] = React.useState(item.height ?? 520);
  const [hover, setHover] = React.useState<string | null>(null);
  const frame = React.useRef<HTMLIFrameElement>(null);
  const names = React.useMemo(() => new Map(parts.map((p) => [p.slug, p.name])), [parts]);

  const measure = React.useCallback(() => {
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const found: Box[] = [];
    doc.querySelectorAll<HTMLElement>("[data-slot]").forEach((el) => {
      const slug = el.dataset.slot ?? "";
      if (!names.has(slug)) return;
      const r = el.getBoundingClientRect();
      if (r.width < 6 || r.height < 6) return;
      found.push({ h: r.height, slug, w: r.width, x: r.left, y: r.top });
    });
    setBoxes(found);
  }, [names]);

  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== "code-still:height") return;
      setHeight(Math.max(item.height ?? 360, event.data.height));
    };
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]");
      if (!typing && !event.metaKey && !event.ctrlKey && event.key.toLowerCase() === "i") setOn((v) => !v);
    };
    window.addEventListener("message", onMessage);
    document.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("message", onMessage);
      document.removeEventListener("keydown", onKey);
    };
  }, [item.height]);

  React.useEffect(() => {
    if (!on) return;
    const frameId = requestAnimationFrame(measure);
    const again = setTimeout(measure, 500);
    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(again);
    };
    // Height changes move the parts, so measure again when it changes.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [on, measure, height]);

  const counts = Array.from(
    boxes.reduce((m, b) => m.set(b.slug, (m.get(b.slug) ?? 0) + 1), new Map<string, number>()),
  ).toSorted((a, b) => b[1] - a[1]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_14rem]">
      <div className="relative overflow-hidden rounded-xl border stage" style={{ height }}>
        {/* Our own same-origin preview route; it reads the parent theme, so no sandbox. */}
        {/* oxlint-disable-next-line react/iframe-missing-sandbox */}
        <iframe className="size-full" onLoad={() => on && measure()} ref={frame} src={`/preview/${item.slug}/demo`} title={`${item.name}, anatomy`} />
        {on && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {boxes.map((b) => (
              <span
                className={cn(
                  "absolute rounded-md outline outline-1 outline-primary/50 transition-[outline-color,background-color] duration-(--duration-fast)",
                  hover === b.slug && "bg-primary/8 outline-2 outline-primary",
                  hover && hover !== b.slug && "outline-primary/15",
                )}
                key={`${b.slug}-${b.x}-${b.y}`}
                style={{ height: b.h, left: b.x, top: b.y, width: b.w }}
              />
            ))}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-sm">
          <span>Name every part</span>
          <Switch aria-label="Name every part" checked={on} onCheckedChange={setOn} />
        </div>
        {on && (
          <ul className="flex flex-col gap-0.5 text-sm">
            {counts.length === 0 && <li className="text-muted-foreground text-xs">No library parts found yet.</li>}
            {counts.map(([slug, n]) => (
              <li key={slug}>
                <Link
                  className="focus-ring flex items-center justify-between gap-2 rounded-md px-2 py-1 text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
                  href={docsHref({ section: "components", slug })}
                  onBlur={() => setHover(null)}
                  onFocus={() => setHover(slug)}
                  onMouseEnter={() => setHover(slug)}
                  onMouseLeave={() => setHover(null)}
                >
                  {names.get(slug)}
                  <span className="font-mono text-2xs tabular-nums">×{n}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
