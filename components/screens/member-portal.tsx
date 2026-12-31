"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { ContentSwap } from "@/components/base/content-swap";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckIcon,
  ChevronsUpDownIcon,
  ChevronDownIcon,
  CreditCardIcon,
  EllipsisIcon,
  KeyRoundIcon,
  DownloadIcon,
  HouseIcon,
  InfoIcon,
  MonitorIcon,
  MapPinIcon,
  PartyPopperIcon,
  PlusIcon,
  ReceiptIcon,
  SendIcon,
  Trash2Icon,
  TriangleAlertIcon,
  UserMinusIcon,
  UserPlusIcon,
  UserRoundCheckIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Field, FieldError, FieldLabel } from "@/components/base/field";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Switch } from "@/components/base/switch";
import { TimePicker } from "@/components/base/time-picker";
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
  /** Section showing on first render. */
  initialSection?: PortalSection;
  /** Events you said you're going to, by id. */
  initialGoing?: string[];
  /** Fires when another section opens. */
  onSectionChange?: (section: PortalSection) => void;
  /** Fires when a room is booked, and when Undo puts a cancelled booking back as it was (save by id). */
  onBook?: (booking: PortalBooking) => void;
  /** Fires when a booking is cancelled: a late one stays with `late: true`, any other is gone. Also fires (late false) when Undo takes back a new booking. */
  onCancelBooking?: (booking: PortalBooking, late: boolean) => void;
  /** Fires when a guest is added, and when Undo takes back a cancelled visit (the guest as restored; save by id). */
  onAddGuest?: (guest: PortalGuest) => void;
  /** Fires when a guest's visit is cancelled. */
  onCancelGuest?: (guestId: string) => void;
  /** Fires when Undo takes back a guest just added. */
  onRemoveGuest?: (guestId: string) => void;
  /** Fires when the arrival note is sent again. */
  onResendGuest?: (guest: PortalGuest) => void;
  /** Fires when the front desk checks a guest in. */
  onGuestArrived?: (guestId: string, at: string) => void;
  /** Fires with the whole team after an invite, a role, desk or card change, a removal, or their undo. */
  onTeamChange?: (team: PortalPerson[]) => void;
  /** Fires when an invite is sent again. */
  onResendInvite?: (personId: string) => void;
  /** Fires when a desk is added to the plan. */
  onAddDesk?: (label: string) => void;
  /** Fires when Undo takes back a desk just added. */
  onRemoveDesk?: (label: string) => void;
  /** Fires when you say you're going to an event, or not. */
  onGoing?: (eventId: string, going: boolean) => void;
  /** Fires when a building notice is dismissed. */
  onDismissNotice?: (noticeId: string) => void;
  /** Fires when Undo brings a dismissed notice back. */
  onRestoreNotice?: (notice: PortalNotice) => void;
  /** Fires when a new card is saved: brand, last four digits, name and expiry only. */
  onCardChange?: (card: MemberPortalProps["card"]) => void;
  /** Fires when an invoice PDF is downloaded. */
  onDownloadInvoice?: (invoice: PortalInvoice) => void;
  className?: string;
}

export type PortalSection = "home" | "book" | "guests" | "team" | "billing";
type SectionId = PortalSection;
const SECTIONS: { id: SectionId; label: string; icon: typeof HouseIcon }[] = [
  { icon: HouseIcon, id: "home", label: "Home" },
  { icon: CalendarClockIcon, id: "book", label: "Book a room" },
  { icon: UserRoundCheckIcon, id: "guests", label: "Guests" },
  { icon: UsersIcon, id: "team", label: "Team" },
  { icon: ReceiptIcon, id: "billing", label: "Billing" },
];

type Toast = { id: number; text: string; undo?: () => void };
const NO_CHECK_INS: PortalCheckIn[] = [];

const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const hoursOf = (b: { start: string; end: string }) => (toMin(b.end) - toMin(b.start)) / 60;
const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const fmtDate = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-GB", { timeZone: "UTC", ...o });
const fmtHours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
const firstName = (n: string) => n.split(" ")[0];
const greeting = (now: string) => (toMin(now) < 720 ? "Good morning" : toMin(now) < 1080 ? "Good afternoon" : "Good evening");
const monthsBetween = (from: string, to: string) => (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7));
const weekday = (d: string) => new Date(`${d}T12:00:00Z`).getUTCDay();
/** Opening hours in minutes: 08:00 to 20:00 on weekdays, 09:00 to 18:00 at weekends. */
const openHours = (d: string): [number, number] => (weekday(d) === 0 || weekday(d) === 6 ? [540, 1080] : [480, 1200]);
const addDays = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const LENGTHS = [30, 60, 90, 120, 180];
const PARTS = [
  { from: 0, id: "morning", label: "Morning", to: 720 },
  { from: 720, id: "afternoon", label: "Afternoon", to: 1020 },
  { from: 1020, id: "evening", label: "Evening", to: 1440 },
] as const;
type Part = (typeof PARTS)[number]["id"] | "any";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const INVOICE_TONE: Record<PortalInvoice["status"], StatusTone> = { due: "amber", paid: "green", upcoming: "gray" };
const INVOICE_LABEL: Record<PortalInvoice["status"], string> = { due: "Due", paid: "Paid", upcoming: "Upcoming" };

function relDay(today: string, d: string) {
  const n = dayDiff(today, d);
  if (n === 0) return "Today";
  if (n === 1) return "Tomorrow";
  if (n < 7) return fmtDate(d, { weekday: "long" });
  return fmtDate(d, { day: "numeric", month: "short", weekday: "short" });
}

/** "today", "tomorrow", "on Tuesday", "on Tue 5 Jan": for sentences. */
function dayPhrase(today: string, d: string) {
  const r = relDay(today, d);
  return dayDiff(today, d) < 2 ? r.toLowerCase() : `on ${r}`;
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
 * The portal a member company uses at its workspace: what's next today
 * and this week, room hours left as a gauge, building notices; booking
 * rooms against the month's hours; guests who check in live; the team
 * with desks, access cards and roles; and billing in plain words.
 * Keys: 1 to 5 switch sections, B books a room, G adds a guest.
 */
export function MemberPortal({
  company: plan,
  you,
  team: startTeam,
  locations,
  rooms,
  bookings: startBookings,
  busy,
  spent,
  guests: startGuests,
  checkIns = NO_CHECK_INS,
  events,
  notices: startNotices,
  invoices,
  card: startCard,
  currency,
  today,
  now,
  initialSection = "home",
  initialGoing,
  onSectionChange,
  onBook,
  onCancelBooking,
  onAddGuest,
  onCancelGuest,
  onRemoveGuest,
  onResendGuest,
  onGuestArrived,
  onTeamChange,
  onResendInvite,
  onAddDesk,
  onRemoveDesk,
  onGoing,
  onDismissNotice,
  onRestoreNotice,
  onCardChange,
  onDownloadInvoice,
  className,
}: MemberPortalProps) {
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const [section, setSectionState] = React.useState<SectionId>(initialSection);
  const [bookings, setBookings] = React.useState(startBookings);
  const [notices, setNotices] = React.useState(startNotices);
  const [guests, setGuests] = React.useState(startGuests);
  const [inviting, setInviting] = React.useState(false);
  const [team, setTeam] = React.useState(startTeam);
  const [desks, setDesks] = React.useState(plan.desks);
  const [card, setCard] = React.useState(startCard);
  const company = { ...plan, desks, monthly: plan.monthly + (desks.length - plan.desks.length) * plan.deskPrice };
  const [going, setGoing] = React.useState<Set<string>>(() => new Set(initialGoing));
  const [toast, setToast] = React.useState<Toast | null>(null);
  React.useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(t);
  }, [toast]);

  // Check-ins land on a timer, so they reach the host through the latest callback.
  const arrived = React.useRef(onGuestArrived);
  const guestsNow = React.useRef(guests);
  React.useEffect(() => {
    arrived.current = onGuestArrived;
    guestsNow.current = guests;
  });
  // Front-desk check-ins arrive while the portal is open.
  React.useEffect(() => {
    const timers = checkIns.map((c) =>
      setTimeout(() => {
        const g = guestsNow.current.find((x) => x.id === c.guestId);
        // A visit cancelled or already checked in before the timer stays as it is.
        if (!g || g.status !== "expected") return;
        setGuests((all) => all.map((x) => (x.id === c.guestId && x.status === "expected" ? { ...x, arrivedAt: c.at, status: "arrived" } : x)));
        arrived.current?.(c.guestId, c.at);
        setToast((t) => ({ id: (t?.id ?? 0) + 1, text: `${g.name} arrived at ${g.location}` }));
      }, c.after),
    );
    return () => timers.forEach(clearTimeout);
  }, [checkIns]);

  const me = team.find((p) => p.id === you) ?? team[0];
  const money = (n: number, cents = false) => new Intl.NumberFormat("en-IE", { currency, maximumFractionDigits: cents ? 2 : 0, minimumFractionDigits: cents ? 2 : 0, style: "currency" }).format(n);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const hours = monthHours(today.slice(0, 7), company.roomHours, spent, bookings, rooms, today, now);
  const roomOf = (id: string) => rooms.find((r) => r.id === id);
  const personOf = (id: string) => team.find((p) => p.id === id);

  const setSection = (id: SectionId) => {
    if (id === section) return;
    setSectionState(id);
    onSectionChange?.(id);
  };
  const go = (id: SectionId) => {
    setSection(id);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };

  const onKey = (e: React.KeyboardEvent) => {
    // Keys typed in a field or an open menu (portalled, but still bubbling here) are theirs.
    const typing = e.target instanceof HTMLElement && e.target.closest("input, textarea, select, [contenteditable], [role=menu]");
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    const n = Number(e.key);
    if (n >= 1 && n <= SECTIONS.length) {
      e.preventDefault();
      setSection(SECTIONS[n - 1].id);
    } else if (e.key === "b" || e.key === "B") {
      e.preventDefault();
      setSection("book");
    } else if (e.key === "g" || e.key === "G") {
      e.preventDefault();
      setSection("guests");
      setInviting(true);
    }
  };

  const dismissNotice = (n: PortalNotice) => {
    const at = notices.findIndex((x) => x.id === n.id);
    setNotices((all) => all.filter((x) => x.id !== n.id));
    onDismissNotice?.(n.id);
    say("Notice dismissed", () => {
      setNotices((all) => (all.some((x) => x.id === n.id) ? all : all.toSpliced(Math.max(0, Math.min(at, all.length)), 0, n)));
      onRestoreNotice?.(n);
    });
  };

  const hoursFor = (m: string, list = bookings) => monthHours(m, company.roomHours, spent, list, rooms, today, now);

  const nextInvoice = invoices.filter((i) => i.status !== "paid").toSorted((a, b) => a.date.localeCompare(b.date))[0];
  const nextAmount = nextInvoice ? nextInvoice.amount + hours.extra + (company.monthly - plan.monthly) : 0;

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
        <div className="mt-auto flex flex-col gap-1.5 px-2 text-muted-foreground text-xs">
          <span className="flex items-center gap-1.5">
            <Kbd>B</Kbd> Book a room
          </span>
          <span className="flex items-center gap-1.5">
            <Kbd>G</Kbd> Add a guest
          </span>
        </div>
        <div className="flex items-center gap-2 rounded-lg border-t px-1.5 pt-3">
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
                onGuest={() => {
                  setSection("guests");
                  setInviting(true);
                }}
                onGoing={(ev) => {
                  const on = !going.has(ev.id);
                  setGoing((s) => {
                    const next = new Set(s);
                    if (on) next.add(ev.id);
                    else next.delete(ev.id);
                    return next;
                  });
                  onGoing?.(ev.id, on);
                  if (on) say(`You're going to ${ev.title}`);
                }}
                personOf={personOf}
                roomOf={roomOf}
                today={today}
              />
            )}
            {section === "book" && (
              <BookView
                bookings={bookings}
                busy={busy}
                hoursFor={hoursFor}
                locations={locations}
                me={me}
                money={money}
                now={now}
                onBook={(b) => {
                  setBookings((all) => [...all, b]);
                  onBook?.(b);
                  say(`${roomOf(b.roomId)?.name} booked ${dayPhrase(today, b.date)} at ${b.start}`, () => {
                    setBookings((all) => all.filter((x) => x.id !== b.id));
                    onCancelBooking?.(b, false);
                  });
                }}
                onCancel={(b, late) => {
                  // Undo puts back just this booking, so one made since stays.
                  const restore = () => {
                    setBookings((all) => (all.some((x) => x.id === b.id) ? all.map((x) => (x.id === b.id ? b : x)) : [...all, b]));
                    onBook?.(b);
                  };
                  if (late) {
                    setBookings((all) => all.map((x) => (x.id === b.id ? { ...x, late: true } : x)));
                    onCancelBooking?.({ ...b, late: true }, true);
                    say(`Cancelled. ${fmtHours(hoursOf(b))} still count`, restore);
                  } else {
                    setBookings((all) => all.filter((x) => x.id !== b.id));
                    onCancelBooking?.(b, false);
                    say("Booking cancelled", restore);
                  }
                }}
                roomAllowance={company.roomHours}
                rooms={rooms}
                start={company.location}
                today={today}
              />
            )}
            {section === "guests" && (
              <GuestsView
                guests={guests}
                home={company.location}
                inviting={inviting}
                locations={locations}
                me={me}
                now={now}
                onAdd={(g) => {
                  setGuests((all) => [...all, g]);
                  onAddGuest?.(g);
                  say(`Arrival note sent to ${g.email}`, () => {
                    setGuests((all) => all.filter((x) => x.id !== g.id));
                    onRemoveGuest?.(g.id);
                  });
                }}
                onCancel={(g) => {
                  setGuests((all) => all.map((x) => (x.id === g.id ? { ...x, status: "cancelled" } : x)));
                  onCancelGuest?.(g.id);
                  say(`${g.name}'s visit cancelled`, () => {
                    setGuests((all) => all.map((x) => (x.id === g.id ? g : x)));
                    onAddGuest?.(g);
                  });
                }}
                onInviting={(on) => {
                  setInviting(on);
                  if (!on) requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
                }}
                onResend={(g) => {
                  onResendGuest?.(g);
                  say(`Arrival note sent again to ${g.email}`);
                }}
                personOf={personOf}
                team={team}
                today={today}
              />
            )}
            {section === "team" && (
              <TeamView
                company={company}
                me={me}
                money={money}
                onAddDesk={() => {
                  const label = `${desks[0]?.split("-")[0] ?? "D"}-${String(desks.length + 1).padStart(2, "0")}`;
                  setDesks((all) => [...all, label]);
                  onAddDesk?.(label);
                  say(`Desk ${label} added · ${money(plan.deskPrice)} a month from your next invoice`, () => {
                    setDesks((all) => all.filter((d) => d !== label));
                    onRemoveDesk?.(label);
                    if (team.some((p) => p.desk === label)) {
                      const freed = team.map((p) => (p.desk === label ? { ...p, desk: undefined } : p));
                      setTeam(freed);
                      onTeamChange?.(freed);
                    }
                  });
                  return label;
                }}
                onResend={(p) => {
                  onResendInvite?.(p.id);
                  say(`Invite sent again to ${p.email}`);
                }}
                onTeam={(next, text, undoable = true) => {
                  const before = team;
                  setTeam(next);
                  if (next !== team) onTeamChange?.(next);
                  say(
                    text,
                    undoable
                      ? () => {
                          setTeam(before);
                          onTeamChange?.(before);
                        }
                      : undefined,
                  );
                }}
                team={team}
              />
            )}
            {section === "billing" && (
              <BillingView
                card={card}
                company={company}
                hours={hours}
                invoices={invoices}
                money={money}
                nextAmount={nextAmount}
                onCard={(c) => {
                  setCard(c);
                  onCardChange?.(c);
                  say(`${c.brand} ending ${c.last4} is now on file`);
                }}
                onDownload={onDownloadInvoice}
                onSay={say}
                team={team}
                today={today}
              />
            )}
          </div>
        </ContentSwap>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 whitespace-nowrap rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md max-md:bottom-4 md:top-4"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: -6 }}
            initial={reduce ? false : { opacity: 0, y: -6 }}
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

type Upcoming = { arrived?: string; id: string; date: string; start: number; end?: number; kind: "booking" | "guest" | "event"; title: string; sub: string; event?: PortalEvent };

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
  onGuest,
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
  onGuest: () => void;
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
      .filter((g) => (g.status === "expected" && soon(g.date)) || (g.status === "arrived" && g.date === today))
      .map((g) => ({ arrived: g.arrivedAt, date: g.date, id: g.id, kind: "guest" as const, start: toMin(g.time), sub: `${g.host === me.id ? "Visiting you" : `Visiting ${firstName(personOf(g.host)?.name ?? "")}`} · ${g.location}`, title: g.company ? `${g.name}, ${g.company}` : g.name })),
    ...events.filter((e) => soon(e.date)).map((e) => ({ date: e.date, event: e, id: e.id, kind: "event" as const, start: toMin(e.start), sub: e.location, title: e.title })),
  ].toSorted((a, b) => a.date.localeCompare(b.date) || a.start - b.start);
  const days = [...new Set(items.map((i) => i.date))];
  const todayCount = items.filter((i) => i.date === today && !i.arrived).length;

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-muted-foreground text-sm">{fmtDate(today, { day: "numeric", month: "long", weekday: "long" })}</p>
        <h1 className="font-semibold text-2xl tracking-tight">
          {greeting(now)}, {firstName(me.name)}
        </h1>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-sm">{todayCount ? `${todayCount} ${todayCount === 1 ? "thing" : "things"} on today` : "Nothing else on today"}</p>
          <div className="flex gap-2">
            <Button onClick={() => onGo("book")} size="sm">
              <CalendarClockIcon className="size-3.5" /> Book a room <Kbd>B</Kbd>
            </Button>
            <Button onClick={() => onGuest()} size="sm" variant="outline">
              <UserPlusIcon className="size-3.5" /> Add a guest <Kbd>G</Kbd>
            </Button>
          </div>
        </div>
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
                      ) : i.arrived ? (
                        <StatusPill tone="green">Arrived {i.arrived}</StatusPill>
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
          <button className="focus-ring flex flex-col items-center rounded-xl border bg-card p-4 transition-colors duration-(--duration-fast) hover:bg-accent/50" onClick={() => onGo("book")} type="button">
            <span className="self-start font-medium text-sm">Room hours</span>
            <HoursGauge allowance={company.roomHours} hours={hours} />
            <div className="flex gap-4 text-muted-foreground text-xs">
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary" /> Used {fmtHours(hours.done)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-primary/35" /> Booked {fmtHours(hours.booked)}
              </span>
            </div>
          </button>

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

type Pick = { roomId: string; start: number };

/**
 * Pick a location, a day and a length, then a free time: tap a chip or
 * point along a room's day track. Confirming uses the month's hours and
 * says what it costs once they run out. Your bookings sit alongside,
 * cancellable up to two hours before; after that the hours still count.
 */
function BookView({
  rooms,
  locations,
  start: home,
  bookings,
  busy,
  hoursFor,
  roomAllowance,
  me,
  money,
  today,
  now,
  onBook,
  onCancel,
}: {
  rooms: PortalRoom[];
  locations: string[];
  start: string;
  bookings: PortalBooking[];
  busy: PortalBusy[];
  hoursFor: (m: string, list?: PortalBooking[]) => Hours;
  roomAllowance: number;
  me: PortalPerson;
  money: Money;
  today: string;
  now: string;
  onBook: (b: PortalBooking) => void;
  onCancel: (b: PortalBooking, late: boolean) => void;
}) {
  const still = useReducedMotion();
  const tween = useTween();
  const nowMin = toMin(now);
  const [loc, setLoc] = React.useState(home);
  const [date, setDate] = React.useState(today);
  const [len, setLen] = React.useState(60);
  const [part, setPart] = React.useState<Part>("any");
  const [chosen, setPick] = React.useState<Pick | null>(null);
  const [title, setTitle] = React.useState("");
  const [asking, setAsking] = React.useState<string | null>(null);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const [open, close] = openHours(date);
  const earliest = date === today ? Math.ceil((nowMin + 1) / 30) * 30 : open;
  const here = rooms.filter((r) => r.location === loc).toSorted((a, b) => a.seats - b.seats);
  const taken = (roomId: string, d: string) => [...busy.filter((b) => b.roomId === roomId && b.date === d).map((b) => ({ ...b, mine: false })), ...bookings.filter((b) => b.roomId === roomId && b.date === d && !b.late).map((b) => ({ ...b, mine: true }))];
  const isFree = (roomId: string, at: number, l = len) => at >= Math.max(open, earliest) && at + l <= close && taken(roomId, date).every((t) => at + l <= toMin(t.start) || at >= toMin(t.end));
  const starts = (roomId: string) => {
    const out: number[] = [];
    for (let m = open; m + len <= close; m += 30) if (isFree(roomId, m)) out.push(m);
    return out;
  };
  // A pick that stops being free (new length, new day) quietly drops.
  const pick = chosen && isFree(chosen.roomId, chosen.start) ? chosen : null;
  const month = date.slice(0, 7);
  const hours = hoursFor(month);
  const draft: PortalBooking | null = pick ? { by: me.id, date, end: clock(pick.start + len), id: "draft", roomId: pick.roomId, start: clock(pick.start), title: title.trim() || "Meeting" } : null;
  const after = draft ? hoursFor(month, [...bookings, draft]) : hours;
  const cost = after.extra - hours.extra;
  const fromAllowance = Math.min(len / 60, hours.left);
  const pickedRoom = rooms.find((r) => r.id === pick?.roomId);

  const confirm = () => {
    if (!draft) return;
    onBook({ ...draft, id: `nb${Date.now()}` });
    setPick(null);
    setTitle("");
  };
  const upcoming = bookings.filter((b) => b.date > today || (b.date === today && toMin(b.end) > nowMin)).toSorted((a, b) => `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`));
  const mine = (d: string) => bookings.some((b) => b.date === d && !b.late);

  const moveDay = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = Math.min(days.length - 1, Math.max(0, i + (e.key === "ArrowRight" ? 1 : -1)));
    setDate(days[next]);
    const strip = e.currentTarget.parentElement;
    (strip?.children[next] as HTMLElement | undefined)?.focus();
  };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-semibold text-2xl tracking-tight">Book a room</h1>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl aria-label="Location" onValueChange={(v) => v && setLoc(v)} value={loc}>
            {locations.map((l) => (
              <SegmentedControlItem key={l} size="sm" value={l}>
                {l}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </header>

      <div className="flex flex-col gap-3">
        <div className="scrollbar-none -mx-1 flex gap-1 overflow-x-auto overflow-y-hidden px-1 py-1" role="listbox" aria-label="Day">
          {days.map((d, i) => {
            const on = d === date;
            const weekend = weekday(d) === 0 || weekday(d) === 6;
            return (
              <button
                aria-selected={on}
                className={cn("focus-ring relative flex w-12 shrink-0 flex-col items-center gap-0.5 rounded-lg py-1.5 transition-colors duration-(--duration-fast)", on ? "text-primary-foreground" : "hover:bg-accent", !on && weekend && "text-muted-foreground")}
                key={d}
                onClick={() => setDate(d)}
                onKeyDown={(e) => moveDay(e, i)}
                role="option"
                tabIndex={on ? 0 : -1}
                type="button"
              >
                {on && <motion.span className="absolute inset-0 rounded-lg bg-primary" layoutId="portal-day" transition={still ? { duration: 0 } : spring.snappy} />}
                <span className="relative text-2xs uppercase tracking-wide opacity-80">{i === 0 ? "Today" : fmtDate(d, { weekday: "short" })}</span>
                <span className="relative font-semibold text-base tabular-nums">{fmtDate(d, { day: "numeric" })}</span>
                <span className={cn("relative size-1 rounded-full", mine(d) ? (on ? "bg-primary-foreground" : "bg-primary") : "bg-transparent")} />
                {d.endsWith("-01") && !on && <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded bg-background px-1 text-2xs text-muted-foreground">{fmtDate(d, { month: "short" })}</span>}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl aria-label="Length" onValueChange={(v) => v && setLen(Number(v))} value={String(len)}>
            {LENGTHS.map((l) => (
              <SegmentedControlItem key={l} size="sm" value={String(l)}>
                {l < 60 ? `${l} min` : fmtHours(l / 60)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <SegmentedControl aria-label="Time of day" onValueChange={(v) => v && setPart(v as Part)} value={part}>
            <SegmentedControlItem size="sm" value="any">
              Any time
            </SegmentedControlItem>
            {PARTS.map((p) => (
              <SegmentedControlItem key={p.id} size="sm" value={p.id}>
                {p.label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <ContentSwap className="ml-auto" id={month}>
            <span className={cn("text-sm tabular-nums", hours.left < len / 60 ? "text-warning-foreground" : "text-muted-foreground")}>
              {fmtDate(date, { month: "long" })} · {hours.over ? `${fmtHours(hours.over)} over` : `${fmtHours(hours.left)} of ${roomAllowance} h left`}
            </span>
          </ContentSwap>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <ContentSwap className="flex flex-col gap-3" id={`${loc}-${date}`}>
          {here.map((r) => {
            const free = starts(r.id).filter((m) => part === "any" || PARTS.some((p) => p.id === part && m >= p.from && m < p.to));
            const paying = hours.left < len / 60;
            return (
              <section aria-label={r.name} className={cn("flex flex-col gap-3 rounded-xl border bg-card p-4 transition-colors duration-(--duration-fast)", pick?.roomId === r.id && "border-primary/40")} key={r.id}>
                <div className="flex items-center gap-3">
                  <p className="font-medium">{r.name}</p>
                  <span className="flex items-center gap-1 text-muted-foreground text-xs">
                    <UsersIcon className="size-3.5" /> {r.seats}
                  </span>
                  {r.screen && <MonitorIcon aria-label="Screen" className="size-3.5 text-muted-foreground" />}
                  {paying && <span className="ml-auto text-warning-foreground text-xs tabular-nums">{money(r.rate)} an hour</span>}
                </div>
                <DayTrack
                  close={close}
                  earliest={earliest}
                  isFree={(m) => isFree(r.id, m)}
                  len={len}
                  onPick={(m) => setPick({ roomId: r.id, start: m })}
                  open={open}
                  pick={pick?.roomId === r.id ? pick.start : null}
                  slots={taken(r.id, date)}
                />
                {free.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {free.map((m) => {
                      const on = pick?.roomId === r.id && pick.start === m;
                      return (
                        <button
                          aria-pressed={on}
                          className={cn("focus-ring h-7 rounded-full border px-2.5 text-xs tabular-nums transition-[background-color,border-color,color,scale] duration-(--duration-fast) active:scale-[0.96] motion-reduce:active:scale-100", on ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50 hover:text-primary")}
                          key={m}
                          onClick={() => setPick(on ? null : { roomId: r.id, start: m })}
                          type="button"
                        >
                          {clock(m)}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-muted-foreground text-xs">No free {fmtHours(len / 60).replace("0.5 h", "30 min")} {part === "any" ? "this day" : `in the ${part}`}</p>
                )}
              </section>
            );
          })}
        </ContentSwap>

        <aside aria-label="Your bookings" className="flex flex-col gap-2 self-start rounded-xl border bg-card p-4">
          <h2 className="font-medium text-sm">Your bookings</h2>
          {upcoming.length === 0 && <p className="py-4 text-center text-muted-foreground text-sm">Nothing booked</p>}
          <AnimatePresence initial={false}>
            {upcoming.map((b) => {
              const r = rooms.find((x) => x.id === b.roomId);
              const late = b.date === today && toMin(b.start) - nowMin < 120;
              const extra = hoursFor(b.date.slice(0, 7)).cost[b.id] ?? 0;
              return (
                <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} key={b.id} transition={tween(duration.base)}>
                  <div className="flex flex-col gap-1.5 border-t py-2.5">
                    <div className="flex items-start gap-2">
                      <div className={cn("min-w-0 flex-1", b.late && "text-muted-foreground")}>
                        <p className={cn("truncate font-medium text-sm", b.late && "line-through")}>{b.title}</p>
                        <p className="text-muted-foreground text-xs tabular-nums">
                          {relDay(today, b.date)} · {b.start}–{b.end} · {r?.name}
                        </p>
                        {b.late ? <p className="text-warning-foreground text-xs">Cancelled late · {fmtHours(hoursOf(b))} still count</p> : extra > 0 && <p className="text-warning-foreground text-xs tabular-nums">{money(extra, true)} over allowance</p>}
                      </div>
                      {!b.late && asking !== b.id && (
                        <Button
                          aria-label={`Cancel ${b.title}`}
                          onClick={() => {
                            if (late) setAsking(b.id);
                            else onCancel(b, false);
                          }}
                          size="icon-xs"
                          variant="ghost"
                        >
                          <XIcon className="size-3" variant="stroke" />
                        </Button>
                      )}
                    </div>
                    <AnimatePresence initial={false}>
                      {asking === b.id && (
                        <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={tween(duration.base)}>
                          <div className="flex flex-col gap-2 rounded-lg bg-warning/10 p-2.5">
                            <p className="text-xs">Starts in under 2 hours. Cancelling frees the room, but the {fmtHours(hoursOf(b))} still count.</p>
                            <div className="flex gap-1.5">
                              <Button
                                onClick={() => {
                                  setAsking(null);
                                  onCancel(b, true);
                                }}
                                size="xs"
                                variant="destructive-outline"
                              >
                                Cancel anyway
                              </Button>
                              <Button onClick={() => setAsking(null)} size="xs" variant="ghost">
                                Keep it
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </aside>
      </div>

      <AnimatePresence>
        {draft && pickedRoom && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="sticky bottom-4 z-20 mx-auto flex w-full max-w-2xl flex-wrap items-center gap-3 rounded-xl border bg-popover p-3 shadow-lg"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 8 }}
            initial={still ? false : { opacity: 0, y: 12 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setPick(null);
              }
            }}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <div className="min-w-0 flex-1">
              <ContentSwap id={`${draft.roomId}-${draft.start}-${draft.end}-${draft.date}`}>
                <p className="truncate font-medium text-sm tabular-nums">
                  {pickedRoom.name} · {relDay(today, date)} · {draft.start}–{draft.end}
                </p>
                <p className={cn("text-xs tabular-nums", cost > 0 ? "text-warning-foreground" : "text-muted-foreground")}>
                  {cost > 0
                    ? `${fromAllowance > 0 ? `${fmtHours(fromAllowance)} from your hours, ` : ""}${fmtHours(len / 60 - fromAllowance)} at ${money(pickedRoom.rate)} · ${money(cost, true)}`
                    : `Uses ${fmtHours(len / 60)} · ${fmtHours(after.left)} left in ${fmtDate(date, { month: "long" })}`}
                </p>
              </ContentSwap>
            </div>
            <Input
              aria-label="What it's for"
              className="w-40"
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && cost === 0) confirm();
              }}
              placeholder="What's it for?"
              size="sm"
              value={title}
            />
            {cost > 0 ? (
              <CaesuraButton done="Booked" onAct={confirm} pending="Booking" size="sm">
                Book · {money(cost, true)}
              </CaesuraButton>
            ) : (
              <Button onClick={confirm} size="sm">
                Book
              </Button>
            )}
            <Button aria-label="Clear" onClick={() => setPick(null)} size="icon-sm" variant="ghost">
              <XIcon className="size-3.5" variant="stroke" />
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * One room's day, open to close. Taken time is shaded, yours is violet
 * and time already gone is faded. Pointing along it shows where a
 * booking of the chosen length would sit, snapped to half hours; click
 * to pick it. The pick glides between rooms and times.
 */
function DayTrack({
  open,
  close,
  earliest,
  len,
  slots,
  pick,
  isFree,
  onPick,
}: {
  open: number;
  close: number;
  earliest: number;
  len: number;
  slots: { start: string; end: string; mine: boolean }[];
  pick: number | null;
  isFree: (m: number) => boolean;
  onPick: (m: number) => void;
}) {
  const still = useReducedMotion();
  const [hover, setHover] = React.useState<number | null>(null);
  const span = close - open;
  const x = (m: number) => `${((m - open) / span) * 100}%`;
  const w = (m: number) => `${(m / span) * 100}%`;
  const at = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const m = open + Math.floor((((e.clientX - box.left) / box.width) * span) / 30) * 30;
    return Math.min(Math.max(open, m), close - len);
  };
  const hours = Array.from({ length: span / 60 + 1 }, (_, i) => open + i * 60);
  const ghostOk = hover !== null && isFree(hover);
  return (
    <div className="flex flex-col gap-1">
      <div
        aria-hidden
        className="relative h-8 cursor-pointer overflow-hidden rounded-md bg-muted/60"
        onClick={() => hover !== null && ghostOk && onPick(hover)}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => setHover(at(e))}
      >
        {hours.slice(1, -1).map((m) => (
          <span className="absolute inset-y-0 w-px bg-border/70" key={m} style={{ left: x(m) }} />
        ))}
        {earliest > open && <span className="absolute inset-y-0 left-0 bg-background/55" style={{ width: w(Math.min(earliest, close) - open) }} />}
        {slots.map((s) => (
          <span className={cn("absolute inset-y-1 rounded-sm", s.mine ? "bg-primary/70" : "bg-foreground/14")} key={`${s.start}-${s.end}-${s.mine}`} style={{ left: x(toMin(s.start)), width: w(toMin(s.end) - toMin(s.start)) }} />
        ))}
        {hover !== null && hover !== pick && (
          <span className={cn("pointer-events-none absolute inset-y-0.5 rounded-sm border-2", ghostOk ? "border-primary/60 bg-primary/10" : "border-destructive/40 bg-destructive/6")} style={{ left: x(hover), width: w(len) }} />
        )}
        {pick !== null && (
          <motion.span className="pointer-events-none absolute inset-y-0.5 grid place-items-center rounded-sm bg-primary font-medium text-2xs text-primary-foreground tabular-nums" layoutId="portal-pick" style={{ left: x(pick), width: w(len) }} transition={still ? { duration: 0 } : spring.smooth}>
            {len >= 60 ? clock(pick) : ""}
          </motion.span>
        )}
      </div>
      <div className="relative h-3.5 text-2xs text-muted-foreground tabular-nums">
        {hours
          .filter((m) => (m - open) % 120 === 0)
          .map((m) => (
            <span className={cn("absolute", m === open ? "" : m === close ? "-translate-x-full" : "-translate-x-1/2")} key={m} style={{ left: x(m) }}>
              {clock(m).slice(0, 2)}
            </span>
          ))}
      </div>
    </div>
  );
}

type GuestDraft = { name: string; email: string; company: string; date: string; time: string; location: string; host: string };

/**
 * Who is coming in: today's guests with their state as the front desk
 * checks them in, then the days ahead. Invite with a name, email and
 * arrival time; the arrival note goes out at once and can be resent.
 */
function GuestsView({
  guests,
  team,
  me,
  locations,
  home,
  inviting,
  today,
  now,
  personOf,
  onInviting,
  onAdd,
  onCancel,
  onResend,
}: {
  guests: PortalGuest[];
  team: PortalPerson[];
  me: PortalPerson;
  locations: string[];
  home: string;
  inviting: boolean;
  today: string;
  now: string;
  personOf: (id: string) => PortalPerson | undefined;
  onInviting: (on: boolean) => void;
  onAdd: (g: PortalGuest) => void;
  onCancel: (g: PortalGuest) => void;
  onResend: (g: PortalGuest) => void;
}) {
  const still = useReducedMotion();
  const tween = useTween();
  const nowMin = toMin(now);
  const blank: GuestDraft = { company: "", date: today, email: "", host: me.id, location: home, name: "", time: "" };
  const [draft, setDraft] = React.useState<GuestDraft>(blank);
  const [tried, setTried] = React.useState(false);
  const [sent, setSent] = React.useState<string | null>(null);
  const [showPast, setShowPast] = React.useState(false);
  React.useEffect(() => {
    if (!sent) return;
    const t = setTimeout(() => setSent(null), 2000);
    return () => clearTimeout(t);
  }, [sent]);

  const [open, close] = openHours(draft.date);
  const t = draft.time ? toMin(draft.time) : null;
  const errors = {
    email: !draft.email.trim() ? "Needed for the arrival note" : !EMAIL.test(draft.email.trim()) ? "That doesn't look like an email" : "",
    name: draft.name.trim() ? "" : "Add their name",
    time: t === null ? "Pick an arrival time" : t < open || t >= close ? `Open ${clock(open)} to ${clock(close)}` : draft.date === today && t < nowMin ? "That's already passed" : "",
  };
  const valid = !errors.email && !errors.name && !errors.time;
  const set = (patch: Partial<GuestDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!valid) return;
    onAdd({ company: draft.company.trim() || undefined, date: draft.date, email: draft.email.trim(), host: draft.host, id: `ng${Date.now()}`, location: draft.location, name: draft.name.trim(), status: "expected", time: draft.time });
    setDraft(blank);
    setTried(false);
    onInviting(false);
  };

  const todays = guests.filter((g) => g.date === today).toSorted((a, b) => a.time.localeCompare(b.time));
  const ahead = guests.filter((g) => g.date > today && g.status !== "cancelled").toSorted((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));
  const aheadDays = [...new Set(ahead.map((g) => g.date))];
  const expected = todays.filter((g) => g.status === "expected").length;
  const arrived = todays.filter((g) => g.status === "arrived").length;
  const shownToday = showPast ? todays : todays.filter((g) => g.status !== "cancelled");
  const hostOptions = team.filter((p) => !p.invited);

  const row = (g: PortalGuest) => {
    const late = g.status === "expected" && g.date === today && toMin(g.time) + 15 < nowMin;
    const host = personOf(g.host);
    return (
      <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} key={g.id} layout={still ? false : "position"} transition={tween(duration.base)}>
        <div className={cn("group flex items-center gap-3 border-t px-4 py-2.5", g.status === "cancelled" && "text-muted-foreground")}>
          <span className="w-11 shrink-0 text-sm tabular-nums">{g.time}</span>
          <GradientAvatar className={cn(g.status === "cancelled" && "opacity-40")} name={g.name} size="lg" variant="initials" />
          <div className="min-w-0 flex-1">
            <p className={cn("truncate font-medium text-sm", g.status === "cancelled" && "line-through")}>
              {g.name}
              {g.company && <span className="font-normal text-muted-foreground"> · {g.company}</span>}
            </p>
            <p className="truncate text-muted-foreground text-xs">
              {host?.id === me.id ? "Visiting you" : `Visiting ${host?.name ?? "the team"}`} · {g.location}
            </p>
          </div>
          <ContentSwap className="shrink-0" id={`${g.status}-${late}`}>
            {g.status === "arrived" ? (
              <StatusPill tone="green">Arrived {g.arrivedAt}</StatusPill>
            ) : g.status === "cancelled" ? (
              <StatusPill tone="gray">Cancelled</StatusPill>
            ) : late ? (
              <StatusPill tone="amber">Not here yet</StatusPill>
            ) : (
              <StatusPill tone="blue" variant="outline">
                Expected
              </StatusPill>
            )}
          </ContentSwap>
          {g.status === "expected" && (
            <div className="flex shrink-0 gap-0.5 opacity-60 transition-opacity duration-(--duration-fast) group-hover:opacity-100 group-focus-within:opacity-100">
              <Button
                aria-label={`Resend arrival note to ${g.name}`}
                onClick={() => {
                  setSent(g.id);
                  onResend(g);
                }}
                size="icon-sm"
                variant="ghost"
              >
                {sent === g.id ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <SendIcon className="size-3.5" />}
              </Button>
              <Button aria-label={`Cancel ${g.name}'s visit`} onClick={() => onCancel(g)} size="icon-sm" variant="ghost">
                <Trash2Icon className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      </motion.li>
    );
  };

  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl tracking-tight">Guests</h1>
          <p className="text-muted-foreground text-sm tabular-nums">
            Today: {expected} expected · {arrived} arrived
          </p>
        </div>
        {!inviting && (
          <Button onClick={() => onInviting(true)} size="sm">
            <UserPlusIcon className="size-3.5" /> Add a guest <Kbd>G</Kbd>
          </Button>
        )}
      </header>

      <AnimatePresence initial={false}>
        {inviting && (
          <motion.form
            animate={{ height: "auto", opacity: 1 }}
            aria-label="Invite a guest"
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            noValidate
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                onInviting(false);
              }
            }}
            onSubmit={submit}
            transition={tween(duration.slow)}
          >
            <div className="flex flex-col gap-4 rounded-xl border bg-card p-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <Field invalid={tried && !!errors.name}>
                  <FieldLabel>Name</FieldLabel>
                  <Input onChange={(e) => set({ name: e.target.value })} ref={focusOnMount} placeholder="Full name" value={draft.name} />
                  {tried && errors.name && <FieldError match>{errors.name}</FieldError>}
                </Field>
                <Field invalid={tried && !!errors.email}>
                  <FieldLabel>Email</FieldLabel>
                  <Input onChange={(e) => set({ email: e.target.value })} placeholder="name@company.com" type="email" value={draft.email} />
                  {tried && errors.email && <FieldError match>{errors.email}</FieldError>}
                </Field>
                <Field>
                  <FieldLabel>Company</FieldLabel>
                  <Input onChange={(e) => set({ company: e.target.value })} placeholder="Optional" value={draft.company} />
                </Field>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium text-sm">Day</span>
                  <div className="scrollbar-none flex gap-1 overflow-x-auto overflow-y-hidden">
                    {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d) => (
                      <button
                        aria-pressed={draft.date === d}
                        className={cn("focus-ring h-7 shrink-0 rounded-md border px-2 text-xs transition-colors duration-(--duration-fast)", draft.date === d ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-accent")}
                        key={d}
                        onClick={() => set({ date: d })}
                        type="button"
                      >
                        {dayDiff(today, d) < 2 ? relDay(today, d) : fmtDate(d, { day: "numeric", weekday: "short" })}
                      </button>
                    ))}
                  </div>
                </div>
                <Field className="w-32" invalid={tried && !!errors.time}>
                  <FieldLabel>Arrives</FieldLabel>
                  <TimePicker max={clock(close - 1)} min={clock(open)} onValueChange={(time) => set({ time: time ?? "" })} value={draft.time || null} />
                </Field>
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium text-sm">Where</span>
                  <SegmentedControl aria-label="Location" onValueChange={(v) => v && set({ location: v })} value={draft.location}>
                    {locations.map((l) => (
                      <SegmentedControlItem key={l} size="sm" value={l}>
                        {l}
                      </SegmentedControlItem>
                    ))}
                  </SegmentedControl>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium text-sm">Visiting</span>
                  <Menu>
                    <MenuTrigger render={<Button className="justify-between" variant="outline" />}>
                      <GradientAvatar name={personOf(draft.host)?.name ?? ""} size="xs" />
                      {draft.host === me.id ? "You" : personOf(draft.host)?.name}
                      <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
                    </MenuTrigger>
                    <MenuContent>
                      <MenuRadioGroup onValueChange={(v) => set({ host: String(v) })} value={draft.host}>
                        {hostOptions.map((p) => (
                          <MenuRadioItem key={p.id} value={p.id}>
                            {p.id === me.id ? `${p.name} (you)` : p.name}
                          </MenuRadioItem>
                        ))}
                      </MenuRadioGroup>
                    </MenuContent>
                  </Menu>
                </div>
              </div>
              {tried && errors.time && <p className="-mt-2 text-destructive-foreground text-xs">{errors.time}</p>}
              <div className="flex items-center justify-end gap-2 border-t pt-3">
                <Button onClick={() => onInviting(false)} type="button" variant="ghost">
                  Cancel
                </Button>
                <Button disabled={tried && !valid} type="submit">
                  <SendIcon className="size-3.5" /> Invite and send note
                </Button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <section aria-label="Today" className="flex flex-col rounded-xl border bg-card">
        <div className="flex items-center justify-between px-4 pt-4 pb-2">
          <h2 className="font-medium text-sm">Today</h2>
          {todays.some((g) => g.status === "cancelled") && (
            <button className="focus-ring rounded text-muted-foreground text-xs hover:text-foreground" onClick={() => setShowPast((v) => !v)} type="button">
              {showPast ? "Hide cancelled" : "Show cancelled"}
            </button>
          )}
        </div>
        {shownToday.length === 0 ? (
          <p className="border-t px-4 py-8 text-center text-muted-foreground text-sm">No guests today</p>
        ) : (
          <ul>
            <AnimatePresence initial={false}>{shownToday.map(row)}</AnimatePresence>
          </ul>
        )}
      </section>

      <section aria-label="Coming up" className="flex flex-col rounded-xl border bg-card">
        <h2 className="px-4 pt-4 pb-2 font-medium text-sm">Coming up</h2>
        {aheadDays.length === 0 && <p className="border-t px-4 py-8 text-center text-muted-foreground text-sm">No one invited yet</p>}
        {aheadDays.map((d) => (
          <div key={d}>
            <p className="border-t bg-muted/30 px-4 py-1.5 text-muted-foreground text-xs">{relDay(today, d)}</p>
            <ul>
              <AnimatePresence initial={false}>{ahead.filter((g) => g.date === d).map(row)}</AnimatePresence>
            </ul>
          </div>
        ))}
      </section>
    </>
  );
}

type PersonDraft = { email: string; role: PortalPerson["role"]; desk: boolean };

/**
 * The people on the plan: who has a desk and an access card, and who
 * is an admin. Invite by email, checked against the desks the plan pays
 * for; when they are all taken, invite without one or add a desk.
 * Removing someone frees their desk, with undo.
 */
function TeamView({
  team,
  me,
  company,
  money,
  onTeam,
  onAddDesk,
  onResend,
}: {
  team: PortalPerson[];
  me: PortalPerson;
  company: PortalCompany;
  money: Money;
  onTeam: (next: PortalPerson[], text: string, undoable?: boolean) => void;
  onAddDesk: () => string;
  onResend: (p: PortalPerson) => void;
}) {
  const still = useReducedMotion();
  const tween = useTween();
  const [draft, setDraft] = React.useState<PersonDraft>({ desk: true, email: "", role: "member" });
  const [tried, setTried] = React.useState(false);
  const [hot, setHot] = React.useState<string | null>(null);
  const taken = new Map(team.filter((p) => p.desk).map((p) => [p.desk as string, p]));
  const free = company.desks.filter((d) => !taken.has(d));
  const admins = team.filter((p) => p.role === "admin" && !p.invited).length;
  const email = draft.email.trim().toLowerCase();
  const error = !email ? "Add their work email" : !EMAIL.test(email) ? "That doesn't look like an email" : team.some((p) => p.email === email) ? "Already on the team" : "";
  const noDesk = draft.desk && free.length === 0;
  const sorted = team.toSorted((a, b) => Number(!!a.invited) - Number(!!b.invited) || a.name.localeCompare(b.name));

  const patch = (id: string, fn: (p: PortalPerson) => PortalPerson, text: string, undoable = true) => onTeam(team.map((p) => (p.id === id ? fn(p) : p)), text, undoable);
  const invite = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (error || noDesk) return;
    const local = email.split("@")[0];
    const name = local
      .split(/[._-]/)
      .filter(Boolean)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(" ");
    onTeam([...team, { card: "none", desk: draft.desk ? free[0] : undefined, email, id: `np${Date.now()}`, invited: true, name, role: draft.role }], `Invite sent to ${email}`);
    setDraft({ desk: true, email: "", role: "member" });
    setTried(false);
  };
  const setRole = (p: PortalPerson, role: PortalPerson["role"]) => {
    if (role === p.role) return;
    if (role === "member" && admins <= 1 && !p.invited) return onTeam(team, `${company.name} needs at least one admin`, false);
    patch(p.id, (x) => ({ ...x, role }), `${firstName(p.name)} is now ${role === "admin" ? "an admin" : "a member"}`);
  };

  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-semibold text-2xl tracking-tight">Team</h1>
        <p className="text-muted-foreground text-sm tabular-nums">
          {team.filter((p) => !p.invited).length} people · {taken.size} of {company.desks.length} desks · {free.length} free
        </p>
      </header>

      <section aria-label="Desks" className="flex flex-col gap-3 rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-sm">Desks at {company.location}</h2>
          <CaesuraButton done="Desk added" onAct={() => onAddDesk()} pending="Adding a desk" size="sm" variant="default">
            <PlusIcon className="size-3.5" /> Add a desk · {money(company.deskPrice)}/mo
          </CaesuraButton>
        </div>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
          <AnimatePresence initial={false}>
            {company.desks.map((d) => {
              const p = taken.get(d);
              return (
                <motion.div
                  animate={{ opacity: 1, scale: 1 }}
                  className={cn(
                    "flex h-16 flex-col items-center justify-center gap-1 rounded-lg border text-2xs transition-[background-color,border-color] duration-(--duration-fast)",
                    p ? "bg-background" : "border-dashed text-muted-foreground",
                    p && hot === p.id && "border-primary/50 bg-primary/6",
                  )}
                  initial={still ? false : { opacity: 0, scale: 0.9 }}
                  key={d}
                  onPointerEnter={() => p && setHot(p.id)}
                  onPointerLeave={() => setHot(null)}
                  title={p ? `${d} · ${p.name}` : `${d} · free`}
                  transition={still ? { duration: 0 } : spring.snappy}
                >
                  {p ? <GradientAvatar className={cn(p.invited && "opacity-50")} name={p.name} size="md" /> : <span className="size-6 rounded-full border border-dashed" />}
                  <span className="font-mono tabular-nums">{d}</span>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      </section>

      <form aria-label="Invite a teammate" className="flex flex-col gap-3 rounded-xl border bg-card p-4" noValidate onSubmit={invite}>
        <div className="flex flex-wrap items-end gap-3">
          <Field className="min-w-56 flex-1" invalid={tried && !!error}>
            <FieldLabel>Invite a teammate</FieldLabel>
            <Input
              onChange={(e) => {
                setDraft((d) => ({ ...d, email: e.target.value }));
                if (tried) setTried(false);
              }}
              placeholder="name@vistula.dev"
              type="email"
              value={draft.email}
            />
          </Field>
          <SegmentedControl aria-label="Role" onValueChange={(v) => v && setDraft((d) => ({ ...d, role: v as PortalPerson["role"] }))} value={draft.role}>
            <SegmentedControlItem value="member">Member</SegmentedControlItem>
            <SegmentedControlItem value="admin">Admin</SegmentedControlItem>
          </SegmentedControl>
          <span className="flex h-7 items-center gap-2 text-sm">
            <Switch checked={draft.desk} id="portal-invite-desk" onCheckedChange={(on) => setDraft((d) => ({ ...d, desk: on }))} />
            <label htmlFor="portal-invite-desk">Give a desk</label>
          </span>
          <Button type="submit">
            <UserPlusIcon className="size-3.5" /> Invite
          </Button>
        </div>
        <AnimatePresence initial={false} mode="popLayout">
          {tried && error ? (
            <motion.p animate={{ opacity: 1 }} className="text-destructive-foreground text-xs" exit={{ opacity: 0 }} initial={{ opacity: 0 }} key="error" transition={tween(duration.fast)}>
              {error}
            </motion.p>
          ) : noDesk ? (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-2 rounded-lg bg-warning/10 p-2.5 text-sm" exit={{ opacity: 0 }} initial={still ? false : { opacity: 0, y: -4 }} key="full" transition={tween(duration.base)}>
              <TriangleAlertIcon className="size-4 text-warning-foreground" />
              <span className="flex-1">All {company.desks.length} desks are taken.</span>
              <Button onClick={() => setDraft((d) => ({ ...d, desk: false }))} size="xs" variant="outline">
                Invite without a desk
              </Button>
              <CaesuraButton done="Desk added" onAct={() => onAddDesk()} pending="Adding a desk" size="sm">
                Add a desk · {money(company.deskPrice)}/mo
              </CaesuraButton>
            </motion.div>
          ) : (
            draft.desk &&
            email && (
              <motion.p animate={{ opacity: 1 }} className="text-muted-foreground text-xs" exit={{ opacity: 0 }} initial={{ opacity: 0 }} key="desk" transition={tween(duration.fast)}>
                Gets desk {free[0]} · {free.length - 1} left after
              </motion.p>
            )
          )}
        </AnimatePresence>
      </form>

      <section aria-label="People" className="flex flex-col rounded-xl border bg-card">
        <ul>
          <AnimatePresence initial={false}>
            {sorted.map((p) => {
              const you = p.id === me.id;
              return (
                <motion.li
                  animate={{ height: "auto", opacity: 1 }}
                  className="overflow-hidden"
                  exit={{ height: 0, opacity: 0 }}
                  initial={{ height: 0, opacity: 0 }}
                  key={p.id}
                  layout={still ? false : "position"}
                  onPointerEnter={() => setHot(p.id)}
                  onPointerLeave={() => setHot(null)}
                  transition={tween(duration.base)}
                >
                  <div className={cn("flex items-center gap-3 border-t px-4 py-2.5 transition-colors duration-(--duration-fast) first:border-t-0", hot === p.id && "bg-accent/40")}>
                    <GradientAvatar className={cn(p.invited && "opacity-50")} name={p.name} size="lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-sm">
                        {p.name}
                        {you && <span className="font-normal text-muted-foreground"> (you)</span>}
                      </p>
                      <p className="truncate text-muted-foreground text-xs">{p.email}</p>
                    </div>
                    <span className="hidden w-16 shrink-0 font-mono text-muted-foreground text-xs sm:block">{p.desk ?? "No desk"}</span>
                    <span className="hidden w-28 shrink-0 sm:block">
                      {p.invited ? (
                        <StatusPill tone="blue">Invite sent</StatusPill>
                      ) : p.card === "active" ? (
                        <StatusPill tone="green">Card active</StatusPill>
                      ) : p.card === "requested" ? (
                        <StatusPill tone="amber">Card on its way</StatusPill>
                      ) : (
                        <Button onClick={() => patch(p.id, (x) => ({ ...x, card: "requested" }), `Access card requested for ${firstName(p.name)}`)} size="xs" variant="outline">
                          <KeyRoundIcon className="size-3" /> Request card
                        </Button>
                      )}
                    </span>
                    <Menu>
                      <MenuTrigger render={<Button className="w-24 justify-between" size="sm" variant="ghost" />}>
                        <span className="capitalize">{p.role}</span>
                        <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
                      </MenuTrigger>
                      <MenuContent align="end">
                        <MenuRadioGroup onValueChange={(v) => setRole(p, v as PortalPerson["role"])} value={p.role}>
                          <MenuRadioItem value="admin">Admin</MenuRadioItem>
                          <MenuRadioItem value="member">Member</MenuRadioItem>
                        </MenuRadioGroup>
                      </MenuContent>
                    </Menu>
                    <Menu>
                      <MenuTrigger render={<Button aria-label={`More for ${p.name}`} size="icon-sm" variant="ghost" />}>
                        <EllipsisIcon className="size-3.5" />
                      </MenuTrigger>
                      <MenuContent align="end">
                        <MenuGroup>
                          <MenuGroupLabel>Desk</MenuGroupLabel>
                          <MenuRadioGroup
                            onValueChange={(v) => {
                              const desk = v === "none" ? undefined : String(v);
                              patch(p.id, (x) => ({ ...x, desk }), desk ? `${firstName(p.name)} moved to ${desk}` : `${firstName(p.name)} has no desk now`);
                            }}
                            value={p.desk ?? "none"}
                          >
                            {[...(p.desk ? [p.desk] : []), ...free].toSorted().map((d) => (
                              <MenuRadioItem key={d} value={d}>
                                {d}
                              </MenuRadioItem>
                            ))}
                            <MenuRadioItem value="none">No desk</MenuRadioItem>
                          </MenuRadioGroup>
                        </MenuGroup>
                        <MenuSeparator />
                        {p.invited && (
                          <MenuItem onSelect={() => onResend(p)} value="resend">
                            <SendIcon className="size-3.5" /> Resend invite
                          </MenuItem>
                        )}
                        <MenuItem
                          destructive
                          disabled={you}
                          onSelect={() => onTeam(team.filter((x) => x.id !== p.id), p.invited ? `Invite to ${p.email} withdrawn` : `${p.name} removed${p.desk ? `, ${p.desk} is free` : ""}`)}
                          value="remove"
                        >
                          <UserMinusIcon className="size-3.5" /> {p.invited ? "Withdraw invite" : you ? "You can't remove yourself" : "Remove from team"}
                        </MenuItem>
                      </MenuContent>
                    </Menu>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </section>
    </>
  );
}

const CARD_BRANDS: [RegExp, string][] = [
  [/^4/, "Visa"],
  [/^(5[1-5]|2[2-7])/, "Mastercard"],
  [/^3[47]/, "Amex"],
];

/** The Luhn check every card number passes. */
function luhn(digits: string) {
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2;
    sum += d;
  }
  return digits.length >= 13 && sum % 10 === 0;
}

/**
 * A new card in three fields: the number groups itself as you type and
 * names its brand, the expiry takes MM/YY, the code 3 or 4 digits.
 */
function CardForm({ name, today, onSave, onCancel }: { name: string; today: string; onSave: (c: MemberPortalProps["card"]) => void; onCancel: () => void }) {
  const [num, setNum] = React.useState("");
  const [exp, setExp] = React.useState("");
  const [cvc, setCvc] = React.useState("");
  const [tried, setTried] = React.useState(false);
  const digits = num.replace(/\D/g, "");
  const brand = CARD_BRANDS.find(([re]) => re.test(digits))?.[1];
  const [mm, yy] = exp.split("/");
  const expires = mm && yy?.length === 2 ? `20${yy}-${mm.padStart(2, "0")}` : "";
  const errors = {
    cvc: /^\d{3,4}$/.test(cvc) ? "" : "3 or 4 digits",
    exp: !expires || Number(mm) < 1 || Number(mm) > 12 ? "Use MM/YY" : expires < today.slice(0, 7) ? "That date has passed" : "",
    num: luhn(digits) ? "" : "Check the number",
  };
  const ok = !errors.num && !errors.exp && !errors.cvc;
  const esc = (e: React.KeyboardEvent) => {
    if (e.key !== "Escape") return;
    e.stopPropagation();
    onCancel();
  };
  return (
    <form
      className="flex flex-col gap-3 border-t p-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (ok) onSave({ brand: brand ?? "Card", expires, last4: digits.slice(-4), name });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_6rem_5rem]">
        <Field invalid={tried && !!errors.num}>
          <FieldLabel>Card number</FieldLabel>
          <div className="relative">
            <Input
              autoComplete="cc-number"
              className="pr-24 font-mono tabular-nums"
              inputMode="numeric"
              onChange={(e) => setNum(e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 "))}
              onKeyDown={esc} placeholder="1234 1234 1234 1234"
              ref={focusOnMount}
              value={num}
            />
            <ContentSwap className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground text-xs" id={brand ?? "none"}>
              {brand}
            </ContentSwap>
          </div>
          {tried && errors.num && <FieldError match>{errors.num}</FieldError>}
        </Field>
        <Field invalid={tried && !!errors.exp}>
          <FieldLabel>Expires</FieldLabel>
          <Input
            autoComplete="cc-exp"
            className="font-mono tabular-nums"
            inputMode="numeric"
            onChange={(e) => {
              const d = e.target.value.replace(/\D/g, "").slice(0, 4);
              setExp(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
            }}
            onKeyDown={esc} placeholder="MM/YY"
            value={exp}
          />
          {tried && errors.exp && <FieldError match>{errors.exp}</FieldError>}
        </Field>
        <Field invalid={tried && !!errors.cvc}>
          <FieldLabel>Code</FieldLabel>
          <Input autoComplete="cc-csc" className="font-mono tabular-nums" inputMode="numeric" onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))} onKeyDown={esc} placeholder="123" value={cvc} />
          {tried && errors.cvc && <FieldError match>{errors.cvc}</FieldError>}
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onCancel} type="button" variant="ghost">
          Cancel
        </Button>
        <Button type="submit">Save card</Button>
      </div>
    </form>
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
  onCard,
  onDownload,
}: {
  company: PortalCompany;
  team: PortalPerson[];
  hours: Hours;
  invoices: PortalInvoice[];
  card: MemberPortalProps["card"];
  onCard: (c: MemberPortalProps["card"]) => void;
  money: Money;
  nextAmount: number;
  today: string;
  onSay: (t: string) => void;
  onDownload?: (i: PortalInvoice) => void;
}) {
  const tween = useTween();
  const [open, setOpen] = React.useState<string | null>(null);
  const [got, setGot] = React.useState<Set<string>>(new Set());
  const [editing, setEditing] = React.useState(false);
  const months = monthsBetween(today.slice(0, 7), card.expires);
  const expiring = months <= 1;
  const desksUsed = team.filter((p) => p.desk).length;
  const next = invoices.filter((i) => i.status !== "paid").toSorted((a, b) => a.date.localeCompare(b.date))[0];
  const upcomingLines = (i: PortalInvoice) => {
    const desks = nextAmount - i.amount - hours.extra;
    return [
      ...i.items,
      ...(desks > 0 ? [{ amount: desks, label: `Extra desks × ${Math.round(desks / company.deskPrice)}` }] : []),
      ...(hours.extra > 0 ? [{ amount: hours.extra, label: `Room hours over allowance, ${fmtDate(today, { month: "long" })} (${fmtHours(hours.over)})` }] : []),
    ];
  };
  const download = (i: PortalInvoice) =>
    new Promise<void>((done) =>
      setTimeout(() => {
        setGot((s) => new Set(s).add(i.id));
        onDownload?.(i);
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

      <section aria-label="Payment method" className={cn("flex flex-col rounded-xl border transition-colors duration-(--duration-base)", expiring && !editing ? "border-warning/30 bg-warning/8" : "bg-card")}>
        <div className="flex items-center gap-3 p-4">
          <span className="grid h-9 w-12 shrink-0 place-items-center rounded-md border bg-background">
            <CreditCardIcon className="size-4" />
          </span>
          <ContentSwap className="min-w-0 flex-1" id={card.last4}>
            <p className="font-medium text-sm">
              {card.brand} ending {card.last4}
            </p>
            <p className={cn("text-xs", expiring ? "text-warning-foreground" : "text-muted-foreground")}>
              {months < 0 ? "Expired" : months === 0 ? "Expires this month" : months === 1 ? "Expires next month" : "Expires"} · {card.expires.slice(5)}/{card.expires.slice(2, 4)}
            </p>
          </ContentSwap>
          {!editing && (
            <Button onClick={() => setEditing(true)} size="sm" variant={expiring ? "default" : "outline"}>
              {expiring ? "Update card" : "Change"}
            </Button>
          )}
        </div>
        <AnimatePresence initial={false}>
          {editing && (
            <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={{ height: 0, opacity: 0 }} transition={tween(duration.slow)}>
              <CardForm
                name={card.name}
                onCancel={() => setEditing(false)}
                onSave={(c) => {
                  setEditing(false);
                  onCard(c);
                }}
                today={today}
              />
            </motion.div>
          )}
        </AnimatePresence>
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
                        {(i.status === "upcoming" ? upcomingLines(i) : i.items).map((l) => (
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

const RUN = "absolute inset-0 origin-left transition-transform duration-(--duration-panel) ease-out motion-reduce:transition-none";

/** This month's room hours on one track: used, booked, then over the line. */
function UsageBar({ hours, allowance }: { hours: Hours; allowance: number }) {
  const total = Math.max(allowance, hours.used) || 1;
  const pct = (h: number) => `${(h / total) * 100}%`;
  const done = Math.min(hours.done, allowance);
  const booked = Math.max(0, Math.min(hours.used, allowance) - done);
  // Each run sits where the one before ends and grows from its own start, by transform, so nothing reflows.
  const run = (from: number, length: number): React.CSSProperties => ({ transform: `translateX(${(from / total) * 100}%) scaleX(${length / total})` });
  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative h-2 overflow-hidden rounded-full bg-muted">
        <span className={cn(RUN, "bg-primary")} style={run(0, done)} />
        <span className={cn(RUN, "bg-primary/35")} style={run(done, booked)} />
        <span className={cn(RUN, "bg-warning")} style={run(done + booked, hours.over)} />
        {hours.over > 0 && <span className="absolute inset-y-0 w-0.5 bg-background" style={{ left: pct(allowance) }} />}
      </div>
      <p className="text-muted-foreground text-xs tabular-nums">
        {fmtHours(hours.done)} used · {fmtHours(hours.booked)} booked · {hours.over ? `${fmtHours(hours.over)} over` : `${fmtHours(hours.left)} left`}
      </p>
    </div>
  );
}

function focusOnMount(el: HTMLInputElement | null) {
  el?.focus({ preventScroll: true });
}
