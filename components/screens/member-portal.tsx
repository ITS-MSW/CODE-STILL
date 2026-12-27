"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  DownloadIcon,
  HouseIcon,
  InfoIcon,
  MapPinIcon,
  PartyPopperIcon,
  ReceiptIcon,
  TriangleAlertIcon,
  UserRoundCheckIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface PortalRoom {
  id: string;
  name: string;
  location: string;
  seats: number;
  /** Price per hour once the month's allowance is used up. */
  rate: number;
  screen?: boolean;
}

export interface PortalBooking {
  id: string;
  roomId: string;
  /** YYYY-MM-DD. */
  date: string;
  /** HH:MM. */
  start: string;
  end: string;
  title: string;
  /** Person id. */
  by: string;
  /** Cancelled less than two hours before: the room is free, the hours still count. */
  late?: boolean;
}

/** Someone else's booking: the room is taken, nothing more is shown. */
export interface PortalBusy {
  roomId: string;
  date: string;
  start: string;
  end: string;
}

export interface PortalGuest {
  id: string;
  name: string;
  email: string;
  company?: string;
  /** Person id of who they are visiting. */
  host: string;
  location: string;
  date: string;
  /** Expected arrival, HH:MM. */
  time: string;
  status: "expected" | "arrived" | "cancelled";
  arrivedAt?: string;
}

/** A front-desk check-in that reaches the portal while it is open. */
export interface PortalCheckIn {
  guestId: string;
  at: string;
  /** Milliseconds after the portal opens. */
  after: number;
}

export interface PortalPerson {
  id: string;
  name: string;
  email: string;
  role: "admin" | "member";
  desk?: string;
  card: "active" | "requested" | "none";
  invited?: boolean;
}

export interface PortalEvent {
  id: string;
  title: string;
  location: string;
  date: string;
  start: string;
  going: number;
}

export interface PortalNotice {
  id: string;
  location: string;
  title: string;
  tone: "info" | "warning";
}

export interface PortalInvoice {
  id: string;
  number: string;
  date: string;
  due: string;
  amount: number;
  status: "paid" | "due" | "upcoming";
  items: { label: string; amount: number }[];
}

export interface PortalCompany {
  name: string;
  /** Home location. */
  location: string;
  plan: string;
  /** Desk labels the plan pays for. */
  desks: string[];
  /** Meeting room hours included each month. */
  roomHours: number;
  monthly: number;
  /** Price of one more desk a month. */
  deskPrice: number;
  /** YYYY-MM-DD. */
  renews: string;
}

export interface MemberPortalProps {
  company: PortalCompany;
  /** Person id of who is signed in. */
  you: string;
  team: PortalPerson[];
  locations: string[];
  rooms: PortalRoom[];
  bookings: PortalBooking[];
  busy: PortalBusy[];
  /** Room hours already used by past bookings, keyed by YYYY-MM. */
  spent: Record<string, number>;
  guests: PortalGuest[];
  checkIns?: PortalCheckIn[];
  events: PortalEvent[];
  notices: PortalNotice[];
  invoices: PortalInvoice[];
  card: { brand: string; last4: string; name: string; /** YYYY-MM. */ expires: string };
  /** ISO 4217 code, like EUR. */
  currency: string;
  /** YYYY-MM-DD. */
  today: string;
  /** HH:MM. */
  now: string;
  className?: string;
}

type SectionId = "home" | "billing";
const SECTIONS: { id: SectionId; label: string; icon: typeof HouseIcon }[] = [
  { icon: HouseIcon, id: "home", label: "Home" },
  { icon: ReceiptIcon, id: "billing", label: "Billing" },
];

type Toast = { id: number; text: string; undo?: () => void };

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hoursOf = (b: { start: string; end: string }) => (toMin(b.end) - toMin(b.start)) / 60;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const fmtDate = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
const fmtHours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
const firstName = (n: string) => n.split(" ")[0];
const greeting = (now: string) => (toMin(now) < 720 ? "Good morning" : toMin(now) < 1080 ? "Good afternoon" : "Good evening");
const monthsBetween = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));
const INVOICE_TONE: Record<PortalInvoice["status"], StatusTone> = { due: "amber", paid: "green", upcoming: "gray" };
const INVOICE_LABEL: Record<PortalInvoice["status"], string> = { due: "Due", paid: "Paid", upcoming: "Upcoming" };

function relDay(today: string, d: string) {
  const n = dayDiff(today, d);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n < 7) return fmtDate(d, { weekday: "long" });
  return fmtDate(d, { day: "numeric", month: "short", weekday: "short" });
}

function untilText(from: number, to: number) {
  const m = to - from;
  if (m <= 0) return "now";
  if (m < 60) return `in ${m} min`;
  const h = Math.floor(m / 60);
  return m % 60 ? `in ${h} h ${m % 60} min` : `in ${h} h`;
}

/**
 * Room hours for one month: what past bookings used, what upcoming ones
 * hold, and what each booking costs once the allowance runs out. The
 * allowance is used up in date order, so the latest bookings pay.
 */
function monthHours(m: string, allowance: number, spent: Record<string, number>, bookings: PortalBooking[], rooms: PortalRoom[], today: string, now: string) {
  const past = spent[m] ?? 0;
  const mine = bookings.filter((b) => b.date.slice(0, 7) === m).toSorted((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  let used = past;
  let done = past;
  let extra = 0;
  const cost: Record<string, number> = {};
  for (const b of mine) {
    const h = hoursOf(b);
    const over = Math.max(0, used + h - allowance) - Math.max(0, used - allowance);
    cost[b.id] = over * (rooms.find((r) => r.id === b.roomId)?.rate ?? 0);
    extra += cost[b.id];
    used += h;
    if (b.date < today || (b.date === today && b.end <= now)) done += h;
  }
  return { booked: used - done, cost, done, extra, left: Math.max(0, allowance - used), over: Math.max(0, used - allowance), used };
}

/**
 * The portal a member company uses: what's next today and this week,
 * room hours left as a gauge, building notices, and billing in plain
 * words with invoices to open and download. Number keys switch sections.
 */
export function MemberPortal({ company, you, team, rooms, bookings: startBookings, spent, guests, events, notices: startNotices, invoices, card, currency, today, now, className }: MemberPortalProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const [section, setSection] = React.useState<SectionId>("home");
  const [bookings] = React.useState(startBookings);
  const [notices, setNotices] = React.useState(startNotices);
  const [going, setGoing] = React.useState<Set<string>>(new Set());
  const [toast, setToast] = React.useState<Toast | null>(null);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  const me = team.find((p) => p.id === you) ?? team[0];
  const money = (n: number, cents = false) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0, style: "currency" }).format(n);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const hours = monthHours(today.slice(0, 7), company.roomHours, spent, bookings, rooms, today, now);
  const roomOf = (id: string) => rooms.find((r) => r.id === id);
  const personOf = (id: string) => team.find((p) => p.id === id);

  const go = (id: SectionId) => {
    setSection(id);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };

  const onKey = (e: React.KeyboardEvent) => {
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable]");
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= SECTIONS.length) {
      e.preventDefault();
      setSection(SECTIONS[n - 1].id);
    }
  };

  const dismissNotice = (n: PortalNotice) => {
    const before = notices;
    setNotices((all) => all.filter((x) => x.id !== n.id));
    say("Notice dismissed", () => setNotices(before));
  };

  const nextInvoice = invoices.filter((i) => i.status !== "paid").toSorted((a, b) => a.date.localeCompare(b.date))[0];
  const nextAmount = nextInvoice ? nextInvoice.amount + hours.extra : 0;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      <nav aria-label="Portal" className="flex w-56 shrink-0 flex-col gap-4 border-r bg-sunken p-3 max-md:hidden">
        <div className="flex items-center gap-2.5 px-1.5 pt-1">
          <GradientAvatar name={company.name} shape="square" size="lg" />
          <div className="min-w-0">
            <p className="truncate font-semibold text-sm">{company.name}</p>
            <p className="truncate text-muted-foreground text-xs">
              {company.plan} · {company.location}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-0.5">
          {SECTIONS.map((s, i) => {
            const on = section === s.id;
            const Icon = s.icon;
            return (
              <button
                aria-current={on ? "page" : undefined}
                className={cn("group focus-ring relative flex h-8 items-center gap-2.5 rounded-md px-2 text-sm transition-colors duration-(--duration-fast)", on ? "text-foreground" : "text-muted-foreground hover:bg-background/60 hover:text-foreground")}
                key={s.id}
                onClick={() => go(s.id)}
                type="button"
              >
                {on && <motion.span className="absolute inset-0 rounded-md bg-background shadow-xs" layoutId="portal-section" transition={reduce ? { duration: 0 } : spring.snappy} />}
                <Icon className="relative size-4" variant={on ? "fill" : "duotone"} />
                <span className="relative">{s.label}</span>
                <Kbd className="relative ml-auto opacity-0 transition-opacity duration-(--duration-fast) group-hover:opacity-100">{i + 1}</Kbd>
              </button>
            );
          })}
        </div>
        <div className="mt-auto flex items-center gap-2 rounded-lg px-1.5 py-1">
          <GradientAvatar name={me.name} size="md" />
          <div className="min-w-0">
            <p className="truncate font-medium text-sm">{me.name}</p>
            <p className="text-muted-foreground text-xs capitalize">{me.role}</p>
          </div>
        </div>
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className="scrollbar-none flex shrink-0 items-center gap-1 overflow-x-auto overflow-y-hidden border-b px-3 py-2 md:hidden">
          {SECTIONS.map((s) => {
            const on = section === s.id;
            return (
              <button aria-current={on ? "page" : undefined} className={cn("focus-ring relative h-7 shrink-0 rounded-md px-2.5 text-sm", on ? "text-foreground" : "text-muted-foreground")} key={s.id} onClick={() => go(s.id)} type="button">
                {on && <motion.span className="absolute inset-0 rounded-md bg-muted" layoutId="portal-section-top" transition={reduce ? { duration: 0 } : spring.snappy} />}
                <span className="relative">{s.label}</span>
              </button>
            );
          })}
        </div>

        <ContentSwap className="min-h-0 flex-1 overflow-y-auto" id={section}>
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-5 py-6 md:px-8 md:py-8">
            {section === "home" && (
              <HomeView
                company={company}
                events={events}
                going={going}
                guests={guests}
                bookings={bookings}
                hours={hours}
                me={me}
                money={money}
                nextAmount={nextAmount}
                nextInvoice={nextInvoice}
                notices={notices}
                now={now}
                onDismiss={dismissNotice}
                onGo={go}
                onGoing={(ev) => {
                  const on = !going.has(ev.id);
                  setGoing((s) => {
                    const next = new Set(s);
                    if (on) next.add(ev.id);
                    else next.delete(ev.id);
                    return next;
                  });
                  if (on) say(`You're going to ${ev.title}`);
                }}
                personOf={personOf}
                roomOf={roomOf}
                today={today}
              />
            )}
            {section === "billing" && <BillingView card={card} company={company} hours={hours} invoices={invoices} money={money} nextAmount={nextAmount} onSay={say} team={team} today={today} />}
          </div>
        </ContentSwap>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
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

type Hours = ReturnType<typeof monthHours>;
type Money = (n: number, cents?: boolean) => string;

type Upcoming = { id: string; date: string; start: number; end?: number; kind: "booking" | "guest" | "event"; title: string; sub: string; event?: PortalEvent };

function HomeView({
  company,
  me,
  bookings,
  guests,
  events,
  notices,
  going,
  hours,
  nextInvoice,
  nextAmount,
  money,
  today,
  now,
  roomOf,
  personOf,
  onGo,
  onGoing,
  onDismiss,
}: {
  company: PortalCompany;
  me: PortalPerson;
  bookings: PortalBooking[];
  guests: PortalGuest[];
  events: PortalEvent[];
  notices: PortalNotice[];
  going: Set<string>;
  hours: Hours;
  nextInvoice?: PortalInvoice;
  nextAmount: number;
  money: Money;
  today: string;
  now: string;
  roomOf: (id: string) => PortalRoom | undefined;
  personOf: (id: string) => PortalPerson | undefined;
  onGo: (s: SectionId) => void;
  onGoing: (e: PortalEvent) => void;
  onDismiss: (n: PortalNotice) => void;
}) {
  const tween = useTween();
  const nowMin = toMin(now);
  const soon = (d: string) => dayDiff(today, d) >= 0 && dayDiff(today, d) < 7;
  const items: Upcoming[] = [
    ...bookings
      .filter((b) => !b.late && soon(b.date) && (b.date > today || toMin(b.end) > nowMin))
      .map((b) => {
        const r = roomOf(b.roomId);
        return { date: b.date, end: toMin(b.end), id: b.id, kind: "booking" as const, start: toMin(b.start), sub: `${r?.name} · ${r?.location} · ${fmtHours(hoursOf(b))}`, title: b.title };
      }),
    ...guests
      .filter((g) => g.status === "expected" && soon(g.date))
      .map((g) => ({ date: g.date, id: g.id, kind: "guest" as const, start: toMin(g.time), sub: `Visiting ${firstName(personOf(g.host)?.name ?? "")} · ${g.location}`, title: g.company ? `${g.name}, ${g.company}` : g.name })),
    ...events.filter((e) => soon(e.date)).map((e) => ({ date: e.date, event: e, id: e.id, kind: "event" as const, start: toMin(e.start), sub: e.location, title: e.title })),
  ].toSorted((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const days = [...new Set(items.map((i) => i.date))];
  const todayCount = items.filter((i) => i.date === today).length;

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-muted-foreground text-sm">{fmtDate(today, { day: "numeric", month: "long", weekday: "long" })}</p>
        <h1 className="font-semibold text-2xl tracking-tight">
          {greeting(now)}, {firstName(me.name)}
        </h1>
        <p className="text-muted-foreground text-sm">{todayCount ? `${todayCount} ${todayCount === 1 ? "thing" : "things"} on today` : "Nothing else on today"}</p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <section aria-label="Coming up" className="flex flex-col rounded-xl border bg-card">
          <h2 className="px-4 pt-4 pb-2 font-medium text-sm">Coming up</h2>
          {items.length === 0 && <p className="px-4 pb-6 text-muted-foreground text-sm">A quiet week. Nothing booked.</p>}
          {days.map((d) => (
            <div className="flex flex-col pb-2" key={d}>
              <p className="px-4 pt-2 pb-1 text-muted-foreground text-xs">{relDay(today, d)}</p>
              {items
                .filter((i) => i.date === d)
                .map((i) => {
                  const live = d === today && i.end !== undefined && i.start <= nowMin && i.end > nowMin;
                  const Icon = i.kind === "booking" ? CalendarClockIcon : i.kind === "guest" ? UserRoundCheckIcon : PartyPopperIcon;
                  const isGoing = i.event && going.has(i.event.id);
                  return (
                    <div className="group flex items-center gap-3 px-4 py-2" key={i.id}>
                      <span className="w-11 shrink-0 text-sm tabular-nums">{clock(i.start)}</span>
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", i.kind === "booking" ? "bg-primary/10 text-primary" : i.kind === "guest" ? "bg-success/12 text-success" : "bg-warning/14 text-warning-foreground")}>
                        <Icon className="size-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-sm">{i.title}</p>
                        <p className="truncate text-muted-foreground text-xs">{i.sub}</p>
                      </div>
                      {i.event ? (
                        <Button aria-pressed={!!isGoing} onClick={() => i.event && onGoing(i.event)} size="xs" variant={isGoing ? "secondary" : "outline"}>
                          {isGoing && <CheckIcon className="size-3" variant="stroke" />}
                          {isGoing ? "Going" : "Join"}
                          <span className="text-muted-foreground tabular-nums">{i.event.going + (isGoing ? 1 : 0)}</span>
                        </Button>
                      ) : live ? (
                        <StatusPill live tone="violet">
                          Now
                        </StatusPill>
                      ) : (
                        d === today && <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{untilText(nowMin, i.start)}</span>
                      )}
                    </div>
                  );
                })}
            </div>
          ))}
        </section>

        <div className="flex flex-col gap-4">
          <section aria-label="Room hours" className="flex flex-col items-center rounded-xl border bg-card p-4">
            <h2 className="self-start font-medium text-sm">Room hours</h2>
            <HoursGauge allowance={company.roomHours} hours={hours} />
            <div className="flex gap-4 text-muted-foreground text-xs">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary" /> Used {fmtHours(hours.done)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary/35" /> Booked {fmtHours(hours.booked)}
              </span>
            </div>
          </section>

          {nextInvoice && (
            <button className="focus-ring group flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-colors duration-(--duration-fast) hover:bg-accent/50" onClick={() => onGo("billing")} type="button">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted">
                <ReceiptIcon className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-muted-foreground text-xs">Next invoice</p>
                <p className="font-semibold tabular-nums">{money(nextAmount)}</p>
                <p className="text-muted-foreground text-xs">
                  {fmtDate(nextInvoice.date, { day: "numeric", month: "long" })} · in {dayDiff(today, nextInvoice.date)} days
                </p>
              </div>
              <ArrowRightIcon className="size-4 text-muted-foreground transition-transform duration-(--duration-fast) group-hover:translate-x-0.5" />
            </button>
          )}

          <section aria-label="Notices" className="flex flex-col gap-2">
            <AnimatePresence initial={false}>
              {notices.map((n) => (
                <motion.div
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={{ height: 0, opacity: 0 }}
                  key={n.id}
                  transition={tween(duration.base)}
                >
                  <div className={cn("flex gap-2.5 rounded-xl border p-3", n.tone === "warning" ? "border-warning/30 bg-warning/8" : "bg-card")}>
                    {n.tone === "warning" ? <TriangleAlertIcon className="mt-0.5 size-4 shrink-0 text-warning-foreground" /> : <InfoIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1 text-muted-foreground text-xs">
                        <MapPinIcon className="size-3" /> {n.location}
                      </p>
                      <p className="text-sm">{n.title}</p>
                    </div>
                    <button aria-label="Dismiss notice" className="focus-ring -m-1 h-fit rounded p-1 text-muted-foreground hover:text-foreground" onClick={() => onDismiss(n)} type="button">
                      <XIcon className="size-3" variant="stroke" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </section>
        </div>
      </div>
    </>
  );
}

/** A tween on the out curve, or an instant change with reduced motion. */
function useTween() {
  const still = useReducedMotion();
  return (d: number) => (still ? { duration: 0 } : { duration: d, ease: ease.out });
}

/** A half ring: used hours solid, booked ones lighter, the rest empty. Goes amber once over. */
function HoursGauge({ hours, allowance }: { hours: Hours; allowance: number }) {
  const still = useReducedMotion();
  const over = hours.over > 0;
  const total = Math.max(allowance, hours.used);
  const arc = "M 12 64 A 52 52 0 0 1 116 64";
  const t = still ? { duration: 0 } : { duration: 0.9, ease: ease.out };
  return (
    <div className="relative my-2 w-48">
      <svg aria-hidden className="w-full" fill="none" viewBox="0 0 128 70">
        <path className="stroke-muted" d={arc} strokeLinecap="round" strokeWidth="10" />
        <motion.path animate={{ pathLength: hours.used / total }} className={over ? "stroke-warning/45" : "stroke-primary/35"} d={arc} initial={still ? false : { pathLength: 0 }} strokeLinecap="round" strokeWidth="10" transition={t} />
        <motion.path animate={{ pathLength: Math.max(0.001, hours.done / total) }} className={over ? "stroke-warning" : "stroke-primary"} d={arc} initial={still ? false : { pathLength: 0 }} strokeLinecap="round" strokeWidth="10" transition={t} />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center">
        <span className="font-semibold text-2xl tabular-nums tracking-tight">{over ? `+${fmtHours(hours.over)}` : fmtHours(hours.left)}</span>
        <span className="text-muted-foreground text-xs">{over ? `over ${allowance} h` : `left of ${allowance} h`}</span>
      </div>
    </div>
  );
}

function BillingView({
  company,
  team,
  hours,
  invoices,
  card,
  money,
  nextAmount,
  today,
  onSay,
}: {
  company: PortalCompany;
  team: PortalPerson[];
  hours: Hours;
  invoices: PortalInvoice[];
  card: MemberPortalProps["card"];
  money: Money;
  nextAmount: number;
  today: string;
  onSay: (t: string) => void;
}) {
  const tween = useTween();
  const [open, setOpen] = React.useState<string | null>(null);
  const [got, setGot] = React.useState<Set<string>>(new Set());
  const months = monthsBetween(today.slice(0, 7), card.expires);
  const expiring = months <= 1;
  const desksUsed = team.filter((p) => p.desk).length;
  const next = invoices.filter((i) => i.status !== "paid").toSorted((a, b) => a.date.localeCompare(b.date))[0];
  const download = (i: PortalInvoice) =>
    new Promise<void>((done) =>
      setTimeout(() => {
        setGot((s) => new Set(s).add(i.id));
        onSay(`${i.number}.pdf downloaded`);
        done();
      }, 900),
    );

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl tracking-tight">Billing</h1>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        <section aria-label="Your plan" className="flex flex-col gap-3 rounded-xl border bg-card p-4 md:col-span-2">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-muted-foreground text-xs">Your plan</p>
              <p className="font-semibold text-lg">{company.plan}</p>
              <p className="text-muted-foreground text-sm">
                {company.desks.length} desks at {company.location} · {company.roomHours} room hours a month
              </p>
            </div>
            <div className="text-right">
              <p className="font-semibold text-lg tabular-nums">{money(company.monthly)}</p>
              <p className="text-muted-foreground text-xs">a month</p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 border-t pt-3 text-sm">
            <Figure label="Desks in use" value={`${desksUsed} of ${company.desks.length}`} />
            <Figure label="Room hours" tone={hours.over ? "warn" : undefined} value={`${fmtHours(hours.used)} of ${company.roomHours}`} />
            <Figure label="Renews" value={fmtDate(company.renews, { day: "numeric", month: "short", year: "numeric" })} />
          </div>
          <UsageBar allowance={company.roomHours} hours={hours} />
        </section>

        <section aria-label="Next invoice" className="flex flex-col gap-2 rounded-xl border bg-card p-4">
          <p className="text-muted-foreground text-xs">Next invoice</p>
          <p className="font-semibold text-2xl tabular-nums tracking-tight">{money(nextAmount)}</p>
          {next && (
            <p className="text-muted-foreground text-sm">
              {fmtDate(next.date, { day: "numeric", month: "long" })} · charged to {card.brand} ·· {card.last4}
            </p>
          )}
          {hours.extra > 0 && (
            <p className="mt-auto flex items-center gap-1.5 text-warning-foreground text-xs">
              <TriangleAlertIcon className="size-3.5" /> Includes {money(hours.extra)} for {fmtHours(hours.over)} over the allowance
            </p>
          )}
        </section>
      </div>

      <section aria-label="Payment method" className={cn("flex items-center gap-3 rounded-xl border p-4", expiring ? "border-warning/30 bg-warning/8" : "bg-card")}>
        <span className="grid h-9 w-12 shrink-0 place-items-center rounded-md border bg-background">
          <CreditCardIcon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium text-sm">
            {card.brand} ending {card.last4}
          </p>
          <p className={cn("text-xs", expiring ? "text-warning-foreground" : "text-muted-foreground")}>
            {months < 0 ? "Expired" : months === 0 ? "Expires this month" : months === 1 ? "Expires next month" : "Expires"} · {card.expires.slice(5)}/{card.expires.slice(2, 4)}
          </p>
        </div>
      </section>

      <section aria-label="Invoices" className="flex flex-col rounded-xl border bg-card">
        <h2 className="px-4 pt-4 pb-2 font-medium text-sm">Invoices</h2>
        <ul className="flex flex-col">
          {invoices.map((i) => {
            const expanded = open === i.id;
            return (
              <li className="border-t first:border-t-0" key={i.id}>
                <div className="flex items-center gap-3 px-4 py-2.5">
                  <button aria-expanded={expanded} className="focus-ring flex min-w-0 flex-1 items-center gap-3 rounded text-left" onClick={() => setOpen(expanded ? null : i.id)} type="button">
                    <ChevronDownIcon className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-(--duration-fast)", !expanded && "-rotate-90")} />
                    <span className="w-24 shrink-0 text-sm">{fmtDate(i.date, { month: "long" })}</span>
                    <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground text-xs">{i.number}</span>
                    <StatusPill tone={INVOICE_TONE[i.status]}>{INVOICE_LABEL[i.status]}</StatusPill>
                    <span className="w-20 shrink-0 text-right text-sm tabular-nums">{money(i.status === "upcoming" ? nextAmount : i.amount)}</span>
                  </button>
                  <Button aria-label={`Download ${i.number}`} disabled={i.status === "upcoming"} onClick={() => download(i)} size="icon-sm" variant="ghost">
                    {got.has(i.id) ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <DownloadIcon className="size-3.5" />}
                  </Button>
                </div>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={tween(duration.base)}>
                      <dl className="mx-4 mb-3 ml-10 flex flex-col gap-1 rounded-lg bg-muted/50 p-3 text-sm">
                        {(i.status === "upcoming" && hours.extra ? [...i.items, { amount: hours.extra, label: `Room hours over allowance, ${fmtDate(today, { month: "long" })} (${fmtHours(hours.over)})` }] : i.items).map((l) => (
                          <div className="flex justify-between gap-4" key={l.label}>
                            <dt className="text-muted-foreground">{l.label}</dt>
                            <dd className="tabular-nums">{money(l.amount)}</dd>
                          </div>
                        ))}
                        <div className="mt-1 flex justify-between border-t pt-1.5 text-muted-foreground text-xs">
                          <span>Due {fmtDate(i.due, { day: "numeric", month: "short" })}</span>
                        </div>
                      </dl>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}

function Figure({ label, value, tone }: { label: string; value: string; tone?: "warn" }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-muted-foreground text-xs">{label}</span>
      <span className={cn("font-medium tabular-nums", tone === "warn" && "text-warning-foreground")}>{value}</span>
    </div>
  );
}

/** This month's room hours on one track: used, booked, then over the line. */
function UsageBar({ hours, allowance }: { hours: Hours; allowance: number }) {
  const total = Math.max(allowance, hours.used);
  const pct = (h: number) => `${(h / total) * 100}%`;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative flex h-2 overflow-hidden rounded-full bg-muted">
        <span className="h-full bg-primary transition-[width] duration-(--duration-panel) ease-out" style={{ width: pct(Math.min(hours.done, allowance)) }} />
        <span className="h-full bg-primary/35 transition-[width] duration-(--duration-panel) ease-out" style={{ width: pct(Math.max(0, Math.min(hours.used, allowance) - Math.min(hours.done, allowance))) }} />
        <span className="h-full bg-warning transition-[width] duration-(--duration-panel) ease-out" style={{ width: pct(hours.over) }} />
        {hours.over > 0 && <span className="absolute inset-y-0 w-0.5 bg-background" style={{ left: pct(allowance) }} />}
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">
        {fmtHours(hours.done)} used · {fmtHours(hours.booked)} booked · {hours.over ? `${fmtHours(hours.over)} over` : `${fmtHours(hours.left)} left`}
      </p>
    </div>
  );
}
