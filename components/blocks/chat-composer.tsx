"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowUpIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export interface ChatComposerProps {
  /** Names the box for screen readers and starts the placeholder. */
  label: string;
  /** People who can be mentioned with @. */
  people: string[];
  onSend: (text: string) => void;
  /** Up arrow in an empty box, the usual way to edit your last message. */
  onEditLast?: () => void;
  /** Sits under the box, left of the hint: an option like "Also send to the channel". */
  footer?: React.ReactNode;
  className?: string;
}

/**
 * Where a message gets written. Enter sends and Shift Enter adds a line.
 * Type @ and the people who match appear above the box: arrows pick, Enter
 * or Tab puts their first name in. Up in an empty box edits your last message.
 */
export function ChatComposer({ label, people, onSend, onEditLast, footer, className }: ChatComposerProps) {
  const [text, setText] = React.useState("");
  const [pick, setPick] = React.useState(0);
  // Escape hides the list for the text as it stands; typing on brings it back.
  const [dismissed, setDismissed] = React.useState<string | null>(null);
  const mention = dismissed === text ? null : /@(\w*)$/.exec(text);
  const matches = mention ? people.filter((n) => n.toLowerCase().startsWith(mention[1]?.toLowerCase() ?? "")).slice(0, 4) : [];
  // The list can shrink under the highlight as more is typed.
  const active = pick < matches.length ? pick : 0;
  const choose = (name: string) => {
    setText((t) => t.replace(/@(\w*)$/, `@${name.split(" ")[0]} `));
    setPick(0);
  };
  return (
    <div className={cn("relative p-3 pt-0", className)} data-slot="chat-composer">
      {matches.length > 0 && (
        <ul className="absolute right-3 bottom-full left-3 z-20 mb-1 rounded-lg border bg-popover p-1 shadow-lg">
          {matches.map((n, i) => (
            <li key={n}>
              <button className={cn("focus-ring flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-sm transition-colors duration-(--duration-fast)", i === active ? "bg-accent" : "hover:bg-accent/60")} aria-current={i === active ? "true" : undefined} onClick={() => choose(n)} onMouseDown={(e) => e.preventDefault()} type="button">
                <GradientAvatar name={n} size="sm" />
                <span className="min-w-0 truncate">{n}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex items-end gap-2 rounded-xl border bg-card px-3 py-1.5 focus-within:ring-2 focus-within:ring-ring/30"
        onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) onSend(text.trim());
          setText("");
        }}
      >
        <textarea
          aria-label={label}
          className="max-h-24 min-h-8 flex-1 resize-none bg-transparent py-1.5 text-sm outline-none placeholder:text-muted-foreground"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Enter that confirms an input method's word must not send.
            if (event.nativeEvent.isComposing) return;
            if (matches.length && event.key === "Escape") {
              event.preventDefault();
              setDismissed(text);
            } else if (matches.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              setPick((p) => (p + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
            } else if (matches.length && (event.key === "Enter" || event.key === "Tab")) {
              event.preventDefault();
              choose(matches[active] ?? "");
            } else if (event.key === "ArrowUp" && !text && onEditLast) {
              event.preventDefault();
              onEditLast();
            } else if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          placeholder={`${label}, @ to mention`}
          rows={1}
          value={text}
        />
        <Button aria-label="Send" disabled={!text.trim()} size="icon-sm" type="submit">
          <ArrowUpIcon variant="stroke" />
        </Button>
      </form>
      {footer && <div className="mt-1.5 flex items-center gap-2 px-1 text-muted-foreground text-xs">{footer}</div>}
    </div>
  );
}
