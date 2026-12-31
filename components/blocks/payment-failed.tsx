"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { CheckIcon, CreditCardIcon, TriangleAlertIcon } from "@/components/base/icons";
import { cn } from "@/lib/utils";

export interface RetryStep {
  date: string;
  what: string;
  /** "done" for past tries, "next" for the coming one. */
  state: "done" | "next" | "later" | "stop";
}

export interface PaymentFailedProps {
  invoice: string;
  amount: string;
  /** Why the bank said no, in plain words. */
  reason: string;
  card: string;
  steps: RetryStep[];
  onPay: () => Promise<boolean>;
  onUpdateCard?: () => void;
  className?: string;
}

/**
 * A declined payment with the whole road ahead in view: the automatic
 * retries already tried, the next one, and the day access would stop.
 * Paying now collapses the road into one green tick.
 */
export function PaymentFailed({ invoice, amount, reason, card, steps, onPay, onUpdateCard, className }: PaymentFailedProps) {
  const [state, setState] = React.useState<"due" | "paying" | "paid" | "declined">("due");

  return (
    <div className={cn("flex flex-col gap-5 rounded-2xl border bg-card p-6", className)}>
      <div className="flex items-start gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", state === "paid" ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive")}>
          {state === "paid" ? <CheckIcon className="size-5" variant="stroke" /> : <TriangleAlertIcon className="size-5" />}
        </span>
        <div aria-live="polite" className="flex flex-col gap-0.5">
          <h2 className="text-balance font-semibold tracking-tight tabular-nums">{state === "paid" ? `${invoice} is paid` : `${amount} for ${invoice} didn't go through`}</h2>
          <p className="text-muted-foreground text-sm">
            {state === "paid" ? "The retries are cancelled and nothing changes for your team." : state === "declined" ? "The bank said no again. A different card usually fixes it." : reason}
          </p>
        </div>
      </div>

      {state !== "paid" && (
        <ol className="relative flex flex-col gap-3 pl-5 before:absolute before:top-1.5 before:bottom-1.5 before:left-[5px] before:w-px before:bg-border">
          {steps.map((s) => (
            <li className="relative flex items-baseline justify-between gap-3 text-sm" key={`${s.date}-${s.what}`}>
              <span
                className={cn(
                  "absolute top-1.5 -left-5 size-2.5 rounded-full ring-4 ring-card",
                  s.state === "done" ? "bg-muted-foreground/50" : s.state === "next" ? "bg-chart-1" : s.state === "stop" ? "bg-destructive" : "border border-muted-foreground/50 bg-card",
                )}
              />
              <span className={cn(s.state === "done" && "text-muted-foreground", s.state === "stop" && "text-destructive")}>{s.what}</span>
              <span className="shrink-0 text-muted-foreground text-xs">{s.date}</span>
            </li>
          ))}
        </ol>
      )}

      {state !== "paid" && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <span className="flex items-center gap-2 text-muted-foreground text-xs">
            <CreditCardIcon className="size-4" /> {card}
          </span>
          <div className="flex gap-2">
            {onUpdateCard && (
              <Button onClick={onUpdateCard} size="sm" variant="ghost">
                Use another card
              </Button>
            )}
            <Button
              disabled={state === "paying"}
              onClick={async () => {
                setState("paying");
                setState((await onPay()) ? "paid" : "declined");
              }}
              size="sm"
            >
              {state === "paying" ? "Trying…" : `Pay ${amount} now`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
