"use client";

import { ExternalLinkIcon, MonitorIcon, MoonIcon, RotateCwIcon, SmartphoneIcon, SunIcon, TabletIcon } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { useAppearance } from "@/components/providers/appearance";
import { Button } from "@/components/base/button";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Tooltip, TooltipPopup, TooltipTrigger } from "@/components/base/tooltip";
import { cn } from "@/lib/utils";
import type { PreviewData } from "../types";
import { CodeView } from "./code-view";
import type { HighlightedFile } from "./highlight";

const WIDTHS = { desktop: "100%", tablet: "768px", phone: "390px" } as const;
type Width = keyof typeof WIDTHS;

/**
 * The item preview: an isolated iframe with real breakpoints, plus a toolbar
 * for code, data (demo or worst case), theme, width and replay.
 */
export function PreviewFrame({
  slug,
  height,
  files,
  noWorstCase,
}: {
  slug: string;
  height: number;
  files: HighlightedFile[];
  noWorstCase?: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const { accent, density } = useAppearance();
  const [view, setView] = React.useState<"preview" | "code">("preview");
  const [data, setData] = React.useState<PreviewData>("demo");
  const [theme, setTheme] = React.useState<"light" | "dark" | null>(null);
  const [width, setWidth] = React.useState<Width>("desktop");
  const [replay, setReplay] = React.useState(0);
  const frame = React.useRef<HTMLIFrameElement>(null);
  const frameTheme = theme ?? (resolvedTheme === "dark" ? "dark" : "light");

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
    <section aria-label="Live preview" className="overflow-hidden rounded-xl border bg-background shadow-xs">
      <div className="flex flex-wrap items-center gap-2 border-b px-2 py-1.5">
        <SegmentedControl size="sm">
          <SegmentedControlItem data-pressed={view === "preview" ? "" : undefined} onClick={() => setView("preview")}>
            Preview
          </SegmentedControlItem>
          <SegmentedControlItem data-pressed={view === "code" ? "" : undefined} onClick={() => setView("code")}>
            Code
          </SegmentedControlItem>
        </SegmentedControl>
        <div className="flex-1" />
        {!noWorstCase && (
          <SegmentedControl aria-label="Preview data" size="sm">
            <SegmentedControlItem data-pressed={data === "demo" ? "" : undefined} onClick={() => setData("demo")}>
              Demo data
            </SegmentedControlItem>
            <SegmentedControlItem data-pressed={data === "worst" ? "" : undefined} onClick={() => setData("worst")}>
              Worst case
            </SegmentedControlItem>
          </SegmentedControl>
        )}
        <SegmentedControl aria-label="Preview theme" className="max-sm:hidden" size="sm">
          <IconItem active={frameTheme === "light"} label="Light preview" onClick={() => setTheme("light")}>
            <SunIcon />
          </IconItem>
          <IconItem active={frameTheme === "dark"} label="Dark preview" onClick={() => setTheme("dark")}>
            <MoonIcon />
          </IconItem>
        </SegmentedControl>
        <SegmentedControl aria-label="Preview width" className="max-md:hidden" size="sm">
          <IconItem active={width === "desktop"} label="Desktop width" onClick={() => setWidth("desktop")}>
            <MonitorIcon />
          </IconItem>
          <IconItem active={width === "tablet"} label="Tablet width" onClick={() => setWidth("tablet")}>
            <TabletIcon />
          </IconItem>
          <IconItem active={width === "phone"} label="Phone width" onClick={() => setWidth("phone")}>
            <SmartphoneIcon />
          </IconItem>
        </SegmentedControl>
        <ToolButton label="Replay" onClick={() => setReplay((n) => n + 1)}>
          <RotateCwIcon />
        </ToolButton>
        <ToolButton label="Open full screen" render={<a href={fullScreen} rel="noreferrer" target="_blank" />}>
          <ExternalLinkIcon />
        </ToolButton>
      </div>
      <div className="relative" style={{ height }}>
        <div className={cn("absolute inset-0 flex justify-center bg-canvas", view === "code" && "invisible")}>
          <iframe
            className="h-full border-x border-transparent bg-background data-[width=desktop]:border-0 data-[width=phone]:border-border data-[width=tablet]:border-border"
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

function IconItem({
  active,
  label,
  onClick,
  children,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<SegmentedControlItem aria-label={label} data-pressed={active ? "" : undefined} onClick={onClick} />}
      >
        {children}
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  );
}

function ToolButton({
  label,
  children,
  ...props
}: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button aria-label={label} size="icon-sm" variant="ghost" {...props} />}>
        {children}
      </TooltipTrigger>
      <TooltipPopup>{label}</TooltipPopup>
    </Tooltip>
  );
}
