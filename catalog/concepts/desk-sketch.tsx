"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import * as React from "react";
import { Button } from "@/components/base/button";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandGroupLabel,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/base/command";
import { Drawer, DrawerBody, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/base/drawer";
import { ArrowUpRightIcon, SearchIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { allEntries, findEntry } from "../registry";
import { sectionMeta } from "../sections";
import { PreviewCanvas } from "../site/preview-canvas";
import type { Entry } from "../types";
import { LivePreview, SketchSwitch } from "./shared";

/** The Meridian back office the desk shows: an overview made of blocks, then the four screens. */
const VIEWS = [
  { id: "overview", name: "Overview" },
  { id: "front-desk", name: "Front desk" },
  { id: "task-planner", name: "Planner" },
  { id: "member-profile", name: "Members" },
  { id: "agent-runs", name: "Agents" },
] as const;
type View = (typeof VIEWS)[number]["id"];

const OVERVIEW: { slug: string; span: string }[] = [
  { slug: "kpi-strip", span: "lg:col-span-6" },
  { slug: "check-in-graph", span: "lg:col-span-4" },
  { slug: "capacity-gauge", span: "lg:col-span-2" },
  { slug: "members-table", span: "lg:col-span-4" },
  { slug: "activity-feed", span: "lg:col-span-2" },
  { slug: "revenue-card", span: "lg:col-span-3" },
  { slug: "inbox-list", span: "lg:col-span-3" },
];

/** Components that mark themselves with data-slot, by the slug of their library entry. */
const COMPONENT_SLUGS = new Set(allEntries.filter((e) => e.section === "components").map((e) => e.slug));

interface Outline {
  key: string;
  slug: string;
  kind: "part" | "component";
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * SKETCH, direction 2: the Working Desk. The library shown as a Meridian
 * back office that works. Press I to inspect: every block and component on
 * screen outlines itself with its name, and a click opens its sheet.
 */
export function DeskSketch() {
  const [view, setView] = React.useState<View>("overview");
  const [inspect, setInspect] = React.useState(false);
  const [outlines, setOutlines] = React.useState<Outline[]>([]);
  const [sheet, setSheet] = React.useState<Entry | null>(null);
  const [finding, setFinding] = React.useState(false);
  const [flash, setFlash] = React.useState<string | null>(null);
  const desk = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest("input, textarea, [contenteditable]");
      if (typing || event.metaKey || event.ctrlKey || event.altKey) {
        if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
          event.preventDefault();
          setFinding((f) => !f);
        }
        return;
      }
      if (event.key.toLowerCase() === "i") setInspect((v) => !v);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // While inspecting, measure every part and component on the desk.
  React.useEffect(() => {
    const root = desk.current;
    if (!inspect || !root) return;
    const measure = () => {
      const box = root.getBoundingClientRect();
      const found: Outline[] = [];
      root.querySelectorAll<HTMLElement>("[data-part], [data-slot]").forEach((el, i) => {
        const slug = el.dataset.part ?? el.dataset.slot ?? "";
        const kind = el.dataset.part ? "part" : "component";
        if (kind === "component" && !COMPONENT_SLUGS.has(slug)) return;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) return;
        found.push({ h: r.height, key: `${slug}-${i}`, kind, slug, w: r.width, x: r.left - box.left, y: r.top - box.top + root.scrollTop });
      });
      setOutlines(found);
    };
    const frame = requestAnimationFrame(measure);
    // A new view fades in and its charts settle, so look again once they have.
    const later = [400, 1200].map((ms) => setTimeout(measure, ms));
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => {
      cancelAnimationFrame(frame);
      later.forEach(clearTimeout);
      observer.disconnect();
    };
    // `view` isn't read here, but a new view means new parts to measure.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [inspect, view]);

  const find = (entry: Entry) => {
    setFinding(false);
    const screen = VIEWS.find((v) => v.id === entry.slug);
    if (screen) {
      setView(screen.id);
      return;
    }
    const el = desk.current?.querySelector(`[data-part="${entry.slug}"], [data-slot="${entry.slug}"]`);
    if (el) {
      setInspect(true);
      el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      setFlash(entry.slug);
      setTimeout(() => setFlash(null), 1600);
    } else setSheet(entry);
  };

  const counts = new Map<string, number>();
  for (const o of outlines) counts.set(o.slug, (counts.get(o.slug) ?? 0) + 1);

  return (
    <div className="flex h-svh flex-col bg-background">
      <header className="flex h-12 shrink-0 items-center gap-4 border-b px-4">
        <span className="font-semibold text-sm tracking-tight">Meridian Works</span>
        <SegmentedControl onValueChange={(v) => setView(v as View)} value={view}>
          {VIEWS.map((v) => (
            <SegmentedControlItem key={v.id} value={v.id}>
              {v.name}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <SketchSwitch className="ml-auto max-lg:hidden" />
      </header>

      <div className="relative flex-1 overflow-y-auto" ref={desk}>
        <AnimatePresence initial={false} mode="wait">
          <motion.div
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            initial={reduce ? false : { opacity: 0 }}
            key={view}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {view === "overview" ? (
              <div className="grid gap-4 p-4 pb-28 lg:grid-cols-6">
                {OVERVIEW.map(({ slug, span }) => {
                  const entry = findEntry(slug);
                  if (!entry) return null;
                  return (
                    <div className={cn("flex min-h-56 rounded-xl border bg-card", span)} data-part={slug} key={slug}>
                      <PreviewCanvas layout={entry.layout}>
                        <entry.Preview data="demo" />
                      </PreviewCanvas>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ScreenView slug={view} />
            )}
          </motion.div>
        </AnimatePresence>

        {inspect && (
          <div aria-label="Parts on this page" className="pointer-events-none absolute inset-x-0 top-0" role="group">
            {outlines.map((o) => {
              const entry = findEntry(o.slug);
              return (
                <button
                  aria-label={`${entry?.name ?? o.slug}, open its sheet`}
                  className={cn(
                    "group/outline pointer-events-auto absolute rounded-lg outline-offset-2 transition-[outline-color,background-color] duration-(--duration-fast)",
                    o.kind === "part"
                      ? "outline-2 outline-primary/60 outline-dashed hover:bg-primary/4 hover:outline-primary"
                      : "z-10 rounded-md outline-1 outline-primary/35 hover:bg-primary/6 hover:outline-primary",
                    flash === o.slug && "animate-pulse bg-primary/8 outline-primary",
                  )}
                  key={o.key}
                  onClick={() => entry && setSheet(entry)}
                  style={{ height: o.h, left: o.x, top: o.y, width: o.w }}
                  type="button"
                >
                  <span
                    className={cn(
                      "absolute -top-2.5 left-2 whitespace-nowrap rounded-full bg-primary px-2 py-0.5 font-medium text-2xs text-primary-foreground shadow-sm",
                      o.kind === "component" && "opacity-0 transition-opacity group-hover/outline:opacity-100 group-focus-visible/outline:opacity-100",
                    )}
                  >
                    {entry?.name}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <Dock counts={counts.size} inspect={inspect} onFind={() => setFinding(true)} onInspect={() => setInspect((v) => !v)} />

      <CommandDialog onOpenChange={setFinding} open={finding} title="Find a part">
        <Command
          onAction={(slug) => {
            const entry = findEntry(String(slug));
            if (entry) find(entry);
          }}
        >
          <CommandInput aria-label="Find a part" placeholder="Find a part on the desk, or anywhere in the library…" />
          <CommandEmpty>Nothing by that name.</CommandEmpty>
          <CommandList>
            {Array.from(Map.groupBy(allEntries, (e) => e.section), ([section, list]) => (
              <CommandGroup key={section}>
                <CommandGroupLabel>{sectionMeta[section].title}</CommandGroupLabel>
                {list.map((e) => (
                  <CommandItem key={`${e.section}/${e.slug}`} keywords={[e.category]} label={e.name} value={e.slug}>
                    <span className="flex-1 truncate">{e.name}</span>
                    {counts.has(e.slug) && <span className="text-primary text-xs">on this page</span>}
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>

      <Drawer onOpenChange={(o) => !o && setSheet(null)} open={sheet !== null} side="right">
        <DrawerContent className="w-[34rem]">
          {sheet && (
            <>
              <DrawerHeader>
                <p className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">
                  {sheet.section} · {sheet.category}
                </p>
                <DrawerTitle className="text-2xl tracking-tight">{sheet.name}</DrawerTitle>
                <DrawerDescription>{sheet.description}</DrawerDescription>
              </DrawerHeader>
              <DrawerBody className="flex flex-col gap-4">
                <LivePreview className="h-80 stage" slug={sheet.slug} title={`${sheet.name}, live`} />
                <p className="text-muted-foreground text-xs">
                  {counts.get(sheet.slug) ? `Used ${counts.get(sheet.slug)} times on this page.` : "Not on this page."}
                </p>
                <ul className="flex flex-col gap-0.5 font-mono text-xs">
                  {sheet.files.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
                <Button className="self-start" render={<Link href={`/${sheet.section}/${sheet.slug}`} />} size="sm" variant="outline">
                  Open the full page <ArrowUpRightIcon className="size-3.5" />
                </Button>
              </DrawerBody>
            </>
          )}
        </DrawerContent>
      </Drawer>
    </div>
  );
}

function ScreenView({ slug }: { slug: string }) {
  const entry = findEntry(slug);
  if (!entry) return null;
  return (
    <div className="p-4 pb-28">
      <div className="flex min-h-[calc(100svh-9rem)] rounded-xl border bg-card" data-part={slug}>
        <PreviewCanvas layout={entry.layout}>
          <entry.Preview data="demo" />
        </PreviewCanvas>
      </div>
    </div>
  );
}

/** The docs live in one capsule at the bottom, over the app. */
function Dock({ inspect, onInspect, onFind, counts }: { inspect: boolean; onInspect: () => void; onFind: () => void; counts: number }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center">
      <div className="pointer-events-auto flex items-center gap-1 rounded-full bg-foreground p-1 text-background shadow-lg">
        <button
          aria-pressed={inspect}
          className="focus-ring flex h-8 items-center gap-2 rounded-full px-3 text-sm transition-colors duration-(--duration-fast) hover:bg-background/10 aria-pressed:bg-background aria-pressed:text-foreground"
          onClick={onInspect}
          type="button"
        >
          {inspect ? `Inspecting · ${counts} kinds of part` : "Inspect"}
          <Kbd className="border-current/20 bg-transparent text-current">I</Kbd>
        </button>
        <button
          className="focus-ring flex h-8 items-center gap-2 rounded-full px-3 text-sm transition-colors duration-(--duration-fast) hover:bg-background/10"
          onClick={onFind}
          type="button"
        >
          <SearchIcon className="size-3.5" variant="stroke" /> Find a part
          <Kbd className="border-current/20 bg-transparent text-current">⌘K</Kbd>
        </button>
      </div>
    </div>
  );
}
