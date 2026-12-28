"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { DatePicker } from "@/components/base/date-picker";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  Building2Icon,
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
  SearchIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuGroup, MenuGroupLabel, MenuItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { Property, PropertyEmpty, PropertyList } from "@/components/base/property-list";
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
export type LeadRecordTab = "overview" | "activity";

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

/** A location the lead can pick, with the desks free there now. */
export interface LeadLocation {
  name: string;
  city?: string;
  free?: number;
}

/** What `onUpdate` reports: only what changed. Undo reports the old values the same way. */
export type LeadUpdate = Partial<Pick<Lead, "stage" | "lostReason" | "lostFrom" | "owner" | "source" | "value" | "website" | "needs" | "next" | "tour" | "tags">> & {
  contact?: Partial<LeadContact>;
};

export interface LeadRecordProps {
  lead: Lead;
  /** Newest first is not required: the timeline sorts by `at`. */
  activity: LeadActivity[];
  /** Staff who can own the lead. */
  owners: string[];
  locations: LeadLocation[];
  /** Must-haves offered as one-click suggestions. */
  mustHaveOptions?: string[];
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
  /** A note was deleted. Undo calls onActivityRestore with it and its old position. */
  onActivityRemove?: (id: string) => void | Promise<void>;
  onActivityRestore?: (activity: LeadActivity, index: number) => void | Promise<void>;
  /** Email the contact. */
  onEmail?: (email: string) => void;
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
];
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
  const mustHaveOptions = props.mustHaveOptions ?? NO_OPTIONS;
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
  const counter = React.useRef(0);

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
  const freshId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${counter.current++}`;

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
    const entry = log("stage", `Moved to ${STAGE_LABEL[next]}`);
    change({ stage: next }, `Moved to ${STAGE_LABEL[next]}`, { undo: () => unlog(entry) });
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

  // Notes.
  const addNote = () => {
    const text = note.trim();
    if (!text) return;
    log("note", text);
    setNote("");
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
  const composerEl = React.useRef<HTMLTextAreaElement | null>(null);
  const composerRef = React.useCallback((node: HTMLTextAreaElement | null) => {
    composerEl.current = node;
    if (!node || !focusComposer.current) return;
    focusComposer.current = false;
    node.focus({ preventScroll: true });
  }, []);

  const sorted = activity.toSorted((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  const kindCounts = { call: 0, email: 0, note: 0, tour: 0 } satisfies Record<FilterKind, number>;
  for (const a of activity) if (a.kind in kindCounts) kindCounts[a.kind as FilterKind]++;
  const q = find.trim().toLowerCase();
  const shown = sorted.filter((a) => (!kinds.length || (kinds as string[]).includes(a.kind)) && (!q || `${a.text} ${a.by}`.toLowerCase().includes(q)));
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
      if (tab === "activity") composerEl.current?.focus();
      else {
        focusComposer.current = true;
        setTab("activity");
      }
    } else if (event.key === "]") {
      event.preventDefault();
      togglePanel();
    }
  };

  const budget = lead.needs.budget;
  const under = budget.max !== null && budget.max < lead.value;
  const due = lead.next ? dueOf(lead.next.due, today) : null;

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
                {lost && <StatusPill tone="red">Lost</StatusPill>}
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
                </MenuContent>
              </Menu>
            </div>
          </div>

          <StageStepper
            className={cn("transition-opacity duration-(--duration-base)", lost && "opacity-40")}
            onChange={lost ? undefined : moveStage}
            stages={STAGES.map((s) => s.label)}
            value={lost ? STAGE_LABEL[lead.lostFrom ?? "new"] : STAGE_LABEL[lead.stage]}
          />
        </header>

        <Tabs className="mt-3 gap-0" onValueChange={(v) => v && setTab(v as LeadRecordTab)} value={tab}>
          <TabsList aria-label="Sections" className="overflow-x-auto overflow-y-hidden px-5 scrollbar-none">
            {TABS.map((t) => (
              <TabsTab key={t.id} value={t.id}>
                {t.label}
                {t.id === "activity" && <span className="font-mono text-muted-foreground text-xs tabular-nums">{activity.length}</span>}
              </TabsTab>
            ))}
          </TabsList>
        </Tabs>

        <ContentSwap className="flex min-w-0 flex-col gap-4 p-5" id={tab}>
          {tab === "overview" && (
            <>
              <section aria-label="Next step" className={cn("flex flex-col gap-2 rounded-xl border p-3", due?.tone === "late" ? "border-destructive/30 bg-destructive/4" : "bg-card")}>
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
                        <p className={cn("text-xs tabular-nums", due?.tone === "late" ? "text-destructive" : due?.tone === "today" ? "text-warning-foreground" : "text-muted-foreground")}>{due?.label}</p>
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
                        <Button disabled={!stepDraft.text.trim() || !stepDraft.due} size="sm" type="submit">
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
                      <MoneyInput aria-label="Budget from" currency={currency} min={0} onValueChange={(v) => setNeeds({ budget: { ...budget, min: v } })} value={budget.min} />
                      <span aria-hidden className="text-muted-foreground">
                        –
                      </span>
                      <MoneyInput aria-label="Budget up to" currency={currency} min={budget.min ?? 0} onValueChange={(v) => setNeeds({ budget: { ...budget, max: v } })} value={budget.max} />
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
                className="flex flex-col gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addNote();
                }}
              >
                <Textarea
                  aria-label="New note"
                  onChange={(e) => setNote(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      addNote();
                    }
                  }}
                  placeholder="Write a note"
                  ref={composerRef}
                  value={note}
                />
                <div className="flex items-center justify-end gap-2">
                  <span className="text-muted-foreground text-xs max-sm:hidden">⌘↵</span>
                  <Button disabled={!note.trim()} size="sm" type="submit">
                    Add note
                  </Button>
                </div>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <FilterChips
                  all="All"
                  aria-label="Kinds"
                  multiple
                  onValueChange={setKinds}
                  options={FILTER_KINDS.map((k) => ({ count: kindCounts[k], label: ACTIVITY_LABEL[k] ?? k, value: k }))}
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
                              transition={{ duration: duration.base, ease: ease.out }}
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
                className="shrink-0 font-medium text-primary hover:underline"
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
            <button aria-label="Dismiss" className="shrink-0 text-muted-foreground hover:text-foreground" onClick={() => setToast(null)} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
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
function EditableText({ label, value, onSave, check }: { label: string; value: string; onSave: (value: string) => void; check?: (value: string) => boolean }) {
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
      className="focus-ring -mx-1.5 min-h-7 w-full min-w-0 cursor-text rounded-md px-1.5 text-left transition-colors duration-(--duration-fast) hover:bg-accent [overflow-wrap:anywhere]"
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
