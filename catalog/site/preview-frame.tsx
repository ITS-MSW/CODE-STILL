"use client";

import { ExternalLinkIcon, MonitorIcon, MoonIcon, RotateCwIcon, SmartphoneIcon, SunIcon, TabletIcon } from "@/components/base/icons";
import { useTheme } from "next-themes";
import * as React from "react";
import { Button } from "@/components/base/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { useAppearance } from "@/components/providers/appearance";
import { cn } from "@/lib/utils";
import type { PreviewData } from "../types";
import { CodeView } from "./code-view";
import { Hint } from "./hint";
import type { HighlightedFile } from "./highlight";

const WIDTHS = { desktop: "100%", tablet: "768px", phone: "390px" } as const;
type Width = keyof typeof WIDTHS;
type View = "preview" | "code";

/**
 * The item preview: an isolated iframe with real breakpoints, plus a toolbar
 * for code, data (demo or worst case), theme, width, replay.
 * Screens get an app-sized canvas, 16:10 of the page width, so they read as
 * a real app.
 */
export function PreviewFrame({
  slug,
  height,
  files,
  noWorstCase,
  app,
}: {
  slug: string;
  height: number;
  files: HighlightedFile[];
  noWorstCase?: boolean;
  /** A whole screen: sized like a laptop window instead of to its content. */
  app?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const { accent, density } = useAppearance();
  const [view, setView] = React.useState<View>("preview");
  const [data, setData] = React.useState<PreviewData>("demo");
  const [theme, setTheme] = React.useState<"light" | "dark" | null>(null);
  const [width, setWidth] = React.useState<Width>("desktop");
  const [replay, setReplay] = React.useState(0);
  const frame = React.useRef<HTMLIFrameElement>(null);
  const frameTheme = theme ?? (resolvedTheme === "dark" ? "dark" : "light");
  const [contentHeight, setContentHeight] = React.useState(0);
  const [appHeight, setAppHeight] = React.useState(app ? 720 : 0);
  const box = React.useRef<HTMLElement>(null);

  // A screen's canvas follows the page width at 16:10, within laptop-like bounds.
  React.useEffect(() => {
    if (!app || !box.current) return;
    const observer = new ResizeObserver(([entry]) => {
      const w = entry?.contentRect.width ?? 0;
      setAppHeight(Math.round(Math.min(940, Math.max(620, w * 0.625))));
    });
    observer.observe(box.current);
    return () => observer.disconnect();
  }, [app]);


  // The preview reports its own height; the frame grows to show all of it.
  React.useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow) return;
      if (event.data?.type === "code-still:height") setContentHeight(event.data.height);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  // Push appearance into the iframe without reloading it.
  const sync = React.useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { accent, density, theme: frameTheme, type: "code-still:appearance" },
      window.location.origin,
    );
  }, [accent, density, frameTheme]);
  React.useEffect(sync, [sync]);

  const src = `/preview/${slug}/${data}`;
  const fullScreen = `${src}?theme=${frameTheme}&accent=${accent}&density=${density}`;

  return (
    <section
      aria-label="Live preview"
      className="flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm"
      ref={box}
    >
      <div className="flex flex-wrap items-center gap-2 border-b bg-card px-2 py-1.5">
        <SegmentedControl aria-label="View" onValueChange={(v) => v && setView(v as View)} value={view}>
          <SegmentedControlItem size="sm" value="preview">
            Preview
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="code">
            Code
          </SegmentedControlItem>
        </SegmentedControl>
        <div className="flex-1" />
        {!noWorstCase && (
          <SegmentedControl aria-label="Preview data" onValueChange={(v) => v && setData(v as PreviewData)} value={data}>
            <SegmentedControlItem size="sm" value="demo">
              Demo data
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="worst">
              Worst case
            </SegmentedControlItem>
          </SegmentedControl>
        )}
        <SegmentedControl
          aria-label="Preview theme"
          className="max-sm:hidden"
          onValueChange={(v) => v && setTheme(v as "light" | "dark")}
          value={frameTheme}
        >
          <Hint label="Light preview" render={<SegmentedControlItem aria-label="Light preview" size="sm" value="light" />}>
            <SunIcon />
          </Hint>
          <Hint label="Dark preview" render={<SegmentedControlItem aria-label="Dark preview" size="sm" value="dark" />}>
            <MoonIcon />
          </Hint>
        </SegmentedControl>
        <SegmentedControl
          aria-label="Preview width"
          className="max-md:hidden"
          onValueChange={(v) => v && setWidth(v as Width)}
          value={width}
        >
          <Hint label="Desktop width" render={<SegmentedControlItem aria-label="Desktop width" size="sm" value="desktop" />}>
            <MonitorIcon />
          </Hint>
          <Hint label="Tablet width" render={<SegmentedControlItem aria-label="Tablet width" size="sm" value="tablet" />}>
            <TabletIcon />
          </Hint>
          <Hint label="Phone width" render={<SegmentedControlItem aria-label="Phone width" size="sm" value="phone" />}>
            <SmartphoneIcon />
          </Hint>
        </SegmentedControl>
        <Hint
          label="Replay"
          render={<Button aria-label="Replay" onClick={() => setReplay((n) => n + 1)} size="icon-sm" variant="ghost" />}
        >
          <RotateCwIcon />
        </Hint>
        <Hint
          label="Open in a new tab"
          render={
            <Button
              aria-label="Open in a new tab"
              render={<a href={fullScreen} rel="noreferrer" target="_blank" />}
              size="icon-sm"
              variant="ghost"
            />
          }
        >
          <ExternalLinkIcon />
        </Hint>
      </div>
      <div
        className="relative transition-[height] duration-(--duration-base) ease-out"
        style={{ height: app ? Math.max(appHeight, contentHeight) : Math.max(height, contentHeight) }}
      >
        <div className={cn("absolute inset-0 flex justify-center stage", view === "code" && "invisible")}>
          {/* Our own same-origin preview route; it reads the parent theme, so no sandbox. */}
          {/* oxlint-disable-next-line react/iframe-missing-sandbox */}
          <iframe
            className="h-full border-x border-transparent bg-transparent data-[width=desktop]:border-0 data-[width=phone]:border-border data-[width=tablet]:border-border"
            data-width={width}
            key={replay}
            onLoad={sync}
            ref={frame}
            src={src}
            style={{ width: WIDTHS[width] }}
            title={`${slug} preview`}
          />
        </div>
        {view === "code" && <CodeView className="absolute inset-0" files={files} />}
      </div>
    </section>
  );
}
