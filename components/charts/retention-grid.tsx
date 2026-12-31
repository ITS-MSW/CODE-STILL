"use client";

import * as React from "react";
import { chartBeat, useLoadBeat } from "@/components/charts/caesura-layer";
import { frameCutStyle, settleCss } from "@/components/charts/caesura-shapes";
import { cn } from "@/lib/utils";

export interface Cohort {
  /** When the cohort joined, like "Mar". */
  month: string;
  size: number;
  /** Share still here after 0, 1, 2… months. The first is always 1. */
  cells: number[];
}

export interface RetentionGridProps {
  cohorts: Cohort[];
  className?: string;
}

/** Which of the five steps a share falls in, lowest first. */
const step = (v: number) => (v >= 0.95 ? 4 : v >= 0.85 ? 3 : v >= 0.75 ? 2 : v >= 0.65 ? 1 : 0);
/** Retention runs from ink to violet; off the hovered diagonal it stays ink. */
const VIOLET = [...[18, 38, 60, 80].map((n) => `color-mix(in oklab, var(--chart-focus) ${n}%, var(--chart-ink-3))`), "var(--chart-focus)"];
const INK = ["var(--chart-ink-3)", "var(--chart-ink-3)", "var(--chart-ink-2)", "var(--chart-ink-2)", "var(--chart-ink-1)"];

/** How long one cell takes to come in as the grid draws. */
const CELL_IN = "var(--duration-slow)";

/**
 * Who stays, cohort by cohort. Rows are the month people joined, columns
 * are months since. The trick is the other axis: hover any cell and the
 * diagonal through it, every cohort in that same calendar month, keeps
 * its violet while the rest of the grid goes to ink, so a month that hurt
 * everyone stands out at once. The cell you're on carries a thin cut
 * frame. On load the grid draws in ink, cohort by cohort, holds a beat,
 * then the violet settles in.
 */
export function RetentionGrid({ cohorts, className }: RetentionGridProps) {
  const [cell, setCell] = React.useState<[number, number] | null>(null);
  const { begun, reduce, settled } = useLoadBeat();
  const months = cohorts.map((c) => c.month);
  const width = Math.max(0, ...cohorts.map((c) => c.cells.length));
  // The calendar month of a cell is its cohort's month plus the months since.
  const calendar = cell ? (cell[0] + cell[1]) % months.length : null;
  const onDiagonal = (row: number, col: number) => calendar !== null && (row + col) % months.length === calendar;
  const diagonal = calendar !== null ? cohorts.flatMap((c, r) => c.cells.filter((_, col) => col > 0 && (r + col) % months.length === calendar)) : [];
  const lowest = diagonal.length ? Math.min(...diagonal) : null;
  // The draw runs along the diagonals, top left to bottom right.
  const lanes = Math.max(1, cohorts.length + width - 2);
  const highest = diagonal.length ? Math.max(...diagonal) : null;

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <p aria-live="polite" className="min-h-5 text-sm">
        {cell && calendar !== null ? (
          <>
            <span className="font-medium">{cohorts[cell[0]]?.month} joiners</span>{" "}
            <span className="text-muted-foreground">
              kept {Math.round((cohorts[cell[0]]?.cells[cell[1]] ?? 0) * 100)}% after {cell[1]} {cell[1] === 1 ? "month" : "months"}.
            </span>{" "}
            {lowest !== null && highest !== null && (
              <span className="text-muted-foreground">
                In {months[calendar]}, every cohort kept {Math.round(lowest * 100)} to {Math.round(highest * 100)}%.
              </span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">Hover a cell to follow its calendar month down the diagonal</span>
        )}
      </p>
      <table className="w-full table-fixed border-separate border-spacing-[3px] text-[10px]" onPointerLeave={() => setCell(null)}>
        <thead>
          <tr className="text-muted-foreground">
            <th className="w-16 text-left font-normal">Joined</th>
            {Array.from({ length: width }, (_, i) => (
              // Column headers are positional.
              // oxlint-disable-next-line react/no-array-index-key
              <th className="font-mono font-normal" key={i}>
                {i === 0 ? "M0" : i}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c, r) => (
            <tr key={c.month}>
              <th className="truncate text-left font-normal" title={`${c.month} · ${c.size.toLocaleString("en-GB")}`}>
                <span className="text-foreground">{c.month}</span> <span className="text-muted-foreground tabular-nums">{c.size.toLocaleString("en-GB")}</span>
              </th>
              {Array.from({ length: width }, (_, col) => {
                const v = c.cells[col];
                const off = calendar !== null && !onDiagonal(r, col);
                const violet = settled && !off;
                const level = v === undefined ? 0 : step(v);
                const here = cell?.[0] === r && cell[1] === col;
                return (
                  <td
                    className={cn("h-6 rounded-[3px] text-center font-mono tabular-nums", v !== undefined && violet && level >= 3 && "text-primary-foreground")}
                    // Cells are positional: cohort and month since.
                    // oxlint-disable-next-line react/no-array-index-key
                    key={col}
                    onPointerEnter={() => v !== undefined && setCell([r, col])}
                    style={
                      v === undefined
                        ? undefined
                        : {
                            backgroundColor: (violet ? VIOLET : INK)[level],
                            opacity: begun ? 1 : 0,
                            // Hover recolours quickly; the arrival and letting go settle.
                            transition: [
                              `opacity ${CELL_IN} var(--ease-out) ${reduce ? 0 : (((r + col) / lanes) * chartBeat.drawS * 0.7).toFixed(3)}s`,
                              cell ? "background-color var(--duration-fast) var(--ease-out)" : settleCss("background-color"),
                            ].join(", "),
                            ...frameCutStyle(here),
                          }
                    }
                  >
                    {v !== undefined && col > 0 ? Math.round(v * 100) : ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
