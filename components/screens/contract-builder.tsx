"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, MinusIcon, PlusIcon } from "@/components/base/icons";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface ContractPlan {
  id: string;
  name: string;
  perSeat: number;
  note: string;
}

export interface ContractTerm {
  months: number;
  /** 0 to 1, taken off every month for committing this long. */
  discount: number;
}

export interface ContractSigner {
  name: string;
  role: string;
}

export interface ContractBuilderProps {
  currency: string;
  customer: string;
  location: string;
  /** Month names in order, starting with the contract's first month. Repeats as needed. */
  months: string[];
  plans: ContractPlan[];
  terms: ContractTerm[];
  seats: number;
  signers: ContractSigner[];
  className?: string;
}

/**
 * A membership contract you shape by moving its billing. Pick a plan, the
 * seats and the term, and every month's invoice is drawn below. Drag the
 * marker to the month the team grows and add the seats they'll need then:
 * the months after it rise and the totals follow. Send it for signature
 * with a breath you can stop.
 */
export function ContractBuilder({ currency, customer, location, months, plans, terms, seats: initialSeats, signers, className }: ContractBuilderProps) {
  const [plan, setPlan] = React.useState(plans[1]?.id ?? plans[0]?.id);
  const [term, setTerm] = React.useState(terms[1]?.months ?? terms[0]?.months ?? 12);
  const [seats, setSeats] = React.useState(initialSeats);
  const [rampAt, setRampAt] = React.useState(6);
  const [rampSeats, setRampSeats] = React.useState(4);
  const [sent, setSent] = React.useState(false);
  const track = React.useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const money = (n: number) => `${currency}${Math.round(n).toLocaleString("en-US")}`;

  const chosen = plans.find((p) => p.id === plan) ?? plans[0];
  const discount = terms.find((t) => t.months === term)?.discount ?? 0;
  const at = Math.min(rampAt, term - 1);
  const monthly = (i: number) => (seats + (i >= at ? rampSeats : 0)) * (chosen?.perSeat ?? 0) * (1 - discount);
  const bills = Array.from({ length: term }, (_, i) => monthly(i));
  const total = bills.reduce((n, b) => n + b, 0);
  const peak = Math.max(...bills, 1);
  const saved = bills.reduce((n, _, i) => n + (seats + (i >= at ? rampSeats : 0)) * (chosen?.perSeat ?? 0), 0) - total;

  const monthFromX = (clientX: number) => {
    const box = track.current?.getBoundingClientRect();
    if (!box) return at;
    return Math.min(term - 1, Math.max(1, Math.floor(((clientX - box.left) / box.width) * term)));
  };

  return (
    <div className={cn("grid items-start gap-5 rounded-2xl border bg-background p-5 lg:grid-cols-[19rem_1fr]", className)}>
      <section className="flex flex-col gap-5">
        <header>
          <h1 className="font-semibold text-lg tracking-tight">{customer}</h1>
          <p className="text-muted-foreground text-sm">New membership at {location}</p>
        </header>

        <div aria-label="Plan" className="flex flex-col gap-2" role="radiogroup">
          {plans.map((p) => (
            <button
              aria-checked={plan === p.id}
              className={cn(
                "focus-ring flex items-start justify-between gap-3 rounded-xl border bg-card p-3 text-left transition-[border-color,box-shadow] duration-(--duration-fast)",
                plan === p.id ? "border-primary shadow-xs ring-2 ring-primary/15" : "hover:border-border-strong",
              )}
              key={p.id}
              onClick={() => setPlan(p.id)}
              role="radio"
              type="button"
            >
              <span className="flex flex-col">
                <span className="font-medium text-sm">{p.name}</span>
                <span className="text-muted-foreground text-xs">{p.note}</span>
              </span>
              <span className="shrink-0 text-right text-sm tabular-nums">
                {money(p.perSeat)}
                <span className="block text-muted-foreground text-xs">per seat</span>
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm">Seats from the start</span>
          <Stepper label="seats" onChange={setSeats} value={seats} min={1} />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-sm">Term</span>
          <SegmentedControl aria-label="Term" onValueChange={(v) => v && setTerm(Number(v))} value={String(term)}>
            {terms.map((t) => (
              <SegmentedControlItem key={t.months} value={String(t.months)}>
                {t.months / 12} {t.months === 12 ? "year" : "years"}{t.discount > 0 && <span className="text-muted-foreground text-xs">−{Math.round(t.discount * 100)}%</span>}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-xl border bg-card p-4">
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <Fact label="First month" value={money(bills[0] ?? 0)} />
          <Fact label={`From ${months[at % months.length]}`} value={money(bills[at] ?? 0)} />
          <Fact label="Contract value" value={money(total)} />
          <Fact label="Saved by the term" tone={saved > 0 ? "text-success" : undefined} value={money(saved)} />
        </dl>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium text-sm">Billing, month by month</p>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Add from {months[at % months.length]}</span>
              <Stepper label="seats added later" onChange={setRampSeats} value={rampSeats} min={0} />
            </div>
          </div>
          {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- dragging is a pointer extra; the marker is a keyboard slider */}
          <div
            className="relative flex h-44 cursor-ew-resize touch-none select-none items-end gap-px pt-8"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              setRampAt(monthFromX(event.clientX));
            }}
            onPointerMove={(event) => {
              if (event.buttons) setRampAt(monthFromX(event.clientX));
            }}
            ref={track}
          >
            {bills.map((b, i) => (
              <motion.div
                animate={{ height: `${(b / peak) * 100}%` }}
                className={cn("flex-1 rounded-t-[3px]", i >= at && rampSeats > 0 ? "bg-chart-1" : "bg-chart-1/45")}
                initial={false}
                // oxlint-disable-next-line react/no-array-index-key -- a month's place is its identity
                key={i}
                title={`${months[i % months.length]}: ${money(b)}`}
                transition={reduce ? { duration: 0 } : spring.snappy}
              />
            ))}
            <motion.div
              animate={{ left: `${(at / term) * 100}%` }}
              aria-label="Month the extra seats start"
              aria-valuemax={term - 1}
              aria-valuemin={1}
              aria-valuenow={at}
              aria-valuetext={months[at % months.length]}
              className="focus-ring absolute inset-y-0 z-10 -ml-px w-0.5 cursor-ew-resize rounded-full bg-foreground"
              initial={false}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") setRampAt(Math.min(term - 1, at + 1));
                if (event.key === "ArrowLeft") setRampAt(Math.max(1, at - 1));
              }}
              role="slider"
              tabIndex={0}
              transition={reduce ? { duration: 0 } : spring.snappy}
            >
              <span className="absolute -top-0.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-foreground px-2 py-0.5 font-medium text-2xs text-background">
                +{rampSeats} in {months[at % months.length]}
              </span>
            </motion.div>
          </div>
          <div className="flex justify-between font-mono text-2xs text-muted-foreground">
            <span>{months[0]} · month 1</span>
            <span>
              {months[(term - 1) % months.length]} · month {term}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <ul className="flex flex-col gap-1.5">
            {signers.map((s, i) => (
              <li className="flex items-center gap-2 text-sm" key={s.name}>
                <GradientAvatar name={s.name} size="sm" />
                <span>{s.name}</span>
                <span className="text-muted-foreground text-xs">{s.role}</span>
                {sent && (
                  <span className={cn("flex items-center gap-1 text-xs", i === 0 ? "text-success" : "text-muted-foreground")}>
                    {i === 0 ? <CheckIcon className="size-3" variant="stroke" /> : null}
                    {i === 0 ? "Signed" : "Waiting"}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <CaesuraButton done="Sent for signature" onAct={() => setSent(true)} onUndo={() => setSent(false)} pending="Sending">
            Send for signature
          </CaesuraButton>
        </div>
      </section>
    </div>
  );
}

function Fact({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className={cn("font-semibold text-lg tabular-nums tracking-tight", tone)}>{value}</dd>
    </div>
  );
}

function Stepper({ value, onChange, min, label }: { value: number; onChange: (n: number) => void; min: number; label: string }) {
  return (
    <div aria-label={label} className="flex items-center gap-1" role="group">
      <Button aria-label={`Fewer ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} size="icon-sm" variant="outline">
        <MinusIcon variant="stroke" />
      </Button>
      <span aria-live="polite" className="w-8 text-center text-sm tabular-nums">
        {value}
      </span>
      <Button aria-label={`More ${label}`} onClick={() => onChange(value + 1)} size="icon-sm" variant="outline">
        <PlusIcon variant="stroke" />
      </Button>
    </div>
  );
}
