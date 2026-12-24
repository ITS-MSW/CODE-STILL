"use client";

import * as React from "react";
import { EyeIcon, EyeOffIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { cn } from "@/lib/utils";

const COMMON = ["password", "123456", "qwerty", "letmein", "welcome", "admin", "iloveyou", "monkey", "dragon"];

export type PasswordStrength = { score: 0 | 1 | 2 | 3 | 4; hint: string };

/**
 * A quick, offline guess at how hard a password is to guess: length first,
 * then variety, minus common words and repeats. The hint names the one
 * change that would help most.
 */
export function scorePassword(password: string): PasswordStrength {
  if (!password) return { hint: "Use 12 or more characters", score: 0 };
  const lower = password.toLowerCase();
  if (COMMON.some((word) => lower.includes(word))) return { hint: "Avoid common words like “password”", score: 0 };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^a-zA-Z\d]/].filter((re) => re.test(password)).length;
  const repeats = /(.)\1{2,}/.test(password);
  let points = password.length >= 16 ? 3 : password.length >= 12 ? 2 : password.length >= 8 ? 1 : 0;
  points += kinds >= 3 ? 1 : 0;
  if (repeats) points -= 1;
  const score = Math.max(0, Math.min(4, points)) as PasswordStrength["score"];
  if (password.length < 12) return { hint: `${12 - password.length} more character${12 - password.length === 1 ? "" : "s"} would help most`, score };
  if (repeats) return { hint: "Break up repeated characters", score };
  if (kinds < 3) return { hint: "Mix in a number or a symbol", score };
  return { hint: score === 4 ? "Strong. You’re set" : "Good. A few more characters makes it strong", score };
}

const tone = ["text-destructive-foreground", "text-destructive-foreground", "text-warning-foreground", "text-success-foreground", "text-success-foreground"];
const label = ["Too weak", "Weak", "Fair", "Good", "Strong"];

export interface PasswordFieldProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Shows the strength ring and hint, for new passwords. */
  meter?: boolean;
  id?: string;
  "aria-label"?: string;
  autoComplete?: "current-password" | "new-password";
  className?: string;
}

/**
 * A password with a show and hide button. For a new password, the button
 * wears a ring that fills as the password gets stronger, and one line
 * below says what would help most, so the field never grows a checklist.
 */
export function PasswordField({
  value,
  defaultValue = "",
  onValueChange,
  meter = false,
  id,
  autoComplete = meter ? "new-password" : "current-password",
  className,
  ...aria
}: PasswordFieldProps) {
  const [text, setText] = useControllableState({ defaultValue, onChange: onValueChange, value });
  const [shown, setShown] = React.useState(false);
  const hintId = React.useId();
  const { score, hint } = scorePassword(text);
  const fill = text ? (score + 1) / 5 : 0;
  const circumference = 2 * Math.PI * 11;

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="field-control flex h-8 items-center gap-1 ps-2.5 pe-1">
        <input
          {...aria}
          aria-describedby={meter ? hintId : undefined}
          autoComplete={autoComplete}
          className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          id={id}
          onChange={(event) => setText(event.target.value)}
          placeholder={meter ? "At least 12 characters" : "Your password"}
          spellCheck={false}
          type={shown ? "text" : "password"}
          value={text}
        />
        <button
          aria-label={shown ? "Hide password" : "Show password"}
          aria-pressed={shown}
          className="focus-ring relative flex size-6.5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors duration-(--duration-fast) hover:text-foreground"
          onClick={() => setShown((s) => !s)}
          type="button"
        >
          {meter && (
            <svg aria-hidden className="absolute inset-0 size-full -rotate-90" viewBox="0 0 26 26">
              <circle className="stroke-border" cx="13" cy="13" fill="none" r="11" strokeWidth="1.5" />
              <circle
                className={cn(
                  "stroke-current transition-[stroke-dashoffset,color] duration-(--duration-slow) ease-out motion-reduce:transition-none",
                  tone[score],
                )}
                cx="13"
                cy="13"
                fill="none"
                r="11"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - fill)}
                strokeLinecap="round"
                strokeWidth="1.5"
              />
            </svg>
          )}
          {shown ? <EyeOffIcon className="size-3.5" variant="stroke" /> : <EyeIcon className="size-3.5" variant="stroke" />}
        </button>
      </div>
      {meter && (
        <p aria-live="polite" className="flex items-baseline justify-between gap-3 text-xs" id={hintId}>
          <span className="text-muted-foreground">{hint}</span>
          {text && <span className={cn("shrink-0 font-medium", tone[score])}>{label[score]}</span>}
        </p>
      )}
    </div>
  );
}
