"use client";

import * as React from "react";
import { Switch } from "@/components/base/switch";
import { ChevronRightIcon, FileIcon, FolderIcon, FolderOpenIcon, SearchIcon } from "@/components/base/icons";
import type { TreeNode } from "@/demo/developer";
import { cn } from "@/lib/utils";

export interface FileTreeProps {
  nodes: TreeNode[];
  /** Paths open at first, like "app/book". */
  defaultOpen?: string[];
  onSelect?: (path: string) => void;
  className?: string;
}

type Row = { node: TreeNode; path: string; depth: number; changed: number };

const NONE: string[] = [];
const mark = { added: ["A", "text-success"], deleted: ["D", "text-destructive"], modified: ["M", "text-warning"] } as const;

/** Does a file match, or a folder hold one that does? */
const matches = (node: TreeNode, q: string, changedOnly: boolean): boolean =>
  node.children
    ? node.children.some((c) => matches(c, q, changedOnly))
    : (!q || node.name.toLowerCase().includes(q)) && (!changedOnly || !!node.change);

const changesIn = (node: TreeNode): number => (node.children ? node.children.reduce((n, c) => n + changesIn(c), 0) : node.change ? 1 : 0);

/**
 * A project's files with the branch's changes rolled up. A closed folder
 * still says how many changed files it holds, so nothing hides. Type to
 * filter: folders on the way to a match open themselves and the match is
 * marked. "Changed only" trims the tree to what the branch touched.
 */
export function FileTree({ nodes, defaultOpen = NONE, onSelect, className }: FileTreeProps) {
  const [open, setOpen] = React.useState(() => new Set(defaultOpen));
  const [query, setQuery] = React.useState("");
  const [changedOnly, setChangedOnly] = React.useState(false);
  const [selected, setSelected] = React.useState<string | null>(null);
  const [focus, setFocus] = React.useState(0);
  const treeRef = React.useRef<HTMLUListElement>(null);
  const q = query.trim().toLowerCase();


  const rows = React.useMemo(() => {
    const out: Row[] = [];
    const walk = (list: TreeNode[], parent: string, depth: number) => {
      for (const node of list) {
        if (!matches(node, q, changedOnly)) continue;
        const path = parent ? `${parent}/${node.name}` : node.name;
        out.push({ changed: changesIn(node), depth, node, path });
        // Filtering opens every folder on the way to a match.
        if (node.children && (open.has(path) || q || changedOnly)) walk(node.children, path, depth + 1);
      }
    };
    walk(nodes, "", 0);
    return out;
  }, [nodes, open, q, changedOnly]);

  const isOpen = (row: Row) => !!row.node.children && (open.has(row.path) || !!q || changedOnly);
  const toggle = (path: string, to?: boolean) =>
    setOpen((now) => {
      const next = new Set(now);
      if (to ?? !next.has(path)) next.add(path);
      else next.delete(path);
      return next;
    });
  const choose = (row: Row) => {
    if (row.node.children) return toggle(row.path);
    setSelected(row.path);
    onSelect?.(row.path);
  };
  const moveTo = (i: number) => {
    const next = Math.max(0, Math.min(rows.length - 1, i));
    setFocus(next);
    (treeRef.current?.children[next] as HTMLElement | undefined)?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, i: number, row: Row) => {
    const keys: Record<string, () => void> = {
      ArrowDown: () => moveTo(i + 1),
      ArrowLeft: () => {
        if (isOpen(row) && !q && !changedOnly) toggle(row.path, false);
        else {
          const parent = row.path.split("/").slice(0, -1).join("/");
          const at = rows.findIndex((r) => r.path === parent);
          if (at >= 0) moveTo(at);
        }
      },
      ArrowRight: () => (row.node.children && !isOpen(row) ? toggle(row.path, true) : moveTo(i + 1)),
      ArrowUp: () => moveTo(i - 1),
      End: () => moveTo(rows.length - 1),
      Enter: () => choose(row),
      Home: () => moveTo(0),
      " ": () => choose(row),
    };
    const run = keys[event.key];
    if (!run) return;
    event.preventDefault();
    run();
  };

  const highlight = (name: string) => {
    const at = q ? name.toLowerCase().indexOf(q) : -1;
    if (at < 0) return name;
    return (
      <>
        {name.slice(0, at)}
        <mark className="rounded-sm bg-chart-1/20 text-foreground">{name.slice(at, at + q.length)}</mark>
        {name.slice(at + q.length)}
      </>
    );
  };

  const total = nodes.reduce((n, node) => n + changesIn(node), 0);

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" variant="stroke" />
        <input
          aria-label="Filter files"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          onChange={(event) => {
            setQuery(event.target.value);
            setFocus(0);
          }}
          placeholder="Filter files"
          value={query}
        />
        <span className="flex shrink-0 items-center gap-1.5 text-muted-foreground text-xs">
          <span aria-hidden>Changed only</span>
          <Switch aria-label="Changed files only" checked={changedOnly} onCheckedChange={setChangedOnly} />
        </span>
      </div>
      <ul aria-label="Files" className="flex max-h-80 flex-col overflow-y-auto p-1.5" ref={treeRef} role="tree">
        {rows.length === 0 && <li className="px-2 py-6 text-center text-muted-foreground text-sm [overflow-wrap:anywhere]">No files match “{query.trim()}”</li>}
        {rows.map((row, i) => {
          const folder = !!row.node.children;
          const opened = isOpen(row);
          const Icon = folder ? (opened ? FolderOpenIcon : FolderIcon) : FileIcon;
          return (
            // Each row is a treeitem; the tree handles its keys.
            // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
            <li
              aria-expanded={folder ? opened : undefined}
              aria-level={row.depth + 1}
              aria-selected={selected === row.path}
              className={cn(
                "flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-md pr-2 text-sm outline-none transition-colors duration-(--duration-fast) hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                selected === row.path && "bg-chart-1/10 text-foreground hover:bg-chart-1/15",
                row.node.change === "deleted" && "text-muted-foreground line-through decoration-muted-foreground/60",
              )}
              key={row.path}
              onClick={() => {
                setFocus(i);
                choose(row);
              }}
              onKeyDown={(event) => onKeyDown(event, i, row)}
              role="treeitem"
              style={{ paddingLeft: 6 + row.depth * 14 }}
              tabIndex={i === Math.min(focus, rows.length - 1) ? 0 : -1}
            >
              <ChevronRightIcon
                className={cn(
                  "size-3 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast)",
                  !folder && "invisible",
                  opened && "rotate-90",
                )}
                variant="stroke"
              />
              <Icon className={cn("size-4 shrink-0", folder ? "text-chart-1/80" : "text-muted-foreground")} />
              <span className="min-w-0 flex-1 truncate">{highlight(row.node.name)}</span>
              {folder && !opened && row.changed > 0 && (
                <span className="rounded-full bg-warning/15 px-1.5 text-2xs text-warning tabular-nums">{row.changed}</span>
              )}
              {row.node.change && <span className={cn("font-mono text-2xs", mark[row.node.change][1])}>{mark[row.node.change][0]}</span>}
            </li>
          );
        })}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t px-3 py-1.5 font-mono text-2xs text-muted-foreground">
        <span className="min-w-0 truncate" title={selected ?? undefined}>
          {selected ?? "No file open"}
        </span>
        <span className="shrink-0 tabular-nums">{total} changed</span>
      </div>
    </div>
  );
}
