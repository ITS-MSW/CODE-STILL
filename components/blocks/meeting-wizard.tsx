"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { StepDialog } from "@/components/blocks/step-dialog";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/base/combobox";
import { DatePicker } from "@/components/base/date-picker";
import { Field, FieldLabel } from "@/components/base/field";
import { FilterChips } from "@/components/base/filter-chips";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import {
  BellIcon,
  Building2Icon,
  CalendarIcon,
  CheckIcon,
  CircleAlertIcon,
  ClockIcon,
  CopyIcon,
  HandshakeIcon,
  MapPinIcon,
  MonitorIcon,
  PlusIcon,
  Repeat2Icon,
  ScrollTextIcon,
  SearchIcon,
  SparklesIcon,
  UserIcon,
  UsersIcon,
} from "@/components/base/icons";
import { Input, InputGroup } from "@/components/base/input";
import { RadioCard, RadioCardContent, RadioCardDescription, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { TimePicker, formatDuration, fromMinutes, toMinutes } from "@/components/base/time-picker";
import { addDays, formatDate, weekday } from "@ui-sdk/react/date";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type MeetingKind = "tour" | "renewal" | "check-in" | "internal";
export type MeetingMode = "room" | "video";

/** Time someone, or a room, is taken: a day and "HH:mm" times. */
export interface MeetingBusy {
  date: string;
  start: string;
  end: string;
}

export interface MeetingPerson {
  id: string;
  name: string;
  role?: string;
  /** Staff, or a contact at the record the meeting is about. */
  group: "staff" | "contact";
  busy?: MeetingBusy[];
}

export interface MeetingRoom {
  id: string;
  name: string;
  /** The Meridian location it's in. */
  location: string;
  seats: number;
  /** Has a screen and a camera for hybrid meetings. */
  screen?: boolean;
  busy?: MeetingBusy[];
}

/** The client, lead, contract or booking the meeting is about. */
export interface MeetingRecord {
  id: string;
  name: string;
  kind: "client" | "lead" | "contract" | "booking";
}

/** The meeting, as onCreate reports it. */
export interface NewMeeting {
  title: string;
  kind: MeetingKind;
  mode: MeetingMode;
  /** YYYY-MM-DD. */
  date: string;
  /** "HH:mm". */
  start: string;
  /** "HH:mm". */
  end: string;
  /** Minutes. */
  duration: number;
  /** Ids from `people`, the organiser first. */
  attendees: string[];
  /** Set when mode is room. */
  roomId: string | null;
  /** Set when mode is video. */
  videoLink: string | null;
  agenda: string;
  /** Minutes before the start. */
  reminders: number[];
  record: MeetingRecord | null;
}

export interface MeetingWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The last step was confirmed. Return a Promise to keep the dialog open until it settles. */
  onCreate: (meeting: NewMeeting) => void | Promise<void>;
  /** The filled-in form was closed and thrown away. */
  onDiscard?: () => void;
  /** Staff, and the contacts at `record`, with the times they're busy. */
  people: MeetingPerson[];
  rooms: MeetingRoom[];
  /** The organiser: an id from `people`. Always invited. */
  me: string;
  /** Today, YYYY-MM-DD. */
  today: string;
  /** What the meeting is about; its contacts are invited at first. */
  record?: MeetingRecord | null;
  /** Records to pick from on the first step. Without it, the meeting stays on `record`. */
  records?: MeetingRecord[];
  /** A record was picked or cleared on the first step; pass its contacts in `people`, and the first is invited. */
  onRecordChange?: (record: MeetingRecord | null) => void;
  /** First and last bookable time, "HH:mm". */
  dayStart?: string;
  dayEnd?: string;
  /** Where generated video links live. */
  videoHost?: string;
  /** Values to start from, for a form a host restores or a meeting rescheduled. The form starts over when these or `record` change. */
  initialValues?: Partial<NewMeeting>;
  className?: string;
}

const KINDS: { id: MeetingKind; label: string; icon: typeof UsersIcon; tone: StatusTone; minutes: number; mode: MeetingMode }[] = [
  { icon: MapPinIcon, id: "tour", label: "Tour", minutes: 30, mode: "room", tone: "teal" },
  { icon: Repeat2Icon, id: "renewal", label: "Renewal", minutes: 45, mode: "room", tone: "violet" },
  { icon: HandshakeIcon, id: "check-in", label: "Check-in", minutes: 30, mode: "video", tone: "blue" },
  { icon: UsersIcon, id: "internal", label: "Internal", minutes: 30, mode: "room", tone: "gray" },
];
const LENGTHS = [15, 30, 45, 60, 90];
const REMINDERS = [
  { label: "10 min", value: "10" },
  { label: "1 hour", value: "60" },
  { label: "1 day", value: "1440" },
];
const NO_VALUES: Partial<NewMeeting> = {};
const RECORD_ICON: Record<MeetingRecord["kind"], typeof UsersIcon> = { booking: CalendarIcon, client: Building2Icon, contract: ScrollTextIcon, lead: UserIcon };
const contactsOf = (people: MeetingPerson[]) => people.filter((p) => p.group === "contact").map((p) => p.id);
const kindFor = (record: MeetingRecord | null): MeetingKind => (record?.kind === "lead" ? "tour" : record ? "check-in" : "internal");

const overlaps = (busy: MeetingBusy[] | undefined, date: string, from: number, to: number) =>
  (busy ?? []).filter((b) => b.date === date && (toMinutes(b.start) ?? 0) < to && (toMinutes(b.end) ?? 0) > from);
const longDate = (iso: string) => formatDate(iso, "en-GB", { day: "numeric", month: "long", weekday: "long" });
const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);

interface Draft {
  title: string;
  kind: MeetingKind;
  mode: MeetingMode;
  date: string | null;
  start: string | null;
  duration: number;
  attendees: string[];
  roomId: string | null;
  videoLink: string;
  agenda: string;
  reminders: string[];
}

/**
 * Schedules a meeting in four steps: what it is (a tour, a renewal, a
 * check-in or an internal meeting, in a room or on video), when (with a
 * day view of who is busy and a jump to the next time everyone is free),
 * who (staff and the record's contacts, with a dot for whether each is
 * free then) and where (a room that fits and is free, or a video link),
 * with an agenda and reminders. The card on the left is the invite as it
 * will read.
 */
export function MeetingWizard({
  open,
  onOpenChange,
  onCreate,
  onDiscard,
  people,
  rooms,
  me,
  today,
  record: recordProp = null,
  records,
  onRecordChange,
  dayStart = "08:00",
  dayEnd = "19:00",
  videoHost = "meet.meridian.works",
  initialValues = NO_VALUES,
  className,
}: MeetingWizardProps) {
  const reduce = useReducedMotion();
  const first = toMinutes(dayStart) ?? 480;
  const last = toMinutes(dayEnd) ?? 1140;

  const blank = (): Draft => {
    const v = initialValues;
    const kind = v.kind ?? kindFor(v.record ?? recordProp);
    const preset = KINDS.find((k) => k.id === kind) ?? KINDS[0];
    const contacts = contactsOf(people);
    return {
      agenda: v.agenda ?? "",
      attendees: v.attendees ?? [me, ...contacts.slice(0, 1)],
      date: v.date ?? null,
      duration: v.duration ?? preset.minutes,
      kind,
      mode: v.mode ?? preset.mode,
      reminders: (v.reminders ?? [10]).map(String),
      roomId: v.roomId ?? null,
      start: v.start ?? null,
      title: v.title ?? "",
      videoLink: v.videoLink ?? "",
    };
  };
  const [draft, setDraft] = React.useState<Draft>(blank);
  const [pristine, setPristine] = React.useState<Draft>(draft);
  const [step, setStep] = React.useState(0);
  const [who, setWho] = React.useState("");
  const [copied, setCopied] = React.useState(false);
  const [wasOpen, setWasOpen] = React.useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep(0);
  }
  const [record, setRecord] = React.useState<MeetingRecord | null>(initialValues.record ?? recordProp);
  // New starting values from the host start the form over, so no `key` reset is needed.
  const source = JSON.stringify([initialValues, recordProp?.id ?? null]);
  const [seen, setSeen] = React.useState(source);
  if (source !== seen) {
    setSeen(source);
    const next = blank();
    setDraft(next);
    setPristine(next);
    setRecord(initialValues.record ?? recordProp);
    setWho("");
    setStep(0);
  }
  // When the host swaps in another record's contacts and none is invited, invite the first.
  const contactKey = contactsOf(people).join();
  const [seenContacts, setSeenContacts] = React.useState(contactKey);
  if (contactKey !== seenContacts) {
    setSeenContacts(contactKey);
    const contacts = contactsOf(people);
    if (contacts[0] && !draft.attendees.some((id) => contacts.includes(id))) setDraft((d) => ({ ...d, attendees: [...d.attendees, contacts[0] as string] }));
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const reset = () => {
    const next = blank();
    setDraft(next);
    setPristine(next);
    setRecord(initialValues.record ?? recordProp);
    setWho("");
  };
  const pickRecord = (next: MeetingRecord | null) => {
    if (next?.id === record?.id) return;
    const contacts = contactsOf(people);
    const preset = KINDS.find((k) => k.id === kindFor(next)) ?? KINDS[0];
    setRecord(next);
    // The old record's contacts leave with it; an untouched kind follows the new record.
    setDraft((d) => ({
      ...d,
      attendees: d.attendees.filter((id) => !contacts.includes(id)),
      ...(d.kind === pristine.kind && d.duration === pristine.duration ? { duration: preset.minutes, kind: preset.id, mode: preset.mode } : {}),
    }));
    onRecordChange?.(next);
  };

  const kind = KINDS.find((k) => k.id === draft.kind) ?? KINDS[0];
  const from = toMinutes(draft.start);
  const to = from === undefined ? undefined : from + draft.duration;
  const byId = new Map(people.map((p) => [p.id, p]));
  const invited = draft.attendees.map((id) => byId.get(id)).filter((p): p is MeetingPerson => !!p);
  const room = rooms.find((r) => r.id === draft.roomId);
  const busyAt = (p: { busy?: MeetingBusy[] }) => (draft.date && from !== undefined && to !== undefined ? overlaps(p.busy, draft.date, from, to) : []);
  const clashes = invited.filter((p) => busyAt(p).length > 0);
  const roomBusy = room && draft.mode === "room" ? busyAt(room).length > 0 : false;
  const suggestion = draft.kind === "internal" ? "Team sync" : record ? `${kind.label} · ${record.name}` : "";
  const dirty = JSON.stringify(draft) !== JSON.stringify(pristine);

  /** The first start, from the chosen time on, when everyone invited (and the room) is free; it looks up to three weeks ahead on weekdays. */
  const nextFree = () => {
    const base = draft.date ?? today;
    for (let d = 0; d < 21; d++) {
      const date = addDays(base, d);
      if (weekday(date) === 0 || weekday(date) === 6) continue;
      // On the chosen day: from the chosen time when it clashes, else the next slot after it.
      let t = d === 0 && from !== undefined ? from + (clashes.length || roomBusy ? 0 : 15) : first;
      for (t = Math.max(first, Math.ceil(t / 15) * 15); t + draft.duration <= last; t += 15) {
        const clear = invited.every((p) => overlaps(p.busy, date, t, t + draft.duration).length === 0) && (draft.mode !== "room" || !room || overlaps(room.busy, date, t, t + draft.duration).length === 0);
        if (clear) return setDraft((x) => ({ ...x, date, start: fromMinutes(t) }));
      }
    }
  };

  const pickKind = (id: MeetingKind) => {
    const preset = KINDS.find((k) => k.id === id) ?? KINDS[0];
    setDraft((d) => ({ ...d, duration: preset.minutes, kind: id, mode: preset.mode }));
  };
  const toggle = (id: string, on: boolean) => set("attendees", on ? [...draft.attendees.filter((x) => x !== id), id] : draft.attendees.filter((x) => x !== id || x === me));
  const generate = () => set("videoLink", `https://${videoHost}/${slug(draft.title || suggestion || "meeting")}-${crypto.randomUUID().slice(0, 4)}`);

  const meeting = (): NewMeeting => ({
    agenda: draft.agenda.trim(),
    attendees: draft.attendees,
    date: draft.date ?? today,
    duration: draft.duration,
    end: fromMinutes(to ?? first + draft.duration),
    kind: draft.kind,
    mode: draft.mode,
    record,
    reminders: draft.reminders.map(Number).toSorted((a, b) => a - b),
    roomId: draft.mode === "room" ? draft.roomId : null,
    start: draft.start ?? dayStart,
    title: draft.title.trim(),
    videoLink: draft.mode === "video" ? draft.videoLink.trim() : null,
  });

  const q = who.trim().toLowerCase();
  const groups: { label: string; list: MeetingPerson[] }[] = [
    { label: record ? record.name : "Contacts", list: people.filter((p) => p.group === "contact") },
    { label: "Team", list: people.filter((p) => p.group === "staff") },
  ]
    .map((g) => ({ ...g, list: g.list.filter((p) => !q || `${p.name} ${p.role ?? ""}`.toLowerCase().includes(q)) }))
    .filter((g) => g.list.length > 0);

  const modeSwitch = (
    <SegmentedControl aria-label="Where" className="self-start" onValueChange={(v) => v && set("mode", v as MeetingMode)} value={draft.mode}>
      <SegmentedControlItem size="sm" value="room">
        <Building2Icon className="size-3.5" /> Room
      </SegmentedControlItem>
      <SegmentedControlItem size="sm" value="video">
        <MonitorIcon className="size-3.5" /> Video
      </SegmentedControlItem>
    </SegmentedControl>
  );

  const fields: React.ReactNode[] = [
    // 1 · What
    <React.Fragment key="what">
      {records && (
        <Field>
          <FieldLabel>About</FieldLabel>
          <Combobox onValueChange={(v) => pickRecord(typeof v === "string" ? (records.find((r) => r.id === v) ?? null) : null)} value={record?.id ?? null}>
            <ComboboxInput placeholder="Link a client, lead or contract" showClear />
            <ComboboxContent>
              <ComboboxEmpty>No record matches.</ComboboxEmpty>
              <ComboboxList>
                {records.map((r) => {
                  const Icon = RECORD_ICON[r.kind];
                  return (
                    <ComboboxItem key={r.id} label={r.name} value={r.id}>
                      <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                      <span className="truncate">{r.name}</span>
                    </ComboboxItem>
                  );
                })}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </Field>
      )}
      <Field>
        <FieldLabel>Title</FieldLabel>
        <Input data-step-focus="" onChange={(e) => set("title", e.target.value)} placeholder={suggestion || "Weekly sync"} value={draft.title} />
        {suggestion && draft.title.trim() !== suggestion && (
          <button
            className="focus-ring flex h-6 cursor-pointer items-center gap-1 self-start rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
            onClick={() => set("title", suggestion)}
            type="button"
          >
            <SparklesIcon className="size-3" /> {suggestion}
          </button>
        )}
      </Field>
      <RadioGroup aria-label="Kind" className="grid grid-cols-2 gap-2" onValueChange={(v) => pickKind(String(v) as MeetingKind)} value={draft.kind}>
        {KINDS.map((k) => (
          <RadioCard className="px-3 py-2.5" key={k.id} value={k.id}>
            <k.icon className="size-4 shrink-0 text-muted-foreground" />
            <RadioCardContent>
              <RadioCardTitle>{k.label}</RadioCardTitle>
              <RadioCardDescription className="tabular-nums">
                {formatDuration(k.minutes)} · {k.mode === "room" ? "Room" : "Video"}
              </RadioCardDescription>
            </RadioCardContent>
          </RadioCard>
        ))}
      </RadioGroup>
      {modeSwitch}
    </React.Fragment>,

    // 2 · When
    <React.Fragment key="when">
      <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-sm" id="meeting-day">
            Day
          </span>
          <DatePicker aria-labelledby="meeting-day" clearable={false} min={today} onValueChange={(v) => set("date", v)} placeholder="Pick a day" today={today} unavailable={{ weekday: [0, 6] }} value={draft.date} weekStartsOn={1} />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-sm" id="meeting-start">
            Start
          </span>
          <TimePicker aria-labelledby="meeting-start" max={fromMinutes(last - 15)} min={dayStart} onValueChange={(v) => set("start", v)} placeholder="09:00" value={draft.start} />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Length">
        {LENGTHS.map((n) => (
          <button
            aria-pressed={draft.duration === n}
            className="focus-ring h-6 cursor-pointer rounded-full border px-2 text-muted-foreground text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground aria-pressed:border-foreground/60 aria-pressed:bg-accent aria-pressed:text-foreground"
            key={n}
            onClick={() => set("duration", n)}
            type="button"
          >
            {formatDuration(n)}
          </button>
        ))}
        {from !== undefined && to !== undefined && (
          <span className="ml-auto text-muted-foreground text-xs tabular-nums">
            {draft.start} – {fromMinutes(to)}
          </span>
        )}
      </div>
      <DayView
        date={draft.date}
        first={first}
        from={from}
        last={last}
        onPick={(m) => setDraft((d) => ({ ...d, date: d.date ?? today, start: fromMinutes(Math.min(Math.max(first, m), last - d.duration)) }))}
        people={invited}
        room={draft.mode === "room" ? room : undefined}
        to={to}
      />
      <div className="flex items-center gap-2">
        <Button onClick={nextFree} size="sm" variant="outline">
          <SparklesIcon className="size-3.5" /> Next time everyone is free
        </Button>
        <AnimatePresence initial={false}>
          {clashes.length > 0 && (
            <motion.span
              animate={{ opacity: 1 }}
              className="flex min-w-0 items-center gap-1 text-warning-foreground text-xs"
              exit={{ opacity: 0 }}
              initial={reduce ? false : { opacity: 0 }}
              transition={{ duration: duration.fast }}
            >
              <CircleAlertIcon className="size-3.5 shrink-0" />
              <span className="truncate">{clashes.length === 1 ? `${clashes[0]?.name.split(" ")[0]} is busy` : `${clashes.length} people are busy`}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </React.Fragment>,

    // 3 · Who
    <React.Fragment key="who">
      <InputGroup>
        <SearchIcon />
        <Input aria-label="Find people" autoComplete="off" data-step-focus="" onChange={(e) => setWho(e.target.value)} placeholder="Find people" value={who} />
      </InputGroup>
      {groups.map((g) => (
        <div aria-label={g.label} className="flex flex-col gap-0.5" key={g.label} role="group">
          <span className="px-1 pb-1 font-medium text-muted-foreground text-xs">{g.label}</span>
          {g.list.map((p) => {
            const on = draft.attendees.includes(p.id);
            const busy = busyAt(p);
            const known = draft.date !== null && from !== undefined;
            return (
              <label className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 transition-colors duration-(--duration-fast) hover:bg-accent/50", p.id === me && "cursor-default")} htmlFor={`meeting-${p.id}`} key={p.id}>
                <Checkbox checked={on} disabled={p.id === me} id={`meeting-${p.id}`} onCheckedChange={(v) => toggle(p.id, v === true)} />
                <GradientAvatar name={p.name} size="md" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">
                    {p.name}
                    {p.id === me && <span className="text-muted-foreground"> · you</span>}
                  </span>
                  {p.role && <span className="block truncate text-muted-foreground text-xs">{p.role}</span>}
                </span>
                {known && (
                  <span className={cn("flex shrink-0 items-center gap-1.5 text-xs tabular-nums", busy.length ? "text-warning-foreground" : "text-muted-foreground")}>
                    <span aria-hidden className={cn("size-1.5 rounded-full", busy.length ? "bg-warning" : "bg-success")} />
                    {busy.length ? `Busy ${busy[0]?.start}–${busy[0]?.end}` : "Free"}
                  </span>
                )}
              </label>
            );
          })}
        </div>
      ))}
      {groups.length === 0 && <p className="py-6 text-center text-muted-foreground text-sm">No one matches.</p>}
    </React.Fragment>,

    // 4 · Where and notes
    <React.Fragment key="where">
      {modeSwitch}
      <AnimatePresence initial={false} mode="popLayout">
        {draft.mode === "room" ? (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: duration.instant } }}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            key="room"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            <RadioGroup aria-label="Room" className="grid gap-2 sm:grid-cols-2" onValueChange={(v) => set("roomId", String(v))} value={draft.roomId}>
              {rooms
                .toSorted((a, b) => Number(a.seats < invited.length) - Number(b.seats < invited.length) || a.location.localeCompare(b.location) || a.seats - b.seats)
                .map((r) => {
                  const taken = busyAt(r).length > 0;
                  const small = r.seats < invited.length;
                  return (
                    <RadioCard className="px-3 py-2.5" disabled={taken && r.id !== draft.roomId} key={r.id} value={r.id}>
                      <RadioCardContent>
                        <RadioCardTitle>{r.name}</RadioCardTitle>
                        <RadioCardDescription className="flex items-center gap-1">
                          <span className="truncate">{r.location}</span>
                          <span aria-hidden>·</span>
                          <span className={cn("shrink-0 tabular-nums", small && "text-warning-foreground")}>{r.seats} {r.seats === 1 ? "seat" : "seats"}</span>
                          {r.screen && <MonitorIcon aria-label="Screen" className="size-3 shrink-0" />}
                        </RadioCardDescription>
                      </RadioCardContent>
                      {taken && <StatusPill tone="orange">Busy</StatusPill>}
                    </RadioCard>
                  );
                })}
            </RadioGroup>
          </motion.div>
        ) : (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2"
            exit={{ opacity: 0, transition: { duration: duration.instant } }}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            key="video"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            <Input aria-label="Video link" className="min-w-0 flex-1" inputMode="url" onChange={(e) => set("videoLink", e.target.value)} placeholder="Paste a link" spellCheck={false} value={draft.videoLink} />
            {draft.videoLink ? (
              <Button
                aria-label={copied ? "Copied" : "Copy link"}
                onClick={() => {
                  navigator.clipboard?.writeText(draft.videoLink).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                size="icon"
                variant="outline"
              >
                {copied ? <CheckIcon className="text-success" variant="stroke" /> : <CopyIcon />}
              </Button>
            ) : (
              <Button onClick={generate} size="sm" variant="outline">
                <PlusIcon variant="stroke" /> Create link
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <Field>
        <FieldLabel>Agenda</FieldLabel>
        <Textarea onChange={(e) => set("agenda", e.target.value)} placeholder={draft.kind === "renewal" ? "Term, seats, price" : draft.kind === "tour" ? "Floors to show, pricing to bring" : "What to cover"} value={draft.agenda} />
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="flex items-center gap-1.5 font-medium text-sm">
          <BellIcon className="size-3.5 text-muted-foreground" /> Remind
        </span>
        <FilterChips aria-label="Reminders" multiple onValueChange={(v) => set("reminders", v)} options={REMINDERS} value={draft.reminders} />
      </div>
    </React.Fragment>,
  ];

  const steps = [
    { id: "what", title: "What", valid: draft.title.trim().length >= 2 },
    { id: "when", title: "When", valid: !!draft.date && from !== undefined && (to ?? 0) <= last },
    { id: "who", title: "Who", valid: draft.attendees.length >= 2 },
    { id: "where", title: "Where", valid: draft.mode === "room" ? !!room && !roomBusy : /^https?:\/\/\S+\.\S+/.test(draft.videoLink.trim()) },
  ];

  return (
    <StepDialog
      className={className}
      compactPreview={
        <div className="flex items-center gap-2.5">
          <DateTile date={draft.date} small />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{draft.title.trim() || suggestion || "New meeting"}</p>
            <p className="truncate text-muted-foreground text-xs tabular-nums">{draft.start && to !== undefined ? `${draft.start} – ${fromMinutes(to)}` : kind.label}</p>
          </div>
          <AvatarStack max={3} names={invited.map((p) => p.name)} size="sm" />
        </div>
      }
      completeLabel="Schedule"
      dirty={dirty}
      onComplete={async () => {
        await onCreate(meeting());
        reset();
      }}
      onDiscard={() => {
        reset();
        onDiscard?.();
      }}
      onOpenChange={onOpenChange}
      onStepChange={(index) => setStep(index)}
      open={open}
      preview={
        <InvitePreview
          active={step}
          agenda={draft.agenda}
          clashes={clashes.length}
          date={draft.date}
          end={to === undefined ? null : fromMinutes(to)}
          invited={invited}
          kind={kind}
          length={draft.duration}
          mode={draft.mode}
          reduce={!!reduce}
          reminders={draft.reminders}
          room={room}
          start={draft.start}
          title={draft.title.trim() || suggestion}
          video={draft.videoLink}
        />
      }
      steps={steps.map((s, i) => ({ ...s, content: fields[i] }))}
      title="New meeting"
    />
  );
}

/**
 * One row per person invited (and the room) across the working day, with
 * the times they're busy, and the meeting laid over all of them. Clicking
 * a row moves the meeting there.
 */
function DayView({
  date,
  people,
  room,
  first,
  last,
  from,
  to,
  onPick,
}: {
  date: string | null;
  people: MeetingPerson[];
  room?: MeetingRoom;
  first: number;
  last: number;
  from?: number;
  to?: number;
  onPick: (minutes: number) => void;
}) {
  const span = last - first;
  const pct = (m: number) => `${((m - first) / span) * 100}%`;
  const hours: number[] = [];
  for (let h = Math.ceil(first / 60) * 60; h <= last; h += 120) hours.push(h);
  const rows = [...people.map((p) => ({ busy: p.busy, id: p.id, name: p.name, room: false })), ...(room ? [{ busy: room.busy, id: room.id, name: room.name, room: true }] : [])];
  const day = date ?? "";

  const pick = (e: React.MouseEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const m = first + ((e.clientX - box.left) / box.width) * span;
    onPick(Math.round(m / 15) * 15);
  };

  return (
    <div className="flex flex-col gap-1 rounded-lg border bg-muted/30 p-2.5" aria-label={date ? `Who is busy on ${longDate(date)}` : "Who is busy"} role="group">
      <div className="relative ml-24 h-4 text-[0.625rem] text-muted-foreground tabular-nums">
        {hours.map((h) => (
          <span className="absolute -translate-x-1/2" key={h} style={{ left: pct(h) }}>
            {fromMinutes(h).slice(0, 2)}
          </span>
        ))}
      </div>
      <div className="relative flex flex-col gap-1">
      {rows.map((r) => {
        const busy = date ? (r.busy ?? []).filter((b) => b.date === day) : [];
        const clash = from !== undefined && to !== undefined && busy.some((b) => (toMinutes(b.start) ?? 0) < to && (toMinutes(b.end) ?? 0) > from);
        return (
          <div className="flex items-center gap-2" key={r.id}>
            <span className="flex w-22 min-w-0 items-center gap-1.5 text-xs">
              {r.room ? <Building2Icon className="size-3.5 shrink-0 text-muted-foreground" /> : <GradientAvatar name={r.name} size="xs" />}
              <span className={cn("truncate", clash && "text-warning-foreground")} title={r.name}>
                {r.name.split(" ")[0]}
              </span>
            </span>
            <button aria-label={`Start at the time you click, ${r.name}'s row`} className="focus-ring relative h-5 flex-1 cursor-pointer overflow-hidden rounded-sm bg-background" onClick={pick} tabIndex={-1} type="button">
              {hours.map((h) => (
                <span aria-hidden className="absolute inset-y-0 w-px bg-border" key={h} style={{ left: pct(h) }} />
              ))}
              {busy.map((b) => (
                <span
                  aria-hidden
                  className="absolute inset-y-0.5 rounded-[3px] bg-muted-foreground/25"
                  key={`${b.start}-${b.end}`}
                  style={{ left: pct(Math.max(first, toMinutes(b.start) ?? first)), width: `${((Math.min(last, toMinutes(b.end) ?? last) - Math.max(first, toMinutes(b.start) ?? first)) / span) * 100}%` }}
                />
              ))}
            </button>
          </div>
        );
      })}
      {/* The meeting, laid across every row. */}
      {from !== undefined && to !== undefined && date && (
        <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 left-24">
          <span className="absolute inset-y-0 rounded-[3px] border border-primary bg-primary/15" style={{ left: pct(from), width: `${((Math.min(to, last) - from) / span) * 100}%` }} />
        </div>
      )}
      </div>
      {!date && <p className="ml-24 text-muted-foreground text-xs">Pick a day</p>}
    </div>
  );
}

function DateTile({ date, small }: { date: string | null; small?: boolean }) {
  return (
    <span className={cn("flex shrink-0 flex-col items-center justify-center rounded-lg border bg-background leading-none", small ? "size-10" : "size-14")}>
      <span className={cn("font-medium text-primary uppercase", small ? "text-[0.5625rem]" : "text-[0.625rem]")}>{date ? formatDate(date, "en-GB", { month: "short" }) : "—"}</span>
      <span className={cn("font-semibold tabular-nums", small ? "text-base" : "text-2xl")}>{date ? Number(date.slice(8, 10)) : ""}</span>
    </span>
  );
}

/**
 * The invite as people will get it: the day, the time, who's coming,
 * where, and the agenda. Each part lights up while its step is open.
 */
function InvitePreview({
  active,
  title,
  kind,
  date,
  start,
  end,
  length,
  invited,
  clashes,
  mode,
  room,
  video,
  agenda,
  reminders,
  reduce,
}: {
  active: number;
  title: string;
  kind: (typeof KINDS)[number];
  date: string | null;
  start: string | null;
  end: string | null;
  length: number;
  invited: MeetingPerson[];
  clashes: number;
  mode: MeetingMode;
  room?: MeetingRoom;
  video: string;
  agenda: string;
  reminders: string[];
  reduce: boolean;
}) {
  const lines = agenda
    .split("\n")
    .map((l) => l.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
  return (
    <div className="flex w-full max-w-72 flex-col rounded-2xl border bg-card p-1.5 shadow-lg">
      <Part active={active === 0}>
        <div className="flex items-start gap-3">
          <DateTile date={date} />
          <div className="min-w-0 flex-1 pt-0.5">
            <StatusPill tone={kind.tone}>{kind.label}</StatusPill>
            <p className={cn("mt-1 line-clamp-2 text-balance font-semibold text-base leading-snug tracking-tight", !title && "text-muted-foreground")}>{title || "New meeting"}</p>
          </div>
        </div>
      </Part>
      <Part active={active === 1}>
        <p className="flex items-center gap-1.5 text-xs [&>svg]:size-4 [&>svg]:text-muted-foreground">
          <CalendarIcon />
          <span className="truncate">{date ? longDate(date) : "—"}</span>
        </p>
        <p className="flex items-center gap-1.5 text-xs tabular-nums [&>svg]:size-4 [&>svg]:text-muted-foreground">
          <ClockIcon />
          {start && end ? `${start} – ${end}` : "—"}
          <span className="text-muted-foreground">{formatDuration(length)}</span>
        </p>
      </Part>
      <Part active={active === 2}>
        <div className="flex items-center gap-2">
          <AvatarStack max={5} names={invited.map((p) => p.name)} size="sm" />
          <span className="text-muted-foreground text-xs tabular-nums">{invited.length}</span>
          <AnimatePresence initial={false}>
            {clashes > 0 && (
              <motion.span
                animate={{ opacity: 1, scale: 1 }}
                className="ml-auto flex items-center gap-1 text-warning-foreground text-xs tabular-nums"
                exit={{ opacity: 0, scale: 0.95 }}
                initial={reduce ? false : { opacity: 0, scale: 0.95 }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <CircleAlertIcon className="size-3.5" /> {clashes} busy
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </Part>
      <Part active={active === 3}>
        <p className="flex min-w-0 items-center gap-1.5 text-xs [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
          {mode === "room" ? <MapPinIcon /> : <MonitorIcon />}
          <span className="truncate">{mode === "room" ? (room ? `${room.name} · ${room.location}` : "—") : video ? video.replace(/^https?:\/\//, "") : "Video link"}</span>
        </p>
        {lines.length > 0 && (
          <ul className="flex list-disc flex-col gap-0.5 pl-9.5 text-muted-foreground text-xs marker:text-muted-foreground/60">
            {lines.slice(0, 4).map((l, i) => (
              // oxlint-disable-next-line react/no-array-index-key -- two agenda lines can read the same
              <li className="truncate" key={i}>
                {l}
              </li>
            ))}
          </ul>
        )}
        {reminders.length > 0 && (
          <p className="flex items-center gap-1.5 text-muted-foreground text-xs [&>svg]:size-4">
            <BellIcon />
            {reminders
              .map(Number)
              .toSorted((a, b) => a - b)
              .map((m) => REMINDERS.find((r) => r.value === String(m))?.label ?? `${m} min`)
              .join(", ")}
          </p>
        )}
      </Part>
    </div>
  );
}

function Part({ active, children }: { active: boolean; children: React.ReactNode }) {
  return <div className={cn("flex flex-col gap-1.5 rounded-xl px-3 py-2.5 transition-colors duration-(--duration-base)", active ? "bg-primary/6" : "bg-transparent")}>{children}</div>;
}
