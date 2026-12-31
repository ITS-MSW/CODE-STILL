"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { FileIcon } from "@/components/base/file-icon";
import { FileDropZone, FileTrigger } from "@/components/base/file-trigger";
import { FilterChips } from "@/components/base/filter-chips";
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  CloudUploadIcon,
  DownloadIcon,
  FolderIcon,
  LayoutGridIcon,
  ListIcon,
  RotateCcwIcon,
  SearchIcon,
  StarIcon,
  Trash2Icon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuContextTrigger, MenuGroup, MenuGroupLabel, MenuItem, MenuItemIcon, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub, MenuSubContent, MenuSubTrigger, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Slider } from "@/components/base/slider";
import { SelectionBar } from "@/components/blocks/selection-bar";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type MediaKind = "photo" | "plan" | "video" | "document";

export interface MediaFile {
  id: string;
  name: string;
  kind: MediaKind;
  /** Size in kilobytes. */
  size: number;
  location: string;
  /** When it was added, for display: "Dec 20". */
  added: string;
  /** Lower is newer, for sorting. */
  age: number;
  by: string;
  /** Picks the generated thumbnail's colours and shapes. */
  seed: number;
  starred?: boolean;
  tags?: string[];
  /** In Trash: shown only there, until it's restored. */
  trashed?: boolean;
}

/** A sidebar entry: a smart folder or one of the locations. */
export type MediaPlace = "all" | "recent" | "starred" | "trash" | (string & {});
export type MediaSort = "newest" | "name" | "size";
export type MediaView = "grid" | "list";

export interface MediaLibraryProps {
  files: MediaFile[];
  locations: string[];
  me: string;
  /** Which folder opens first. Defaults to all files. */
  initialFolder?: MediaPlace;
  initialSort?: MediaSort;
  initialView?: MediaView;
  onFolderChange?: (folder: MediaPlace) => void;
  onSortChange?: (sort: MediaSort) => void;
  onViewChange?: (view: MediaView) => void;
  /** Files were dropped or picked; `files` are the new records, `raw` the browser files. */
  onUpload?: (files: MediaFile[], raw: File[]) => void;
  /** Files moved to another location (drag, menu, undo). */
  onMove?: (ids: string[], location: string) => void;
  onRename?: (id: string, name: string) => void;
  onStar?: (id: string, starred: boolean) => void;
  onTagsChange?: (id: string, tags: string[]) => void;
  /** Files went to Trash, or an undo took back a restore. */
  onTrash?: (ids: string[]) => void;
  /** Files came back from Trash, or an undo took back a trash. */
  onRestore?: (ids: string[]) => void;
  /** Replaces the preview on Enter and double-click, so a host can open the file's page. Space still previews; without it, or for a file in Trash, both preview. */
  onOpen?: (file: MediaFile) => void;
  className?: string;
}

type Place = MediaPlace;
type Sort = MediaSort;
type Report = Pick<MediaLibraryProps, "onMove" | "onRename" | "onStar" | "onTagsChange" | "onTrash" | "onRestore">;
type Item = MediaFile & { progress?: number };

const KINDS: { id: MediaKind; name: string }[] = [
  { id: "photo", name: "Photos" },
  { id: "plan", name: "Floor plans" },
  { id: "video", name: "Videos" },
  { id: "document", name: "Documents" },
];
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} GB` : n >= 1024 ? `${(n / 1024).toFixed(1)} MB` : `${n} KB`);
const kindOf = (name: string): MediaKind => (/\.(mp4|mov|webm)$/i.test(name) ? "video" : /\.(svg|dwg)$/i.test(name) ? "plan" : /\.(pdf|docx?|txt|xlsx?)$/i.test(name) ? "document" : "photo");
const plain = ({ progress: _p, ...f }: Item): MediaFile => f;
/** The values `o` had for the keys that `patch` sets. */
const fieldsOf = (o: Item, patch: Partial<Item>) => Object.fromEntries(Object.keys(patch).map((k) => [k, o[k as keyof Item]])) as Partial<Item>;
const sameTags = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((t, i) => t === b[i]);

/** Tells a host what changed between two versions of the drive, grouped where it can. */
function reportChanges(before: Item[], after: Item[], cb: Report) {
  const was = new Map(before.map((f) => [f.id, f]));
  const moved = new Map<string, string[]>();
  const trashed: string[] = [];
  const restored: string[] = [];
  for (const f of after) {
    const old = was.get(f.id);
    if (!old) continue;
    if (old.location !== f.location) moved.set(f.location, [...(moved.get(f.location) ?? []), f.id]);
    if (!!old.trashed !== !!f.trashed) (f.trashed ? trashed : restored).push(f.id);
    if (old.name !== f.name) cb.onRename?.(f.id, f.name);
    if (!!old.starred !== !!f.starred) cb.onStar?.(f.id, !!f.starred);
    if (!sameTags(old.tags, f.tags)) cb.onTagsChange?.(f.id, f.tags ?? []);
  }
  for (const [to, ids] of moved) cb.onMove?.(ids, to);
  if (trashed.length) cb.onTrash?.(trashed);
  if (restored.length) cb.onRestore?.(restored);
}

const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

/**
 * Photos, floor plans and videos for the three locations, kept like a real
 * drive. Drop files from your desktop to upload, drag thumbnails onto a
 * location to move them, Space opens a preview, F2 renames, and deleting
 * goes to Trash with Undo. Grid or list, sorted how you like.
 */
export function MediaLibrary({
  files,
  locations,
  me,
  initialFolder = "all",
  initialSort = "newest",
  initialView = "grid",
  onFolderChange,
  onSortChange,
  onViewChange,
  onUpload,
  onMove,
  onRename,
  onStar,
  onTagsChange,
  onTrash,
  onRestore,
  onOpen,
  className,
}: MediaLibraryProps) {
  const [items, setItems] = React.useState<Item[]>(files);
  const [place, setPlaceState] = React.useState<Place>(initialFolder);
  const [kind, setKind] = React.useState<MediaKind | null>(null);
  const [query, setQuery] = React.useState("");
  const [sort, setSortState] = React.useState<Sort>(initialSort);
  const [view, setViewState] = React.useState<MediaView>(initialView);
  const setPlace = (p: Place) => {
    setPlaceState(p);
    if (p !== place) onFolderChange?.(p);
  };
  const setSort = (s: Sort) => {
    setSortState(s);
    if (s !== sort) onSortChange?.(s);
  };
  const setView = (v: MediaView) => {
    setViewState(v);
    if (v !== view) onViewChange?.(v);
  };
  const [cols, setCols] = React.useState(4);
  const [picked, setPicked] = React.useState<string[]>([]);
  const [anchor, setAnchor] = React.useState<string | null>(null);
  const [focus, setFocus] = React.useState<string | undefined>((files.find((f) => !f.trashed) ?? files[0])?.id);
  const [renaming, setRenaming] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [dropping, setDropping] = React.useState(false);
  const [dragOver, setDragOver] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const grid = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const counter = React.useRef(0);
  const nextId = () => {
    counter.current += 1;
    return counter.current;
  };

  const q = query.trim().toLowerCase();
  const inPlace = items.filter((f) =>
    place === "trash" ? f.trashed : !f.trashed && (place === "all" || (place === "recent" && f.age <= 7) || (place === "starred" && f.starred) || f.location === place),
  );
  const shown = inPlace
    .filter((f) => (!kind || f.kind === kind) && (!q || `${f.name} ${(f.tags ?? []).join(" ")}`.toLowerCase().includes(q)))
    .toSorted((a, b) => (sort === "name" ? a.name.localeCompare(b.name) : sort === "size" ? b.size - a.size : a.age - b.age));
  const chosen = shown.filter((f) => picked.includes(f.id));
  const detail = chosen.length === 1 ? chosen[0] : chosen.length === 0 ? shown.find((f) => f.id === focus) : undefined;
  const previewed = shown.find((f) => f.id === preview);
  const placeName = (p: Place) => (p === "all" ? "All files" : p === "recent" ? "Recent" : p === "starred" ? "Starred" : p === "trash" ? "Trash" : p);

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(id);
  }, [notice]);

  // Uploads count up to done.
  const uploading = items.some((f) => f.progress !== undefined && f.progress < 1);
  React.useEffect(() => {
    if (!uploading) return;
    const id = setInterval(() => setItems((all) => all.map((f) => (f.progress !== undefined && f.progress < 1 ? { ...f, progress: Math.min(1, f.progress + 0.08 + (f.seed % 5) * 0.02) } : f))), 160);
    return () => clearInterval(id);
  }, [uploading]);

  const latest = React.useRef(items);
  React.useLayoutEffect(() => {
    latest.current = items;
  });
  const report: Report = { onMove, onRename, onRestore, onStar, onTagsChange, onTrash };
  const commit = (from: Item[], next: Item[]) => {
    reportChanges(from, next, report);
    setItems(next);
  };
  const change = (ids: string[], patch: Partial<Item>, text: string) => {
    const before = items;
    const next = items.map((f) => (ids.includes(f.id) ? { ...f, ...patch } : f));
    commit(before, next);
    // Undo puts back only the fields this change touched, so uploads still running keep going.
    const undo = () => {
      const now = latest.current;
      const old = new Map(before.map((f) => [f.id, f]));
      commit(
        now,
        now.map((f) => {
          const o = old.get(f.id);
          return o && ids.includes(f.id) ? { ...f, ...fieldsOf(o, patch) } : f;
        }),
      );
    };
    setNotice({ id: nextId(), text, undo });
  };
  const openFile = (f: Item) => (onOpen && !f.trashed ? onOpen(plain(f)) : setPreview(f.id));
  const these = (id?: string) => (id && !picked.includes(id) ? [id] : picked.length ? picked : focus ? [focus] : []);
  const label = (ids: string[]) => (ids.length === 1 ? items.find((f) => f.id === ids[0])?.name : `${ids.length} files`);
  const trash = (ids: string[]) => {
    change(ids, { trashed: true }, `Moved ${label(ids)} to Trash`);
    setPicked([]);
  };
  const restore = (ids: string[]) => change(ids, { trashed: false }, `Restored ${label(ids)}`);
  const move = (ids: string[], to: string) => change(ids, { location: to }, `Moved ${label(ids)} to ${to}`);
  const star = (ids: string[]) => {
    const on = !items.find((f) => f.id === ids[0])?.starred;
    change(ids, { starred: on }, on ? `Starred ${label(ids)}` : `Unstarred ${label(ids)}`);
  };

  const add = (list: FileList | File[]) => {
    const to = locations.includes(place) ? place : (locations[0] ?? "");
    const fresh: Item[] = [...list].map((file, i) => ({
      added: "Today",
      age: 0,
      by: me,
      id: `up-${nextId()}-${i}`,
      kind: kindOf(file.name),
      location: to,
      name: file.name,
      progress: 0,
      seed: Math.floor(file.size % 97) + i * 13,
      size: Math.max(1, Math.round(file.size / 1024)),
    }));
    if (fresh.length === 0) return;
    setItems((all) => [...fresh, ...all]);
    onUpload?.(fresh.map(plain), [...list]);
    setNotice({ id: nextId(), text: `Uploading ${fresh.length} ${fresh.length === 1 ? "file" : "files"} to ${to}` });
    if (place === "trash" || place === "starred") setPlace(to);
  };

  const select = (id: string, event: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean }) => {
    setFocus(id);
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
    if (typing(event.target)) return;
    const at = shown.findIndex((f) => f.id === focus);
    const mod = event.metaKey || event.ctrlKey;
    const cur = shown[at];
    if (mod && event.key === "a") setPicked(shown.map((f) => f.id));
    else if (event.key === " " && cur) setPreview(preview ? null : cur.id);
    else if (event.key === "Escape") {
      if (preview) setPreview(null);
      else setPicked([]);
    }
    else if (event.key === "F2" && cur) setRenaming(cur.id);
    else if ((event.key === "Backspace" || event.key === "Delete") && cur && place !== "trash") trash(these());
    else if (event.key.toLowerCase() === "f" && cur && !mod) star(these());
    else {
      const step = view === "list" ? { ArrowDown: 1, ArrowUp: -1 }[event.key] : { ArrowDown: cols, ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols }[event.key];
      if (step === undefined) return;
      const next = shown[Math.max(0, Math.min(shown.length - 1, (at < 0 ? 0 : at) + step))];
      if (!next) return;
      if (preview) setPreview(next.id);
      grid.current?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
      select(next.id, { ctrlKey: false, metaKey: false, shiftKey: event.shiftKey });
    }
    event.preventDefault();
  };

  const fileMenu = (f: Item) => (
    <MenuContent className="w-52">
      {f.trashed ? (
        <MenuItem onSelect={() => restore(these(f.id))} value="restore">
          <MenuItemIcon>
            <RotateCcwIcon />
          </MenuItemIcon>
          Restore
        </MenuItem>
      ) : (
        <>
          <MenuItem onSelect={() => setPreview(f.id)} value="preview">
            Preview
            <Kbd className="ml-auto">Space</Kbd>
          </MenuItem>
          <MenuItem onSelect={() => setRenaming(f.id)} value="rename">
            Rename
            <Kbd className="ml-auto">F2</Kbd>
          </MenuItem>
          <MenuItem onSelect={() => star(these(f.id))} value="star">
            {f.starred ? "Unstar" : "Star"}
            <Kbd className="ml-auto">F</Kbd>
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger>Move to</MenuSubTrigger>
            <MenuSubContent>
              {locations.map((l) => (
                <MenuItem disabled={l === f.location} key={l} onSelect={() => move(these(f.id), l)} value={l}>
                  {l}
                </MenuItem>
              ))}
            </MenuSubContent>
          </MenuSub>
          <MenuItem value="download">
            <MenuItemIcon>
              <DownloadIcon />
            </MenuItemIcon>
            Download
          </MenuItem>
          <MenuSeparator />
          <MenuItem destructive onSelect={() => trash(these(f.id))} value="trash">
            <MenuItemIcon>
              <Trash2Icon />
            </MenuItemIcon>
            Move to Trash
          </MenuItem>
        </>
      )}
    </MenuContent>
  );

  return (
    <FileTrigger multiple onSelect={add}>
      {({ open }) => (
        <FileDropZone
          className={cn("relative grid h-[38rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[13rem_minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)_16rem]", className)}
          onDraggingChange={setDropping}
        >
          <nav aria-label="Folders" className="flex min-h-0 flex-col gap-3 border-r bg-sunken p-2 max-md:hidden">
            <Button className="justify-start" onClick={open} size="sm">
              <CloudUploadIcon /> Upload
            </Button>
            {[
              { items: ["all", "recent", "starred"] as Place[], name: "" },
              { items: locations, name: "Locations" },
              { items: ["trash"] as Place[], name: "" },
            ].map((group, gi) => (
              // oxlint-disable-next-line react/no-array-index-key -- three fixed groups
              <div className="flex flex-col gap-0.5" key={gi}>
                {group.name && <p className="px-2 pb-1 text-muted-foreground text-xs">{group.name}</p>}
                {group.items.map((p) => {
                  const count = items.filter((f) => (p === "trash" ? f.trashed : !f.trashed && (p === "all" || (p === "recent" && f.age <= 7) || (p === "starred" && f.starred) || f.location === p))).length;
                  const target = locations.includes(p);
                  const Icon = p === "recent" ? ClockIcon : p === "starred" ? StarIcon : p === "trash" ? Trash2Icon : FolderIcon;
                  return (
                    <button
                      aria-current={place === p ? "page" : undefined}
                      className={cn(
                        "focus-ring flex h-7 items-center gap-2 rounded-md px-2 text-left text-sm transition-colors",
                        place === p ? "bg-background font-medium text-foreground shadow-xs" : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                        dragOver === p && "bg-primary/10 text-primary ring-1 ring-primary/40",
                      )}
                      key={p}
                      onClick={() => {
                        setPlace(p);
                        setPicked([]);
                      }}
                      onDragLeave={() => setDragOver(null)}
                      onDragOver={(event) => {
                        if (!target || !event.dataTransfer.types.includes("text/x-media")) return;
                        event.preventDefault();
                        setDragOver(p);
                      }}
                      onDrop={(event) => {
                        const ids = event.dataTransfer.getData("text/x-media");
                        if (!target || !ids) return;
                        event.preventDefault();
                        event.stopPropagation();
                        setDragOver(null);
                        move(ids.split(","), p);
                      }}
                      type="button"
                    >
                      <Icon className="size-3.5 shrink-0" />
                      <span className="truncate">{placeName(p)}</span>
                      <span className="ml-auto font-mono text-2xs tabular-nums">{count}</span>
                    </button>
                  );
                })}
              </div>
            ))}
            <p className="mt-auto px-2 text-2xs text-muted-foreground">
              {kb(items.filter((f) => !f.trashed).reduce((n, f) => n + f.size, 0))} of 50 GB
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.max(2, (items.reduce((n, f) => n + f.size, 0) / (50 * 1024 * 1024)) * 100)}%` }} />
              </span>
            </p>
          </nav>

          <div className="flex min-h-0 flex-col">
            <header className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5">
              <h1 className="font-semibold text-base">{placeName(place)}</h1>
              <span className="font-mono text-muted-foreground text-xs tabular-nums">{shown.length}</span>
              <label className="ml-auto flex h-7 w-44 items-center gap-2 rounded-md border bg-sunken px-2.5 text-sm transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
                <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
                <input aria-label="Search files" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" onChange={(event) => setQuery(event.target.value)} placeholder="Search" value={query} />
                {query && (
                  <button aria-label="Clear search" className="text-muted-foreground hover:text-foreground" onClick={() => setQuery("")} type="button">
                    <XIcon className="size-3.5" variant="stroke" />
                  </button>
                )}
              </label>
              <Menu>
                <MenuTrigger render={<Button size="sm" variant="outline" />}>
                  {sort === "newest" ? "Newest" : sort === "name" ? "Name" : "Largest"}
                  <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
                </MenuTrigger>
                <MenuContent align="end" className="w-40">
                  <MenuGroup>
                    <MenuGroupLabel>Sort by</MenuGroupLabel>
                    <MenuRadioGroup onValueChange={(v) => setSort(v as Sort)} value={sort}>
                      <MenuRadioItem value="newest">Newest</MenuRadioItem>
                      <MenuRadioItem value="name">Name</MenuRadioItem>
                      <MenuRadioItem value="size">Largest</MenuRadioItem>
                    </MenuRadioGroup>
                  </MenuGroup>
                </MenuContent>
              </Menu>
              <SegmentedControl aria-label="View" onValueChange={(v) => v && setView(v as "grid" | "list")} value={view}>
                <SegmentedControlItem aria-label="Grid" size="sm" value="grid">
                  <LayoutGridIcon className="size-3.5" />
                </SegmentedControlItem>
                <SegmentedControlItem aria-label="List" size="sm" value="list">
                  <ListIcon className="size-3.5" />
                </SegmentedControlItem>
              </SegmentedControl>
            </header>
            <div className="flex items-center gap-3 border-b px-4 py-1.5">
              <FilterChips
                all="All types"
                aria-label="Type"
                className="min-w-0 flex-nowrap scrollbar-none overflow-x-auto overflow-y-hidden"
                onValueChange={setKind}
                options={KINDS.map((k) => ({ count: inPlace.filter((f) => f.kind === k.id).length, label: k.name, value: k.id }))}
                value={kind}
              />
              {view === "grid" && (
                <Field className="ml-auto w-24 shrink-0 max-sm:hidden">
                  <FieldLabel className="sr-only">Thumbnail size</FieldLabel>
                  <Slider max={6} min={2} onValueChange={(v) => setCols(8 - (Array.isArray(v) ? (v[0] ?? 4) : v))} step={1} value={8 - cols} />
                </Field>
              )}
            </div>

            {/* oxlint-disable-next-line jsx-a11y/interactive-supports-focus -- focus lives on the files, which use a roving tabindex */}
            <div aria-label="Files" aria-multiselectable className="relative min-h-0 flex-1 overflow-y-auto" onKeyDown={onKey} ref={grid} role="listbox">
              <ContentSwap id={`${place}-${view}`}>
              {view === "grid" ? (
                <div className="grid content-start gap-3 p-4 pb-20" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
                  {shown.map((f) => (
                    <Menu key={f.id}>
                      <MenuContextTrigger
                        render={
                          <div
                            aria-selected={picked.includes(f.id)}
                            className="group flex cursor-default flex-col gap-1.5 rounded-xl outline-none"
                            data-id={f.id}
                            draggable={!f.trashed && (f.progress ?? 1) >= 1}
                            onClick={(event) => select(f.id, event)}
                            onDoubleClick={() => openFile(f)}
                            onDragStart={(event) => {
                              const ids = picked.includes(f.id) ? picked : [f.id];
                              event.dataTransfer.setData("text/x-media", ids.join(","));
                              event.dataTransfer.effectAllowed = "move";
                            }}
                            onFocus={() => setFocus(f.id)}
                            onKeyDown={(event) => event.key === "Enter" && openFile(f)}
                            role="option"
                            tabIndex={f.id === (focus ?? shown[0]?.id) ? 0 : -1}
                          />
                        }
                      >
                        <span
                          className={cn(
                            "relative block aspect-[4/3] overflow-hidden rounded-xl border transition-[box-shadow,transform] duration-150 ease-out group-active:scale-[0.98] group-focus-visible:ring-2 group-focus-visible:ring-ring",
                            picked.includes(f.id) && "ring-2 ring-primary",
                            f.trashed && "opacity-60 grayscale",
                          )}
                        >
                          <Thumb file={f} />
                          {picked.includes(f.id) && <span className="absolute top-1.5 left-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] text-primary-foreground">✓</span>}
                          {f.starred && <StarIcon className="absolute top-1.5 right-1.5 size-3.5 text-status-amber drop-shadow" variant="fill" />}
                          {f.progress !== undefined && f.progress < 1 && (
                            <span className="absolute inset-x-2 bottom-2 h-1 overflow-hidden rounded-full bg-background/70">
                              <span className="block h-full rounded-full bg-primary transition-transform duration-150 ease-linear motion-reduce:transition-none" style={{ transform: `translateX(${(Math.min(1, Math.max(0, f.progress)) - 1) * 100}%)` }} />
                            </span>
                          )}
                        </span>
                        {cols <= 5 &&
                          (renaming === f.id ? (
                            <Rename file={f} onDone={(name) => (setRenaming(null), name && name !== f.name && change([f.id], { name }, `Renamed to ${name}`))} />
                          ) : (
                            <span className="truncate px-0.5 text-xs" title={f.name}>
                              {f.name}
                            </span>
                          ))}
                      </MenuContextTrigger>
                      {fileMenu(f)}
                    </Menu>
                  ))}
                </div>
              ) : (
                <div className="pb-20">
                  <div className="sticky top-0 z-10 grid grid-cols-[minmax(0,1fr)_6rem_7rem_5rem] gap-3 border-b bg-background/95 px-4 py-1.5 text-muted-foreground text-xs backdrop-blur-sm max-sm:grid-cols-[minmax(0,1fr)_5rem]">
                    {(["name", "size"] as const).map((k) => (
                      <button className={cn("text-left hover:text-foreground", k === "size" && "order-2 text-right", sort === k && "text-foreground")} key={k} onClick={() => setSort(k)} type="button">
                        {k === "name" ? "Name" : "Size"}
                      </button>
                    ))}
                    <span className="order-3 max-sm:hidden">Location</span>
                    <button className={cn("order-4 text-right hover:text-foreground max-sm:hidden", sort === "newest" && "text-foreground")} onClick={() => setSort("newest")} type="button">
                      Added
                    </button>
                  </div>
                  {shown.map((f) => (
                    <Menu key={f.id}>
                      <MenuContextTrigger
                        render={
                          <div
                            aria-selected={picked.includes(f.id)}
                            className={cn(
                              "grid h-11 cursor-default grid-cols-[minmax(0,1fr)_6rem_7rem_5rem] items-center gap-3 border-b px-4 text-sm outline-none transition-colors duration-75 max-sm:grid-cols-[minmax(0,1fr)_5rem]",
                              picked.includes(f.id) ? "bg-selected/50" : focus === f.id ? "bg-accent/50" : "hover:bg-accent/30",
                              f.trashed && "text-muted-foreground",
                            )}
                            data-id={f.id}
                            draggable={!f.trashed && (f.progress ?? 1) >= 1}
                            onClick={(event) => select(f.id, event)}
                            onDoubleClick={() => openFile(f)}
                            onDragStart={(event) => event.dataTransfer.setData("text/x-media", (picked.includes(f.id) ? picked : [f.id]).join(","))}
                            onFocus={() => setFocus(f.id)}
                            onKeyDown={(event) => event.key === "Enter" && openFile(f)}
                            role="option"
                            tabIndex={f.id === (focus ?? shown[0]?.id) ? 0 : -1}
                          />
                        }
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="block h-7 w-9 shrink-0 overflow-hidden rounded-md border">
                            <Thumb file={f} />
                          </span>
                          {renaming === f.id ? (
                            <Rename file={f} onDone={(name) => (setRenaming(null), name && name !== f.name && change([f.id], { name }, `Renamed to ${name}`))} />
                          ) : (
                            <span className="truncate" title={f.name}>
                              {f.name}
                            </span>
                          )}
                          {f.starred && <StarIcon className="size-3 shrink-0 text-status-amber" variant="fill" />}
                        </span>
                        <span className="text-right font-mono text-muted-foreground text-xs tabular-nums">{f.progress !== undefined && f.progress < 1 ? `${Math.round(f.progress * 100)}%` : kb(f.size)}</span>
                        <span className="truncate text-muted-foreground text-xs max-sm:hidden">{f.location}</span>
                        <span className="text-right text-muted-foreground text-xs max-sm:hidden">{f.added}</span>
                      </MenuContextTrigger>
                      {fileMenu(f)}
                    </Menu>
                  ))}
                </div>
              )}
              {shown.length === 0 && (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                  {place === "trash" ? (
                    <p className="text-muted-foreground text-sm">Trash is empty</p>
                  ) : q || kind ? (
                    <>
                      <p className="text-muted-foreground text-sm">No files match</p>
                      <Button
                        onClick={() => {
                          setQuery("");
                          setKind(null);
                        }}
                        size="sm"
                        variant="outline"
                      >
                        Clear filters
                      </Button>
                    </>
                  ) : (
                    <>
                      <CloudUploadIcon className="size-6 text-muted-foreground" />
                      <p className="text-muted-foreground text-sm">Drop files here, or</p>
                      <Button onClick={open} size="sm" variant="outline">
                        Choose files
                      </Button>
                    </>
                  )}
                </div>
              )}
              </ContentSwap>
            </div>
          </div>

          <aside aria-label="Details" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-l bg-sunken p-4 max-lg:hidden">
            {detail ? (
              <>
                <button aria-label={`Preview ${detail.name}`} className="block aspect-[4/3] overflow-hidden rounded-xl border transition-transform duration-150 ease-out active:scale-[0.98]" onClick={() => setPreview(detail.id)} type="button">
                  <Thumb file={detail} />
                </button>
                <div className="flex items-center gap-2">
                  <FileIcon className="shrink-0" name={detail.name} />
                  <p className="min-w-0 truncate font-medium text-sm" title={detail.name}>
                    {detail.name}
                  </p>
                </div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-xs">
                  {[
                    ["Size", kb(detail.size)],
                    ["Location", detail.location],
                    ["Added", detail.added],
                    ["By", detail.by],
                  ].map(([k, v]) => (
                    <React.Fragment key={k}>
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="truncate text-right">{v}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                <Tags onChange={(tags) => change([detail.id], { tags }, `Tagged ${detail.name}`)} tags={detail.tags ?? []} />
                <div className="mt-auto flex gap-2">
                  {detail.trashed ? (
                    <Button className="flex-1" onClick={() => restore([detail.id])} size="sm" variant="outline">
                      <RotateCcwIcon /> Restore
                    </Button>
                  ) : (
                    <>
                      <Button className="flex-1" size="sm" variant="outline">
                        <DownloadIcon /> Download
                      </Button>
                      <Button aria-label={detail.starred ? "Unstar" : "Star"} aria-pressed={detail.starred} onClick={() => star([detail.id])} size="icon" variant="outline">
                        <StarIcon className={cn(detail.starred && "text-status-amber")} variant={detail.starred ? "fill" : "duotone"} />
                      </Button>
                    </>
                  )}
                </div>
              </>
            ) : chosen.length > 1 ? (
              <>
                <div className="relative mx-auto mt-4 h-28 w-36">
                  {chosen.slice(0, 3).map((f, i) => (
                    <span className="absolute inset-0 overflow-hidden rounded-xl border shadow-sm" key={f.id} style={{ transform: `translateX(${(i - 1) * 10}px) rotate(${(i - 1) * 6}deg)` }}>
                      <Thumb file={f} />
                    </span>
                  ))}
                </div>
                <p className="text-center font-medium text-sm">
                  {chosen.length} files · {kb(chosen.reduce((n, f) => n + f.size, 0))}
                </p>
              </>
            ) : (
              <p className="m-auto text-muted-foreground text-sm">Nothing selected</p>
            )}
          </aside>

          <div className="pointer-events-none absolute inset-x-3 bottom-3 z-30 flex flex-col gap-2 md:left-[calc(13rem+0.75rem)] lg:right-[calc(16rem+0.75rem)]">
            <AnimatePresence>
              {notice && picked.length < 2 && (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="pointer-events-auto flex items-center gap-3 self-start rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg"
                  exit={{ opacity: 0, y: 6 }}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  key={notice.id}
                  role="status"
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  <span className="max-w-72 truncate">{notice.text}</span>
                  {notice.undo && (
                    <button
                      className="font-medium text-primary hover:underline"
                      onClick={() => {
                        notice.undo?.();
                        setNotice(null);
                      }}
                      type="button"
                    >
                      Undo
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
            <div className="pointer-events-auto">
              <SelectionBar className="static" count={picked.length > 1 ? picked.length : 0} noun="file" onClear={() => setPicked([])} summary={kb(chosen.reduce((n, f) => n + f.size, 0))}>
                {place === "trash" ? (
                  <Button onClick={() => restore(picked)} size="sm" variant="outline">
                    Restore
                  </Button>
                ) : (
                  <>
                    <Menu>
                      <MenuTrigger render={<Button size="sm" variant="outline" />}>Move to</MenuTrigger>
                      <MenuContent className="w-44">
                        {locations.map((l) => (
                          <MenuItem key={l} onSelect={() => move(picked, l)} value={l}>
                            {l}
                          </MenuItem>
                        ))}
                      </MenuContent>
                    </Menu>
                    <Button aria-label="Move picked files to Trash" onClick={() => trash(picked)} size="icon" variant="ghost">
                      <Trash2Icon />
                    </Button>
                  </>
                )}
              </SelectionBar>
            </div>
          </div>

          <AnimatePresence>
            {dropping && (
              <motion.div
                animate={{ opacity: 1 }}
                className="pointer-events-none absolute inset-2 z-40 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-primary/50 border-dashed bg-primary/5 backdrop-blur-[1px]"
                exit={{ opacity: 0 }}
                initial={reduce ? false : { opacity: 0 }}
                transition={{ duration: duration.fast }}
              >
                <CloudUploadIcon className="size-7 text-primary" />
                <p className="font-medium text-sm">Drop to upload to {locations.includes(place) ? place : (locations[0] ?? "")}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {previewed && (
              <motion.div
                animate={{ opacity: 1 }}
                aria-label={previewed.name}
                aria-modal
                className="absolute inset-0 z-50 flex flex-col bg-background/90 backdrop-blur-sm"
                exit={{ opacity: 0 }}
                initial={reduce ? false : { opacity: 0 }}
                onKeyDown={onKey}
                role="dialog"
                transition={{ duration: duration.fast }}
              >
                <header className="flex items-center gap-2 px-4 py-3">
                  <FileIcon name={previewed.name} />
                  <p className="min-w-0 truncate font-medium text-sm">{previewed.name}</p>
                  <span className="text-muted-foreground text-xs">{kb(previewed.size)}</span>
                  <span className="ml-auto font-mono text-muted-foreground text-xs tabular-nums">
                    {shown.indexOf(previewed) + 1} / {shown.length}
                  </span>
                  <Button aria-label="Close preview" onClick={() => setPreview(null)} ref={(el) => el?.focus()} size="icon-sm" variant="ghost">
                    <XIcon variant="stroke" />
                  </Button>
                </header>
                <div className="relative flex min-h-0 flex-1 items-center justify-center px-14 pb-8">
                  <motion.div animate={{ opacity: 1, scale: 1 }} className="aspect-[4/3] max-h-full w-full max-w-2xl overflow-hidden rounded-xl border shadow-xl" initial={reduce ? false : { opacity: 0, scale: 0.97 }} key={previewed.id} transition={{ duration: duration.base, ease: ease.out }}>
                    <Thumb file={previewed} />
                  </motion.div>
                  <Button aria-label="Previous file" className="absolute left-3" onClick={() => setPreview(shown[Math.max(0, shown.indexOf(previewed) - 1)]?.id ?? null)} size="icon" variant="outline">
                    <ChevronLeftIcon variant="stroke" />
                  </Button>
                  <Button aria-label="Next file" className="absolute right-3" onClick={() => setPreview(shown[Math.min(shown.length - 1, shown.indexOf(previewed) + 1)]?.id ?? null)} size="icon" variant="outline">
                    <ChevronRightIcon variant="stroke" />
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </FileDropZone>
      )}
    </FileTrigger>
  );
}

function Rename({ file, onDone }: { file: MediaFile; onDone: (name: string | null) => void }) {
  const [name, setName] = React.useState(file.name);
  const dot = file.name.lastIndexOf(".");
  return (
    <input
      aria-label="New name"
      className="h-6 w-full min-w-0 rounded border border-ring bg-background px-1 text-xs outline-none ring-3 ring-ring/20"
      onBlur={() => onDone(name.trim() || null)}
      onChange={(event) => setName(event.target.value)}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === "Enter") onDone(name.trim() || null);
        else if (event.key === "Escape") onDone(null);
      }}
      // Select the name without its extension, as file managers do.
      ref={(el) => {
        if (el && document.activeElement !== el) {
          el.focus();
          el.setSelectionRange(0, dot > 0 ? dot : el.value.length);
        }
      }}
      value={name}
    />
  );
}

function Tags({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = React.useState("");
  return (
    <div className="flex flex-col gap-1.5">
      <p className="font-medium text-xs">Tags</p>
      <div className="flex flex-wrap gap-1">
        {tags.map((t) => (
          <span className="flex items-center gap-1 rounded-full border bg-background py-0.5 pr-1 pl-2 text-xs" key={t}>
            {t}
            <button aria-label={`Remove ${t}`} className="rounded-full p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => onChange(tags.filter((x) => x !== t))} type="button">
              <XIcon className="size-2.5" variant="stroke" />
            </button>
          </span>
        ))}
        <input
          aria-label="Add a tag"
          className="h-6 min-w-16 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Enter" && draft.trim()) {
              if (!tags.includes(draft.trim())) onChange([...tags, draft.trim()]);
              setDraft("");
            }
          }}
          placeholder="Add a tag"
          value={draft}
        />
      </div>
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
      <svg aria-hidden className="size-full bg-card text-muted-foreground" preserveAspectRatio="xMidYMid slice" viewBox="0 0 40 30">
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
      {file.kind === "video" && <span className="absolute inset-0 m-auto flex size-7 items-center justify-center rounded-full bg-background/80 text-[10px] text-foreground">▶</span>}
    </span>
  );
}
