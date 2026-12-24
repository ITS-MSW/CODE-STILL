"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CodeEntry } from "@/components/base/code-entry";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, ChevronLeftIcon, MinusIcon, PlusIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { RadioCard, RadioCardContent, RadioCardDescription, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { TagInput } from "@/components/base/tag-input";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SetupLocation {
  id: string;
  name: string;
  note: string;
}

export interface AccountSetupProps {
  host: string;
  locations: SetupLocation[];
  /** The code the demo accepts. */
  code: string;
  className?: string;
}

const STEPS = ["Account", "Verify", "Company", "Team"] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A new member company gets set up in four steps: an account, the emailed
 * code, the company and where it sits, then the people to invite. Steps
 * slide in the direction you move, and the summary builds as you go.
 */
export function AccountSetup({ host, locations, code, className }: AccountSetupProps) {
  const [step, setStep] = React.useState(0);
  const [dir, setDir] = React.useState(1);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [location, setLocation] = React.useState(locations[0]?.id ?? "");
  const [seats, setSeats] = React.useState(4);
  const [invites, setInvites] = React.useState<string[]>([]);
  const reduce = useReducedMotion();

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
  };
  const can = [name.trim() && EMAIL.test(email), false, company.trim(), true][step];

  const slide = {
    animate: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -24 }),
    initial: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 24 }),
  };

  return (
    <div className={cn("grid min-h-[30rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[1fr_16rem]", className)}>
      <div className="flex flex-col p-6 sm:p-8">
        <ol aria-label="Steps" className="mb-8 flex items-center gap-2">
          {STEPS.map((s, i) => (
            <li className="flex items-center gap-2" key={s}>
              <span
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "flex size-5 items-center justify-center rounded-full border font-mono text-2xs transition-colors",
                  i < step || step === 4 ? "border-primary bg-primary text-primary-foreground" : i === step ? "border-foreground text-foreground" : "text-muted-foreground",
                )}
              >
                {i < step || step === 4 ? <CheckIcon className="size-3" variant="stroke" /> : i + 1}
              </span>
              <span className={cn("text-xs max-sm:hidden", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
              {i < STEPS.length - 1 && <span className={cn("h-px w-6 transition-colors", i < step ? "bg-primary" : "bg-border")} />}
            </li>
          ))}
        </ol>

        <div className="relative flex-1">
          <AnimatePresence custom={dir} initial={false} mode="wait">
            <motion.form
              animate="animate"
              className="flex max-w-sm flex-col gap-4"
              custom={dir}
              exit="exit"
              initial="initial"
              key={step}
              onSubmit={(event) => {
                event.preventDefault();
                if (can) go(step + 1);
              }}
              transition={{ duration: 0.2 }}
              variants={slide}
            >
              {step === 0 && (
                <>
                  <h1 className="font-semibold text-xl tracking-tight">Join {host}</h1>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Your name</FieldLabel>
                    <Input autoComplete="name" onChange={(e) => setName(e.target.value)} value={name} />
                  </Field>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Work email</FieldLabel>
                    <Input autoComplete="email" onChange={(e) => setEmail(e.target.value)} type="email" value={email} />
                  </Field>
                </>
              )}
              {step === 1 && (
                <>
                  <h1 className="font-semibold text-xl tracking-tight">Check your email</h1>
                  <p className="text-muted-foreground text-sm">
                    Code sent to <span className="text-foreground">{email}</span>
                  </p>
                  {/* The code field takes focus as the step opens, so the code can be typed or pasted straight away. */}
                  <div ref={(el) => el?.querySelector("input")?.focus()}>
                  <CodeEntry
                    className="items-start"
                    onResend={() => {}}
                    onVerify={async (value) => {
                      await new Promise((r) => setTimeout(r, 500));
                      const ok = value === code;
                      if (ok) setTimeout(() => go(2), 700);
                      return ok;
                    }}
                  />
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <h1 className="font-semibold text-xl tracking-tight">Your company</h1>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Company name</FieldLabel>
                    <Input autoComplete="organization" onChange={(e) => setCompany(e.target.value)} value={company} />
                  </Field>
                  <RadioGroup aria-label="Location" className="gap-2" onValueChange={(v) => setLocation(v as string)} value={location}>
                    {locations.map((l) => (
                      <RadioCard key={l.id} value={l.id}>
                        <RadioCardContent>
                          <RadioCardTitle>{l.name}</RadioCardTitle>
                          <RadioCardDescription>{l.note}</RadioCardDescription>
                        </RadioCardContent>
                      </RadioCard>
                    ))}
                  </RadioGroup>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Seats</span>
                    <span className="flex items-center gap-1">
                      <Button aria-label="Fewer seats" disabled={seats <= 1} onClick={() => setSeats((s) => s - 1)} size="icon-sm" type="button" variant="outline">
                        <MinusIcon variant="stroke" />
                      </Button>
                      <span className="w-8 text-center font-mono text-sm tabular-nums">{seats}</span>
                      <Button aria-label="More seats" onClick={() => setSeats((s) => s + 1)} size="icon-sm" type="button" variant="outline">
                        <PlusIcon variant="stroke" />
                      </Button>
                    </span>
                  </div>
                </>
              )}
              {step === 3 && (
                <>
                  <h1 className="font-semibold text-xl tracking-tight">Invite your team</h1>
                  <TagInput aria-label="Emails to invite" onValueChange={setInvites} placeholder="Paste or type emails" validate={(e) => (EMAIL.test(e) ? undefined : "Not an email")} value={invites} />
                  <p className="text-muted-foreground text-xs">
                    {seats} seats · {Math.max(0, seats - 1 - invites.length)} left after these
                  </p>
                </>
              )}
              {step === 4 && (
                <motion.div animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-start gap-3" initial={reduce ? false : { opacity: 0, scale: 0.97 }} transition={spring.smooth}>
                  <span className="flex size-10 items-center justify-center rounded-full bg-success/15 text-success">
                    <CheckIcon className="size-5" variant="stroke" />
                  </span>
                  <h1 className="font-semibold text-xl tracking-tight">{company} is set up</h1>
                  <p className="text-muted-foreground text-sm">
                    {invites.length ? `${invites.length} invites sent.` : "No invites yet."} Your badge is ready at the {locations.find((l) => l.id === location)?.name} front desk.
                  </p>
                </motion.div>
              )}

              {step !== 1 && step < 4 && (
                <div className="mt-2 flex items-center gap-2">
                  {step > 0 && (
                    <Button onClick={() => go(step - 1)} type="button" variant="ghost">
                      <ChevronLeftIcon variant="stroke" /> Back
                    </Button>
                  )}
                  <Button className="ml-auto" disabled={!can} type="submit">
                    {step === 3 ? (invites.length ? `Send ${invites.length} ${invites.length === 1 ? "invite" : "invites"}` : "Skip for now") : "Continue"}
                  </Button>
                </div>
              )}
              {step === 1 && (
                <Button className="self-start" onClick={() => go(0)} type="button" variant="ghost">
                  <ChevronLeftIcon variant="stroke" /> Change email
                </Button>
              )}
            </motion.form>
          </AnimatePresence>
        </div>
      </div>

      <aside aria-label="Summary" className="flex flex-col gap-3 border-l bg-sunken p-5 max-md:hidden">
        <AnimatePresence initial={false}>
          {name && (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5" initial={reduce ? false : { opacity: 0, y: 6 }} key="you" layout>
              <GradientAvatar name={name} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-medium text-sm">{name}</p>
                <p className="truncate text-muted-foreground text-xs">{email || " "}</p>
              </div>
            </motion.div>
          )}
          {step >= 2 && company && (
            <motion.dl animate={{ opacity: 1, y: 0 }} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t pt-3 text-xs" initial={reduce ? false : { opacity: 0, y: 6 }} key="company" layout>
              <dt className="text-muted-foreground">Company</dt>
              <dd className="truncate text-right">{company}</dd>
              <dt className="text-muted-foreground">Location</dt>
              <dd className="text-right">{locations.find((l) => l.id === location)?.name}</dd>
              <dt className="text-muted-foreground">Seats</dt>
              <dd className="text-right tabular-nums">{seats}</dd>
            </motion.dl>
          )}
          {invites.length > 0 && (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex flex-wrap gap-1 border-t pt-3" initial={reduce ? false : { opacity: 0, y: 6 }} key="team" layout>
              {invites.map((i) => (
                <GradientAvatar key={i} name={i} size="sm" title={i} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
    </div>
  );
}
