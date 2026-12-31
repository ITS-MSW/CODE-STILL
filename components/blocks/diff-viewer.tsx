"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ChevronDownIcon, ChevronRightIcon, CopyIcon, FileCodeIcon } from "@/components/base/icons";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** One file's change, as unified diff lines: " " context, "+" added, "-" removed, "@" a hunk header. */
export interface DiffFile {
  path: string;
  lines: string[];
}

type Row =
  | { kind: "hunk"; text: string }
  | { kind: "context" | "add" | "del"; text: string; oldNo?: number; newNo?: number };

function parse(lines: string[]): Row[] {
  const rows: Row[] = [];
  let oldNo = 0;
  let newNo = 0;
  for (const line of lines) {
    const mark = line[0];
    const text = line.slice(1);
    if (mark === "@") {
      const match = /-(\d+)(?:,\d+)? \+(\d+)/.exec(line);
      oldNo = match ? Number(match[1]) : oldNo;
      newNo = match ? Number(match[2]) : newNo;
      rows.push({ kind: "hunk", text: line });
    } else if (mark === "+") rows.push({ kind: "add", newNo: newNo++, text });
    else if (mark === "-") rows.push({ kind: "del", oldNo: oldNo++, text });
    else rows.push({ kind: "context", newNo: newNo++, oldNo: oldNo++, text });
  }
  return rows;
}

const tone = {
  add: "bg-status-green/10",
  context: "",
  del: "bg-status-red/10",
};

const gutterTone = {
  add: "text-status-green",
  context: "text-muted-foreground/60",
  del: "text-status-red",
};

/**
 * A pull request's changes, file by file, like GitHub's Files tab. Switch
 * between one column and side by side; fold a file to skip it. Added and
 * removed counts sit on each file's header.
 */
export function DiffViewer({ files, className }: { files: DiffFile[]; className?: string }) {
  const [layout, setLayout] = React.useState<"unified" | "split">("unified");
  const parsed = files.map((file) => ({ ...file, rows: parse(file.lines) }));
  const totals = parsed.reduce(
    (sum, file) => ({
      add: sum.add + file.rows.filter((r) => r.kind === "add").length,
      del: sum.del + file.rows.filter((r) => r.kind === "del").length,
    }),
    { add: 0, del: 0 },
  );
  return (
    <div className={cn("grid w-full gap-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground text-sm">
          {files.length} {files.length === 1 ? "file" : "files"} changed <span className="font-mono text-status-green tabular-nums">+{totals.add}</span>{" "}
          <span className="font-mono text-status-red tabular-nums">−{totals.del}</span>
        </p>
        <SegmentedControl aria-label="Layout" onValueChange={(value) => value && setLayout(value as typeof layout)} value={layout}>
          <SegmentedControlItem size="sm" value="unified">
            Unified
          </SegmentedControlItem>
          <SegmentedControlItem size="sm" value="split">
            Split
          </SegmentedControlItem>
        </SegmentedControl>
      </div>
      {parsed.map((file) => (
        <FileDiff key={file.path} layout={layout} path={file.path} rows={file.rows} />
      ))}
    </div>
  );
}

function FileDiff({ path, rows, layout }: { path: string; rows: Row[]; layout: "unified" | "split" }) {
  const reduce = useReducedMotion();
  const [open, setOpen] = React.useState(true);
  const add = rows.filter((r) => r.kind === "add").length;
  const del = rows.filter((r) => r.kind === "del").length;
  const total = Math.max(add + del, 1);
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <header className="flex items-center gap-2 border-b bg-muted/40 px-2 py-1.5">
        <Button aria-expanded={open} aria-label={open ? `Fold ${path}` : `Unfold ${path}`} onClick={() => setOpen(!open)} size="icon-xs" variant="ghost">
          {open ? <ChevronDownIcon variant="stroke" /> : <ChevronRightIcon variant="stroke" />}
        </Button>
        <FileCodeIcon className="size-4 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-mono text-xs">{path}</span>
        <span className="font-mono text-status-green text-xs tabular-nums">+{add}</span>
        <span className="font-mono text-status-red text-xs tabular-nums">−{del}</span>
        <span aria-hidden className="flex gap-px">
          {Array.from({ length: 5 }, (_, i) => {
            const filled = Math.round((add / total) * 5);
            const kind = i < filled ? "bg-status-green" : i < Math.round(((add + del) / total) * 5) ? "bg-status-red" : "bg-muted";
            return <span className={cn("size-2 rounded-[2px]", kind)} key={i} />;
          })}
        </span>
        <Button aria-label={`Copy ${path}`} onClick={() => navigator.clipboard?.writeText(path)} size="icon-xs" variant="ghost">
          <CopyIcon variant="stroke" />
        </Button>
      </header>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: ease.out }}
          >
            <div className="overflow-x-auto font-mono text-xs leading-5">
              {layout === "unified" ? <Unified rows={rows} /> : <Split rows={rows} />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

function Unified({ rows }: { rows: Row[] }) {
  return (
    <table className="w-full border-collapse">
      <tbody>
        {rows.map((row, i) =>
          row.kind === "hunk" ? (
            // Rows are positional within a file's diff.
            // oxlint-disable-next-line react/no-array-index-key
            <tr className="bg-status-blue/8 text-status-blue" key={i}>
              <td className="px-3 py-0.5" colSpan={3}>
                {row.text}
              </td>
            </tr>
          ) : (
            // oxlint-disable-next-line react/no-array-index-key
            <tr className={tone[row.kind]} key={i}>
              <td className={cn("w-10 select-none px-2 text-right tabular-nums", gutterTone[row.kind])}>{row.oldNo}</td>
              <td className={cn("w-10 select-none px-2 text-right tabular-nums", gutterTone[row.kind])}>{row.newNo}</td>
              <td className="whitespace-pre pr-4">
                <span className={cn("select-none pr-2", gutterTone[row.kind])}>{row.kind === "add" ? "+" : row.kind === "del" ? "−" : " "}</span>
                {row.text}
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  );
}

function Split({ rows }: { rows: Row[] }) {
  // Pair each run of removals with the additions that follow it.
  const pairs: { left?: Row; right?: Row }[] = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (row.kind === "del") {
      const dels: Row[] = [];
      while (rows[i]?.kind === "del") dels.push(rows[i++]);
      const adds: Row[] = [];
      while (rows[i]?.kind === "add") adds.push(rows[i++]);
      i--;
      for (let k = 0; k < Math.max(dels.length, adds.length); k++) pairs.push({ left: dels[k], right: adds[k] });
    } else if (row.kind === "add") pairs.push({ right: row });
    else pairs.push({ left: row, right: row });
  }
  const cell = (row: Row | undefined, side: "left" | "right") => {
    if (!row) return [<td className="w-10 bg-muted/40" key="n" />, <td className="bg-muted/40" key="t" />];
    if (row.kind === "hunk") return [<td className="px-3 py-0.5 text-status-blue" colSpan={2} key="h">{row.text}</td>];
    const no = side === "left" ? row.oldNo : row.newNo;
    return [
      <td className={cn("w-10 select-none px-2 text-right tabular-nums", tone[row.kind], gutterTone[row.kind])} key="n">
        {no}
      </td>,
      <td className={cn("whitespace-pre pr-4", tone[row.kind])} key="t">
        {row.text}
      </td>,
    ];
  };
  return (
    <table className="w-full table-fixed border-collapse">
      <tbody>
        {pairs.map((pair, i) => (
          // oxlint-disable-next-line react/no-array-index-key
          <tr className={pair.left?.kind === "hunk" ? "bg-status-blue/8" : undefined} key={i}>
            {cell(pair.left, "left")}
            {pair.left?.kind !== "hunk" && <td className="w-px bg-border p-0" />}
            {pair.left?.kind !== "hunk" && cell(pair.right, "right")}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
