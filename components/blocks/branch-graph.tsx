"use client";

import * as React from "react";
import { Avatar, AvatarFallback } from "@/components/base/avatar";
import { GitBranchIcon, GitMergeIcon } from "@/components/base/icons";
import type { Commit } from "@/demo/developer";
import { initials } from "@/lib/names";
import { cn } from "@/lib/utils";

export interface BranchGraphProps {
  commits: Commit[];
  /** The long-lived branch, drawn in lane 0. */
  trunk?: string;
  className?: string;
}

const ROW = 40;
const LANE = 16;

/**
 * A repository's recent history as lanes. Point at, or arrow to, any
 * commit and the graph lights the road from it to the trunk: back to
 * where its branch started and forward to the merge that brought it in,
 * or says how far ahead it still is if it hasn't landed.
 */
export function BranchGraph({ commits, trunk = "main", className }: BranchGraphProps) {
  const [active, setActive] = React.useState<string | null>(null);
  const rowsRef = React.useRef<HTMLOListElement>(null);
  const index = React.useMemo(() => new Map(commits.map((c, i) => [c.sha, i])), [commits]);
  const lanes = Math.max(...commits.map((c) => c.lane)) + 1;

  /** Everything between a commit and the trunk, both ways. */
  const road = React.useMemo(() => {
    if (!active) return null;
    const at = commits[index.get(active) ?? 0];
    if (at.lane === 0) return { fork: null, ids: new Set([at.sha]), merge: null, own: [at] };
    // Back along first parents to the trunk.
    const own: Commit[] = [];
    let walk: Commit | undefined = at;
    while (walk && walk.lane !== 0) {
      own.push(walk);
      walk = commits[index.get(walk.parents[0]) ?? -1];
    }
    const fork = walk ?? null;
    // Forward: younger commits in the same lane whose first-parent chain reaches this one.
    const reaches = (from: Commit) => {
      let step: Commit | undefined = from;
      while (step && step.lane === at.lane) {
        if (step.sha === at.sha) return true;
        step = commits[index.get(step.parents[0]) ?? -1];
      }
      return false;
    };
    const younger = commits.slice(0, index.get(at.sha)).filter((c) => c.lane === at.lane && reaches(c));
    const tip = younger[0] ?? at;
    const merge = commits.find((c) => c.lane === 0 && c.parents[1] === tip.sha) ?? null;
    const all = [...younger, ...own];
    return { fork, ids: new Set([...all.map((c) => c.sha), ...(fork ? [fork.sha] : []), ...(merge ? [merge.sha] : [])]), merge, own: all };
  }, [active, commits, index]);

  const cx = (lane: number) => 10 + lane * LANE;
  const cy = (row: number) => row * ROW + ROW / 2;
  const edges = commits.flatMap((c, row) =>
    c.parents.flatMap((p) => {
      const prow = index.get(p);
      if (prow === undefined) return [];
      const parent = commits[prow];
      const [x1, y1, x2, y2] = [cx(c.lane), cy(row), cx(parent.lane), cy(prow)];
      const d =
        c.lane === parent.lane ? `M${x1} ${y1}V${y2}`
        : c.lane > parent.lane ? `M${x1} ${y1}V${y2 - ROW * 0.6}C${x1} ${y2 - ROW * 0.2} ${x2} ${y2 - ROW * 0.3} ${x2} ${y2}`
        : `M${x1} ${y1}C${x1} ${y1 + ROW * 0.3} ${x2} ${y1 + ROW * 0.2} ${x2} ${y1 + ROW * 0.6}V${y2}`;
      return [{ d, key: `${c.sha}-${p}`, lane: Math.max(c.lane, parent.lane), lit: !!road && road.ids.has(c.sha) && road.ids.has(p) }];
    }),
  );

  const say = () => {
    if (!road || !active) return <span className="text-muted-foreground">Point at a commit to trace it back to {trunk}</span>;
    const at = commits[index.get(active) ?? 0];
    if (at.lane === 0) return <span className="text-muted-foreground">On {trunk} since {at.when.toLowerCase()}</span>;
    const name = road.own.find((c) => c.branch)?.branch ?? "this branch";
    return (
      <span className="flex min-w-0 items-center gap-1.5">
        {road.merge ? <GitMergeIcon className="size-3.5 shrink-0 text-chart-1" /> : <GitBranchIcon className="size-3.5 shrink-0 text-warning" />}
        <span className="truncate">
          <span className="font-medium">{road.own.length} {road.own.length === 1 ? "commit" : "commits"}</span>{" "}
          <span className="text-muted-foreground">
            on <span className="font-mono text-foreground">{name}</span>
            {road.fork && <> from <span className="font-mono">{road.fork.sha}</span></>}
            {road.merge ? `, merged in #${road.merge.pr}` : `, not in ${trunk} yet`}
          </span>
        </span>
      </span>
    );
  };

  return (
    <div className={cn("flex flex-col gap-2 rounded-xl border bg-card p-3", className)}>
      <div aria-live="polite" className="flex min-h-6 items-center px-1 text-sm">
        {say()}
      </div>
      <div className="relative" onPointerLeave={() => setActive(null)}>
        <svg aria-hidden className="pointer-events-none absolute top-0 left-0" height={commits.length * ROW} width={lanes * LANE + 8}>
          {edges.map((e) => (
            <path
              className={cn(
                "fill-none transition-[stroke,opacity] duration-(--duration-base)",
                e.lane === 0 ? "stroke-muted-foreground/50" : e.lane === 1 ? "stroke-chart-1/60" : "stroke-chart-2/60",
                e.lit && "stroke-chart-1",
                road && !e.lit && "opacity-25",
              )}
              d={e.d}
              key={e.key}
              strokeWidth={e.lit ? 2.25 : 1.5}
            />
          ))}
          {commits.map((c, row) => {
            const lit = road?.ids.has(c.sha);
            return (
              <circle
                className={cn(
                  "stroke-card transition-[fill,opacity] duration-(--duration-base)",
                  lit ? "fill-chart-1" : c.lane === 0 ? "fill-muted-foreground" : c.lane === 1 ? "fill-chart-1/70" : "fill-chart-2",
                  road && !lit && "opacity-30",
                )}
                cx={cx(c.lane)}
                cy={cy(row)}
                key={c.sha}
                r={c.parents.length > 1 ? 5 : 4}
                strokeWidth={2}
              />
            );
          })}
        </svg>
        <ol className="flex flex-col" ref={rowsRef} style={{ paddingLeft: lanes * LANE + 12 }}>
          {commits.map((c, row) => (
            <li key={c.sha}>
              <button
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-2 text-left text-sm outline-none transition-[background-color,opacity] duration-(--duration-fast) focus-visible:ring-2 focus-visible:ring-ring",
                  active === c.sha && "bg-muted",
                  road && !road.ids.has(c.sha) && "opacity-45",
                )}
                onFocus={() => setActive(c.sha)}
                onKeyDown={(event) => {
                  const to = event.key === "ArrowDown" ? row + 1 : event.key === "ArrowUp" ? row - 1 : null;
                  if (to === null || to < 0 || to >= commits.length) return;
                  event.preventDefault();
                  (rowsRef.current?.children[to]?.firstElementChild as HTMLElement | null)?.focus();
                }}
                onPointerEnter={() => setActive(c.sha)}
                style={{ height: ROW }}
                tabIndex={row === 0 ? 0 : -1}
                type="button"
              >
                <span className="min-w-0 flex-1 truncate" title={c.message}>
                  {c.message}
                  {c.branch && (
                    <span className="ml-2 rounded-full border px-1.5 py-px font-mono text-2xs text-muted-foreground">{c.branch}</span>
                  )}
                </span>
                <Avatar className="size-5 shrink-0">
                  <AvatarFallback className="text-[9px]">{initials(c.author)}</AvatarFallback>
                </Avatar>
                <span className="hidden w-16 shrink-0 font-mono text-2xs text-muted-foreground sm:inline">{c.sha}</span>
                <span className="w-20 text-right text-muted-foreground text-xs">{c.when}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
