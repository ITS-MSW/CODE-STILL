"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Field, FieldDescription, FieldLabel } from "@/components/base/field";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@/components/base/icons";
import { NumberInput } from "@/components/base/number-input";
import { RadioCard, RadioCardAside, RadioCardContent, RadioCardDescription, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { SegmentedProgress } from "@/components/base/segmented-progress";
import { Switch } from "@/components/base/switch";
import { duration, ease } from "@/lib/motion";

export interface WizardPlan {
  name: string;
  description: string;
  /** Price per seat per month, in USD. */
  price: number;
}

type Billing = "monthly" | "yearly";

const STEPS = ["Plan", "Seats and billing", "Review"] as const;
const YEARLY_DISCOUNT = 0.1;
const usd = new Intl.NumberFormat("en-US", { currency: "USD", maximumFractionDigits: 0, style: "currency" });

/**
 * A three-step form for a new membership: pick a plan, set seats and
 * billing, review. The summary on the side updates as you go, and steps
 * slide in the direction you're moving.
 */
export function MembershipWizard({ company, plans }: { company: string; plans: WizardPlan[] }) {
  const reduce = useReducedMotion();
  const [step, setStep] = React.useState(0);
  const [direction, setDirection] = React.useState<1 | -1>(1);
  const [planName, setPlanName] = React.useState(plans[1]?.name ?? plans[0]?.name);
  const [seats, setSeats] = React.useState(12);
  const [billing, setBilling] = React.useState<Billing>("yearly");
  const [autoRenew, setAutoRenew] = React.useState(true);
  const [done, setDone] = React.useState(false);

  const plan = plans.find((p) => p.name === planName) ?? plans[0];
  const monthly = plan.price * seats * (billing === "yearly" ? 1 - YEARLY_DISCOUNT : 1);

  const go = (delta: 1 | -1) => {
    setDirection(delta);
    setStep((current) => Math.min(Math.max(current + delta, 0), STEPS.length - 1));
  };

  const offset = reduce ? 0 : 24;

  return (
    <div className="grid w-full overflow-hidden rounded-xl border bg-card md:grid-cols-[1fr_16rem]">
      <div className="flex min-h-[26rem] flex-col gap-5 p-5">
        <div className="grid gap-3">
          <SegmentedProgress complete={done} current={step + 1} steps={STEPS.length} />
          <div>
            <p className="text-muted-foreground text-xs">New membership for {company}</p>
            <h3 className="font-semibold text-base">{STEPS[step]}</h3>
          </div>
        </div>
        <div className="relative flex-1">
          <AnimatePresence custom={direction} initial={false} mode="popLayout">
            <motion.div
              animate={{ opacity: 1, x: 0 }}
              custom={direction}
              exit={{ opacity: 0, x: -direction * offset }}
              initial={{ opacity: 0, x: direction * offset }}
              key={step}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              {step === 0 && (
                <RadioGroup aria-label="Plan" className="gap-2" onValueChange={(value) => setPlanName(String(value))} value={planName}>
                  {plans.map((p) => (
                    <RadioCard key={p.name} value={p.name}>
                      <RadioCardContent>
                        <RadioCardTitle>{p.name}</RadioCardTitle>
                        <RadioCardDescription>{p.description}</RadioCardDescription>
                      </RadioCardContent>
                      <RadioCardAside>
                        <span className="font-medium tabular-nums">{usd.format(p.price)}</span>
                        <span className="text-2xs text-muted-foreground">per seat / mo</span>
                      </RadioCardAside>
                    </RadioCard>
                  ))}
                </RadioGroup>
              )}
              {step === 1 && (
                <div className="grid gap-4">
                  <Field className="flex-row items-center justify-between gap-4 rounded-lg border px-4 py-3">
                    <div className="grid gap-1">
                      <FieldLabel>Seats</FieldLabel>
                      <FieldDescription>People who can book desks</FieldDescription>
                    </div>
                    <NumberInput className="w-28" max={500} min={1} onValueChange={(value) => setSeats(value ?? 1)} value={seats} />
                  </Field>
                  <Field className="flex-row items-center justify-between gap-4 rounded-lg border px-4 py-3">
                    <div className="grid gap-1">
                      <FieldLabel>Billing</FieldLabel>
                      <FieldDescription>Yearly saves {YEARLY_DISCOUNT * 100}%</FieldDescription>
                    </div>
                    <SegmentedControl aria-label="Billing" onValueChange={(value) => value && setBilling(value as Billing)} value={billing}>
                      <SegmentedControlItem value="monthly">Monthly</SegmentedControlItem>
                      <SegmentedControlItem value="yearly">Yearly</SegmentedControlItem>
                    </SegmentedControl>
                  </Field>
                  <Field className="flex-row items-center justify-between gap-4 rounded-lg border px-4 py-3">
                    <div className="grid gap-1">
                      <FieldLabel>Renew automatically</FieldLabel>
                      <FieldDescription>We remind the member 30 days before</FieldDescription>
                    </div>
                    <Switch checked={autoRenew} onCheckedChange={(on) => setAutoRenew(on === true)} />
                  </Field>
                </div>
              )}
              {step === 2 && (
                <dl className="grid gap-2 rounded-lg border p-4 text-sm">
                  {[
                    ["Member", company],
                    ["Plan", plan.name],
                    ["Seats", String(seats)],
                    ["Billing", billing === "yearly" ? "Yearly" : "Monthly"],
                    ["Renewal", autoRenew ? "Automatic" : "Manual"],
                  ].map(([label, value]) => (
                    <div className="flex justify-between gap-4" key={label}>
                      <dt className="text-muted-foreground">{label}</dt>
                      <dd className="font-medium">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="flex items-center justify-between">
          <Button disabled={step === 0} onClick={() => go(-1)} size="sm" variant="ghost">
            <ArrowLeftIcon />
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => go(1)} size="sm">
              Continue
              <ArrowRightIcon />
            </Button>
          ) : (
            <Button disabled={done} onClick={() => setDone(true)} size="sm">
              <CheckIcon />
              {done ? "Membership created" : "Create membership"}
            </Button>
          )}
        </div>
      </div>
      <aside className="grid content-start gap-4 border-t bg-sunken p-5 md:border-t-0 md:border-l">
        <p className="font-medium text-muted-foreground text-xs uppercase tracking-wide">Summary</p>
        <div className="grid gap-1">
          <p className="font-medium text-sm">{plan.name}</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            {seats} {seats === 1 ? "seat" : "seats"} × {usd.format(plan.price)}
            {billing === "yearly" && ` − ${YEARLY_DISCOUNT * 100}%`}
          </p>
        </div>
        <div className="grid gap-0.5 border-t pt-4">
          <p className="text-muted-foreground text-xs">Per month</p>
          <p className="font-semibold text-2xl tabular-nums tracking-tight">{usd.format(monthly)}</p>
          <p className="text-muted-foreground text-xs tabular-nums">
            {billing === "yearly" ? `${usd.format(monthly * 12)} billed yearly` : "Billed each month"}
          </p>
        </div>
      </aside>
    </div>
  );
}
