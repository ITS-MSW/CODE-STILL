"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CodeEntry } from "@/components/base/code-entry";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { ArrowLeftIcon, CheckIcon, KeyRoundIcon, ShieldCheckIcon, SmartphoneIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { RadioCard, RadioCardContent, RadioCardDescription, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SsoOrg {
  domain: string;
  name: string;
  provider: string;
}

export interface SignInFlowProps {
  /** Companies that sign in through their own identity provider. */
  orgs: SsoOrg[];
  /** Other domains people often mean, to catch typos like gmial.com. */
  commonDomains?: string[];
  onSendCode: (email: string) => Promise<void>;
  onVerify: (code: string) => Promise<boolean>;
  onSso?: (org: SsoOrg, email: string) => void;
  /** Offer to add a second step after the first sign-in. */
  offerTwoStep?: boolean;
  /** Where people land, for the last line. */
  destination: string;
  className?: string;
}

type Step = "email" | "sso" | "code" | "two-step" | "done";
const ORDER: Step[] = ["email", "sso", "code", "two-step", "done"];
const COMMON = ["gmail.com", "outlook.com", "icloud.com", "yahoo.com", "proton.me"];

/** Edit distance, for "did you mean". Small inputs only. */
function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length];
}

/** Measures its child so the card can ease between step heights. */
function useHeight() {
  const ref = React.useRef<HTMLDivElement>(null);
  const [height, setHeight] = React.useState<number | "auto">("auto");
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Border box, so the padding is counted too.
    const ro = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize[0]?.blockSize ?? entry.target.getBoundingClientRect().height));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, height] as const;
}

/**
 * Sign-in as one card that changes shape instead of changing pages. It
 * reads the email as you type: a company domain that uses single sign-on
 * turns the button into "Continue with Okta" before you press anything,
 * and a domain that looks like a typo gets a one-tap fix. Everyone else
 * gets a code by email, then an optional second step, then a welcome.
 */
export function SignInFlow({
  orgs,
  commonDomains = COMMON,
  onSendCode,
  onVerify,
  onSso,
  offerTwoStep = true,
  destination,
  className,
}: SignInFlowProps) {
  const [step, setStep] = React.useState<Step>("email");
  const [direction, setDirection] = React.useState(1);
  const [email, setEmail] = React.useState("");
  const [method, setMethod] = React.useState("app");
  const [sending, setSending] = React.useState(false);
  const [ref, height] = useHeight();
  const reduce = useReducedMotion();

  const domain = email.includes("@") ? email.split("@")[1].toLowerCase() : "";
  const valid = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email);
  const org = orgs.find((o) => o.domain === domain);
  const known = [...orgs.map((o) => o.domain), ...commonDomains];
  const suggestion = domain.includes(".") && !org && !known.includes(domain) ? known.find((d) => distance(d, domain) <= 2) : undefined;

  const go = (next: Step) => {
    setDirection(ORDER.indexOf(next) > ORDER.indexOf(step) ? 1 : -1);
    setStep(next);
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    if (org) {
      go("sso");
      onSso?.(org, email);
      return;
    }
    setSending(true);
    await onSendCode(email);
    setSending(false);
    go("code");
  };

  const slide = reduce ? 0 : 16;
  const views: Record<Step, React.ReactNode> = {
    code: (
      <div className="flex flex-col gap-4">
        <Header icon={<KeyRoundIcon className="size-5" />} line={<>We sent a code to <span className="font-medium text-foreground">{email}</span></>} title="Check your email" />
        <CodeEntry
          aria-label="Sign-in code"
          onResend={() => onSendCode(email)}
          onVerify={async (code) => {
            const ok = await onVerify(code);
            if (ok) setTimeout(() => go(offerTwoStep ? "two-step" : "done"), 700);
            return ok;
          }}
        />
        <BackLink onClick={() => go("email")}>Use a different email</BackLink>
      </div>
    ),
    done: (
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <motion.span
          animate={{ scale: 1 }}
          className="flex size-12 items-center justify-center rounded-full bg-success/15 text-success"
          initial={{ scale: reduce ? 1 : 0.6 }}
          transition={{ bounce: 0.4, duration: 0.5, type: "spring" }}
        >
          <CheckIcon className="size-6" variant="stroke" />
        </motion.span>
        <div className="flex flex-col gap-1">
          <p className="font-medium">You're in</p>
          <p className="text-muted-foreground text-sm">Taking you to {destination}</p>
        </div>
        <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
          <motion.div
            animate={{ scaleX: 1 }}
            className="h-full origin-left bg-chart-1"
            initial={{ scaleX: 0 }}
            transition={{ duration: reduce ? 0 : 1.6, ease: ease.inOut }}
          />
        </div>
      </div>
    ),
    email: (
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <Header line="Members, staff and partners sign in here" title="Sign in to Meridian" />
        <Field>
          <FieldLabel>Work email</FieldLabel>
          <Input autoCapitalize="none" autoComplete="email" inputMode="email" onChange={(event) => setEmail(event.target.value.trim())} placeholder="you@company.com" spellCheck={false} value={email} />
        </Field>
        <AnimatePresence initial={false}>
          {(org || suggestion) && (
            <motion.div
              animate={{ height: "auto", opacity: 1 }}
              className="-mt-2 overflow-hidden"
              exit={{ height: 0, opacity: 0 }}
              initial={{ height: 0, opacity: 0 }}
              transition={{ duration: reduce ? 0 : duration.base, ease: ease.out }}
            >
              {org ? (
                <div className="flex items-center gap-2.5 rounded-lg border bg-muted/40 px-3 py-2 text-xs">
                  <GradientAvatar name={org.name} shape="square" size="sm" />
                  <span>
                    <span className="font-medium">{org.name}</span> <span className="text-muted-foreground">signs in with {org.provider}</span>
                  </span>
                </div>
              ) : (
                <button
                  className="text-left text-muted-foreground text-xs transition-colors hover:text-foreground"
                  onClick={() => setEmail(`${email.split("@")[0]}@${suggestion}`)}
                  type="button"
                >
                  Did you mean <span className="font-medium text-foreground underline decoration-chart-1 underline-offset-2">@{suggestion}</span>?
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <Button className="relative overflow-hidden" disabled={!valid || sending} type="submit">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2"
              exit={{ opacity: 0, y: reduce ? 0 : -10 }}
              initial={{ opacity: 0, y: reduce ? 0 : 10 }}
              key={org ? org.provider : "code"}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              {org ? `Continue with ${org.provider}` : sending ? "Sending a code…" : "Email me a code"}
            </motion.span>
          </AnimatePresence>
        </Button>
      </form>
    ),
    sso: (
      <div className="flex flex-col items-center gap-4 py-3 text-center">
        {org && <GradientAvatar className="animate-pulse" name={org.name} shape="square" size="lg" />}
        <div className="flex flex-col gap-1">
          <p className="font-medium">Opening {org?.provider}</p>
          <p className="text-muted-foreground text-sm">{org?.name} manages your sign-in. Finish there and you'll come straight back.</p>
        </div>
        <BackLink onClick={() => go("email")}>Not {org?.name}? Use another email</BackLink>
      </div>
    ),
    "two-step": (
      <div className="flex flex-col gap-4">
        <Header icon={<ShieldCheckIcon className="size-5" />} line="One more check when you sign in on a new device. It takes a minute now." title="Add a second step?" />
        <RadioGroup className="gap-2" onValueChange={(v) => setMethod(String(v))} value={method}>
          <RadioCard value="app">
            <RadioCardContent>
              <RadioCardTitle>Authenticator app</RadioCardTitle>
              <RadioCardDescription>Works offline, the safer choice</RadioCardDescription>
            </RadioCardContent>
            <KeyRoundIcon className="size-4 text-muted-foreground" />
          </RadioCard>
          <RadioCard value="sms">
            <RadioCardContent>
              <RadioCardTitle>Text message</RadioCardTitle>
              <RadioCardDescription>A code to your phone each time</RadioCardDescription>
            </RadioCardContent>
            <SmartphoneIcon className="size-4 text-muted-foreground" />
          </RadioCard>
        </RadioGroup>
        <div className="flex justify-between gap-2">
          <Button onClick={() => go("done")} variant="ghost">
            Not now
          </Button>
          <Button onClick={() => go("done")}>Set it up</Button>
        </div>
      </div>
    ),
  };

  return (
    <motion.div
      animate={{ height }}
      className={cn("overflow-hidden rounded-2xl border bg-card shadow-sm", className)}
      transition={{ duration: reduce ? 0 : duration.slow, ease: ease.out }}
    >
      <div className="p-6" ref={ref}>
        <AnimatePresence custom={direction} initial={false} mode="popLayout">
          <motion.div
            animate={{ filter: "blur(0px)", opacity: 1, x: 0 }}
            exit={{ filter: reduce ? "none" : "blur(2px)", opacity: 0, x: -slide * direction }}
            initial={{ filter: reduce ? "none" : "blur(2px)", opacity: 0, x: slide * direction }}
            key={step}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            {views[step]}
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

function Header({ title, line, icon }: { title: string; line: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      {icon && <span className="mb-1 flex size-9 items-center justify-center rounded-lg bg-muted text-chart-1">{icon}</span>}
      <h2 className="font-semibold text-lg tracking-tight">{title}</h2>
      <p className="text-muted-foreground text-sm">{line}</p>
    </div>
  );
}

function BackLink({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button className="flex items-center gap-1.5 self-start text-muted-foreground text-xs transition-colors hover:text-foreground" onClick={onClick} type="button">
      <ArrowLeftIcon className="size-3.5" variant="stroke" />
      {children}
    </button>
  );
}
