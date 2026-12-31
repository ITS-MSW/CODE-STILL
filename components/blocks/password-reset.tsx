"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Field, FieldLabel } from "@/components/base/field";
import { CheckIcon, ExternalLinkIcon, MailIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { PasswordField, scorePassword } from "@/components/base/password-field";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface PasswordResetProps {
  onRequest: (email: string) => Promise<void>;
  onSave: (password: string) => Promise<void>;
  /** Mail apps to offer a shortcut to, by the email's domain. */
  inboxes?: Record<string, { name: string; url: string }>;
  className?: string;
}

const INBOXES: Record<string, { name: string; url: string }> = {
  "gmail.com": { name: "Gmail", url: "https://mail.google.com" },
  "outlook.com": { name: "Outlook", url: "https://outlook.live.com" },
  "proton.me": { name: "Proton Mail", url: "https://mail.proton.me" },
};
const WAIT = 30;

/**
 * A reset in three short beats that each point at the next thing to do.
 * After the request, the card offers a straight link to your inbox when
 * it knows your mail provider, and counts down to when you can ask again.
 * The new password gets the strength ring, and the confirm field turns
 * green as soon as the two match, not after you press Save.
 */
export function PasswordReset({ onRequest, onSave, inboxes = INBOXES, className }: PasswordResetProps) {
  const [step, setStep] = React.useState<"ask" | "sent" | "new" | "saved">("ask");
  const [email, setEmail] = React.useState("");
  const [left, setLeft] = React.useState(WAIT);
  const [password, setPassword] = React.useState("");
  const [again, setAgain] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const reduce = useReducedMotion();
  const inbox = inboxes[email.split("@")[1]?.toLowerCase() ?? ""];
  const strong = scorePassword(password).score >= 3;
  const match = again.length > 0 && again === password;

  React.useEffect(() => {
    if (step !== "sent" || left <= 0) return;
    const id = setTimeout(() => setLeft((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [step, left]);

  const request = async () => {
    setBusy(true);
    await onRequest(email);
    setBusy(false);
    setLeft(WAIT);
    setStep("sent");
  };

  return (
    <div className={cn("overflow-hidden rounded-2xl border bg-card p-6 shadow-sm", className)}>
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4"
          exit={{ opacity: 0, y: reduce ? 0 : -6 }}
          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
          key={step}
          transition={{ duration: duration.base, ease: ease.out }}
        >
          {step === "ask" && (
            <form
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                request();
              }}
            >
              <div className="flex flex-col gap-1.5">
                <h2 className="font-semibold text-lg tracking-tight">Reset your password</h2>
                <p className="text-muted-foreground text-sm">We'll email you a link that works for 30 minutes.</p>
              </div>
              <Field>
                <FieldLabel>Email</FieldLabel>
                <Input autoCapitalize="none" autoComplete="email" onChange={(event) => setEmail(event.target.value.trim())} placeholder="you@company.com" spellCheck={false} type="email" value={email} />
              </Field>
              <Button disabled={!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email) || busy} type="submit">
                {busy ? "Sending…" : "Send the link"}
              </Button>
            </form>
          )}
          {step === "sent" && (
            <>
              <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-chart-1">
                <MailIcon className="size-5" />
              </span>
              <div className="flex flex-col gap-1.5">
                <h2 className="font-semibold text-lg tracking-tight">Check your inbox</h2>
                <p className="text-muted-foreground text-sm">
                  If <span className="text-foreground">{email}</span> has an account, the link is on its way.
                </p>
              </div>
              {inbox && (
                <Button render={<a href={inbox.url} rel="noreferrer" target="_blank" />} variant="outline">
                  Open {inbox.name} <ExternalLinkIcon variant="stroke" />
                </Button>
              )}
              <div className="flex items-center justify-between text-xs">
                <button
                  className="text-muted-foreground transition-colors hover:text-foreground disabled:hover:text-muted-foreground"
                  disabled={left > 0}
                  onClick={request}
                  type="button"
                >
                  {left > 0 ? `Send again in ${left}s` : "Send again"}
                </button>
                {/* In the demo, stand in for clicking the emailed link. */}
                <button className="text-chart-1 transition-opacity hover:opacity-80" onClick={() => setStep("new")} type="button">
                  I have the link
                </button>
              </div>
            </>
          )}
          {step === "new" && (
            <form
              className="flex flex-col gap-4"
              onSubmit={async (event) => {
                event.preventDefault();
                setBusy(true);
                await onSave(password);
                setBusy(false);
                setStep("saved");
              }}
            >
              <h2 className="font-semibold text-lg tracking-tight">Choose a new password</h2>
              <Field>
                <FieldLabel>New password</FieldLabel>
                <PasswordField autoComplete="new-password" meter onValueChange={setPassword} value={password} />
              </Field>
              <Field>
                <FieldLabel>Type it again</FieldLabel>
                <div className="relative">
                  <Input
                    autoComplete="new-password"
                    className={cn("pr-9 transition-[border-color]", match && "border-success")}
                    onChange={(event) => setAgain(event.target.value)}
                    type="password"
                    value={again}
                  />
                  <CheckIcon
                    className={cn(
                      "absolute top-1/2 right-3 size-4 -translate-y-1/2 text-success transition-[opacity,scale] duration-(--duration-base)",
                      match ? "scale-100 opacity-100" : "scale-50 opacity-0",
                    )}
                    variant="stroke"
                  />
                </div>
              </Field>
              <Button disabled={!strong || !match || busy} type="submit">
                {busy ? "Saving…" : "Save password"}
              </Button>
            </form>
          )}
          {step === "saved" && (
            <div className="flex flex-col items-center gap-2 py-4 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-success/15 text-success">
                <CheckIcon className="size-6" variant="stroke" />
              </span>
              <p className="font-medium">Password saved</p>
              <p className="text-muted-foreground text-sm">Other devices were signed out, just in case.</p>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
