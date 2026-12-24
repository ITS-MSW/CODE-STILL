"use client";

import * as React from "react";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import { MailIcon, MapPinIcon } from "@/components/base/icons";
import { CheckInGraph } from "@/components/charts/check-in-graph";
import { cn } from "@/lib/utils";

export interface RenewalSignal {
  label: string;
  /** How much it moves the risk, in points. Negative lowers it. */
  effect: number;
  tone: "good" | "bad";
  /** What to do about it. */
  action: string;
}

export interface MemberProfileProps {
  name: string;
  plan: string;
  location: string;
  memberSince: string;
  monthly: string;
  owner: string;
  contact: { name: string; role: string; email: string };
  desks: { paid: number; used: number };
  people: string[];
  renewal: { date: string; daysLeft: number };
  signals: RenewalSignal[];
  invoices: { id: string; amount: string; due: string; status: "paid" | "late" | "open" }[];
  checkIns: number[][];
  className?: string;
}

const BASE = 30;

/**
 * A member company at a glance, built around one question: will they
 * renew? The risk meter is made of the signals under it, each a slice
 * sized by how much it matters. Point at a signal and its slice lights
 * up with what to do about it; the rest of the profile backs it up.
 */
export function MemberProfile(props: MemberProfileProps) {
  const { name, plan, location, memberSince, monthly, owner, contact, desks, people, renewal, signals, invoices, checkIns, className } = props;
  const [focus, setFocus] = React.useState<number | null>(null);
  const risk = Math.max(0, Math.min(100, BASE + signals.reduce((n, s) => n + s.effect, 0)));
  const bad = signals.map((s, i) => ({ ...s, i })).filter((s) => s.effect > 0);
  const good = signals.map((s, i) => ({ ...s, i })).filter((s) => s.effect < 0);
  const level = risk >= 60 ? "High" : risk >= 35 ? "Some" : "Low";

  return (
    <div className={cn("flex flex-col gap-4 rounded-2xl border bg-background p-5", className)}>
      <header className="flex flex-wrap items-center gap-4">
        <GradientAvatar name={name} shape="square" size="2xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h1 className="font-semibold text-xl tracking-tight">{name}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
            <span>{plan}</span>
            <span className="flex items-center gap-1">
              <MapPinIcon className="size-3.5" />
              {location}
            </span>
            <span>Member since {memberSince}</span>
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2">
          <GradientAvatar name={contact.name} size="lg" />
          <div className="flex flex-col text-sm">
            <span>{contact.name}</span>
            <a className="flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground" href={`mailto:${contact.email}`}>
              <MailIcon className="size-3" /> {contact.role}
            </a>
          </div>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-3">
        <Fact title="Desks used">
          <span className="font-semibold text-2xl tabular-nums">
            {desks.used}
            <span className="font-normal text-base text-muted-foreground"> of {desks.paid}</span>
          </span>
          <div className="mt-1 flex gap-0.5">
            {Array.from({ length: desks.paid }, (_, i) => (
              // Desk squares are positional.
              // oxlint-disable-next-line react/no-array-index-key
              <span className={cn("h-2 flex-1 rounded-[2px]", i < desks.used ? "bg-chart-1" : "bg-muted")} key={i} />
            ))}
          </div>
        </Fact>
        <Fact title="Pays each month">
          <span className="font-semibold text-2xl tabular-nums">{monthly}</span>
          <span className="text-muted-foreground text-xs">Account owner {owner}</span>
        </Fact>
        <Fact title="Team">
          <AvatarStack max={6} names={people} size="lg" />
          <span className="text-muted-foreground text-xs">{people.length} people with badges</span>
        </Fact>
      </div>

      <section aria-label="Renewal" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="font-medium text-sm">
            Renews {renewal.date} <span className="text-muted-foreground">· in {renewal.daysLeft} days</span>
          </p>
          <p className={cn("text-sm", level === "High" ? "text-destructive" : level === "Some" ? "text-warning" : "text-success")}>
            {level} risk · {risk}/100
          </p>
        </div>
        {/* The meter is the sum of the signals: a base, then each bad signal's slice. */}
        <div className="flex h-3 overflow-hidden rounded-full bg-muted">
          <span className="h-full bg-muted-foreground/25" style={{ width: `${BASE + good.reduce((n, s) => n + s.effect, 0)}%` }} />
          {bad.map((s) => (
            <span
              className={cn(
                "h-full border-card border-l-2 transition-[opacity,background-color] duration-(--duration-fast)",
                focus === s.i ? "bg-destructive" : "bg-destructive/50",
                focus !== null && focus !== s.i && "opacity-40",
              )}
              key={s.label}
              style={{ width: `${s.effect}%` }}
            />
          ))}
        </div>
        <ul className="flex flex-col" onPointerLeave={() => setFocus(null)}>
          {signals.map((s, i) => (
            <li key={s.label}>
              <button
                className={cn("grid w-full grid-cols-[3rem_1fr] items-start gap-3 rounded-lg px-2 py-1.5 text-left transition-colors", focus === i && "bg-muted")}
                onBlur={() => setFocus(null)}
                onFocus={() => setFocus(i)}
                onPointerEnter={() => setFocus(i)}
                type="button"
              >
                <span className={cn("font-mono text-xs tabular-nums", s.tone === "bad" ? "text-destructive" : "text-success")}>
                  {s.effect > 0 ? "+" : "−"}
                  {Math.abs(s.effect)}
                </span>
                <span className="flex flex-col">
                  <span className="text-sm">{s.label}</span>
                  <span className={cn("grid text-chart-1 text-xs transition-[grid-template-rows,opacity] duration-(--duration-base)", focus === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                    <span className="overflow-hidden">→ {s.action}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-3 lg:grid-cols-[1fr_18rem]">
        <section className="rounded-xl border bg-card p-4">
          <CheckInGraph aria-label={`${name} check-ins`} start={new Date(Date.UTC(2025, 11, 29))} weeks={checkIns} />
        </section>
        <section className="flex flex-col gap-1 rounded-xl border bg-card p-3">
          <p className="px-1 pb-1 font-medium text-muted-foreground text-xs">Invoices</p>
          {invoices.map((inv) => (
            <div className="flex items-center justify-between gap-2 rounded-lg px-1 py-1.5 text-sm" key={inv.id}>
              <span className="flex flex-col">
                <span className="font-mono text-xs">{inv.id}</span>
                <span className="text-muted-foreground text-xs">Due {inv.due}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className="tabular-nums">{inv.amount}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-px text-2xs",
                    inv.status === "paid" ? "bg-success/15 text-success" : inv.status === "late" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground",
                  )}
                >
                  {inv.status === "paid" ? "Paid" : inv.status === "late" ? "Late" : "Open"}
                </span>
              </span>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

function Fact({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border bg-card p-4">
      <span className="text-muted-foreground text-xs">{title}</span>
      {children}
    </div>
  );
}
