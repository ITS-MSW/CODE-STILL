"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ClockIcon, LockIcon } from "@/components/base/icons";
import { Textarea } from "@/components/base/textarea";
import { cn } from "@/lib/utils";

export interface Approver {
  name: string;
  role: string;
  /** Typical time to answer, in words, like "about 2 hours". */
  answers: string;
  /** Out of office or otherwise away. */
  away?: string;
}

export interface RequestAccessProps {
  /** What is locked, like "Riverside floor plan". */
  item: string;
  approvers: Approver[];
  onRequest: (to: string, note: string) => Promise<void>;
  className?: string;
}

/**
 * A locked page that helps you pick who to ask. Each person who can
 * grant access shows how fast they usually answer, and anyone away is
 * marked and moved down, so a request doesn't sit in an empty inbox.
 * After sending, the card says who has it and when to expect an answer.
 */
export function RequestAccess({ item, approvers, onRequest, className }: RequestAccessProps) {
  const ranked = approvers.toSorted((a, b) => Number(!!a.away) - Number(!!b.away));
  const [to, setTo] = React.useState(ranked[0]?.name ?? "");
  const [note, setNote] = React.useState("");
  const [state, setState] = React.useState<"open" | "sending" | "sent">("open");
  const chosen = approvers.find((a) => a.name === to);

  if (state === "sent" && chosen) {
    return (
      <div className={cn("flex flex-col items-center gap-3 rounded-2xl border bg-card px-6 py-8 text-center", className)}>
        <GradientAvatar name={chosen.name} size="lg" />
        <div className="flex flex-col gap-1">
          <p className="font-medium">Asked {chosen.name.split(" ")[0]}</p>
          <p className="text-muted-foreground text-sm">They usually answer in {chosen.answers}. We'll email you when you're in.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl border bg-card p-6", className)}>
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
          <LockIcon className="size-5" />
        </span>
        <div className="flex flex-col gap-0.5">
          <h2 className="text-balance font-semibold tracking-tight [overflow-wrap:anywhere]">You need access to {item}</h2>
          <p className="text-muted-foreground text-sm">Pick who to ask. The quickest to answer is first.</p>
        </div>
      </div>
      <div className="flex flex-col gap-1.5" role="radiogroup" aria-label="Ask">
        {ranked.map((a) => (
          <button
            aria-checked={to === a.name}
            className={cn(
              "flex items-center gap-3 rounded-lg border px-3 py-2 text-left transition-[border-color,background-color] duration-(--duration-fast)",
              to === a.name ? "border-foreground/60 bg-muted/40" : "hover:bg-muted/40",
              a.away && "opacity-70",
            )}
            key={a.name}
            onClick={() => setTo(a.name)}
            role="radio"
            type="button"
          >
            <GradientAvatar name={a.name} size="sm" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-sm" title={a.name}>
                {a.name}
              </span>
              <span className="truncate text-muted-foreground text-xs" title={a.away ?? a.role}>
                {a.away ?? a.role}
              </span>
            </span>
            <span className={cn("flex shrink-0 items-center gap-1 text-xs", a.away ? "text-warning" : "text-muted-foreground")}>
              <ClockIcon className="size-3.5" />
              {a.answers}
            </span>
          </button>
        ))}
      </div>
      <Textarea aria-label="Note" onChange={(event) => setNote(event.target.value)} placeholder="Why you need it (optional)" rows={2} value={note} />
      <Button
        disabled={!to || state === "sending"}
        onClick={async () => {
          setState("sending");
          await onRequest(to, note);
          setState("sent");
        }}
      >
        {state === "sending" ? "Sending…" : `Ask ${to.split(" ")[0]}`}
      </Button>
    </div>
  );
}
