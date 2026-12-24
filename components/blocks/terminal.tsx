"use client";

import * as React from "react";
import { CornerDownLeftIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export interface TerminalEntry {
  command: string;
  output: string[];
}

export interface TerminalProps {
  /** What each known command prints. Unknown ones get "command not found". */
  commands: Record<string, string[]>;
  /** The session so far. */
  history?: TerminalEntry[];
  prompt?: string;
  title?: string;
  className?: string;
}

const NONE: TerminalEntry[] = [];
const TYPE_MS = 24;

/**
 * A terminal session you can replay. Click any command above to run it
 * again: it types itself into the prompt and runs, so you never copy and
 * paste from scrollback. Tab completes known commands, the arrows walk
 * your history and `clear` wipes the screen.
 */
export function Terminal({ commands, history = NONE, prompt = "$", title, className }: TerminalProps) {
  const [entries, setEntries] = React.useState(history);
  const [input, setInput] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  const [back, setBack] = React.useState(-1);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const screenRef = React.useRef<HTMLDivElement>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  // Scroll to the prompt whenever the screen changes; the deps are the trigger.
  React.useEffect(() => {
    const el = screenRef.current;
    if (el) el.scrollTop = el.scrollHeight;
    // The deps are the trigger, not values read inside.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [entries, input]);

  const run = (raw: string) => {
    const command = raw.trim();
    setInput("");
    setBack(-1);
    if (!command) return;
    if (command === "clear") return setEntries([]);
    const name = command.split(/\s+/)[0];
    const output = commands[command] ?? [`${name}: command not found. Try ${Object.keys(commands).slice(0, 2).join(" or ")}.`];
    setEntries((all) => [...all, { command, output }]);
  };

  const replay = (command: string) => {
    if (typing) return;
    timers.current.forEach(clearTimeout);
    setTyping(true);
    setInput("");
    inputRef.current?.focus();
    [...command].forEach((_, i) => {
      timers.current.push(setTimeout(() => setInput(command.slice(0, i + 1)), (i + 1) * TYPE_MS));
    });
    timers.current.push(
      setTimeout(
        () => {
          run(command);
          setTyping(false);
        },
        command.length * TYPE_MS + 220,
      ),
    );
  };

  const past = entries.map((e) => e.command);
  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") run(input);
    else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      const next = Math.max(-1, Math.min(past.length - 1, back + (event.key === "ArrowUp" ? 1 : -1)));
      setBack(next);
      setInput(next === -1 ? "" : past[past.length - 1 - next]);
    } else if (event.key === "Tab" && input) {
      const match = Object.keys(commands).find((c) => c.startsWith(input) && c !== input);
      if (match) {
        event.preventDefault();
        setInput(match);
      }
    }
  };

  return (
    <div className={cn("flex flex-col overflow-hidden rounded-xl border bg-card font-mono text-xs", className)}>
      <div className="flex items-center gap-2 border-b px-3 py-2 font-sans">
        <div aria-hidden className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-muted-foreground/25" />
          <span className="size-2.5 rounded-full bg-muted-foreground/25" />
          <span className="size-2.5 rounded-full bg-muted-foreground/25" />
        </div>
        <span className="flex-1 text-center text-muted-foreground text-xs">{title}</span>
        <span className="text-2xs text-muted-foreground">Click a command to run it again</span>
      </div>
      {/* Clicking the screen puts the cursor in the prompt, as a real terminal does. */}
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events */}
      <div className="h-72 overflow-y-auto p-3 leading-5" onClick={() => inputRef.current?.focus()} ref={screenRef}>
        {entries.map((e, i) => (
          // A command can run twice, so the position is part of its identity.
          // oxlint-disable-next-line react/no-array-index-key
          <div className="mb-2" key={`${i}-${e.command}`}>
            <button
              className="group flex w-full items-center gap-2 rounded px-1 -mx-1 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              disabled={typing}
              onClick={(event) => {
                event.stopPropagation();
                replay(e.command);
              }}
              type="button"
            >
              <span className="text-chart-1">{prompt}</span>
              <span className="flex-1">{e.command}</span>
              <CornerDownLeftIcon className="size-3 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" variant="stroke" />
            </button>
            {e.output.map((line, k) => (
              // Output lines are positional.
              // oxlint-disable-next-line react/no-array-index-key
              <div className={cn("whitespace-pre-wrap text-muted-foreground", line.startsWith("✓") && "text-success", line.startsWith("!") && "text-warning")} key={k}>
                {line}
              </div>
            ))}
          </div>
        ))}
        <label className="flex items-center gap-2">
          <span className="text-chart-1">{prompt}</span>
          <input
            aria-label="Command"
            autoCapitalize="off"
            autoComplete="off"
            className="flex-1 bg-transparent caret-chart-1 outline-none"
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            readOnly={typing}
            ref={inputRef}
            spellCheck={false}
            value={input}
          />
        </label>
      </div>
    </div>
  );
}
