"use client";

import * as React from "react";
import { CheckIcon, CopyIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export interface CodeFile {
  name: string;
  language: "ts" | "sql" | "sh";
  code: string;
}

export interface CodeBlockProps {
  files: CodeFile[];
  className?: string;
}

const KEYWORDS: Record<CodeFile["language"], RegExp> = {
  sh: /\b(bun|git|cd|export|echo|curl)\b/,
  sql: /\b(create|table|index|on|not|null|primary|key|references|default|alter|add|column|insert|into|values|select|from|where|timestamptz|uuid|int|text)\b/i,
  ts: /\b(import|from|export|const|let|function|return|await|async|if|else|new|type|interface|as|null|undefined|true|false)\b/,
};

/** A small, honest highlighter: comments, strings, numbers and keywords. */
function tokens(line: string, language: CodeFile["language"]) {
  const comment = language === "sql" ? "--" : language === "sh" ? "#" : "//";
  const at = line.indexOf(comment);
  const body = at >= 0 ? line.slice(0, at) : line;
  const parts: { text: string; kind?: string }[] = [];
  const pattern = new RegExp(`("[^"]*"|'[^']*'|\`[^\`]*\`|\\b\\d+\\b|${KEYWORDS[language].source})`, language === "sql" ? "gi" : "g");
  let last = 0;
  for (const match of body.matchAll(pattern)) {
    const i = match.index ?? 0;
    if (i > last) parts.push({ text: body.slice(last, i) });
    const t = match[0];
    parts.push({ kind: /^["'`]/.test(t) ? "string" : /^\d/.test(t) ? "number" : "keyword", text: t });
    last = i + t.length;
  }
  if (last < body.length) parts.push({ text: body.slice(last) });
  if (at >= 0) parts.push({ kind: "comment", text: line.slice(at) });
  return parts;
}

const tone: Record<string, string> = {
  comment: "text-muted-foreground italic",
  keyword: "text-chart-1",
  number: "text-chart-3",
  string: "text-chart-2",
};

/**
 * Code to read and lift. Click a line number to mark it, Shift-click to
 * mark a run of lines, and Copy takes just those lines, with a link
 * fragment like #L4-L9 to point a colleague at them. With nothing marked,
 * Copy takes the whole file.
 */
export function CodeBlock({ files, className }: CodeBlockProps) {
  const [tab, setTab] = React.useState(0);
  const [range, setRange] = React.useState<[number, number] | null>(null);
  const [copied, setCopied] = React.useState(false);
  // A second copy restarts the check's time instead of an older timer cutting it short.
  const copiedTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(copiedTimer.current), []);
  const file = files[tab];
  const lines = file.code.replace(/\n$/, "").split("\n");

  const mark = (n: number, extend: boolean) => {
    setCopied(false);
    if (extend && range) setRange([Math.min(range[0], n), Math.max(range[1], n)]);
    else if (range && range[0] === n && range[1] === n) setRange(null);
    else setRange([n, n]);
  };
  const copy = async () => {
    const text = range ? lines.slice(range[0] - 1, range[1]).join("\n") : lines.join("\n");
    await navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 1600);
  };
  const fragment = range ? (range[0] === range[1] ? `#L${range[0]}` : `#L${range[0]}-L${range[1]}`) : null;

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-card", className)}>
      <div className="flex items-center justify-between gap-2 border-b pr-2">
        <div className="flex" role="tablist">
          {files.map((f, i) => (
            <button
              aria-selected={tab === i}
              className={cn(
                "focus-ring relative rounded-sm px-3 py-2 font-mono text-xs transition-colors",
                tab === i ? "text-foreground after:absolute after:inset-x-3 after:bottom-0 after:h-px after:bg-foreground" : "text-muted-foreground hover:text-foreground",
              )}
              key={f.name}
              onClick={() => {
                setTab(i);
                setRange(null);
              }}
              role="tab"
              type="button"
            >
              {f.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          {fragment && <span className="font-mono text-2xs text-muted-foreground">{fragment}</span>}
          <button
            aria-label={range ? `Copy lines ${range[0]} to ${range[1]}` : "Copy file"}
            className="focus-ring flex items-center gap-1.5 rounded-md px-2 py-1 text-muted-foreground text-xs transition-colors hover:bg-muted hover:text-foreground"
            onClick={copy}
            type="button"
          >
            <span className="relative size-3.5">
              <CopyIcon className={cn("absolute inset-0 size-3.5 transition-[opacity,scale] duration-(--duration-base)", copied && "scale-50 opacity-0")} variant="stroke" />
              <CheckIcon className={cn("absolute inset-0 size-3.5 text-success transition-[opacity,scale] duration-(--duration-base)", !copied && "scale-50 opacity-0")} variant="stroke" />
            </span>
            {copied ? "Copied" : range ? (range[0] === range[1] ? `Copy line ${range[0]}` : `Copy ${range[1] - range[0] + 1} lines`) : "Copy"}
          </button>
        </div>
      </div>
      <div className="overflow-x-auto py-2" role="tabpanel">
        <pre className="font-mono text-xs leading-5">
          {lines.map((line, i) => {
            const n = i + 1;
            const on = range && n >= range[0] && n <= range[1];
            return (
              <div className={cn("flex transition-colors duration-(--duration-fast)", on && "bg-chart-1/10")} key={`${file.name}-${n}`}>
                <button
                  aria-label={`Line ${n}`}
                  aria-pressed={!!on}
                  className={cn(
                    "w-10 shrink-0 select-none pr-3 text-right tabular-nums transition-colors",
                    on ? "text-chart-1" : "text-muted-foreground/60 hover:text-foreground",
                  )}
                  onClick={(event) => mark(n, event.shiftKey)}
                  tabIndex={-1}
                  type="button"
                >
                  {n}
                </button>
                <code className="pr-4">
                  {tokens(line, file.language).map((t, k) => (
                    // Tokens are positional within a line.
                    // oxlint-disable-next-line react/no-array-index-key
                    <span className={t.kind ? tone[t.kind] : undefined} key={k}>
                      {t.text}
                    </span>
                  ))}
                  {line === "" && " "}
                </code>
              </div>
            );
          })}
        </pre>
      </div>
    </div>
  );
}
