"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CircleAlertIcon, MinusIcon, PlusIcon } from "@/components/base/icons";
import { Field, FieldLabel } from "@/components/base/field";
import { Slider, SliderValue } from "@/components/base/slider";
import { Switch } from "@/components/base/switch";
import { spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface QuoteLine {
  id: string;
  name: string;
  unit: string;
  /** Price per unit, per month. */
  price: number;
  /** What one unit costs Meridian, per month. */
  cost: number;
  quantity: number;
  /** Lines the member can leave out. */
  optional?: boolean;
}

export interface QuoteComposerProps {
  currency: string;
  customer: string;
  contact: string;
  reference: string;
  lines: QuoteLine[];
  /** 0 to 1: below this margin, a manager has to approve the quote. */
  floor: number;
  /** Who approves quotes under the floor. */
  approver: string;
  className?: string;
}

/**
 * A quote written next to the page the member will read. Change
 * quantities, leave optional lines out and slide the discount: the page
 * updates as you go, and the margin meter shows how close you are to the
 * floor. Under it, sending becomes a request for approval.
 */
export function QuoteComposer({ currency, customer, contact, reference, lines: initial, floor, approver, className }: QuoteComposerProps) {
  const [lines, setLines] = React.useState(initial);
  const [off, setOff] = React.useState<Set<string>>(() => new Set());
  const [discount, setDiscount] = React.useState(0.08);
  const [status, setStatus] = React.useState<"draft" | "sent" | "asked">("draft");
  const reduce = useReducedMotion();
  const money = (n: number) => `${currency}${Math.round(n).toLocaleString("en-US")}`;

  const kept = lines.filter((l) => !off.has(l.id));
  const list = kept.reduce((n, l) => n + l.price * l.quantity, 0);
  const cost = kept.reduce((n, l) => n + l.cost * l.quantity, 0);
  const total = list * (1 - discount);
  const margin = total > 0 ? (total - cost) / total : 0;
  const under = margin < floor;
  // The largest discount that keeps the margin at the floor.
  const ceiling = list > 0 ? Math.max(0, 1 - cost / (list * (1 - floor))) : 0;

  const setQuantity = (id: string, by: number) =>
    setLines((all) => all.map((l) => (l.id === id ? { ...l, quantity: Math.max(1, l.quantity + by) } : l)));

  return (
    <div className={cn("grid items-start gap-5 rounded-2xl border bg-background p-5 lg:grid-cols-[1fr_24rem]", className)}>
      <section className="flex flex-col gap-4">
        <header>
          <h1 className="font-semibold text-lg tracking-tight">Quote for {customer}</h1>
          <p className="text-muted-foreground text-sm">
            {reference} · monthly · {status === "draft" ? "draft" : status === "sent" ? `sent to ${contact}` : `waiting for ${approver}`}
          </p>
        </header>

        <ul className="flex flex-col rounded-xl border bg-card">
          {lines.map((l) => {
            const isOff = off.has(l.id);
            return (
              <li className={cn("flex items-center gap-3 border-b px-3 py-2.5 last:border-b-0", isOff && "opacity-50")} key={l.id}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-medium text-sm">{l.name}</span>
                  <span className="text-muted-foreground text-xs">
                    {money(l.price)} per {l.unit}
                  </span>
                </span>
                <span aria-label={`${l.name} quantity`} className="flex items-center gap-1" role="group">
                  <Button aria-label={`Fewer ${l.unit}s`} disabled={isOff || l.quantity <= 1} onClick={() => setQuantity(l.id, -1)} size="icon-xs" variant="ghost">
                    <MinusIcon variant="stroke" />
                  </Button>
                  <span className="w-6 text-center text-sm tabular-nums">{l.quantity}</span>
                  <Button aria-label={`More ${l.unit}s`} disabled={isOff} onClick={() => setQuantity(l.id, 1)} size="icon-xs" variant="ghost">
                    <PlusIcon variant="stroke" />
                  </Button>
                </span>
                <span className="w-20 text-right text-sm tabular-nums">{money(l.price * l.quantity)}</span>
                <span className="w-9">
                  {l.optional && (
                    <Switch
                      aria-label={`Include ${l.name}`}
                      checked={!isOff}
                      onCheckedChange={(on) =>
                        setOff((o) => {
                          const next = new Set(o);
                          if (on) next.delete(l.id);
                          else next.add(l.id);
                          return next;
                        })
                      }
                    />
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <Field>
            <Slider
              format={{ maximumFractionDigits: 0, style: "percent" }}
              max={0.3}
              onValueChange={(v) => setDiscount(typeof v === "number" ? v : (v[0] ?? 0))}
              step={0.01}
              value={discount}
            >
              <div className="flex items-center justify-between text-sm">
                <FieldLabel>Discount</FieldLabel>
                <SliderValue />
              </div>
            </Slider>
          </Field>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Margin</span>
              <span className={cn("font-medium tabular-nums", under ? "text-warning" : "text-success")}>{Math.round(margin * 100)}%</span>
            </div>
            <div className="relative h-2 rounded-full bg-muted">
              <motion.div
                animate={{ width: `${Math.max(0, Math.min(1, margin)) * 100}%` }}
                className={cn("h-full rounded-full", under ? "bg-warning" : "bg-success")}
                initial={false}
                transition={reduce ? { duration: 0 } : spring.snappy}
              />
              <span aria-hidden className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ left: `${floor * 100}%` }} />
            </div>
            <p className="text-muted-foreground text-xs">
              The floor is {Math.round(floor * 100)}%. Up to {Math.round(ceiling * 100)}% off stays above it.
            </p>
          </div>
        </div>
      </section>

      <aside aria-label="The quote as the member sees it" className="flex flex-col gap-4 rounded-xl border bg-card p-6 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">Quote {reference}</p>
            <p className="font-semibold text-xl tracking-tight">Meridian Works</p>
          </div>
          <div className="text-right text-xs">
            <p className="text-muted-foreground">For</p>
            <p className="font-medium">{customer}</p>
            <p className="text-muted-foreground">{contact}</p>
          </div>
        </div>
        <ul className="flex flex-col gap-1.5 border-t pt-3 text-sm">
          <AnimatePresence initial={false}>
            {kept.map((l) => (
              <motion.li
                animate={{ height: "auto", opacity: 1 }}
                className="flex justify-between gap-3 overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                key={l.id}
                transition={spring.snappy}
              >
                <span>
                  {l.quantity} × {l.name}
                </span>
                <span className="tabular-nums">{money(l.price * l.quantity)}</span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <dl className="flex flex-col gap-1 border-t pt-3 text-sm">
          {discount > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <dt>Discount, {Math.round(discount * 100)}%</dt>
              <dd className="tabular-nums">−{money(list * discount)}</dd>
            </div>
          )}
          <div className="flex justify-between font-semibold text-base">
            <dt>Per month</dt>
            <dd className="tabular-nums">{money(total)}</dd>
          </div>
        </dl>

        <div className="flex flex-col gap-2 border-t pt-4">
          {under && status === "draft" && (
            <p className="flex items-center gap-2 text-warning text-xs">
              <CircleAlertIcon className="size-3.5 shrink-0" /> Under the floor, so {approver.split(" ")[0]} approves it first.
              <GradientAvatar className="ml-auto" name={approver} size="sm" />
            </p>
          )}
          <CaesuraButton
            className="self-end"
            done={under ? `Sent to ${approver.split(" ")[0]}` : `Sent to ${contact.split(" ")[0]}`}
            key={under ? "ask" : "send"}
            onAct={() => setStatus(under ? "asked" : "sent")}
            onUndo={() => setStatus("draft")}
            pending="Sending"
          >
            {under ? `Ask ${approver.split(" ")[0]} to approve` : `Send to ${contact.split(" ")[0]}`}
          </CaesuraButton>
        </div>
      </aside>
    </div>
  );
}
