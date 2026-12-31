"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import {
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleAlertIcon,
  CopyIcon,
  CreditCardIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareIcon,
  PinIcon,
  SearchIcon,
  StarIcon,
  WrenchIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Slider, SliderValue } from "@/components/base/slider";
import { Switch } from "@/components/base/switch";
import { TagInput } from "@/components/base/tag-input";
import { CheckInGraph } from "@/components/charts/check-in-graph";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface RenewalSignal {
  label: string;
  /** How much it moves the risk, in points. Negative lowers it. */
  effect: number;
  tone: "good" | "bad";
  /** What to do about it. */
  action: string;
  /** The next step was ticked off, as onSignalToggle reported it. */
  done?: boolean;
}

/** The desk count offered at renewal, as onResizeOffer reports it. */
export interface ResizeOffer {
  desks: number;
  monthly: number;
}

export type ActivityKind = "invoice" | "ticket" | "booking" | "email" | "note" | "visit";

export interface MemberProfileProps {
  name: string;
  plan: string;
  location: string;
  memberSince: string;
  owner: string;
  /** Staff who can own the account. */
  staff: string[];
  contact: { name: string; role: string; email: string };
  desks: { paid: number; used: number };
  /** Euros per desk per month. */
  deskPrice: number;
  /** active: false means the badge is paused, as onBadgeChange reported it. */
  people: { name: string; role: string; seen: string; active?: boolean }[];
  renewal: { date: string; daysLeft: number };
  signals: RenewalSignal[];
  /** reminded: a reminder went out, as onSendReminder reported it. */
  invoices: { id: string; amount: string; due: string; status: "paid" | "late" | "open"; reminded?: boolean }[];
  card: { brand: string; last4: string; until: string; expired: boolean };
  /** Newest first. An id lets a host match notes it pins; without one the position is used. pinned and who restore what onPinNote and onAddNote reported. */
  activity: { id?: string; kind: ActivityKind; text: string; when: string; pinned?: boolean; who?: string }[];
  tags: string[];
  checkIns: number[][];
  /** The card update link was already sent (onSendCardLink, cleared by onSendCardLinkUndo). */
  cardLinkSent?: boolean;
  /** The renewal offer already holds this desk count, as onResizeOffer last reported it. */
  resizeOffer?: ResizeOffer | null;
  /** Tab shown first, for restoring the view after a remount. */
  initialTab?: MemberProfileTab;
  /** A different tab was opened. */
  onTabChange?: (tab: MemberProfileTab) => void;
  /** The account owner changed; undo fires it again with the old owner. */
  onOwnerChange?: (owner: string) => void | Promise<void>;
  /** Tags changed: the full new list. */
  onTagsChange?: (tags: string[]) => void | Promise<void>;
  /** A person's badge was paused or turned back on (undo included). */
  onBadgeChange?: (person: string, active: boolean) => void | Promise<void>;
  /** Someone else became the main contact. */
  onMainContactChange?: (person: string) => void | Promise<void>;
  /** A note was added to the activity. */
  onAddNote?: (note: { id: string; text: string }) => void | Promise<void>;
  /** A note was pinned to the top or unpinned. */
  onPinNote?: (noteId: string, pinned: boolean) => void | Promise<void>;
  /** A reminder for a late invoice was sent to the contact. */
  onSendReminder?: (invoiceId: string, email: string) => void | Promise<void>;
  /** The card update link was sent to the contact. */
  onSendCardLink?: (email: string) => void | Promise<void>;
  /** Sending the card update link was undone. */
  onSendCardLinkUndo?: () => void | Promise<void>;
  /** A renewal signal's next step was ticked off or reopened, by its index in signals. */
  onSignalToggle?: (index: number, done: boolean) => void | Promise<void>;
  /** The renewal offer's desk count was set, or removed (null). */
  onResizeOffer?: (offer: ResizeOffer | null) => void | Promise<void>;
  className?: string;
}

export type MemberProfileTab = "overview" | "people" | "activity" | "billing";
type Tab = MemberProfileTab;
type Item = MemberProfileProps["activity"][number] & { id: string };

const BASE = 30;
/** A part of the 0..100 risk meter as a 0..1 share of its track. */
const share = (points: number) => Math.min(1, Math.max(0, points / 100));
const KIND_ICON: Record<ActivityKind, typeof MailIcon> = { booking: CalendarIcon, email: MailIcon, invoice: CreditCardIcon, note: MessageSquareIcon, ticket: WrenchIcon, visit: StarIcon };
const KIND_LABEL: Record<ActivityKind, string> = { booking: "Bookings", email: "Email", invoice: "Invoices", note: "Notes", ticket: "Tickets", visit: "Visits" };
const euro = (n: number) => `€${n.toLocaleString("en")}`;

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

/**
 * A member company built around one question: will they renew? The risk
 * meter is made of the signals under it; point at one for what to do,
 * and tick it off to watch the risk drop. Try a smaller plan and add it to
 * the renewal offer. People, activity with notes, and billing sit in
 * tabs that switch with a content swap; the side column holds next
 * steps, the account owner, tags and the contact.
 */
export function MemberProfile(props: MemberProfileProps) {
  const { name, plan, location, memberSince, staff, contact, desks, deskPrice, renewal, signals, invoices, card, tags: initialTags, checkIns, className } = props;
  const { onTabChange, onOwnerChange, onTagsChange, onBadgeChange, onMainContactChange, onAddNote, onPinNote, onSendReminder, onSendCardLink, onSendCardLinkUndo, onSignalToggle, onResizeOffer } = props;
  const reduce = useReducedMotion();
  const [tab, setTabState] = React.useState<Tab>(props.initialTab ?? "overview");
  const [focus, setFocus] = React.useState<number | null>(null);
  const [done, setDone] = React.useState<number[]>(() => signals.flatMap((s, i) => (s.done ? [i] : [])));
  const minSeats = Math.max(1, desks.used - 2);
  // A stored offer outside the slider's range is clamped into it.
  const [seats, setSeats] = React.useState(() => Math.min(desks.paid, Math.max(minSeats, props.resizeOffer?.desks ?? desks.paid)));
  const [offer, setOffer] = React.useState<ResizeOffer | null>(props.resizeOffer ?? null);
  const [owner, setOwner] = React.useState(props.owner);
  const [tags, setTags] = React.useState(initialTags);
  const [people, setPeople] = React.useState(() => props.people.map((p) => ({ ...p, active: p.active ?? true })));
  const [primary, setPrimary] = React.useState(contact.name);
  const [who, setWho] = React.useState("");
  const [items, setItems] = React.useState<Item[]>(() => props.activity.map((a, i) => ({ ...a, id: a.id ?? `a${i}` })));
  const [kinds, setKinds] = React.useState<ActivityKind[]>([]);
  const [note, setNote] = React.useState("");
  const [reminded, setReminded] = React.useState<string[]>(() => invoices.filter((i) => i.reminded).map((i) => i.id));
  const [cardSent, setCardSent] = React.useState(props.cardLinkSent ?? false);
  const [copied, setCopied] = React.useState(false);
  const [toast, setToast] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const counter = React.useRef(0);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const live = signals.map((s, i) => ({ ...s, i })).filter((s) => !done.includes(s.i));
  const risk = Math.max(0, Math.min(100, BASE + live.reduce((n, s) => n + s.effect, 0)));
  const bad = live.filter((s) => s.effect > 0);
  const good = live.filter((s) => s.effect < 0);
  /** Where the bad slices start on the meter: the base, less what the good signals take off. */
  const floor = BASE + good.reduce((n, s) => n + s.effect, 0);
  const level = risk >= 60 ? "High" : risk >= 35 ? "Some" : "Low";
  const monthly = desks.paid * deskPrice;
  const active = people.filter((p) => p.active).length;
  const shownPeople = people.filter((p) => !who || `${p.name} ${p.role}`.toLowerCase().includes(who.toLowerCase()));
  const shownItems = items.filter((a) => !kinds.length || kinds.includes(a.kind)).toSorted((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  const late = invoices.filter((i) => i.status === "late");
  const unreminded = late.filter((i) => !reminded.includes(i.id)).length;
  // Ticking the next step counts as sending the link, and the other way round.
  const sent = cardSent || done.includes(1);

  const setTab = (next: Tab) => {
    if (next === tab) return;
    setTabState(next);
    emit(onTabChange, next);
  };
  /** Marks a next step done; returns whether it changed. */
  const markDone = (i: number) => {
    if (done.includes(i)) return false;
    setDone((d) => [...d, i]);
    emit(onSignalToggle, i, true);
    return true;
  };
  const reopen = (i: number) => {
    setDone((d) => d.filter((x) => x !== i));
    emit(onSignalToggle, i, false);
  };
  const tick = (i: number) => {
    const s = signals[i];
    if (!s) return;
    if (done.includes(i)) reopen(i);
    else {
      markDone(i);
      say(`Done: ${s.action.toLowerCase()}`, () => reopen(i));
    }
  };
  /** A new activity id that a host's own ids can't clash with. */
  const freshId = (prefix: string) => {
    while (items.some((x) => x.id === `${prefix}${counter.current}`)) counter.current++;
    return `${prefix}${counter.current++}`;
  };
  const addNote = () => {
    const text = note.trim();
    if (!text) return;
    const id = freshId("n");
    setItems((all) => [{ id, kind: "note", text, when: "Just now", who: "You" }, ...all]);
    emit(onAddNote, { id, text });
    setNote("");
  };

  return (
    <div className={cn("relative flex flex-col gap-4 rounded-2xl border bg-background p-5", className)}>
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
        <div className="flex flex-col items-end gap-1 max-sm:w-full max-sm:flex-row max-sm:items-center max-sm:gap-2">
          <span className={cn("rounded-full px-2.5 py-1 font-medium text-xs", level === "High" ? "bg-destructive/10 text-destructive" : level === "Some" ? "bg-warning/12 text-warning-foreground" : "bg-success/10 text-success")}>
            {level} renewal risk
          </span>
          <span className="text-muted-foreground text-xs">Renews in {renewal.daysLeft} days</span>
        </div>
      </header>

      <SegmentedControl aria-label="Section" className="self-start" onValueChange={(v) => v && setTab(v as Tab)} value={tab}>
        <SegmentedControlItem size="sm" value="overview">
          Overview
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="people">
          People <span className="font-mono text-muted-foreground tabular-nums">{active}</span>
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="activity">
          Activity
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="billing">
          Billing {unreminded > 0 && <span className="size-1.5 rounded-full bg-destructive" />}
        </SegmentedControlItem>
      </SegmentedControl>

      <div className="grid items-start gap-4 lg:grid-cols-[1fr_17rem]">
        <ContentSwap className="flex min-w-0 flex-col gap-3" id={tab}>
          {tab === "overview" && (
            <>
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
                      <span className={cn("h-2 flex-1 rounded-[2px] transition-colors duration-(--duration-base)", i < desks.used ? "bg-chart-1" : i < seats ? "bg-muted" : "bg-muted/30 outline outline-dashed outline-border")} key={i} />
                    ))}
                  </div>
                </Fact>
                <Fact title="Pays each month">
                  <span className="font-semibold text-2xl tabular-nums">{euro(monthly)}</span>
                  <span className="text-muted-foreground text-xs">
                    {desks.paid} desks at {euro(deskPrice)}
                  </span>
                </Fact>
                <Fact title="Team">
                  <AvatarStack max={6} names={people.filter((p) => p.active).map((p) => p.name)} size="lg" />
                  <span className="text-muted-foreground text-xs">{active} people with badges</span>
                </Fact>
              </div>

              <section aria-label="Renewal" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-medium text-sm">
                    Renews {renewal.date} <span className="text-muted-foreground">· in {renewal.daysLeft} days</span>
                  </p>
                  <p aria-live="polite" className={cn("text-sm tabular-nums", level === "High" ? "text-destructive" : level === "Some" ? "text-warning-foreground" : "text-success")}>
                    {level} risk · {risk}/100
                  </p>
                </div>
                {/* The meter is the sum of the signals: a base, then each open bad signal's slice. */}
                <div className="relative h-3 overflow-hidden rounded-full bg-muted">
                  <motion.span animate={{ scaleX: share(floor) }} className="absolute inset-0 origin-left bg-muted-foreground/25" initial={false} transition={reduce ? { duration: 0 } : spring.snappy} />
                  <AnimatePresence initial={false}>
                    {bad.map((s, k) => {
                      // Each slice sits where the ones before it end; it slides there and grows from its own start, by transform only.
                      const at = `${share(floor + bad.slice(0, k).reduce((n, o) => n + o.effect, 0)) * 100}%`;
                      return (
                        <motion.span animate={{ x: at }} className="absolute inset-0" exit={{ x: at }} initial={reduce ? false : { x: at }} key={s.label} transition={reduce ? { duration: 0 } : spring.snappy}>
                          <motion.span
                            animate={{ scaleX: share(s.effect) }}
                            className={cn("absolute inset-0 origin-left transition-[opacity,background-color] duration-(--duration-fast)", focus === s.i ? "bg-destructive" : "bg-destructive/50", focus !== null && focus !== s.i && "opacity-40")}
                            exit={{ scaleX: 0 }}
                            initial={reduce ? false : { scaleX: 0 }}
                            transition={reduce ? { duration: 0 } : spring.snappy}
                          />
                          <span className="absolute inset-y-0 left-0 w-0.5 bg-card" />
                        </motion.span>
                      );
                    })}
                  </AnimatePresence>
                </div>
                <ul className="flex flex-col" onPointerLeave={() => setFocus(null)}>
                  {signals.map((s, i) => {
                    const off = done.includes(i);
                    return (
                      <li className="flex items-start gap-2" key={s.label}>
                        <button
                          className={cn("grid flex-1 grid-cols-[3rem_1fr] items-start gap-3 rounded-lg px-2 py-1.5 text-left transition-colors", focus === i && "bg-muted", off && "opacity-50")}
                          onBlur={() => setFocus(null)}
                          onFocus={() => setFocus(i)}
                          onPointerEnter={() => setFocus(i)}
                          type="button"
                        >
                          <span className={cn("font-mono text-xs tabular-nums", off ? "text-muted-foreground line-through" : s.tone === "bad" ? "text-destructive" : "text-success")}>
                            {s.effect > 0 ? "+" : "−"}
                            {Math.abs(s.effect)}
                          </span>
                          <span className="flex flex-col">
                            <span className="text-sm">{s.label}</span>
                            <span className={cn("grid text-primary text-xs transition-[grid-template-rows,opacity] duration-(--duration-base)", focus === i ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
                              <span className="overflow-hidden">→ {s.action}</span>
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-label="Try a smaller plan" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
                <Field>
                  <Slider format={{ maximumFractionDigits: 0 }} max={desks.paid} min={minSeats} onValueChange={(v) => setSeats(typeof v === "number" ? v : (v[0] ?? desks.paid))} step={1} value={seats}>
                    <div className="flex items-center justify-between text-sm">
                      <FieldLabel>Try a smaller plan</FieldLabel>
                      <span className="flex items-baseline gap-1 tabular-nums">
                        <SliderValue /> desks
                      </span>
                    </div>
                  </Slider>
                </Field>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm tabular-nums">
                  <span className="font-medium">{euro(seats * deskPrice)} a month</span>
                  {seats < desks.paid && <span className="text-muted-foreground">saves them {euro((desks.paid - seats) * deskPrice)}</span>}
                  {seats < desks.used && <span className="text-warning-foreground">fewer than the {desks.used} they use</span>}
                  <Button
                    className="ml-auto"
                    disabled={seats === desks.paid || offer?.desks === seats}
                    onClick={() => {
                      const next = { desks: seats, monthly: seats * deskPrice };
                      setOffer(next);
                      emit(onResizeOffer, next);
                      markDone(0);
                      say(`Added ${seats} desks to the renewal offer`);
                    }}
                    size="sm"
                    variant="outline"
                  >
                    Add to renewal offer
                  </Button>
                </p>
              </section>

              <section className="rounded-xl border bg-card p-4">
                <CheckInGraph aria-label={`${name} check-ins`} start={new Date(Date.UTC(2025, 11, 29))} weeks={checkIns} />
              </section>
            </>
          )}

          {tab === "people" && (
            <section className="flex flex-col gap-2">
              <div className="relative">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input aria-label="Search people" className="pl-8" onChange={(e) => setWho(e.target.value)} placeholder="Search people" value={who} />
              </div>
              <ul className="flex flex-col rounded-xl border bg-card">
                {shownPeople.map((p) => (
                  <li className="group flex items-center gap-3 border-b px-3 py-2 last:border-b-0" key={p.name}>
                    <GradientAvatar className={cn(!p.active && "opacity-40 grayscale")} name={p.name} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-sm">
                        <span className="truncate">{p.name}</span>
                        {primary === p.name && <span className="rounded-full bg-primary/10 px-1.5 text-2xs text-primary">Main contact</span>}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {p.role} · {p.active ? `badge used ${p.seen.toLowerCase() === "today" || p.seen.toLowerCase() === "yesterday" ? p.seen.toLowerCase() : `on ${p.seen}`}` : "badge paused"}
                      </p>
                    </div>
                    {primary !== p.name && (
                      <Button
                        className="text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                        onClick={() => {
                          setPrimary(p.name);
                          emit(onMainContactChange, p.name);
                        }}
                        size="xs"
                        variant="ghost"
                      >
                        {/* Touch has no hover: the action stays visible there, as a star. */}
                        <StarIcon className="hidden size-3.5 pointer-coarse:block" />
                        <span className="pointer-coarse:sr-only">Make main contact</span>
                      </Button>
                    )}
                    <Switch
                      aria-label={`${p.name}'s badge`}
                      checked={p.active}
                      onCheckedChange={(on) => {
                        setPeople((all) => all.map((x) => (x.name === p.name ? { ...x, active: on } : x)));
                        emit(onBadgeChange, p.name, on);
                        if (!on)
                          say(`Paused ${p.name}'s badge`, () => {
                            setPeople((all) => all.map((x) => (x.name === p.name ? { ...x, active: true } : x)));
                            emit(onBadgeChange, p.name, true);
                          });
                      }}
                    />
                  </li>
                ))}
                {shownPeople.length === 0 && <li className="py-8 text-center text-muted-foreground text-sm">No one matches “{who}”.</li>}
              </ul>
            </section>
          )}

          {tab === "activity" && (
            <section className="flex flex-col gap-3">
              <form
                className="flex items-center gap-2 rounded-xl border bg-card p-2 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25"
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote();
                }}
              >
                <MessageSquareIcon className="ml-1 size-4 text-muted-foreground" />
                <input aria-label="Add a note" className="h-8 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the team" value={note} />
                <Button disabled={!note.trim()} size="sm" type="submit">
                  Add
                </Button>
              </form>
              <div className="flex flex-wrap gap-1">
                {(Object.keys(KIND_LABEL) as ActivityKind[]).map((k) => (
                  <button
                    aria-pressed={kinds.includes(k)}
                    className={cn("focus-ring rounded-full border px-2.5 py-0.5 text-xs transition-colors", kinds.includes(k) ? "border-primary/40 bg-primary/10" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
                    key={k}
                    onClick={() => setKinds((all) => (all.includes(k) ? all.filter((x) => x !== k) : [...all, k]))}
                    type="button"
                  >
                    {KIND_LABEL[k]}
                  </button>
                ))}
              </div>
              <ol className="relative flex flex-col">
                <span aria-hidden className="absolute top-3 bottom-3 left-[15px] w-px bg-border" />
                <AnimatePresence initial={false}>
                  {shownItems.map((a) => {
                    const Icon = KIND_ICON[a.kind];
                    return (
                      <motion.li
                        animate={{ height: "auto", opacity: 1 }}
                        className="group relative flex gap-3 py-2"
                        exit={{ height: 0, opacity: 0 }}
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        key={a.id}
                        layout={!reduce ? "position" : false}
                        transition={spring.snappy}
                      >
                        <span className={cn("relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border bg-background", a.kind === "note" && "border-primary/40 text-primary")}>
                          <Icon className="size-3.5" />
                        </span>
                        <div className={cn("min-w-0 flex-1 pt-1", a.kind === "note" && "rounded-lg bg-primary/5 px-2.5 py-1.5")}>
                          <p className="text-pretty text-sm">{a.text}</p>
                          <p className="text-muted-foreground text-xs">
                            {a.who ? `${a.who} · ` : ""}
                            {a.when}
                            {a.pinned ? " · Pinned" : ""}
                          </p>
                        </div>
                        {a.kind === "note" && (
                          <Button
                            aria-label={a.pinned ? "Unpin" : "Pin to the top"}
                            aria-pressed={!!a.pinned}
                            className={cn("opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100", a.pinned && "opacity-100")}
                            onClick={() => {
                              setItems((all) => all.map((x) => (x.id === a.id ? { ...x, pinned: !x.pinned } : x)));
                              emit(onPinNote, a.id, !a.pinned);
                            }}
                            size="icon-xs"
                            variant="ghost"
                          >
                            <PinIcon className={cn("size-3", a.pinned && "text-primary")} />
                          </Button>
                        )}
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
              </ol>
            </section>
          )}

          {tab === "billing" && (
            <section className="flex flex-col gap-3">
              <div className={cn("flex flex-wrap items-center gap-3 rounded-xl border p-3", card.expired && !sent ? "border-destructive/40 bg-destructive/5" : "bg-card")}>
                <CreditCardIcon className={cn("size-5", card.expired && !sent ? "text-destructive" : "text-muted-foreground")} />
                <div className="min-w-0 flex-1 text-sm">
                  <p>
                    {card.brand} ending {card.last4}
                  </p>
                  <p className="text-muted-foreground text-xs">{card.expired ? (sent ? `Update link sent to ${contact.email}` : `Expired ${card.until}. Charges are failing.`) : `Valid until ${card.until}`}</p>
                </div>
                {card.expired && (
                  <Button
                    disabled={sent}
                    onClick={() => {
                      setCardSent(true);
                      emit(onSendCardLink, contact.email);
                      const ticked = markDone(1);
                      say(`Card update link sent to ${contact.email}`, () => {
                        setCardSent(false);
                        // Sending ticked the next step, so undo opens it again.
                        if (ticked) reopen(1);
                        emit(onSendCardLinkUndo);
                      });
                    }}
                    size="sm"
                    variant={sent ? "ghost" : "default"}
                  >
                    {sent ? (
                      <>
                        <CheckIcon variant="stroke" /> Sent
                      </>
                    ) : (
                      "Send update link"
                    )}
                  </Button>
                )}
              </div>
              <ul className="flex flex-col rounded-xl border bg-card">
                {invoices.map((inv) => (
                  <li className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0 max-sm:flex-wrap max-sm:gap-y-2" key={inv.id}>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="whitespace-nowrap font-mono text-xs">{inv.id}</span>
                      <span className="text-muted-foreground text-xs">Due {inv.due}</span>
                    </span>
                    <span className="text-sm tabular-nums">{inv.amount}</span>
                    <span
                      className={cn(
                        "w-16 rounded-full px-1.5 py-px text-center text-2xs",
                        inv.status === "paid" ? "bg-success/15 text-success" : inv.status === "late" ? "bg-destructive/15 text-destructive" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {inv.status === "paid" ? "Paid" : inv.status === "late" ? "Late" : "Open"}
                    </span>
                    {inv.status === "late" ? (
                      <Button
                        className="w-28 max-sm:w-full"
                        disabled={reminded.includes(inv.id)}
                        onClick={() => {
                          setReminded((r) => [...r, inv.id]);
                          emit(onSendReminder, inv.id, contact.email);
                          setItems((all) => [{ id: freshId("r"), kind: "email", text: `Reminder for ${inv.id} sent to ${contact.email}.`, when: "Just now", who: "You" }, ...all]);
                          say(`Reminder for ${inv.id} sent`);
                        }}
                        size="xs"
                        variant="outline"
                      >
                        {reminded.includes(inv.id) ? "Reminder sent" : "Send reminder"}
                      </Button>
                    ) : (
                      <span className="w-28 max-sm:hidden" />
                    )}
                  </li>
                ))}
              </ul>
              <dl className="grid grid-cols-2 gap-2 rounded-xl border bg-card p-3 text-sm tabular-nums">
                <dt className="text-muted-foreground">
                  {desks.paid} desks × {euro(deskPrice)}
                </dt>
                <dd className="text-right">{euro(monthly)}</dd>
                <dt className="text-muted-foreground">Paid this year</dt>
                <dd className="text-right">{euro(invoices.filter((i) => i.status === "paid").length * monthly)}</dd>
              </dl>
            </section>
          )}
        </ContentSwap>

        {/* Side column */}
        <aside className="flex flex-col gap-3">
          <section className="flex flex-col gap-2 rounded-xl border bg-card p-3">
            <p className="font-medium text-sm">Next steps</p>
            <ul className="flex flex-col gap-1.5">
              {signals.map((s, i) =>
                s.tone === "bad" ? (
                  <li className="flex items-start gap-2 text-sm" key={s.label}>
                    <Checkbox aria-label={s.action} checked={done.includes(i)} className="mt-0.5" onCheckedChange={() => tick(i)} />
                    <span className={cn("transition-colors", done.includes(i) && "text-muted-foreground line-through")}>{s.action}</span>
                  </li>
                ) : null,
              )}
            </ul>
            <AnimatePresence initial={false}>
              {offer && (
                <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }} transition={{ duration: duration.base, ease: ease.out }}>
                  <div className="mt-1 rounded-lg bg-primary/5 p-2.5 text-xs">
                    <p className="font-medium">Renewal offer</p>
                    <p className="flex items-center gap-1 text-muted-foreground tabular-nums">
                      {offer.desks} desks for {euro(offer.monthly)} a month
                      <button
                        aria-label="Remove from the renewal offer"
                        className="ml-auto rounded p-0.5 hover:text-foreground"
                        onClick={() => {
                          setOffer(null);
                          emit(onResizeOffer, null);
                        }}
                        type="button"
                      >
                        <XIcon className="size-2.5" variant="stroke" />
                      </button>
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          <section className="flex flex-col gap-2 rounded-xl border bg-card p-3">
            <p className="text-muted-foreground text-xs">Account owner</p>
            <Menu>
              <MenuTrigger render={<Button className="justify-start gap-2 px-1.5" variant="ghost" />}>
                <GradientAvatar name={owner} size="sm" />
                <span className="flex-1 text-left">{owner}</span>
                <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
              </MenuTrigger>
              <MenuContent className="w-52">
                <MenuGroup>
                  <MenuGroupLabel>Hand over to</MenuGroupLabel>
                  {staff.map((s) => (
                    <MenuItem
                      key={s}
                      onSelect={() => {
                        const was = owner;
                        if (s === was) return;
                        setOwner(s);
                        emit(onOwnerChange, s);
                        say(`${s} now owns ${name}`, () => {
                          setOwner(was);
                          emit(onOwnerChange, was);
                        });
                      }}
                    >
                      <GradientAvatar name={s} size="xs" />
                      <span className="flex-1">{s}</span>
                      {s === owner && <CheckIcon className="size-3.5" variant="stroke" />}
                    </MenuItem>
                  ))}
                </MenuGroup>
              </MenuContent>
            </Menu>
            <p className="pt-1 text-muted-foreground text-xs">Tags</p>
            <TagInput
              aria-label="Tags"
              onValueChange={(next) => {
                setTags(next);
                emit(onTagsChange, next);
              }}
              placeholder="Add a tag"
              value={tags}
            />
          </section>

          <section className="flex items-center gap-3 rounded-xl border bg-card p-3">
            <GradientAvatar name={primary} size="lg" />
            <div className="min-w-0 flex-1 text-sm">
              <p className="truncate">{primary}</p>
              <p className="truncate text-muted-foreground text-xs">{people.find((p) => p.name === primary)?.role ?? contact.role}</p>
            </div>
            <Button
              aria-label="Copy email"
              onClick={() => {
                navigator.clipboard?.writeText(contact.email).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              }}
              size="icon-sm"
              variant="ghost"
            >
              {copied ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <CopyIcon className="size-3.5" />}
            </Button>
          </section>
          {unreminded > 0 && tab !== "billing" && (
            <button className="focus-ring flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-left text-sm" onClick={() => setTab("billing")} type="button">
              <CircleAlertIcon className="size-4 shrink-0 text-destructive" />
              {late.length} late invoice{late.length === 1 ? "" : "s"}. Open billing.
            </button>
          )}
        </aside>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            {toast.text}
            {toast.undo && (
              <button
                className="font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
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
