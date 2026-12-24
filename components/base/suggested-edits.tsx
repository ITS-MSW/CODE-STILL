"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Kbd } from "@/components/base/kbd";
import { cn } from "@/lib/utils";

export type EditSegment =
  | { kind: "text"; text: string }
  | { kind: "edit"; id: string; remove?: string; insert?: string; why?: string };

type Decision = "open" | "accepted" | "rejected";

export interface SuggestedEditsProps {
  segments: EditSegment[];
  /** Runs once every edit has a decision, with the final text. */
  onDone?: (text: string) => void;
  className?: string;
}

/**
 * Proposed changes to a piece of text, from a colleague or an assistant,
 * shown in place. Each change is a stop in the tab order: A accepts it,
 * R rejects it, and focus moves to the next. Accepted words keep the
 * violet for a moment, then dry into plain ink, so you can see what just
 * changed without a diff staying on screen.
 */
export function SuggestedEdits({ segments, onDone, className }: SuggestedEditsProps) {
  const edits = segments.filter((s): s is Extract<EditSegment, { kind: "edit" }> => s.kind === "edit");
  const [decisions, setDecisions] = React.useState<Record<string, Decision>>(() => Object.fromEntries(edits.map((e) => [e.id, "open" as Decision])));
  const refs = React.useRef(new Map<string, HTMLElement>());
  const [focused, setFocused] = React.useState<string | null>(null);
  const open = edits.filter((e) => decisions[e.id] === "open");

  const finalText = (next: Record<string, Decision>) =>
    segments
      .map((s) => (s.kind === "text" ? s.text : next[s.id] === "accepted" ? (s.insert ?? "") : (s.remove ?? "")))
      .join("");

  const decide = (id: string, decision: Decision) => {
    const next = { ...decisions, [id]: decision };
    setDecisions(next);
    const following = edits.find((e, i) => i > edits.findIndex((x) => x.id === id) && next[e.id] === "open") ?? edits.find((e) => next[e.id] === "open");
    if (following) refs.current.get(following.id)?.focus();
    else onDone?.(finalText(next));
  };

  const decideAll = (decision: Decision) => {
    const next = Object.fromEntries(edits.map((e) => [e.id, decisions[e.id] === "open" ? decision : decisions[e.id]]));
    setDecisions(next);
    onDone?.(finalText(next));
  };

  return (
    <div className={cn("flex flex-col gap-3", className)}>
      <p className="text-pretty text-sm leading-7">
        {segments.map((s, index) => {
          // Plain runs of text never move or change, so their place is their identity.
          // oxlint-disable-next-line react/no-array-index-key
          if (s.kind === "text") return <React.Fragment key={index}>{s.text}</React.Fragment>;
          const decision = decisions[s.id];
          if (decision === "rejected") return <span key={s.id}>{s.remove}</span>;
          if (decision === "accepted")
            return (
              <span className="animate-ink-dry motion-reduce:animate-none" key={s.id}>
                {s.insert}
              </span>
            );
          return (
            // An edit is a keyboard stop of its own: A and R decide it, Tab moves on.
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
            <span
              aria-label={`Suggested edit: ${s.remove ? `replace “${s.remove}”` : "add"}${s.insert ? ` with “${s.insert}”` : ""}${s.why ? `. ${s.why}` : ""}. Press A to accept, R to reject.`}
              className="focus-ring group/edit cursor-default rounded-[3px] px-0.5 transition-colors duration-(--duration-fast) hover:bg-primary/6 focus-visible:bg-primary/8"
              key={s.id}
              onBlur={() => setFocused(null)}
              onFocus={() => setFocused(s.id)}
              onKeyDown={(event) => {
                const key = event.key.toLowerCase();
                if (key === "a" || key === "r") {
                  event.preventDefault();
                  decide(s.id, key === "a" ? "accepted" : "rejected");
                }
              }}
              ref={(el) => {
                if (el) refs.current.set(s.id, el);
                else refs.current.delete(s.id);
              }}
              role="group"
              // Each edit is a keyboard stop; A and R act on it.
              // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
              tabIndex={0}
            >
              {s.remove && <del className="text-destructive-foreground decoration-destructive-foreground/60">{s.remove}</del>}
              {s.remove && s.insert && " "}
              {s.insert && <ins className="text-primary no-underline decoration-primary/50 decoration-2 underline-offset-4 group-focus-visible/edit:underline">{s.insert}</ins>}
            </span>
          );
        })}
      </p>
      <div className="flex items-center justify-between gap-3 border-t pt-3">
        <span aria-live="polite" className="flex items-center gap-1 text-muted-foreground text-xs tabular-nums">
          {focused ? (
            <>
              <Kbd>A</Kbd> accept <Kbd>R</Kbd> reject <Kbd>Tab</Kbd> next
            </>
          ) : open.length ? (
            `${open.length} of ${edits.length} edits left · Tab to review`
          ) : (
            "All edits decided"
          )}
        </span>
        <div className="flex gap-1.5">
          <Button disabled={!open.length} onClick={() => decideAll("rejected")} size="sm" variant="ghost">
            Reject all
          </Button>
          <Button disabled={!open.length} onClick={() => decideAll("accepted")} size="sm" variant="outline">
            Accept all
          </Button>
        </div>
      </div>
    </div>
  );
}
