"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import { DatePicker, type DatePickerProps } from "@/components/base/date-picker";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  BanIcon,
  Building2Icon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
  CircleCheckIcon,
  CopyIcon,
  EllipsisIcon,
  FlameIcon,
  GlobeIcon,
  LaptopIcon,
  MailIcon,
  MapPinIcon,
  MessageSquareIcon,
  MonitorIcon,
  PanelRightIcon,
  PartyPopperIcon,
  SmartphoneIcon,
  PlusIcon,
  ReceiptIcon,
  RotateCcwIcon,
  SearchIcon,
  SendIcon,
  Trash2Icon,
  UserRoundCheckIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { Property, PropertyEmpty, PropertyList } from "@/components/base/property-list";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { type Slot, SlotPicker } from "@/components/base/slot-picker";
import { StageStepper } from "@/components/base/stage-stepper";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { TagInput } from "@/components/base/tag-input";
import { Tabs, TabsList, TabsTab } from "@/components/base/tabs";
import { Textarea } from "@/components/base/textarea";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type LeadStage = "new" | "contacted" | "tour" | "proposal" | "won" | "lost";
export type LeadSource = "website" | "referral" | "event" | "walk-in" | "phone" | "partner" | "broker";
export type LeadSpaceKind = "hot-desk" | "dedicated" | "office" | "meeting" | "event";
export type LeadActivityKind = "email" | "call" | "tour" | "note" | "stage" | "quote" | "task";
export type LeadCallOutcome = "connected" | "voicemail" | "no-answer" | "callback";
export type LeadRecordTab = "overview" | "activity" | "quotes" | "tasks";
export type LeadQuoteStatus = "draft" | "sent" | "viewed" | "accepted" | "declined" | "expired";

export interface LeadContact {
  name: string;
  role: string;
  email: string;
  phone: string;
}

/** What the lead is looking for. */
export interface LeadNeeds {
  kinds: LeadSpaceKind[];
  teamSize: number;
  /** ISO date, YYYY-MM-DD, or null when unknown. */
  moveIn: string | null;
  /** A month, in the currency. */
  budget: { min: number | null; max: number | null };
  /** Location names, in order of preference. */
  locations: string[];
  mustHaves: string[];
}

export interface LeadNextStep {
  text: string;
  /** ISO date, YYYY-MM-DD. */
  due: string;
}

/** A tour on the calendar. Times are minutes from midnight. */
export interface LeadTour {
  date: string;
  location: string;
  start: number;
  end: number;
}

export interface Lead {
  id: string;
  /** The company, or the person's name for a person. */
  name: string;
  kind: "company" | "person";
  /** Seed for the gradient logo. Defaults to the name. */
  logo?: string;
  stage: LeadStage;
  /** For a lost lead: the stage it was in, so reopening goes back there. */
  lostFrom?: LeadStage | null;
  lostReason?: string | null;
  source: LeadSource;
  owner: string;
  /** Estimated value a month. */
  value: number;
  contact: LeadContact;
  /** A bare domain, or "". */
  website: string;
  /** ISO date it came in. */
  created: string;
  needs: LeadNeeds;
  next: LeadNextStep | null;
  tour?: LeadTour | null;
  tags: string[];
}

export interface LeadActivity {
  id: string;
  kind: LeadActivityKind;
  /** Local time, YYYY-MM-DDTHH:mm. */
  at: string;
  by: string;
  text: string;
  /** Calls only. */
  outcome?: LeadCallOutcome;
  /** Calls only, in minutes. */
  minutes?: number;
}

export interface LeadQuote {
  id: string;
  number: string;
  status: LeadQuoteStatus;
  /** A month, in the currency. */
  monthly: number;
  plan?: string;
  seats?: number;
  /** ISO dates. */
  sent?: string;
  expires?: string;
}

/** A follow-up. */
export interface LeadTask {
  id: string;
  text: string;
  /** ISO date, YYYY-MM-DD. */
  due: string;
  owner?: string;
  done?: boolean;
}

/** A location the lead can pick, with the desks free there now. */
export interface LeadLocation {
  name: string;
  city?: string;
  free?: number;
}

/** A tour someone else already booked, so the picker steers around it. */
export type LeadBookedTour = LeadTour & { label?: string };

/** What `onUpdate` reports: only what changed. Undo reports the old values the same way. */
export type LeadUpdate = Partial<Pick<Lead, "stage" | "lostReason" | "lostFrom" | "owner" | "source" | "value" | "website" | "needs" | "next" | "tour" | "tags">> & {
  contact?: Partial<LeadContact>;
};

export interface LeadRecordProps {
  lead: Lead;
  /** Newest first is not required: the timeline sorts by `at`. */
  activity: LeadActivity[];
  quotes?: LeadQuote[];
  tasks?: LeadTask[];
  /** Staff who can own the lead. */
  owners: string[];
  locations: LeadLocation[];
  /** Must-haves offered as one-click suggestions. */
  mustHaveOptions?: string[];
  /** Tours already on the calendar at each location. */
  tours?: LeadBookedTour[];
  /** Reasons offered when the lead is marked lost; keys 1–9 pick them. */
  lostReasons?: string[];
  /** Today, YYYY-MM-DD. */
  today: string;
  /** Who is signed in, for what they log. */
  me?: string;
  currency?: string;
  /** Tab shown first, for restoring the view. */
  initialTab?: LeadRecordTab;
  onTabChange?: (tab: LeadRecordTab) => void;
  /** The details panel starts open (wide layouts) or folded. */
  initialPanel?: boolean;
  onPanelChange?: (open: boolean) => void;
  /** Fields changed: stage, owner, value, needs, next step, contact... */
  onUpdate?: (fields: LeadUpdate) => void | Promise<void>;
  /** Something was logged: a note, a stage move, a finished step. */
  onActivityAdd?: (activity: LeadActivity) => void | Promise<void>;
  /**
   * An entry left the timeline: a deleted note (its undo calls onActivityRestore
   * with it and its old position), or an entry an undo took back.
   */
  onActivityRemove?: (id: string) => void | Promise<void>;
  onActivityRestore?: (activity: LeadActivity, index: number) => void | Promise<void>;
  /** Email the contact. */
  onEmail?: (email: string) => void;
  /** Start a quote for this lead. */
  onNewQuote?: () => void;
  /** A tour was booked or moved. Undo reports the old one, or onTourCancel when there was none. */
  onBookTour?: (tour: LeadTour) => void | Promise<void>;
  /** The tour was cancelled. Undo books it again with onBookTour. */
  onTourCancel?: (tour: LeadTour) => void | Promise<void>;
  /**
   * Turn the lead into a client. Gets the lead as it stands, already marked
   * won, with the agreed move-in in `needs.moveIn`. Return a Promise to keep
   * the button busy; a rejection leaves the lead as it was.
   */
  onConvert?: (lead: Lead) => void | Promise<void>;
  /** Open the client a won lead became. */
  onOpenClient?: () => void;
  onOpenQuote?: (id: string) => void;
  /** A quote changed, like a draft sent. Undo reports the old values. */
  onQuoteUpdate?: (id: string, fields: Partial<Pick<LeadQuote, "status" | "sent">>) => void | Promise<void>;
  onTaskAdd?: (task: LeadTask) => void | Promise<void>;
  /** A task was done, undone, renamed or moved. Undo reports the old values. */
  onTaskUpdate?: (id: string, fields: Partial<Pick<LeadTask, "text" | "due" | "done">>) => void | Promise<void>;
  /** A task was deleted. Undo calls onTaskRestore with it and its old position. */
  onTaskRemove?: (id: string) => void | Promise<void>;
  onTaskRestore?: (task: LeadTask, index: number) => void | Promise<void>;
  className?: string;
}

const STAGES: { id: Exclude<LeadStage, "lost">; label: string }[] = [
  { id: "new", label: "New" },
  { id: "contacted", label: "Contacted" },
  { id: "tour", label: "Tour booked" },
  { id: "proposal", label: "Proposal" },
  { id: "won", label: "Won" },
];
const STAGE_LABEL: Record<LeadStage, string> = { contacted: "Contacted", lost: "Lost", new: "New", proposal: "Proposal", tour: "Tour booked", won: "Won" };
const SOURCE_LABEL: Record<LeadSource, string> = {
  broker: "Broker",
  event: "Event",
  partner: "Partner",
  phone: "Phone",
  referral: "Referral",
  website: "Website",
  "walk-in": "Walk-in",
};
const SOURCES = Object.keys(SOURCE_LABEL) as LeadSource[];
const KINDS: { id: LeadSpaceKind; label: string; icon: typeof MailIcon }[] = [
  { icon: LaptopIcon, id: "hot-desk", label: "Hot desks" },
  { icon: MonitorIcon, id: "dedicated", label: "Dedicated desks" },
  { icon: Building2Icon, id: "office", label: "Private office" },
  { icon: UsersIcon, id: "meeting", label: "Meeting rooms" },
  { icon: PartyPopperIcon, id: "event", label: "Events" },
];
const ACTIVITY_ICON: Record<LeadActivityKind, typeof MailIcon> = {
  call: SmartphoneIcon,
  email: MailIcon,
  note: MessageSquareIcon,
  quote: MailIcon,
  stage: CircleCheckIcon,
  task: CheckIcon,
  tour: MapPinIcon,
};
const ACTIVITY_LABEL: Partial<Record<LeadActivityKind, string>> = { call: "Calls", email: "Emails", note: "Notes", tour: "Tours" };
const FILTER_KINDS = ["email", "call", "tour", "note"] as const;
type FilterKind = (typeof FILTER_KINDS)[number];
const OUTCOME: Record<LeadCallOutcome, { label: string; tone: StatusTone }> = {
  callback: { label: "Call back", tone: "amber" },
  connected: { label: "Connected", tone: "green" },
  "no-answer": { label: "No answer", tone: "gray" },
  voicemail: { label: "Voicemail", tone: "blue" },
};
const TABS: { id: LeadRecordTab; label: string; key: string }[] = [
  { id: "overview", key: "1", label: "Overview" },
  { id: "activity", key: "2", label: "Activity" },
  { id: "quotes", key: "3", label: "Quotes" },
  { id: "tasks", key: "4", label: "Tasks" },
];
const QUOTE_STATUS: Record<LeadQuoteStatus, { label: string; tone: StatusTone }> = {
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "red" },
  draft: { label: "Draft", tone: "gray" },
  expired: { label: "Expired", tone: "gray" },
  sent: { label: "Sent", tone: "blue" },
  viewed: { label: "Viewed", tone: "violet" },
};
const OUTCOMES = Object.keys(OUTCOME) as LeadCallOutcome[];
const CALL_LENGTHS = [5, 15, 30];
const NO_QUOTES: LeadQuote[] = [];
const NO_TASKS: LeadTask[] = [];
type Composer = "note" | "call";
/** A next step to offer once one is done, by stage. */
const SUGGESTED_STEPS: Record<LeadStage, string[]> = {
  contacted: ["Book a tour", "Send floor plans", "Follow up by phone"],
  lost: ["Check back in three months"],
  new: ["Call to qualify", "Email pricing", "Book a tour"],
  proposal: ["Follow up on the quote", "Agree the start date", "Send the contract"],
  tour: ["Send a quote", "Follow up after the tour"],
  won: ["Plan the move-in", "Send the welcome pack"],
};
type TextField = "name" | "role" | "email" | "phone" | "website";
const FIELD_LABEL: Record<TextField, string> = { email: "Email", name: "Contact", phone: "Phone", role: "Role", website: "Website" };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WEB = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
const FIELD_CHECK: Partial<Record<TextField, (v: string) => boolean>> = {
  email: (v) => !v || EMAIL.test(v),
  website: (v) => !v || WEB.test(v.replace(/^[a-z]+:\/\//i, "").replace(/\/.*$/, "")),
};
const NO_OPTIONS: string[] = [];
const NO_TOURS: LeadBookedTour[] = [];
const LOST_REASONS = ["Price", "Went elsewhere", "Too far", "Timing", "Size didn't fit", "No response"];
const OPENS = 8 * 60;
const CLOSES = 19 * 60;
const WEEKENDS: DatePickerProps["unavailable"] = { weekday: [0, 6] };
/** Below this width the details panel folds into an overlay. */
const WIDE = 1000;
const DAY = 86_400_000;

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};
const typing = (target: EventTarget | null) => target instanceof HTMLElement && !!target.closest("input, textarea, select, [contenteditable], [role=combobox]");
const epoch = (iso: string) => Date.parse(`${iso.slice(0, 10)}T00:00:00Z`);
const daysBetween = (from: string, to: string) => Math.round((epoch(to) - epoch(from)) / DAY);
const addDays = (iso: string, n: number) => new Date(epoch(iso) + n * DAY).toISOString().slice(0, 10);
const shortDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const formatDay = (iso: string) => shortDate.format(epoch(iso));
const formatLong = (iso: string) => longDate.format(epoch(iso));
/** The time on the clock now, HH:mm. Only call it from events. */
const clockNow = () => new Date().toTimeString().slice(0, 5);
const hm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const weekDay = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC", weekday: "short" });
const tourDay = (iso: string) => weekDay.format(epoch(iso));
/** The next weekday after `iso`. */
const nextWorkday = (iso: string) => {
  let d = addDays(iso, 1);
  while ([0, 6].includes(new Date(epoch(d)).getUTCDay())) d = addDays(d, 1);
  return d;
};
let seq = 0;
/** A local id for something made here. Only call it from events. */
const freshId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${seq++}`;
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

/** "Today", "Yesterday", "Dec 21". */
function dayHeading(iso: string, today: string) {
  const n = daysBetween(iso, today);
  if (n === 0) return "Today";
  if (n === 1) return "Yesterday";
  return formatDay(iso);
}

/** How a due date reads against today. */
function dueOf(due: string, today: string): { label: string; tone: "late" | "today" | "soon" | "later" } {
  const n = daysBetween(today, due);
  if (n < 0) return { label: n === -1 ? "Yesterday" : `${-n} days late`, tone: "late" };
  if (n === 0) return { label: "Today", tone: "today" };
  if (n === 1) return { label: "Tomorrow", tone: "soon" };
  return { label: n < 7 ? `In ${n} days` : formatDay(due), tone: "later" };
}

export interface LeadScoreFactor {
  id: string;
  label: string;
  points: number;
  max: number;
}

/**
 * How warm a lead is, out of 100, from what is known about it: whether the
 * budget covers the estimate, how soon they move, how recently they were
 * in touch, a tour, where they came from and how big the team is.
 */
export function leadScore(lead: Lead, activity: LeadActivity[], today: string): { total: number; factors: LeadScoreFactor[] } {
  const { budget, moveIn, teamSize } = lead.needs;
  const budgetPts = budget.max === null ? (budget.min === null ? 6 : 10) : budget.max >= lead.value ? 25 : budget.max >= lead.value * 0.8 ? 12 : 0;
  const days = moveIn ? daysBetween(today, moveIn) : null;
  const soonPts = days === null ? 0 : days <= 60 ? 20 : days <= 120 ? 10 : 3;
  const touch = activity
    .filter((a) => a.kind === "email" || a.kind === "tour" || (a.kind === "call" && a.outcome === "connected"))
    .map((a) => daysBetween(a.at, today))
    .filter((n) => n >= 0);
  const recent = touch.length ? Math.min(...touch) : null;
  const touchPts = recent === null ? 0 : recent <= 7 ? 20 : recent <= 14 ? 10 : 0;
  const tourPts = lead.tour || activity.some((a) => a.kind === "tour") ? 15 : 0;
  const sourcePts = { broker: 3, event: 7, partner: 10, phone: 5, referral: 10, "walk-in": 7, website: 5 }[lead.source];
  const sizePts = teamSize >= 10 ? 10 : teamSize >= 4 ? 6 : 3;
  const factors: LeadScoreFactor[] = [
    { id: "budget", label: "Budget covers it", max: 25, points: budgetPts },
    { id: "soon", label: "Moves in soon", max: 20, points: soonPts },
    { id: "touch", label: "Recently in touch", max: 20, points: touchPts },
    { id: "tour", label: "Toured", max: 15, points: tourPts },
    { id: "source", label: SOURCE_LABEL[lead.source], max: 10, points: sourcePts },
    { id: "size", label: "Team size", max: 10, points: sizePts },
  ];
  return { factors, total: factors.reduce((n, f) => n + f.points, 0) };
}

const temperature = (score: number): { label: string; tone: StatusTone } =>
  score >= 70 ? { label: "Hot", tone: "orange" } : score >= 40 ? { label: "Warm", tone: "amber" } : { label: "Cold", tone: "blue" };

type Toast = { id: number; text: string; undo?: () => void };

/**
 * A sales lead: someone interested in space. The header carries who they
 * are, a score worked out from what is known, the owner, the value and
 * the stage, moved with a click. Overview holds what they want and the
 * next step; Activity is the timeline, with notes. Every change can be
 * undone from the toast.
 */
export function LeadRecord(props: LeadRecordProps) {
  const { owners, locations, today, className } = props;
  const { onTabChange, onPanelChange, onUpdate, onActivityAdd, onActivityRemove, onActivityRestore, onEmail } = props;
  const { onNewQuote, onBookTour, onTourCancel, onConvert, onOpenClient } = props;
  const { onOpenQuote, onQuoteUpdate, onTaskAdd, onTaskUpdate, onTaskRemove, onTaskRestore } = props;
  const mustHaveOptions = props.mustHaveOptions ?? NO_OPTIONS;
  const tours = props.tours ?? NO_TOURS;
  const lostReasons = props.lostReasons ?? LOST_REASONS;
  const me = props.me ?? "You";
  const reduce = useReducedMotion();
  const root = React.useRef<HTMLDivElement>(null);
  const currency = props.currency ?? "EUR";
  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency, maximumFractionDigits: 0, style: "currency" }), [currency]);

  const [lead, setLead] = React.useState(props.lead);
  const [activity, setActivity] = React.useState(props.activity);
  const [tab, setTabState] = React.useState<LeadRecordTab>(() => (TABS.some((t) => t.id === props.initialTab) ? (props.initialTab ?? "overview") : "overview"));
  const [wide, setWide] = React.useState(true);
  const [pinnedPanel, setPinnedPanel] = React.useState(props.initialPanel ?? true);
  const [peek, setPeek] = React.useState(false);
  const [toast, setToast] = React.useState<Toast | null>(null);
  const [kinds, setKinds] = React.useState<FilterKind[]>([]);
  const [find, setFind] = React.useState("");
  const [note, setNote] = React.useState("");
  const [valueOpen, setValueOpen] = React.useState(false);
  const [valueDraft, setValueDraft] = React.useState<number | null>(props.lead.value);
  const [stepDraft, setStepDraft] = React.useState<{ text: string; due: string | null }>({ due: addDays(today, 1), text: "" });
  const panelRef = React.useRef<HTMLElement>(null);
  const findRef = React.useRef<HTMLInputElement>(null);
  const stepRef = React.useRef<HTMLInputElement>(null);
  const focusComposer = React.useRef(false);
  const firstPick = props.lead.needs.locations[0] ?? locations[0]?.name ?? "";
  const [planning, setPlanning] = React.useState(false);
  const [plan, setPlan] = React.useState<{ date: string | null; location: string; slot: Slot | null }>({ date: nextWorkday(today), location: firstPick, slot: null });
  const tourFocus = React.useRef(false);
  const composerEl = React.useRef<HTMLTextAreaElement | null>(null);
  const composerRef = React.useCallback((node: HTMLTextAreaElement | null) => {
    composerEl.current = node;
    if (!node || !focusComposer.current) return;
    focusComposer.current = false;
    node.focus({ preventScroll: true });
  }, []);
  const tourEl = React.useRef<HTMLElement | null>(null);
  // The planner mounts after the swap; its day strip takes focus when T asked for it.
  const plannerRef = React.useCallback((node: HTMLDivElement | null) => {
    if (!node || !tourFocus.current) return;
    tourFocus.current = false;
    node.scrollIntoView({ block: "nearest" });
    node.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true });
  }, []);
  const [losing, setLosing] = React.useState(false);
  const [converting, setConverting] = React.useState(false);
  const [moveIn, setMoveIn] = React.useState<string | null>(props.lead.needs.moveIn);
  /** The lead was converted here, so the won card plays its entrance. */
  const [justWon, setJustWon] = React.useState(false);
  const [quotes, setQuotes] = React.useState(props.quotes ?? NO_QUOTES);
  const [tasks, setTasks] = React.useState(props.tasks ?? NO_TASKS);
  const [mode, setMode] = React.useState<Composer>("note");
  const [call, setCall] = React.useState<{ outcome: LeadCallOutcome; minutes: number | null }>({ minutes: 15, outcome: "connected" });
  const [taskDraft, setTaskDraft] = React.useState<{ text: string; due: string | null }>({ due: addDays(today, 1), text: "" });
  const [showDone, setShowDone] = React.useState(false);
  const taskRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const el = root.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => setWide((entry?.contentRect.width ?? WIDE) >= WIDE));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast((t) => (t?.id === toast.id ? null : t)), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const refocus = () => requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));

  /** Adds to the timeline and tells the host. Returns what was logged, for undo. */
  const log = (kind: LeadActivityKind, text: string, extra?: Pick<LeadActivity, "outcome" | "minutes">) => {
    const entry: LeadActivity = { at: `${today}T${clockNow()}`, by: me, id: freshId("a"), kind, text, ...extra };
    setActivity((all) => [entry, ...all]);
    emit(onActivityAdd, entry);
    return entry;
  };
  const unlog = (entry: LeadActivity) => {
    setActivity((all) => all.filter((a) => a.id !== entry.id));
    emit(onActivityRemove, entry.id);
  };

  /** Applies fields to the lead and reports them, with an undo that puts the old ones back. */
  const change = (fields: LeadUpdate, text?: string, after?: { undo?: () => void }) => {
    const was: LeadUpdate = {};
    for (const key of Object.keys(fields) as (keyof LeadUpdate)[]) {
      if (key === "contact") was.contact = { ...lead.contact };
      else (was as Record<string, unknown>)[key] = lead[key];
    }
    const apply = (f: LeadUpdate) => setLead((l) => ({ ...l, ...f, contact: f.contact ? { ...l.contact, ...f.contact } : l.contact }));
    apply(fields);
    emit(onUpdate, fields);
    if (text)
      say(text, () => {
        apply(was);
        emit(onUpdate, was);
        after?.undo?.();
      });
  };

  const setTab = (next: LeadRecordTab) => {
    if (next === tab) return;
    setTabState(next);
    onTabChange?.(next);
  };

  const panelOpen = wide ? pinnedPanel : peek;
  const togglePanel = () => {
    if (wide) {
      setPinnedPanel((v) => !v);
      onPanelChange?.(!pinnedPanel);
    } else {
      setPeek((v) => !v);
      if (peek) refocus();
      else requestAnimationFrame(() => panelRef.current?.focus({ preventScroll: true }));
    }
  };
  const closePeek = () => {
    setPeek(false);
    refocus();
  };

  const email = () => lead.contact.email && onEmail?.(lead.contact.email);
  const score = leadScore(lead, activity, today);
  const temp = temperature(score.total);
  const lost = lead.stage === "lost";
  const won = lead.stage === "won";

  const moveStage = (label: string) => {
    const next = STAGES.find((s) => s.label === label)?.id;
    if (!next || next === lead.stage) return;
    // Winning goes through the convert step, so the client gets made.
    if (next === "won") {
      openConvert();
      return;
    }
    const entry = log("stage", `Moved to ${STAGE_LABEL[next]}`);
    change({ stage: next }, `Moved to ${STAGE_LABEL[next]}`, { undo: () => unlog(entry) });
  };

  // Tours: pick a place, a day and a slot; booking moves an early lead to Tour booked.
  const openPlanner = () => {
    const t = lead.tour;
    setPlan(t ? { date: t.date, location: t.location, slot: { end: t.end, start: t.start } } : { date: nextWorkday(today), location: lead.needs.locations[0] ?? firstPick, slot: null });
    setPlanning(true);
  };
  const bookTour = () => {
    if (!plan.date || !plan.slot || !plan.location) return;
    const tour: LeadTour = { date: plan.date, end: plan.slot.end, location: plan.location, start: plan.slot.start };
    const before = lead.tour ?? null;
    const early = lead.stage === "new" || lead.stage === "contacted";
    const text = `${before ? "Tour moved to" : "Tour booked"} ${tourDay(tour.date)}, ${hm(tour.start)} at ${tour.location}`;
    const entry = log("tour", text);
    setPlanning(false);
    emit(onBookTour, tour);
    change(early ? { stage: "tour", tour } : { tour }, before ? `Tour moved to ${tourDay(tour.date)}` : `Tour booked ${tourDay(tour.date)} ${hm(tour.start)}`, {
      undo: () => {
        unlog(entry);
        if (before) emit(onBookTour, before);
        else emit(onTourCancel, tour);
      },
    });
    refocus();
  };
  const cancelTour = () => {
    const t = lead.tour;
    if (!t) return;
    const entry = log("tour", `Tour on ${tourDay(t.date)} cancelled`);
    emit(onTourCancel, t);
    change({ tour: null }, "Tour cancelled", {
      undo: () => {
        unlog(entry);
        emit(onBookTour, t);
      },
    });
    refocus();
  };
  const planTour = () => {
    setTab("overview");
    if (lead.tour && !planning) {
      // A booked tour: bring it into view; Move is one click away.
      requestAnimationFrame(() => tourEl.current?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "nearest" }));
      return;
    }
    tourFocus.current = true;
    openPlanner();
  };

  // Lost and back.
  const markLost = (reason: string, why: string) => {
    const from = lead.stage;
    const entries = [log("stage", `Lost: ${reason}`), ...(why ? [log("note", why)] : [])];
    setLosing(false);
    change({ lostFrom: from, lostReason: reason, stage: "lost" }, `${lead.name} lost · ${reason}`, { undo: () => entries.forEach(unlog) });
    refocus();
  };
  const reopen = () => {
    const back = lead.lostFrom && lead.lostFrom !== "lost" ? lead.lostFrom : "contacted";
    const entry = log("stage", `Reopened at ${STAGE_LABEL[back]}`);
    change({ lostFrom: null, lostReason: null, stage: back }, "Reopened", { undo: () => unlog(entry) });
  };

  // Converting makes the client; the lead shows as won once the host has it.
  const openConvert = () => {
    if (lost || won || !onConvert) return;
    setMoveIn(lead.needs.moveIn && lead.needs.moveIn >= today ? lead.needs.moveIn : nextWorkday(today));
    setConverting(true);
  };
  const convert = async () => {
    if (!onConvert) return;
    const needs = { ...lead.needs, moveIn: moveIn ?? lead.needs.moveIn };
    const next: Lead = { ...lead, lostFrom: null, lostReason: null, needs, next: null, stage: "won" };
    try {
      await onConvert(next);
    } catch {
      // The host said no: the lead stays as it was, the popover stays open.
      return;
    }
    setLead(next);
    log("stage", `Converted to a client, moving in ${moveIn ? formatLong(moveIn) : "soon"}`);
    setConverting(false);
    setJustWon(true);
    setTab("overview");
    refocus();
  };

  const changeOwner = (next: string) => {
    if (next === lead.owner) return;
    change({ owner: next }, `${next} owns ${lead.name}`);
  };
  const saveValue = () => {
    setValueOpen(false);
    refocus();
    const next = valueDraft ?? 0;
    if (next === lead.value) return;
    change({ value: next }, `Value ${money.format(next)} a month`);
  };
  const setNeeds = (patch: Partial<LeadNeeds>) => {
    const needs = { ...lead.needs, ...patch };
    setLead((l) => ({ ...l, needs }));
    emit(onUpdate, { needs });
  };
  const toggleKind = (kind: LeadSpaceKind) =>
    setNeeds({ kinds: lead.needs.kinds.includes(kind) ? lead.needs.kinds.filter((k) => k !== kind) : [...lead.needs.kinds, kind] });
  const toggleLocation = (name: string) =>
    setNeeds({ locations: lead.needs.locations.includes(name) ? lead.needs.locations.filter((l) => l !== name) : [...lead.needs.locations, name] });

  // The next step: finish it (logged, undoable) or set a new one.
  const finishStep = () => {
    const step = lead.next;
    if (!step) return;
    const entry = log("task", step.text);
    setStepDraft({ due: addDays(today, 2), text: "" });
    change({ next: null }, "Step done", { undo: () => unlog(entry) });
  };
  const setStep = () => {
    const text = stepDraft.text.trim();
    if (!text || !stepDraft.due) return;
    change({ next: { due: stepDraft.due, text } });
    setStepDraft({ due: addDays(today, 1), text: "" });
  };
  const moveStepDue = (due: string | null) => {
    if (!lead.next || !due || due === lead.next.due) return;
    change({ next: { ...lead.next, due } }, `Due ${formatDay(due)}`);
  };

  const saveContact = (field: TextField, value: string) => {
    if (field === "website") {
      const bare = value.replace(/^[a-z]+:\/\//i, "").replace(/^www\./i, "").replace(/\/.*$/, "").toLowerCase();
      if (bare === lead.website) return;
      change({ website: bare }, "Website updated");
      return;
    }
    if (value === lead.contact[field]) return;
    change({ contact: { [field]: value } }, `${FIELD_LABEL[field]} updated`);
  };

  // Notes and calls share the composer.
  const addNote = () => {
    if (mode === "call") {
      logCall();
      return;
    }
    const text = note.trim();
    if (!text) return;
    log("note", text);
    setNote("");
  };
  /**
   * Logs a call. A connected call moves a new lead to Contacted; a call
   * back adds a task for tomorrow. One undo takes all of it back.
   */
  const logCall = () => {
    const text = note.trim() || `${OUTCOME[call.outcome].label}${lead.contact.name ? ` · ${lead.contact.name}` : ""}`;
    const entry = log("call", text, { minutes: call.outcome === "connected" ? (call.minutes ?? 0) : 0, outcome: call.outcome });
    setNote("");
    const follow: LeadTask | null =
      call.outcome === "callback" ? { due: addDays(today, 1), id: freshId("t"), owner: me, text: `Call ${lead.contact.name.split(" ")[0] || lead.name} back` } : null;
    if (follow) {
      setTasks((all) => [...all, follow]);
      emit(onTaskAdd, follow);
    }
    const undoExtra = () => {
      unlog(entry);
      if (follow) {
        setTasks((all) => all.filter((t) => t.id !== follow.id));
        emit(onTaskRemove, follow.id);
      }
    };
    if (call.outcome === "connected" && lead.stage === "new") {
      const moved = log("stage", "Moved to Contacted");
      change({ stage: "contacted" }, "Call logged · Contacted", {
        undo: () => {
          unlog(moved);
          undoExtra();
        },
      });
    } else say(follow ? "Call logged · task for tomorrow" : "Call logged", undoExtra);
  };
  const startCall = () => {
    setMode("call");
    if (tab === "activity") composerEl.current?.focus();
    else {
      focusComposer.current = true;
      setTab("activity");
    }
  };

  // Quotes.
  const sendQuote = (q: LeadQuote) => {
    if (q.status !== "draft") return;
    const before = q;
    setQuotes((all) => all.map((x) => (x.id === q.id ? { ...x, sent: today, status: "sent" } : x)));
    emit(onQuoteUpdate, q.id, { sent: today, status: "sent" });
    const entry = log("quote", `${q.number} sent, ${money.format(q.monthly)} a month`);
    const undoQuote = () => {
      setQuotes((all) => all.map((x) => (x.id === before.id ? before : x)));
      emit(onQuoteUpdate, before.id, { sent: before.sent, status: before.status });
      unlog(entry);
    };
    // Sending the first quote is the proposal.
    if (["new", "contacted", "tour"].includes(lead.stage)) {
      const moved = log("stage", "Moved to Proposal");
      change({ stage: "proposal" }, `${q.number} sent · Proposal`, {
        undo: () => {
          unlog(moved);
          undoQuote();
        },
      });
    } else say(`${q.number} sent`, undoQuote);
  };

  // Tasks.
  const addTask = () => {
    const text = taskDraft.text.trim();
    if (!text || !taskDraft.due) return;
    const task: LeadTask = { due: taskDraft.due, id: freshId("t"), owner: me, text };
    setTasks((all) => [...all, task]);
    emit(onTaskAdd, task);
    setTaskDraft((d) => ({ ...d, text: "" }));
  };
  const patchTask = (t: LeadTask, fields: Partial<Pick<LeadTask, "text" | "due" | "done">>, text?: string) => {
    const was: Partial<Pick<LeadTask, "text" | "due" | "done">> = {};
    for (const key of Object.keys(fields) as (keyof typeof fields)[]) (was as Record<string, unknown>)[key] = t[key] ?? (key === "done" ? false : undefined);
    setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, ...fields } : x)));
    emit(onTaskUpdate, t.id, fields);
    const entry = fields.done ? log("task", t.text) : null;
    if (text)
      say(text, () => {
        setTasks((all) => all.map((x) => (x.id === t.id ? { ...x, ...was } : x)));
        emit(onTaskUpdate, t.id, was);
        if (entry) unlog(entry);
      });
  };
  const removeTask = (t: LeadTask) => {
    const index = tasks.findIndex((x) => x.id === t.id);
    setTasks((all) => all.filter((x) => x.id !== t.id));
    emit(onTaskRemove, t.id);
    refocus();
    say("Task deleted", () => {
      setTasks((all) => [...all.slice(0, index), t, ...all.slice(index)]);
      emit(onTaskRestore, t, index);
    });
  };
  const removeEntry = (entry: LeadActivity) => {
    const index = activity.findIndex((a) => a.id === entry.id);
    setActivity((all) => all.filter((a) => a.id !== entry.id));
    emit(onActivityRemove, entry.id);
    refocus();
    say("Note deleted", () => {
      setActivity((all) => [...all.slice(0, index), entry, ...all.slice(index)]);
      emit(onActivityRestore, entry, index);
    });
  };

  const sorted = activity.toSorted((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  const kindCounts = { call: 0, email: 0, note: 0, tour: 0 } satisfies Record<FilterKind, number>;
  for (const a of activity) if (a.kind in kindCounts) kindCounts[a.kind as FilterKind]++;
  const needle = find.trim().toLowerCase();
  const shown = sorted.filter((a) => (!kinds.length || (kinds as string[]).includes(a.kind)) && (!needle || `${a.text} ${a.by}`.toLowerCase().includes(needle)));
  const days: { day: string; items: LeadActivity[] }[] = [];
  for (const a of shown) {
    const heading = dayHeading(a.at, today);
    const group = days.at(-1);
    if (group?.day === heading) group.items.push(a);
    else days.push({ day: heading, items: [a] });
  }

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (typing(event.target)) {
      if (event.key === "Escape") (event.target as HTMLElement).blur();
      return;
    }
    const byKey = TABS.find((t) => t.key === event.key);
    if (byKey) {
      event.preventDefault();
      setTab(byKey.id);
    } else if (event.key === "e" && onEmail && lead.contact.email) {
      event.preventDefault();
      email();
    } else if (event.key === "/" && tab === "activity") {
      event.preventDefault();
      findRef.current?.focus();
    } else if (event.key === "n") {
      event.preventDefault();
      setMode("note");
      if (tab === "activity") composerEl.current?.focus();
      else {
        focusComposer.current = true;
        setTab("activity");
      }
    } else if (event.key === "]") {
      event.preventDefault();
      togglePanel();
    } else if (event.key === "t" && !lost && !won) {
      event.preventDefault();
      planTour();
    } else if (event.key === "q" && onNewQuote && !lost) {
      event.preventDefault();
      onNewQuote();
    } else if (event.key === "c" && onConvert && !lost && !won) {
      event.preventDefault();
      openConvert();
    } else if (event.key === "x" && !lost && !won) {
      event.preventDefault();
      setLosing(true);
    } else if (event.key === "l") {
      event.preventDefault();
      startCall();
    } else if (event.key === "a" && tab === "tasks") {
      event.preventDefault();
      taskRef.current?.focus();
    }
  };

  const openTasks = tasks.filter((t) => !t.done).toSorted((a, b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
  const doneTasks = tasks.filter((t) => t.done);
  const lateTasks = openTasks.filter((t) => t.due < today).length;
  const taskGroups: { id: string; label: string; items: LeadTask[] }[] = [
    { id: "late", items: openTasks.filter((t) => t.due < today), label: "Late" },
    { id: "today", items: openTasks.filter((t) => t.due === today), label: "Today" },
    { id: "later", items: openTasks.filter((t) => t.due > today), label: "Coming up" },
  ].filter((g) => g.items.length > 0);
  const quoteOrder: Record<LeadQuoteStatus, number> = { accepted: 0, declined: 5, draft: 1, expired: 4, sent: 2, viewed: 2 };
  const shownQuotes = quotes.toSorted((a, b) => quoteOrder[a.status] - quoteOrder[b.status] || (b.sent ?? "9").localeCompare(a.sent ?? "9"));
  const budget = lead.needs.budget;
  const under = budget.max !== null && budget.max < lead.value;
  const stepDue = lead.next ? dueOf(lead.next.due, today) : null;

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- record shortcuts; each has a button too
    <div className={cn("relative flex min-h-0 overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKeyDown} ref={root} tabIndex={-1}>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-col gap-4 px-5 pt-5">
          <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
            <GradientAvatar
              aria-label={lead.name}
              className={cn(lost && "grayscale")}
              name={lead.logo ?? lead.name}
              shape={lead.kind === "company" ? "square" : "circle"}
              size="2xl"
            />
            <div className="flex min-w-0 flex-1 basis-60 flex-col gap-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="truncate font-semibold text-xl tracking-tight">{lead.name}</h1>
                {won && <StatusPill tone="green">Won</StatusPill>}
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground text-sm">
                {lead.kind === "company" && lead.contact.name && (
                  <span className="min-w-0 truncate">
                    {lead.contact.name}
                    {lead.contact.role ? ` · ${lead.contact.role}` : ""}
                  </span>
                )}
                <ScoreBadge factors={score.factors} reduce={!!reduce} temp={temp} total={score.total} />
                <span className="flex items-center gap-1">
                  <GlobeIcon className="size-3.5" />
                  {SOURCE_LABEL[lead.source]}
                </span>
                <Menu>
                  <MenuTrigger render={<button className="focus-ring -mx-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-accent hover:text-foreground" type="button" />}>
                    <GradientAvatar name={lead.owner} size="xs" />
                    <span className="truncate">{lead.owner}</span>
                  </MenuTrigger>
                  <MenuContent className="w-52">
                    <MenuGroup>
                      <MenuGroupLabel>Owner</MenuGroupLabel>
                      {owners.map((o) => (
                        <MenuItem key={o} onSelect={() => changeOwner(o)}>
                          <GradientAvatar name={o} size="xs" />
                          <span className="flex-1 truncate">{o}</span>
                          {o === lead.owner && <CheckIcon className="size-3.5" variant="stroke" />}
                        </MenuItem>
                      ))}
                    </MenuGroup>
                  </MenuContent>
                </Menu>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Popover
                onOpenChange={(next) => {
                  setValueOpen(next);
                  if (next) setValueDraft(lead.value);
                }}
                open={valueOpen}
              >
                <PopoverTrigger
                  aria-label={`Value: ${money.format(lead.value)} a month`}
                  render={<button className="focus-ring me-1 flex flex-col items-end rounded-md px-1.5 py-0.5 text-right transition-colors duration-(--duration-fast) hover:bg-accent" type="button" />}
                >
                  <span className="font-semibold text-lg tabular-nums leading-tight">{money.format(lead.value)}</span>
                  <span className="text-muted-foreground text-xs">a month</span>
                </PopoverTrigger>
                <PopoverContent align="end" className="flex w-60 flex-col gap-3">
                  <form
                    className="flex flex-col gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveValue();
                    }}
                  >
                    <MoneyInput aria-label="Value a month" currency={currency} min={0} onValueChange={setValueDraft} value={valueDraft} />
                    <p className="text-muted-foreground text-xs tabular-nums">{money.format((valueDraft ?? 0) * 12)} a year</p>
                    <Button disabled={(valueDraft ?? 0) === lead.value} size="sm" type="submit">
                      Save
                    </Button>
                  </form>
                </PopoverContent>
              </Popover>
              <Action disabled={!onEmail || !lead.contact.email} icon={<MailIcon />} keys="E" label="Email" onClick={email} />
              <Action disabled={lost || won} icon={<CalendarIcon />} keys="T" label={lead.tour ? "Tour" : "Book a tour"} onClick={planTour} />
              <Action disabled={!onNewQuote || lost} icon={<ReceiptIcon />} keys="Q" label="Quote" onClick={() => onNewQuote?.()} />
              {onConvert && !won && !lost && (
                <Popover
                  onOpenChange={(next) => {
                    if (next) openConvert();
                    else {
                      setConverting(false);
                      refocus();
                    }
                  }}
                  open={converting}
                >
                  <PopoverTrigger aria-keyshortcuts="C" render={<Button size="sm" />}>
                    <UserRoundCheckIcon />
                    <span className="max-md:sr-only">Convert</span>
                  </PopoverTrigger>
                  <PopoverContent align="end" className="flex w-72 flex-col gap-3">
                    <div className="flex items-center gap-2.5">
                      <GradientAvatar aria-hidden name={lead.logo ?? lead.name} shape={lead.kind === "company" ? "square" : "circle"} size="lg" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{lead.name}</p>
                        <p className="truncate text-muted-foreground text-xs">New client</p>
                      </div>
                      <span className="shrink-0 font-medium tabular-nums">{money.format(lead.value)}</span>
                    </div>
                    <PropertyList className="grid-cols-[minmax(0,5rem)_minmax(0,1fr)] text-sm">
                      <Property label="Contact">
                        <span className="truncate">{lead.contact.name || <PropertyEmpty />}</span>
                      </Property>
                      <Property label="Team">
                        <span className="tabular-nums">{plural(lead.needs.teamSize, "person", "people")}</span>
                      </Property>
                      <Property label="Space">
                        <span className="truncate">{lead.needs.kinds.map((k) => KINDS.find((x) => x.id === k)?.label).join(", ") || <PropertyEmpty />}</span>
                      </Property>
                      <Property label="Location">
                        <span className="truncate">{lead.needs.locations[0] ?? <PropertyEmpty />}</span>
                      </Property>
                    </PropertyList>
                    <div className="flex flex-col gap-1.5">
                      <span className="text-muted-foreground text-xs" id="lead-convert-move-in">
                        Move-in
                      </span>
                      <DatePicker aria-labelledby="lead-convert-move-in" clearable={false} min={today} onValueChange={setMoveIn} today={today} value={moveIn} />
                    </div>
                    <Button disabled={!moveIn} onClick={convert}>
                      <UserRoundCheckIcon />
                      Convert to client
                    </Button>
                  </PopoverContent>
                </Popover>
              )}
              <Tooltip>
                <TooltipTrigger render={<Button aria-label="Details" aria-pressed={panelOpen} onClick={togglePanel} size="icon" variant="ghost" />}>
                  <PanelRightIcon />
                </TooltipTrigger>
                <TooltipContent>
                  Details
                  <TooltipShortcut>]</TooltipShortcut>
                </TooltipContent>
              </Tooltip>
              <Menu>
                <MenuTrigger aria-label="More" render={<Button size="icon" variant="ghost" />}>
                  <EllipsisIcon />
                </MenuTrigger>
                <MenuContent align="end" className="w-48">
                  <MenuItem
                    disabled={!lead.contact.email}
                    onSelect={() => {
                      navigator.clipboard?.writeText(lead.contact.email).catch(() => {});
                      say(`Copied ${lead.contact.email}`);
                    }}
                  >
                    <CopyIcon />
                    Copy email
                  </MenuItem>
                  <MenuSeparator />
                  <MenuItem disabled={!lead.contact.phone} onSelect={() => navigator.clipboard?.writeText(lead.contact.phone).catch(() => {})}>
                    <SmartphoneIcon />
                    Copy phone
                  </MenuItem>
                  {!won && <MenuSeparator />}
                  {lost ? (
                    <MenuItem onSelect={reopen}>
                      <RotateCcwIcon />
                      Reopen
                    </MenuItem>
                  ) : won ? null : (
                    <MenuItem onSelect={() => setLosing(true)}>
                      <BanIcon />
                      Mark lost
                      <span className="ms-auto font-mono text-muted-foreground text-xs">X</span>
                    </MenuItem>
                  )}
                </MenuContent>
              </Menu>
            </div>
          </div>

          <StageStepper
            className={cn("transition-opacity duration-(--duration-base)", lost && "opacity-40")}
            onChange={lost || won ? undefined : moveStage}
            stages={STAGES.map((s) => s.label)}
            value={lost ? STAGE_LABEL[lead.lostFrom ?? "new"] : STAGE_LABEL[lead.stage]}
          />
          <AnimatePresence initial={false}>
            {lost && !losing && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="-mt-1 overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                key="lost"
                transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
              >
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm">
                  <BanIcon className="size-3.5 shrink-0 text-destructive" />
                  <span className="min-w-0 flex-1 truncate">
                    Lost at {STAGE_LABEL[lead.lostFrom ?? "new"]}
                    {lead.lostReason ? <span className="text-muted-foreground"> · {lead.lostReason}</span> : null}
                  </span>
                  <Button onClick={reopen} size="xs" variant="outline">
                    <RotateCcwIcon /> Reopen
                  </Button>
                </div>
              </motion.div>
            )}
            {losing && (
              <motion.div
                animate={{ height: "auto", opacity: 1 }}
                className="-mt-1 overflow-hidden"
                exit={{ height: 0, opacity: 0 }}
                initial={reduce ? false : { height: 0, opacity: 0 }}
                key="losing"
                transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
              >
                <LostAsk
                  name={lead.name}
                  onCancel={() => {
                    setLosing(false);
                    refocus();
                  }}
                  onConfirm={markLost}
                  reasons={lostReasons}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </header>

        <Tabs className="mt-3 gap-0" onValueChange={(v) => v && setTab(v as LeadRecordTab)} value={tab}>
          <TabsList aria-label="Sections" className="overflow-x-auto overflow-y-hidden px-5 scrollbar-none">
            {TABS.map((t) => (
              <TabsTab key={t.id} value={t.id}>
                {t.label}
                {t.id === "activity" && <span className="font-mono text-muted-foreground text-xs tabular-nums">{activity.length}</span>}
                {t.id === "quotes" && quotes.length > 0 && <span className="font-mono text-muted-foreground text-xs tabular-nums">{quotes.length}</span>}
                {t.id === "tasks" && openTasks.length > 0 && <span className="font-mono text-muted-foreground text-xs tabular-nums">{openTasks.length}</span>}
                {t.id === "tasks" && lateTasks > 0 && <span aria-label={`${lateTasks} late`} className="size-1.5 rounded-full bg-destructive" />}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>

        <ContentSwap className="flex min-w-0 flex-col gap-4 p-5" id={tab}>
          {tab === "overview" && (
            <>
              {won && (
                <motion.section
                  animate={{ opacity: 1, scale: 1 }}
                  aria-label="Won"
                  className="flex flex-wrap items-center gap-3 rounded-xl border border-success/30 bg-success/6 p-3"
                  initial={justWon && !reduce ? { opacity: 0, scale: 0.98 } : false}
                  transition={spring.smooth}
                >
                  <motion.span
                    animate={{ scale: 1 }}
                    className="flex size-9 shrink-0 items-center justify-center rounded-full bg-success text-white"
                    initial={justWon && !reduce ? { scale: 0.8 } : false}
                    transition={{ ...spring.snappy, delay: 0.08 }}
                  >
                    <CheckIcon className="size-4" strokeWidth={3} variant="stroke" />
                  </motion.span>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="truncate font-medium text-sm">Client</p>
                    <p className="truncate text-muted-foreground text-xs tabular-nums">
                      {money.format(lead.value)} a month{lead.needs.moveIn ? ` · moves in ${formatLong(lead.needs.moveIn)}` : ""}
                    </p>
                  </div>
                  {onOpenClient && (
                    <Button onClick={onOpenClient} size="sm" variant="outline">
                      Open client
                    </Button>
                  )}
                </motion.section>
              )}
              <section aria-label="Next step" className={cn("flex flex-col gap-2 rounded-xl border p-3", stepDue?.tone === "late" ? "border-destructive/30 bg-destructive/4" : "bg-card")}>
                <AnimatePresence initial={false} mode="popLayout">
                  {lead.next ? (
                    <motion.div
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-wrap items-center gap-x-3 gap-y-2"
                      exit={{ opacity: 0, transition: { duration: duration.fast }, y: reduce ? 0 : -4 }}
                      initial={reduce ? false : { opacity: 0, y: 4 }}
                      key={`step-${lead.next.text}`}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <Button aria-label={`Done: ${lead.next.text}`} className="shrink-0 rounded-full" onClick={finishStep} size="icon-sm" variant="outline">
                        <CheckIcon className="size-3.5 opacity-40 transition-opacity group-hover/button:opacity-100" variant="stroke" />
                      </Button>
                      <div className="min-w-0 flex-1 basis-40">
                        <p className="truncate font-medium text-sm">{lead.next.text}</p>
                        <p className={cn("text-xs tabular-nums", stepDue?.tone === "late" ? "text-destructive" : stepDue?.tone === "today" ? "text-warning-foreground" : "text-muted-foreground")}>{stepDue?.label}</p>
                      </div>
                      <DatePicker aria-label="Due" className="w-36" clearable={false} onValueChange={moveStepDue} today={today} value={lead.next.due} />
                    </motion.div>
                  ) : (
                    <motion.form
                      animate={{ opacity: 1, y: 0 }}
                      className="flex flex-col gap-2"
                      exit={{ opacity: 0, transition: { duration: duration.fast } }}
                      initial={reduce ? false : { opacity: 0, y: 4 }}
                      key="step-new"
                      onSubmit={(e) => {
                        e.preventDefault();
                        setStep();
                      }}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Input
                          aria-label="Next step"
                          className="min-w-0 flex-1 basis-48"
                          onChange={(e) => setStepDraft((d) => ({ ...d, text: e.target.value }))}
                          placeholder="Next step"
                          ref={stepRef}
                          value={stepDraft.text}
                        />
                        <DatePicker aria-label="Due" className="w-36" clearable={false} min={today} onValueChange={(v) => setStepDraft((d) => ({ ...d, due: v }))} today={today} value={stepDraft.due} />
                        <Button disabled={!stepDraft.text.trim() || !stepDraft.due} size="sm" type="submit" variant="secondary">
                          Set
                        </Button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {SUGGESTED_STEPS[lead.stage].map((s) => (
                          <button
                            className="focus-ring flex h-6 cursor-pointer items-center gap-1 rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
                            key={s}
                            onClick={() => {
                              setStepDraft((d) => ({ ...d, text: s }));
                              stepRef.current?.focus();
                            }}
                            type="button"
                          >
                            <PlusIcon className="size-3" variant="stroke" />
                            {s}
                          </button>
                        ))}
                      </div>
                    </motion.form>
                  )}
                </AnimatePresence>
              </section>

              {!lost && (lead.tour || !won) && (
                <section aria-labelledby="lead-tour" className="flex flex-col gap-3 rounded-xl border bg-card p-4" ref={tourEl}>
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-medium text-sm" id="lead-tour">
                      Tour
                    </h2>
                    {planning && (
                      <Button
                        aria-label="Close"
                        className="-me-1.5 text-muted-foreground"
                        onClick={() => {
                          setPlanning(false);
                          refocus();
                        }}
                        size="icon-xs"
                        variant="ghost"
                      >
                        <XIcon variant="stroke" />
                      </Button>
                    )}
                  </div>
                  <ContentSwap id={planning ? "plan" : lead.tour ? `tour-${lead.tour.date}-${lead.tour.start}` : "none"}>
                    {planning ? (
                      <TourPlanner
                        booked={tours}
                        locations={locations}
                        mine={lead.tour ?? null}
                        onBook={bookTour}
                        onChange={setPlan}
                        plan={plan}
                        preferred={lead.needs.locations}
                        ref={plannerRef}
                        today={today}
                        teamSize={lead.needs.teamSize}
                      />
                    ) : lead.tour ? (
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="flex w-12 shrink-0 flex-col items-center rounded-lg border bg-background py-1 leading-tight">
                          <span className="text-2xs text-muted-foreground uppercase">{tourDay(lead.tour.date).split(" ")[0]?.replace(",", "")}</span>
                          <span className="font-semibold text-lg tabular-nums">{new Date(epoch(lead.tour.date)).getUTCDate()}</span>
                        </span>
                        <div className="min-w-0 flex-1 basis-40">
                          <p className="truncate font-medium text-sm tabular-nums">
                            {hm(lead.tour.start)}–{hm(lead.tour.end)} · {lead.tour.location}
                          </p>
                          <p className="truncate text-muted-foreground text-xs">
                            {daysBetween(today, lead.tour.date) < 0 ? "Toured" : dueOf(lead.tour.date, today).label}
                          </p>
                        </div>
                        {daysBetween(today, lead.tour.date) >= 0 && (
                          <div className="flex items-center gap-1">
                            <Button onClick={openPlanner} size="xs" variant="outline">
                              Move
                            </Button>
                            <Button className="text-muted-foreground hover:text-destructive" onClick={cancelTour} size="xs" variant="ghost">
                              Cancel
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-muted-foreground text-sm">None booked</span>
                        <Button onClick={openPlanner} size="sm" variant="outline">
                          <CalendarIcon /> Book a tour
                        </Button>
                      </div>
                    )}
                  </ContentSwap>
                </section>
              )}

              <section aria-labelledby="lead-needs" className="flex flex-col gap-4 rounded-xl border bg-card p-4">
                <h2 className="font-medium text-sm" id="lead-needs">
                  What they want
                </h2>
                <div aria-label="Space" className="flex flex-wrap gap-1.5" role="group">
                  {KINDS.map((k) => {
                    const on = lead.needs.kinds.includes(k.id);
                    const Icon = k.icon;
                    return (
                      <button
                        aria-pressed={on}
                        className={cn(
                          "focus-ring flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-sm transition-[background-color,border-color,color] duration-(--duration-fast) active:scale-[0.98]",
                          on ? "border-foreground/50 bg-accent text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
                        )}
                        key={k.id}
                        onClick={() => toggleKind(k.id)}
                        type="button"
                      >
                        <Icon className="size-3.5" />
                        {k.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
                  <NeedField id="lead-team" label="Team">
                    <NumberInput aria-label="Team size" max={999} min={1} onValueChange={(v) => v !== null && setNeeds({ teamSize: v })} value={lead.needs.teamSize} />
                  </NeedField>
                  <NeedField id="lead-move-in" label="Move-in">
                    <DatePicker aria-labelledby="lead-move-in" min={today} onValueChange={(v) => setNeeds({ moveIn: v })} placeholder="Not known" today={today} value={lead.needs.moveIn} />
                  </NeedField>
                  <NeedField
                    aside={under ? <span className="text-warning-foreground text-xs tabular-nums">{money.format(lead.value - (budget.max ?? 0))} short</span> : null}
                    id="lead-budget"
                    label="Budget a month"
                  >
                    <div className="flex items-center gap-1.5">
                      <MoneyInput aria-label="Budget from" className="min-w-0 flex-1" currency={currency} min={0} onValueChange={(v) => setNeeds({ budget: { ...budget, min: v } })} value={budget.min} />
                      <span aria-hidden className="text-muted-foreground">
                        –
                      </span>
                      <MoneyInput aria-label="Budget up to" className="min-w-0 flex-1" currency={currency} min={budget.min ?? 0} onValueChange={(v) => setNeeds({ budget: { ...budget, max: v } })} value={budget.max} />
                    </div>
                  </NeedField>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-muted-foreground text-xs" id="lead-where">
                    Where
                  </span>
                  <div aria-labelledby="lead-where" className="grid gap-2 sm:grid-cols-3" role="group">
                    {locations.map((l) => {
                      const rank = lead.needs.locations.indexOf(l.name);
                      const tight = l.free !== undefined && l.free < lead.needs.teamSize;
                      return (
                        <button
                          aria-pressed={rank >= 0}
                          className={cn(
                            "focus-ring flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-[background-color,border-color] duration-(--duration-fast) active:scale-[0.99]",
                            rank >= 0 ? "border-foreground/50 bg-accent" : "hover:border-border-strong",
                          )}
                          key={l.name}
                          onClick={() => toggleLocation(l.name)}
                          type="button"
                        >
                          <span
                            className={cn(
                              "flex size-5 shrink-0 items-center justify-center rounded-full border font-mono text-2xs tabular-nums transition-colors duration-(--duration-fast)",
                              rank >= 0 ? "border-primary bg-primary text-primary-foreground" : "border-dashed text-transparent",
                            )}
                          >
                            {rank >= 0 ? rank + 1 : ""}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium text-sm">{l.name}</span>
                            <span className="block truncate text-muted-foreground text-xs tabular-nums">
                              {[l.city, l.free !== undefined ? `${l.free} free` : null].filter(Boolean).join(" · ")}
                            </span>
                          </span>
                          {tight && (
                            <Tooltip>
                              <TooltipTrigger render={<span aria-label={`Only ${l.free} free`} className="size-1.5 shrink-0 rounded-full bg-warning" />} />
                              <TooltipContent>Only {l.free} free</TooltipContent>
                            </Tooltip>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-muted-foreground text-xs">Must-haves</span>
                  <TagInput aria-label="Must-haves" onValueChange={(v) => setNeeds({ mustHaves: v })} placeholder="Add one" value={lead.needs.mustHaves} />
                  {mustHaveOptions.some((m) => !lead.needs.mustHaves.includes(m)) && (
                    <div className="flex flex-wrap gap-1">
                      {mustHaveOptions
                        .filter((m) => !lead.needs.mustHaves.includes(m))
                        .map((m) => (
                          <button
                            className="focus-ring flex h-6 cursor-pointer items-center gap-1 rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
                            key={m}
                            onClick={() => setNeeds({ mustHaves: [...lead.needs.mustHaves, m] })}
                            type="button"
                          >
                            <PlusIcon className="size-3" variant="stroke" />
                            {m}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </section>
            </>
          )}

          {tab === "activity" && (
            <section aria-label="Activity" className="flex flex-col gap-3">
              <form
                className="flex flex-col gap-2 rounded-xl border bg-card p-2.5"
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote();
                }}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <SegmentedControl aria-label="Log" onValueChange={(v) => v && setMode(v as Composer)} value={mode}>
                    <SegmentedControlItem size="sm" value="note">
                      <MessageSquareIcon className="size-3.5" /> Note
                    </SegmentedControlItem>
                    <SegmentedControlItem size="sm" value="call">
                      <SmartphoneIcon className="size-3.5" /> Call
                    </SegmentedControlItem>
                  </SegmentedControl>
                </div>
                <AnimatePresence initial={false}>
                  {mode === "call" && (
                    <motion.div
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden"
                      exit={{ height: 0, opacity: 0 }}
                      initial={reduce ? false : { height: 0, opacity: 0 }}
                      transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-0.5">
                        <div aria-label="Outcome" className="flex flex-wrap gap-1" role="group">
                          {OUTCOMES.map((o) => (
                            <button
                              aria-pressed={call.outcome === o}
                              className={cn(
                                "focus-ring inline-flex h-7 cursor-pointer items-center rounded-full border px-2.5 text-xs transition-colors duration-(--duration-fast)",
                                call.outcome === o ? "border-foreground/50 bg-accent text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
                              )}
                              key={o}
                              onClick={() => setCall((c) => ({ ...c, outcome: o }))}
                              type="button"
                            >
                              {OUTCOME[o].label}
                            </button>
                          ))}
                        </div>
                        <div className={cn("flex items-center gap-1.5 transition-opacity duration-(--duration-fast)", call.outcome !== "connected" && "pointer-events-none opacity-40")}>
                          <NumberInput
                            aria-label="Minutes"
                            className="w-24"
                            disabled={call.outcome !== "connected"}
                            max={600}
                            min={1}
                            onValueChange={(v) => setCall((c) => ({ ...c, minutes: v }))}
                            value={call.minutes}
                          />
                          <span className="text-muted-foreground text-xs">min</span>
                          {CALL_LENGTHS.map((m) => (
                            <button
                              aria-pressed={call.minutes === m}
                              className="focus-ring h-6 cursor-pointer rounded-full border px-2 text-muted-foreground text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground aria-pressed:border-foreground/50 aria-pressed:bg-accent aria-pressed:text-foreground max-sm:hidden"
                              disabled={call.outcome !== "connected"}
                              key={m}
                              onClick={() => setCall((c) => ({ ...c, minutes: m }))}
                              type="button"
                            >
                              {m}
                            </button>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                <Textarea
                  aria-label={mode === "call" ? "Call summary" : "New note"}
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      addNote();
                    }
                  }}
                  placeholder={mode === "call" ? "What was said" : "Write a note"}
                  ref={composerRef}
                  value={note}
                />
                <div className="flex items-center justify-end gap-2">
                  <span className="text-muted-foreground text-xs max-sm:hidden">⌘↵</span>
                  <Button disabled={mode === "note" && !note.trim()} size="sm" type="submit" variant={onConvert && !won && !lost ? "secondary" : "default"}>
                    {mode === "call" ? "Log call" : "Add note"}
                  </Button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <FilterChips
                  all="All"
                  aria-label="Kinds"
                  multiple
                  onValueChange={setKinds}
                  options={FILTER_KINDS.filter((k) => kindCounts[k] > 0 || kinds.includes(k)).map((k) => ({ count: kindCounts[k], label: ACTIVITY_LABEL[k] ?? k, value: k }))}
                  value={kinds}
                />
                <div className="relative ms-auto w-full sm:w-52">
                  <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input aria-label="Search activity" className="pl-8" onChange={(e) => setFind(e.target.value)} placeholder="Search" ref={findRef} value={find} />
                </div>
              </div>

              {days.length > 0 ? (
                <div className="flex flex-col gap-4">
                  {days.map((group) => (
                    <section aria-label={group.day} className="flex flex-col" key={group.day}>
                      <h3 className="mb-1 font-medium text-muted-foreground text-xs">{group.day}</h3>
                      <ol className="relative flex flex-col">
                        <span aria-hidden className="absolute top-4 bottom-4 left-[13px] w-px bg-border" />
                        <AnimatePresence initial={false}>
                          {group.items.map((a) => (
                            <motion.li
                              animate={{ height: "auto", opacity: 1 }}
                              className="relative overflow-hidden"
                              exit={{ height: 0, opacity: 0 }}
                              initial={reduce ? false : { height: 0, opacity: 0 }}
                              key={a.id}
                              transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                            >
                              <ActivityRow entry={a} onRemove={a.kind === "note" ? () => removeEntry(a) : undefined} />
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ol>
                    </section>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-muted-foreground text-sm">
                  {activity.length === 0 ? "Nothing logged yet" : "Nothing matches"}
                  {activity.length > 0 && (
                    <Button
                      onClick={() => {
                        setKinds([]);
                        setFind("");
                      }}
                      size="xs"
                      variant="ghost"
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              )}
            </section>
          )}

          {tab === "quotes" && (
            <section aria-label="Quotes" className="flex flex-col gap-3">
              {onNewQuote && !lost && quotes.length > 0 && (
                <Button className="self-end" onClick={onNewQuote} size="sm" variant="outline">
                  <PlusIcon variant="stroke" />
                  New quote
                </Button>
              )}
              {shownQuotes.length > 0 ? (
                <ul className="flex flex-col overflow-hidden rounded-xl border bg-card">
                  {shownQuotes.map((q) => {
                    const expiring = q.expires && (q.status === "sent" || q.status === "viewed") ? daysBetween(today, q.expires) : null;
                    return (
                      <li className="group relative flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b px-3 py-2.5 transition-colors duration-(--duration-fast) last:border-b-0 hover:bg-muted/50" key={q.id}>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border bg-background text-muted-foreground">
                          <ReceiptIcon className="size-3.5" />
                        </span>
                        <div className="min-w-0 flex-1 basis-40">
                          <p className="flex min-w-0 items-center gap-2 text-sm">
                            <button
                              className="focus-ring truncate rounded font-medium font-mono text-xs after:absolute after:inset-0 disabled:cursor-default"
                              disabled={!onOpenQuote}
                              onClick={() => onOpenQuote?.(q.id)}
                              type="button"
                            >
                              {q.number}
                            </button>
                            <StatusPill tone={QUOTE_STATUS[q.status].tone}>{QUOTE_STATUS[q.status].label}</StatusPill>
                          </p>
                          <p className="truncate text-muted-foreground text-xs tabular-nums">
                            {[q.plan, q.seats ? plural(q.seats, "seat") : null, q.sent ? `sent ${formatDay(q.sent)}` : null].filter(Boolean).join(" · ") || "Not sent"}
                            {expiring !== null && (
                              <span className={cn(expiring <= 3 && "text-warning-foreground", expiring < 0 && "text-destructive")}>
                                {" · "}
                                {expiring < 0 ? "expired" : expiring === 0 ? "expires today" : `expires in ${plural(expiring, "day")}`}
                              </span>
                            )}
                          </p>
                        </div>
                        <span className="font-medium text-sm tabular-nums">{money.format(q.monthly)}</span>
                        <span className="relative z-10 flex items-center gap-1">
                          {q.status === "draft" && (
                            <Button onClick={() => sendQuote(q)} size="xs" variant="outline">
                              <SendIcon /> Send
                            </Button>
                          )}
                          {q.status === "accepted" && onConvert && !won && !lost && (
                            <Button onClick={openConvert} size="xs" variant="outline">
                              <UserRoundCheckIcon /> Convert
                            </Button>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-10 text-muted-foreground text-sm">
                  No quotes yet
                  {onNewQuote && !lost && (
                    <Button onClick={onNewQuote} size="xs" variant="outline">
                      <ReceiptIcon /> Make a quote
                    </Button>
                  )}
                </div>
              )}
            </section>
          )}

          {tab === "tasks" && (
            <section aria-label="Tasks" className="flex flex-col gap-3">
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addTask();
                }}
              >
                <Input
                  aria-label="New task"
                  className="min-w-0 flex-1 basis-48"
                  onChange={(e) => setTaskDraft((d) => ({ ...d, text: e.target.value }))}
                  placeholder="Add a follow-up"
                  ref={taskRef}
                  value={taskDraft.text}
                />
                <DatePicker aria-label="Due" className="w-36" clearable={false} min={today} onValueChange={(v) => setTaskDraft((d) => ({ ...d, due: v }))} today={today} value={taskDraft.due} />
                <Button disabled={!taskDraft.text.trim() || !taskDraft.due} size="sm" type="submit" variant="secondary">
                  <PlusIcon variant="stroke" />
                  Add
                </Button>
              </form>

              {taskGroups.length > 0 ? (
                taskGroups.map((g) => (
                  <section aria-label={g.label} className="flex flex-col gap-1" key={g.id}>
                    <h3 className={cn("font-medium text-xs", g.id === "late" ? "text-destructive" : "text-muted-foreground")}>
                      {g.label} <span className="font-mono tabular-nums opacity-70">{g.items.length}</span>
                    </h3>
                    <ul className="flex flex-col overflow-hidden rounded-xl border bg-card">
                      <AnimatePresence initial={false}>
                        {g.items.map((t) => (
                          <TaskRow
                            key={t.id}
                            onDone={(done) => patchTask(t, { done }, done ? "Task done" : undefined)}
                            onMove={(due) => patchTask(t, { due }, `Moved to ${formatDay(due)}`)}
                            onRemove={() => removeTask(t)}
                            onRename={(text) => patchTask(t, { text })}
                            reduce={!!reduce}
                            task={t}
                            today={today}
                          />
                        ))}
                      </AnimatePresence>
                    </ul>
                  </section>
                ))
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-dashed py-8 text-muted-foreground text-sm">
                  <CircleCheckIcon className="size-4 text-success" />
                  {tasks.length ? "All done" : "No follow-ups"}
                </div>
              )}

              {doneTasks.length > 0 && (
                <section aria-label="Done" className="flex flex-col gap-1">
                  <button
                    aria-expanded={showDone}
                    className="focus-ring flex cursor-pointer items-center gap-1 self-start rounded font-medium text-muted-foreground text-xs hover:text-foreground"
                    onClick={() => setShowDone((v) => !v)}
                    type="button"
                  >
                    <ChevronDownIcon className={cn("size-3 transition-transform duration-(--duration-fast)", !showDone && "-rotate-90")} variant="stroke" />
                    Done <span className="font-mono tabular-nums opacity-70">{doneTasks.length}</span>
                  </button>
                  <AnimatePresence initial={false}>
                    {showDone && (
                      <motion.ul
                        animate={{ height: "auto", opacity: 1 }}
                        className="flex flex-col overflow-hidden rounded-xl border bg-card"
                        exit={{ height: 0, opacity: 0 }}
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
                      >
                        <AnimatePresence initial={false}>
                          {doneTasks.map((t) => (
                            <TaskRow
                              key={t.id}
                              onDone={(done) => patchTask(t, { done }, done ? undefined : "Task reopened")}
                              onMove={(due) => patchTask(t, { due })}
                              onRemove={() => removeTask(t)}
                              onRename={(text) => patchTask(t, { text })}
                              reduce={!!reduce}
                              task={t}
                              today={today}
                            />
                          ))}
                        </AnimatePresence>
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </section>
              )}
            </section>
          )}
        </ContentSwap>
      </div>

      {!wide && (
        <AnimatePresence>
          {peek && (
            <motion.button
              animate={{ opacity: 1 }}
              aria-label="Close details"
              className="absolute inset-0 z-20 cursor-default bg-foreground/5"
              exit={{ opacity: 0 }}
              initial={reduce ? false : { opacity: 0 }}
              key="scrim"
              onClick={closePeek}
              tabIndex={-1}
              transition={{ duration: duration.fast }}
              type="button"
            />
          )}
        </AnimatePresence>
      )}
      <AnimatePresence initial={false}>
        {panelOpen && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label="Details"
            className={cn(
              "flex w-72 shrink-0 flex-col gap-4 overflow-y-auto border-s p-4 outline-none",
              wide ? "bg-card/40" : "absolute inset-y-0 right-0 z-30 w-[min(20rem,calc(100%-2.5rem))] bg-popover shadow-xl",
            )}
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 12 }}
            initial={reduce ? false : { opacity: 0, x: 12 }}
            key={wide ? "inline" : "overlay"}
            onKeyDown={(e) => {
              if (e.key === "Escape" && !wide && !e.defaultPrevented && !typing(e.target)) {
                e.preventDefault();
                closePeek();
              }
            }}
            ref={panelRef}
            tabIndex={-1}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-medium text-muted-foreground text-xs">Details</h2>
              <Button aria-label="Fold details" className="-me-1.5 text-muted-foreground" onClick={togglePanel} size="icon-xs" variant="ghost">
                {wide ? <PanelRightIcon /> : <XIcon variant="stroke" />}
              </Button>
            </div>
            <PropertyList className="grid-cols-[minmax(0,5.5rem)_minmax(0,1fr)]">
              {(["name", "role", "email", "phone"] as const).map((f) => (
                <Property key={f} label={FIELD_LABEL[f]}>
                  <EditableText check={FIELD_CHECK[f]} label={FIELD_LABEL[f]} onSave={(v) => saveContact(f, v)} value={lead.contact[f]} />
                </Property>
              ))}
              <Property label="Website">
                <EditableText check={FIELD_CHECK.website} label="Website" onSave={(v) => saveContact("website", v)} value={lead.website} />
              </Property>
              <Property label="Source">
                <PickProperty
                  label="Source"
                  onPick={(v) => {
                    const next = SOURCES.find((s) => SOURCE_LABEL[s] === v);
                    if (next && next !== lead.source) change({ source: next }, `Source: ${v}`);
                  }}
                  options={SOURCES.map((s) => SOURCE_LABEL[s])}
                  value={SOURCE_LABEL[lead.source]}
                />
              </Property>
              <Property label="Owner">
                <PickProperty avatars label="Owner" onPick={changeOwner} options={owners} value={lead.owner} />
              </Property>
              <Property label="Created">
                <span className="px-1.5 text-muted-foreground tabular-nums">{formatLong(lead.created)}</span>
              </Property>
              <Property label="Age">
                <span className="px-1.5 text-muted-foreground tabular-nums">{plural(Math.max(0, daysBetween(lead.created, today)), "day")}</span>
              </Property>
            </PropertyList>
            <div className="flex flex-col gap-1.5">
              <h2 className="font-medium text-muted-foreground text-xs">Tags</h2>
              <TagInput aria-label="Tags" onValueChange={(v) => change({ tags: v })} placeholder="Add a tag" value={lead.tags} />
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-4 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={reduce ? { duration: 0 } : spring.snappy}
          >
            <span className="truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="focus-ring shrink-0 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                  refocus();
                }}
                type="button"
              >
                Undo
              </button>
            )}
            <button aria-label="Dismiss" className="focus-ring -m-1 shrink-0 rounded-full p-1 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Books a tour: where, which weekday, then a slot dragged on the day's
 * strip, which steers around tours already booked there. The lead's own
 * tour is left out of the blocked times so it can move within its day.
 */
function TourPlanner({
  plan,
  onChange,
  onBook,
  booked,
  locations,
  preferred,
  mine,
  today,
  teamSize,
  ref,
}: {
  ref?: React.Ref<HTMLDivElement>;
  plan: { date: string | null; location: string; slot: Slot | null };
  onChange: (plan: { date: string | null; location: string; slot: Slot | null }) => void;
  onBook: () => void;
  booked: LeadBookedTour[];
  locations: LeadLocation[];
  preferred: string[];
  mine: LeadTour | null;
  today: string;
  teamSize: number;
}) {
  // Their picks first, in their order, then the rest.
  const ordered = [...preferred.flatMap((p) => locations.filter((l) => l.name === p)), ...locations.filter((l) => !preferred.includes(l.name))];
  const taken = booked
    .filter((b) => b.date === plan.date && b.location === plan.location && !(mine && b.date === mine.date && b.location === mine.location && b.start === mine.start))
    .map((b) => ({ end: b.end, label: b.label ?? "Tour", start: b.start }));
  const clash = plan.slot && taken.some((b) => plan.slot && plan.slot.start < b.end && b.start < plan.slot.end);
  const here = locations.find((l) => l.name === plan.location);
  return (
    <div className="flex flex-col gap-3" ref={ref}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 overflow-x-auto overflow-y-hidden scrollbar-none">
          <SegmentedControl aria-label="Location" onValueChange={(v) => v && onChange({ ...plan, location: String(v), slot: null })} value={plan.location}>
            {ordered.map((l) => (
              <SegmentedControlItem key={l.name} size="sm" value={l.name}>
                {l.name}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
        <DatePicker
          aria-label="Day"
          className="w-40"
          clearable={false}
          min={today}
          onValueChange={(v) => onChange({ ...plan, date: v, slot: null })}
          today={today}
          unavailable={WEEKENDS}
          value={plan.date}
        />
        {here?.free !== undefined && (
          <span className={cn("text-xs tabular-nums", here.free < teamSize ? "text-warning-foreground" : "text-muted-foreground")}>{here.free} free</span>
        )}
      </div>
      <SlotPicker
        aria-label="Tour time"
        booked={taken}
        closes={CLOSES}
        key={`${plan.location}-${plan.date}`}
        onValueChange={(slot) => onChange({ ...plan, slot })}
        opens={OPENS}
        step={30}
        value={plan.slot}
      />
      <Button className="self-end" disabled={!plan.slot || !plan.date || !!clash} onClick={onBook} size="sm" variant="secondary">
        <SendIcon />
        {plan.slot && plan.date ? `${mine ? "Move to" : "Book"} ${tourDay(plan.date)} ${hm(plan.slot.start)}` : "Pick a time"}
      </Button>
    </div>
  );
}

/** Why the lead was lost: 1–9 pick a reason, Enter confirms, Escape keeps it open. */
function LostAsk({ name, reasons, onCancel, onConfirm }: { name: string; reasons: string[]; onCancel: () => void; onConfirm: (reason: string, note: string) => void }) {
  const [reason, setReason] = React.useState<string | null>(null);
  const [note, setNote] = React.useState("");
  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- keys for the reasons; each is a button too
    <div
      aria-label={`Why was ${name} lost?`}
      className="flex flex-col gap-2.5 rounded-lg border border-destructive/25 bg-destructive/4 p-3 outline-none"
      onKeyDown={(e) => {
        e.stopPropagation();
        const inField = e.target instanceof HTMLInputElement;
        if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        } else if (e.key === "Enter" && reason) {
          e.preventDefault();
          onConfirm(reason, note.trim());
        } else if (!inField && /^[1-9]$/.test(e.key) && reasons[Number(e.key) - 1]) setReason(reasons[Number(e.key) - 1] ?? null);
      }}
      ref={focusOnMount}
      role="group"
      tabIndex={-1}
    >
      <p className="font-medium text-sm">Why was it lost?</p>
      <div className="flex flex-wrap gap-1.5">
        {reasons.map((r, i) => (
          <button
            aria-pressed={reason === r}
            className={cn(
              "focus-ring inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2 text-xs transition-colors duration-(--duration-fast)",
              reason === r ? "border-destructive/50 bg-destructive/8 text-foreground" : "bg-background text-muted-foreground hover:border-border-strong hover:text-foreground",
            )}
            key={r}
            onClick={() => setReason(r)}
            type="button"
          >
            {i < 9 && <span className="font-mono text-2xs opacity-60">{i + 1}</span>}
            {r}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="Note" className="min-w-0 flex-1 basis-48" onChange={(e) => setNote(e.target.value)} placeholder="Add a note" size="sm" value={note} />
        <Button onClick={onCancel} size="sm" variant="ghost">
          Keep it open
        </Button>
        <Button disabled={!reason} onClick={() => reason && onConfirm(reason, note.trim())} size="sm" variant="destructive">
          Mark lost
        </Button>
      </div>
    </div>
  );
}

const focusOnMount = (node: HTMLElement | null) => node?.focus({ preventScroll: true });

/** One follow-up: tick it off, rename it in place, move it with a quick pick, or delete it. */
function TaskRow({
  task: t,
  today,
  reduce,
  onDone,
  onMove,
  onRename,
  onRemove,
}: {
  task: LeadTask;
  today: string;
  reduce: boolean;
  onDone: (done: boolean) => void;
  onMove: (due: string) => void;
  onRename: (text: string) => void;
  onRemove: () => void;
}) {
  const due = dueOf(t.due, today);
  const picks = [
    { label: "Today", value: today },
    { label: "Tomorrow", value: addDays(today, 1) },
    { label: "In 3 days", value: addDays(today, 3) },
    { label: "Next week", value: addDays(today, 7) },
  ];
  return (
    <motion.li
      animate={{ height: "auto", opacity: 1 }}
      className="overflow-hidden border-b last:border-b-0"
      exit={{ height: 0, opacity: 0 }}
      initial={reduce ? false : { height: 0, opacity: 0 }}
      transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
    >
      <div className="group flex items-center gap-2.5 px-3 py-1.5">
        <Checkbox aria-label={t.done ? `Reopen ${t.text}` : `Done: ${t.text}`} checked={!!t.done} onCheckedChange={(v) => onDone(!!v)} />
        <div className="min-w-0 flex-1 text-sm">
          <EditableText className={cn(t.done && "text-muted-foreground line-through")} label="Task" onSave={(v) => v && onRename(v)} value={t.text} />
        </div>
        {t.owner && <GradientAvatar aria-label={t.owner} className="shrink-0 max-sm:hidden" name={t.owner} size="xs" />}
        <Menu>
          <MenuTrigger
            aria-label={`Due ${due.label}`}
            disabled={t.done}
            render={
              <button
                className={cn(
                  "focus-ring flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent disabled:pointer-events-none",
                  t.done ? "text-muted-foreground" : due.tone === "late" ? "text-destructive" : due.tone === "today" ? "text-warning-foreground" : "text-muted-foreground",
                )}
                type="button"
              />
            }
          >
            <CalendarIcon className="size-3" />
            {due.label}
          </MenuTrigger>
          <MenuContent align="end" className="w-44">
            {picks.map((p) => (
              <MenuItem disabled={p.value === t.due} key={p.label} onSelect={() => onMove(p.value)}>
                <span className="flex-1">{p.label}</span>
                <span className="text-muted-foreground text-xs tabular-nums">{formatDay(p.value)}</span>
              </MenuItem>
            ))}
          </MenuContent>
        </Menu>
        <Button
          aria-label={`Delete ${t.text}`}
          className="shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
          onClick={onRemove}
          size="icon-xs"
          variant="ghost"
        >
          <Trash2Icon />
        </Button>
      </div>
    </motion.li>
  );
}

/** A labelled field in the needs card, with an optional note on the right of the label. */
function NeedField({ id, label, aside, children }: { id: string; label: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-muted-foreground text-xs" id={id}>
          {label}
        </span>
        {aside}
      </div>
      {children}
    </div>
  );
}

/** The score as a small ring with its temperature; the popover shows what it is made of. */
function ScoreBadge({ total, temp, factors, reduce }: { total: number; temp: { label: string; tone: StatusTone }; factors: LeadScoreFactor[]; reduce: boolean }) {
  const r = 7;
  const length = 2 * Math.PI * r;
  return (
    <Popover>
      <PopoverTrigger
        aria-label={`Score ${total}, ${temp.label}`}
        render={<button className="focus-ring -mx-1 flex items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-accent hover:text-foreground" type="button" />}
      >
        <svg aria-hidden className="size-4 -rotate-90" viewBox="0 0 18 18">
          <circle className="fill-none stroke-border" cx="9" cy="9" r={r} strokeWidth="2.5" />
          <circle
            className={cn("fill-none stroke-primary", !reduce && "transition-[stroke-dashoffset] duration-(--duration-slow) ease-out")}
            cx="9"
            cy="9"
            r={r}
            strokeDasharray={length}
            strokeDashoffset={length * (1 - total / 100)}
            strokeLinecap="round"
            strokeWidth="2.5"
          />
        </svg>
        <span className="font-medium text-foreground tabular-nums">{total}</span>
        {temp.label === "Hot" && <FlameIcon className="size-3.5 text-warning-foreground" />}
        <span>{temp.label}</span>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-64 flex-col gap-2.5">
        <div className="flex items-baseline justify-between">
          <span className="font-medium">Score</span>
          <span className="font-semibold tabular-nums">
            {total}
            <span className="font-normal text-muted-foreground">/100</span>
          </span>
        </div>
        <ul className="flex flex-col gap-2">
          {factors.map((f) => (
            <li className="flex flex-col gap-1" key={f.id}>
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className={cn(f.points === 0 && "text-muted-foreground")}>{f.label}</span>
                <span className="text-muted-foreground tabular-nums">
                  {f.points}/{f.max}
                </span>
              </div>
              <span className="relative h-1 overflow-hidden rounded-full bg-muted">
                <span className="absolute inset-0 origin-left rounded-full bg-foreground/70" style={{ transform: `scaleX(${f.points / f.max})` }} />
              </span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** One line of the timeline. Calls show how they went and how long they took. */
function ActivityRow({ entry: a, onRemove }: { entry: LeadActivity; onRemove?: () => void }) {
  const Icon = ACTIVITY_ICON[a.kind];
  return (
    <div className="group flex gap-3 py-1.5">
      <span
        className={cn(
          "z-10 flex size-7 shrink-0 items-center justify-center rounded-full border bg-background text-muted-foreground",
          a.kind === "note" && "border-primary/40 text-primary",
          a.kind === "stage" && "text-foreground",
        )}
      >
        <Icon className="size-3.5" />
      </span>
      <div className="min-w-0 flex-1 pt-1">
        <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-pretty text-sm [overflow-wrap:anywhere]">
          {a.kind === "call" && a.outcome && (
            <StatusPill tone={OUTCOME[a.outcome].tone} variant="outline">
              {OUTCOME[a.outcome].label}
              {a.minutes ? <span className="tabular-nums"> · {a.minutes} min</span> : null}
            </StatusPill>
          )}
          {a.kind === "task" && <span className="text-muted-foreground">Done:</span>}
          <span className={cn(a.kind === "stage" && "font-medium")}>{a.text}</span>
        </p>
        <p className="text-muted-foreground text-xs tabular-nums">
          {a.by} · {a.at.slice(11, 16)}
        </p>
      </div>
      {onRemove && (
        <Button
          aria-label="Delete note"
          className="shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
          onClick={onRemove}
          size="icon-xs"
          variant="ghost"
        >
          <Trash2Icon />
        </Button>
      )}
    </div>
  );
}

/**
 * A detail you edit in place: click it (or Enter on it) to type, Enter or
 * leaving the field saves, Escape puts it back. A value that fails `check`
 * stays open, marked, and is not saved.
 */
function EditableText({
  label,
  value,
  onSave,
  check,
  className,
}: {
  label: string;
  value: string;
  onSave: (value: string) => void;
  check?: (value: string) => boolean;
  className?: string;
}) {
  const [draft, setDraft] = React.useState<string | null>(null);
  const ok = draft === null || !check || check(draft.trim());
  const commit = () => {
    if (draft === null) return;
    if (ok) onSave(draft.trim());
    setDraft(null);
  };
  if (draft !== null)
    return (
      <Input
        aria-invalid={!ok || undefined}
        aria-label={label}
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- the value was just clicked to edit
        autoFocus
        className="-mx-1.5 h-7"
        onBlur={commit}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (ok) commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            setDraft(null);
          }
        }}
        value={draft}
      />
    );
  return (
    <button
      aria-label={`${label}: ${value || "empty"}`}
      className={cn("focus-ring -mx-1.5 min-h-7 w-full min-w-0 cursor-text rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent [overflow-wrap:anywhere]", className)}
      onClick={() => setDraft(value)}
      type="button"
    >
      {value || <PropertyEmpty />}
    </button>
  );
}

/** A detail picked from a list, in a menu. */
function PickProperty({ label, value, options, onPick, avatars }: { label: string; value: string; options: string[]; onPick: (value: string) => void; avatars?: boolean }) {
  return (
    <Menu>
      <MenuTrigger
        aria-label={`${label}: ${value}`}
        render={<button className="focus-ring -mx-1.5 flex min-h-7 w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent" type="button" />}
      >
        {avatars && value && <GradientAvatar name={value} size="xs" />}
        <span className="min-w-0 flex-1 truncate">{value || <PropertyEmpty />}</span>
        <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" variant="stroke" />
      </MenuTrigger>
      <MenuContent align="start" className="w-52">
        {options.map((o) => (
          <MenuItem key={o} onSelect={() => onPick(o)}>
            {avatars && <GradientAvatar name={o} size="xs" />}
            <span className="flex-1 truncate">{o}</span>
            {o === value && <CheckIcon className="size-3.5" variant="stroke" />}
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  );
}

/** A header action: icon and label, the label folding away on phones, with its key in the tooltip. */
function Action({ icon, label, keys, onClick, disabled, variant = "outline" }: { icon: React.ReactNode; label: string; keys: string; onClick: () => void; disabled?: boolean; variant?: "outline" | "default" }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button disabled={disabled} onClick={onClick} size="sm" variant={variant} />}>
        {icon}
        <span className="max-md:sr-only">{label}</span>
      </TooltipTrigger>
      <TooltipContent>
        {label}
        <TooltipShortcut>{keys}</TooltipShortcut>
      </TooltipContent>
    </Tooltip>
  );
}
