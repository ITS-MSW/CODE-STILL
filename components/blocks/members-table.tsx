"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { DownloadIcon, KanbanIcon, LayoutGridIcon, ListIcon, PlusIcon, SearchIcon } from "@/components/base/icons";
import { Input, InputGroup } from "@/components/base/input";
import { Pagination } from "@/components/base/pagination";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { SignalBars } from "@/components/base/signal-bars";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/base/table";

export interface MemberRow {
  id: string;
  name: string;
  plan: string;
  location: string;
  seats: number;
  mrr: number;
  status: { label: string; tone: StatusTone };
  /** Account health from 0 (churning) to 4 (excellent). */
  health: { level: number; label: string };
}

const usd = new Intl.NumberFormat("en-US", { currency: "USD", maximumFractionDigits: 0, style: "currency" });

/**
 * A list page's core: search, view switch and actions above a selectable
 * table, with paging below. Selecting rows swaps the toolbar for bulk actions.
 */
export function MembersTable({ rows, pageSize = 8 }: { rows: MemberRow[]; /** Rows per page; the pager shows only when there's more than one. */ pageSize?: number }) {
  const [query, setQuery] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const matches = rows.filter((row) => row.name.toLowerCase().includes(query.trim().toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(matches.length / pageSize));
  // A search that leaves fewer pages lands on the last one there is.
  const current = Math.min(page, pageCount);
  const visible = matches.slice((current - 1) * pageSize, current * pageSize);
  const allChecked = visible.length > 0 && visible.every((row) => selected.has(row.id));
  const someChecked = !allChecked && visible.some((row) => selected.has(row.id));

  const toggle = (id: string, on: boolean) =>
    setSelected((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <div className="w-full overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b p-3">
        {selected.size > 0 ? (
          <>
            <span className="px-1 font-medium text-sm tabular-nums">{selected.size} selected</span>
            <Button onClick={() => setSelected(new Set())} size="sm" variant="ghost">
              Clear
            </Button>
            <div className="ms-auto flex items-center gap-1.5">
              <Button size="sm" variant="outline">
                <DownloadIcon />
                Export
              </Button>
              <Button size="sm" variant="destructive-outline">
                End membership
              </Button>
            </div>
          </>
        ) : (
          <>
            <InputGroup className="w-full max-w-60">
              <SearchIcon />
              <Input aria-label="Search members" onChange={(event) => setQuery(event.target.value)} placeholder="Search members…" value={query} />
            </InputGroup>
            <SegmentedControl aria-label="View" defaultValue="table">
              <SegmentedControlItem aria-label="Table" value="table">
                <ListIcon />
              </SegmentedControlItem>
              <SegmentedControlItem aria-label="Board" value="board">
                <KanbanIcon />
              </SegmentedControlItem>
              <SegmentedControlItem aria-label="Gallery" value="gallery">
                <LayoutGridIcon />
              </SegmentedControlItem>
            </SegmentedControl>
            <Button className="ms-auto" size="sm">
              <PlusIcon />
              Add member
            </Button>
          </>
        )}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">
              <Checkbox
                aria-label="Select all"
                checked={someChecked ? "indeterminate" : allChecked}
                onCheckedChange={(on) =>
                  // Only the rows in view change: picks hidden by the search stay picked.
                  setSelected((current) => {
                    const next = new Set(current);
                    for (const row of visible) {
                      if (on === true) next.add(row.id);
                      else next.delete(row.id);
                    }
                    return next;
                  })
                }
              />
            </TableHead>
            <TableHead>Member</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="max-md:hidden">Plan</TableHead>
            <TableHead className="max-md:hidden">Health</TableHead>
            <TableHead className="text-right">MRR</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visible.map((row) => (
            <TableRow data-selected={selected.has(row.id) ? "" : undefined} key={row.id}>
              <TableCell>
                <Checkbox aria-label={`Select ${row.name}`} checked={selected.has(row.id)} onCheckedChange={(on) => toggle(row.id, on === true)} />
              </TableCell>
              <TableCell className="max-w-64">
                <div className="flex min-w-0 items-center gap-2.5">
                  <GradientAvatar name={row.name} shape="square" size="sm" />
                  <div className="grid min-w-0">
                    <span className="truncate font-medium" title={row.name}>
                      {row.name}
                    </span>
                    <span className="truncate text-muted-foreground text-xs" title={row.location}>
                      {row.location}
                    </span>
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <StatusPill tone={row.status.tone}>{row.status.label}</StatusPill>
              </TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground tabular-nums max-md:hidden">
                {row.plan} · {row.seats} {row.seats === 1 ? "seat" : "seats"}
              </TableCell>
              <TableCell className="max-md:hidden">
                <span className="flex items-center gap-2 whitespace-nowrap text-muted-foreground text-xs">
                  <SignalBars label={row.health.label} level={row.health.level} />
                  {row.health.label}
                </span>
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">{usd.format(row.mrr)}</TableCell>
            </TableRow>
          ))}
          {visible.length === 0 && (
            <TableRow>
              <TableCell className="h-24 text-center text-muted-foreground [overflow-wrap:anywhere]" colSpan={6}>
                <div className="grid justify-items-center gap-2">
                  {query.trim() ? `No members match “${query.trim()}”.` : "No members yet."}
                  {query.trim() && (
                    <Button onClick={() => setQuery("")} size="sm" variant="outline">
                      Clear search
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between gap-3 border-t px-3 py-2 text-muted-foreground text-xs">
        <span className="tabular-nums">
          {matches.length} of {rows.length} {rows.length === 1 ? "member" : "members"}
        </span>
        {pageCount > 1 && <Pagination onPageChange={setPage} page={current} pageCount={pageCount} />}
      </div>
    </div>
  );
}
