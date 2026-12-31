"use client";

import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from "@ui-sdk/react/otp-input";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { CheckIcon, MinusIcon } from "@/components/base/icons";
import { caesura, useBeat } from "@/lib/caesura";
import { cn } from "@/lib/utils";

type Status = "idle" | "checking" | "wrong" | "right";

/** The gap between slots as the green runs across, in ms. */
const STAGGER_MS = 45;

export interface CodeEntryProps {
  /** Checks a full code. Resolve true to accept it. */
  onVerify: (code: string) => Promise<boolean>;
  /** Sends a new code. The link waits `resendAfter` seconds between sends. */
  onResend?: () => void;
  resendAfter?: number;
  length?: 4 | 6 | 8;
  "aria-label"?: string;
  id?: string;
  className?: string;
}

/**
 * A one-time code, checked as soon as the last slot fills.
 *
 * A pasted code lands digit by digit, left to right, so it reads as
 * arriving rather than appearing. While it's checked the ‖ breathes. A
 * wrong code shakes and clears; a right one turns the slots green from
 * left to right, holds for one beat, then settles back to quiet ink in
 * the same order, leaving the check.
 */
export function CodeEntry({
  onVerify,
  onResend,
  resendAfter = 30,
  length = 6,
  "aria-label": ariaLabel = "Verification code",
  id,
  className,
}: CodeEntryProps) {
  const [code, setCode] = React.useState("");
  const [status, setStatus] = React.useState<Status>("idle");
  const [pasted, setPasted] = React.useState(0);
  const [wait, setWait] = React.useState(0);
  const half = length / 2;
  // A right code holds its green for one beat once the run has reached the last slot, then settles.
  const settled = useBeat(status !== "right", caesura.beatMs + (length - 1) * STAGGER_MS + 200) === "settled";
  const green = status === "right" && !settled;

  React.useEffect(() => {
    if (wait <= 0) return;
    const timer = setTimeout(() => setWait((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const verify = async (value: string) => {
    setStatus("checking");
    const ok = await onVerify(value);
    setStatus(ok ? "right" : "wrong");
    if (!ok) {
      setTimeout(() => {
        setCode("");
        setStatus("idle");
      }, 650);
    }
  };

  const slot = (index: number) => (
    <OTPInputSlot
      className={cn(
        "relative flex size-10 items-center justify-center rounded-md border bg-background font-medium text-lg tabular-nums shadow-xs",
        "transition-[border-color,background-color,color] duration-(--duration-base)",
        "data-active:border-ring",
        "data-fake-caret:after:absolute data-fake-caret:after:h-5 data-fake-caret:after:w-px data-fake-caret:after:animate-caret-blink data-fake-caret:after:bg-foreground",
        status === "wrong" && "border-destructive/50 bg-destructive/6",
        green && "border-success/50 bg-success/8 text-success-foreground",
      )}
      index={index}
      key={index}
      // The green runs left to right when the code is accepted, and settles in the same order.
      style={{ transitionDelay: status === "right" ? `${index * STAGGER_MS}ms` : "0ms" }}
    >
      {code[index] ? (
        <span
          className={cn(pasted > 0 && "animate-drop motion-reduce:animate-none")}
          key={`${pasted}-${index}-${code[index]}`}
          style={{ animationDelay: `${index * STAGGER_MS}ms` }}
        >
          {code[index]}
        </span>
      ) : null}
    </OTPInputSlot>
  );

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <OTPInput
        aria-busy={status === "checking" || undefined}
        aria-invalid={status === "wrong" || undefined}
        aria-label={ariaLabel}
        className={cn("flex items-center gap-2", status === "wrong" && "animate-nudge motion-reduce:animate-none")}
        disabled={status === "checking" || status === "right"}
        id={id}
        maxLength={length}
        onValueChange={(next, details) => {
          setPasted((n) => (details.reason === "paste" ? n + 1 : 0));
          setCode(next);
          if (status === "wrong") setStatus("idle");
        }}
        onValueCommit={(value) => void verify(value)}
        value={code}
      >
        <OTPInputGroup className="flex gap-1.5">{Array.from({ length: half }, (_, i) => slot(i))}</OTPInputGroup>
        <OTPInputSeparator className="text-muted-foreground">
          <MinusIcon className="size-4" variant="stroke" />
        </OTPInputSeparator>
        <OTPInputGroup className="flex gap-1.5">{Array.from({ length: half }, (_, i) => slot(half + i))}</OTPInputGroup>
      </OTPInput>

      <p aria-live="polite" className="flex h-5 items-center gap-1.5 text-muted-foreground text-xs">
        {status === "checking" && (
          <>
            <BreathingMark /> Checking the code
          </>
        )}
        {status === "wrong" && <span className="text-destructive-foreground">That code didn’t match. Try again.</span>}
        {status === "right" && (
          <span className="flex items-center gap-1 text-success-foreground">
            <CheckIcon className="size-3.5" variant="stroke" /> Verified
          </span>
        )}
        {status === "idle" && onResend && (
          <>
            No code?
            <button
              className="focus-ring rounded-sm font-medium text-foreground underline-offset-4 hover:underline disabled:cursor-default disabled:text-muted-foreground disabled:no-underline"
              disabled={wait > 0}
              onClick={() => {
                onResend();
                setWait(resendAfter);
              }}
              type="button"
            >
              {wait > 0 ? `Send again in ${wait}s` : "Send again"}
            </button>
          </>
        )}
      </p>
    </div>
  );
}
