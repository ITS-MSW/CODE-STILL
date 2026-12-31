"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { DatePicker } from "@/components/base/date-picker";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import { Highlight } from "@/components/base/highlight";
import { FilterChips } from "@/components/base/filter-chips";
import { ArrowDownRightIcon, CalendarIcon, CheckIcon, CircleAlertIcon, CopyIcon, MailIcon, NotebookPenIcon, PlusIcon, SmartphoneIcon, Trash2Icon, UsersIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import { StatusDot, StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewColumn, type DataViewState } from "@/components/blocks/data-view";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import type { PeekPanelSize } from "@/components/base/peek-panel";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

/** Who they are to the business. */
export type ContactKind = "broker" | "landlord" | "admin" | "supplier";

/** How we were in touch. */
export type TouchKind = "meeting" | "call" | "email" | "note";

/** Worked out from how recently and how often we were in touch. */
export type ContactStrength = "strong" | "warm" | "cold";

export interface ContactTouch {
  id: string;
  kind: TouchKind;
  /** YYYY-MM-DD. */
  date: string;
  /** Who on the team was in touch. */
  by: string;
  note?: string;
}

export interface NetworkContact {
  id: string;
  name: string;
  role?: string;
  company: string;
  kind: ContactKind;
  /** The location they deal with most. */
  location: string;
  email?: string;
  phone?: string;
  /** People on the team who know them. */
  knownBy: string[];
  touches: ContactTouch[];
  /** Ids of other contacts they know. */
  connections?: string[];
  /** In the network since, YYYY-MM-DD. */
  since: string;
}

export interface ContactNetworkProps {
  contacts: readonly NetworkContact[];
  /** Everyone on the team, in order. */
  team: readonly string[];
  /** Every location, in order. */
  locations: readonly string[];
  /** YYYY-MM-DD: strength is worked out against it. */
  today: string;
  /** Who is signed in: touches they log are theirs. */
  you: string;
  /** View state to restore, like last session's filters. */
  initialState?: Partial<DataViewState>;
  /** Filters, sort, columns, density or layout changed. */
  onStateChange?: (state: DataViewState) => void;
  /** A contact was added. Its id is made here. */
  onContactCreate?: (contact: NetworkContact) => void | Promise<void>;
  /** A contact changed: type, location, who knows them, or a touch taken back by undo. The whole contact as it now stands. */
  onContactChange?: (contact: NetworkContact) => void | Promise<void>;
  /** A contact was deleted, from its peek or with Delete on its row. Undo hands it back through onContactCreate. */
  onContactDelete?: (contactId: string) => void | Promise<void>;
  /** A touch was logged against a contact. */
  onTouchLog?: (contactId: string, touch: ContactTouch) => void | Promise<void>;
  /** The contact whose peek is open, controlled; null closes it. It opens even when the filters hide its row; an unknown id closes it and is reported as null. */
  openId?: string | null;
  /** A contact's peek opened, moved to another contact or closed. */
  onOpenChange?: (id: string | null) => void;
  /** The add-contact panel, controlled: true opens it, false closes it. Leave it out and N and Add open it as before. */
  adding?: boolean;
  /** The add-contact panel opened or closed, from N, Add, Escape, its close button or a contact made. */
  onAddingChange?: (open: boolean) => void;
  /** Makes the id of a contact or touch added here. Without it they get `new-1`, `log-1` and the like. */
  createId?: (kind: "contact" | "touch") => string;
  /** The size the peek opens at, and when it changes, so a host can remember it. */
  initialPeekSize?: PeekPanelSize;
  onPeekSizeChange?: (size: PeekPanelSize) => void;
  /** Pinned under a contact's peek, like a link to their company's page. Nothing leaves the bar out. */
  contactAction?: (contact: NetworkContact) => React.ReactNode;
  /** Shows the page's own title row. Turn it off when the host's header already names the page: Add moves into the list's tools row, where the strength chips already count each strength. */
  heading?: boolean;
  className?: string;
}

/* ------------------------------------------------------------------ */
/* Strength                                                            */
/* ------------------------------------------------------------------ */

const WEIGHT: Record<TouchKind, number> = { call: 2, email: 1, meeting: 3, note: 0.5 };

export const CONTACT_STRENGTHS: Record<ContactStrength, { label: string; tone: StatusTone; level: number }> = {
  cold: { label: "Cold", level: 1, tone: "gray" },
  strong: { label: "Strong", level: 3, tone: "green" },
  warm: { label: "Warm", level: 2, tone: "amber" },
};

export const CONTACT_KINDS: Record<ContactKind, string> = { admin: "Member admin", broker: "Broker", landlord: "Landlord", supplier: "Supplier" };

export const TOUCH_KINDS: Record<TouchKind, { label: string; Icon: typeof MailIcon }> = {
  call: { Icon: SmartphoneIcon, label: "Call" },
  email: { Icon: MailIcon, label: "Email" },
  meeting: { Icon: CalendarIcon, label: "Meeting" },
  note: { Icon: NotebookPenIcon, label: "Note" },
};

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);
const between = (a: string, b: string) => Math.round((utc(b).getTime() - utc(a).getTime()) / 86_400_000);

export interface StrengthReading {
  strength: ContactStrength;
  /** Weighted touches: the last 30 days count in full, the 60 before them half. */
  score: number;
  /** Days since the last touch, or null if never. */
  last: number | null;
  /** Touches in the last 90 days. */
  recent: number;
  /** Strong or warm, but quiet for over a month. */
  fading: boolean;
}

/**
 * Reads a relationship from its touches: meetings weigh 3, calls 2,
 * emails 1, notes half. Strong is 6 or more with a touch in the last
 * three weeks; warm is 2 or more within two months, or any touch in the
 * last fortnight; the rest is cold.
 */
export function readStrength(contact: Pick<NetworkContact, "touches">, today: string): StrengthReading {
  let score = 0;
  let recent = 0;
  let last: number | null = null;
  for (const t of contact.touches) {
    const ago = between(t.date, today);
    if (ago < 0) continue;
    if (last === null || ago < last) last = ago;
    if (ago > 90) continue;
    recent++;
    score += WEIGHT[t.kind] * (ago <= 30 ? 1 : 0.5);
  }
  const strength: ContactStrength = last !== null && score >= 6 && last <= 21 ? "strong" : last !== null && ((score >= 2 && last <= 60) || last <= 14) ? "warm" : "cold";
  return { fading: strength !== "cold" && last !== null && last > 30, last, recent, score, strength };
}

/* ------------------------------------------------------------------ */
/* Values                                                              */
/* ------------------------------------------------------------------ */

const STRENGTH_ORDER: ContactStrength[] = ["strong", "warm", "cold"];
const KIND_ORDER: ContactKind[] = ["broker", "landlord", "admin", "supplier"];
const LAYOUTS: ("table" | "list")[] = ["table", "list"];
const LIST = { meta: ["strength", "last"], secondary: ["company", "kind"] };
const NOUN = { one: "contact", other: "contacts" };
const getId = (c: NetworkContact) => c.id;
const dayFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const longDay = (iso: string) => dayFmt.format(utc(iso));
const plural = (n: number, one: string, other = `${one}s`) => `${n} ${n === 1 ? one : other}`;
/** "Today", "Yesterday", "6d ago", "3w ago", "4mo ago" or "Never". */
const ago = (days: number | null) => (days === null ? "Never" : days === 0 ? "Today" : days === 1 ? "Yesterday" : days < 14 ? `${days}d ago` : days < 60 ? `${Math.round(days / 7)}w ago` : `${Math.round(days / 30)}mo ago`);

const isTyping = (t: EventTarget | null) => t instanceof HTMLElement && Boolean(t.closest("input, textarea, [contenteditable=true], [role=dialog], [role=menu], [role=listbox]"));

/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};

function StrengthPill({ reading }: { reading: StrengthReading }) {
  const s = CONTACT_STRENGTHS[reading.strength];
  return (
    <span className="inline-flex items-center gap-1">
      <StatusPill tone={s.tone}>{s.label}</StatusPill>
      {reading.fading && <ArrowDownRightIcon aria-label="Going cold" className="size-3.5 text-warning" variant="stroke" />}
    </span>
  );
}

function LastTouch({ contact, reading }: { contact: NetworkContact; reading: StrengthReading }) {
  const latest = contact.touches.toSorted((a, b) => b.date.localeCompare(a.date))[0];
  if (!latest) return <span className="text-muted-foreground">Never</span>;
  const Icon = TOUCH_KINDS[latest.kind].Icon;
  return (
    <span className="inline-flex items-center gap-1.5 tabular-nums" title={`${TOUCH_KINDS[latest.kind].label} · ${latest.by} · ${longDay(latest.date)}`}>
      <Icon className="size-3.5 text-muted-foreground" />
      {ago(reading.last)}
    </span>
  );
}

type Toast = { id: number; text: string; undo?: () => void };

/**
 * Everyone the business knows: brokers, landlords, members' admins and
 * suppliers, each with a strength read from how recently and how often
 * the team was in touch. Search, filter by strength, type and location,
 * and peek at anyone with J, K and Enter to see their touches, who on
 * the team knows them and who they know.
 */
export function ContactNetwork({
  contacts,
  team,
  locations,
  today,
  you,
  initialState,
  onStateChange,
  onContactCreate,
  onContactChange,
  onContactDelete,
  onTouchLog,
  openId,
  onOpenChange,
  adding: addingProp,
  onAddingChange,
  createId,
  initialPeekSize,
  onPeekSizeChange,
  contactAction,
  heading = true,
  className,
}: ContactNetworkProps) {
  const reduce = useReducedMotion();
  const [list, setList] = React.useState<NetworkContact[]>(() => [...contacts]);
  const [toast, setToast] = React.useState<Toast | null>(null);
  const root = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const readings = React.useMemo(() => new Map(list.map((c) => [c.id, readStrength(c, today)])), [list, today]);
  const readingOf = React.useCallback((c: NetworkContact) => readings.get(c.id) ?? readStrength(c, today), [readings, today]);
  const say = (text: string, undo?: () => void) => setToast((t) => ({ id: (t?.id ?? 0) + 1, text, undo }));
  const counter = React.useRef(0);
  /* The add-contact panel: the host's when it passes adding, the screen's own otherwise. */
  const [ownAdding, setOwnAdding] = React.useState(false);
  const adding = addingProp ?? ownAdding;
  const setAdding = (next: boolean) => {
    if (next === adding) return;
    if (addingProp === undefined) setOwnAdding(next);
    onAddingChange?.(next);
  };
  // When the host closes the panel, focus that was inside it goes back to the screen so its keys keep working.
  const wasAdding = React.useRef(adding);
  React.useEffect(() => {
    const focus = document.activeElement;
    if (wasAdding.current && !adding && (!focus || focus === document.body || focus.closest("[data-add-contact]"))) root.current?.focus({ preventScroll: true });
    wasAdding.current = adding;
  }, [adding]);
  const byId = new Map(list.map((c) => [c.id, c]));
  /* The open contact: the host's when it passes openId, the screen's own otherwise. */
  const [ownOpen, setOwnOpen] = React.useState<string | null>(null);
  const open = openId !== undefined ? openId : ownOpen;
  // Undo runs after later renders, so it compares against the latest open contact.
  const latestOpen = React.useRef(open);
  React.useEffect(() => {
    latestOpen.current = open;
  });
  const setOpen = (id: string | null) => {
    if (id === latestOpen.current) return;
    latestOpen.current = id;
    if (openId === undefined) setOwnOpen(id);
    onOpenChange?.(id);
  };
  /** The host's id for something made here, or one of the screen's own that isn't taken. */
  const nextId = (kind: "contact" | "touch", prefix: string, taken: ReadonlySet<string> = new Set()) => {
    if (createId) return createId(kind);
    while (taken.has(`${prefix}-${counter.current}`)) counter.current++;
    return `${prefix}-${counter.current++}`;
  };

  /** Swaps one contact for a new version and offers to put the old one back. */
  const update = (before: NetworkContact, after: NetworkContact, text: string) => {
    setList((all) => all.map((c) => (c.id === before.id ? after : c)));
    emit(onContactChange, after);
    say(text, () => {
      setList((all) => all.map((c) => (c.id === before.id ? before : c)));
      emit(onContactChange, before);
    });
  };
  const logTouch = (c: NetworkContact, kind: TouchKind, date: string, note: string) => {
    const touch: ContactTouch = { by: you, date, id: nextId("touch", "log", new Set(c.touches.map((t) => t.id))), kind, note: note.trim() || undefined };
    const knows = c.knownBy.includes(you);
    const after = { ...c, knownBy: knows ? c.knownBy : [...c.knownBy, you], touches: [touch, ...c.touches] };
    const was = readingOf(c).strength;
    const now = readStrength(after, today).strength;
    setList((all) => all.map((x) => (x.id === c.id ? after : x)));
    emit(onTouchLog, c.id, touch);
    if (!knows) emit(onContactChange, after);
    say(`Logged ${TOUCH_KINDS[kind].label.toLowerCase()} with ${c.name}${now !== was ? `, now ${CONTACT_STRENGTHS[now].label.toLowerCase()}` : ""}`, () => {
      setList((all) => all.map((x) => (x.id === c.id ? c : x)));
      emit(onContactChange, c);
    });
  };
  /** Opens another contact's peek, even when the filters hide their row. */
  const jump = (target: NetworkContact) => setOpen(target.id);
  const closeAdd = () => {
    setAdding(false);
    requestAnimationFrame(() => root.current?.focus({ preventScroll: true }));
  };
  const create = (draft: Omit<NetworkContact, "id">) => {
    const made = { ...draft, id: nextId("contact", "new", new Set(list.map((c) => c.id))), touches: draft.touches.map((t) => ({ ...t, id: nextId("touch", "first") })) };
    setList((all) => [...all, made]);
    emit(onContactCreate, made);
    say(`Added ${made.name}`);
    closeAdd();
    setOpen(made.id);
  };
  /** Takes contacts out; the undo puts them back where they were and reopens the one that was open. */
  const remove = (ids: readonly string[]) => {
    const gone = list.flatMap((c, i) => (ids.includes(c.id) ? [{ c, i }] : []));
    const wasOpen = open !== null && ids.includes(open) ? open : null;
    // Focus in the closing peek goes back to the list, so J, K and Delete keep working.
    if (document.activeElement instanceof HTMLElement && document.activeElement.closest("[data-peek]")) root.current?.querySelector<HTMLElement>("[data-slot=data-view]")?.focus({ preventScroll: true });
    setList((all) => all.filter((c) => !ids.includes(c.id)));
    if (wasOpen) setOpen(null);
    for (const { c } of gone) emit(onContactDelete, c.id);
    return () => {
      setList((all) => {
        const next = all.filter((c) => !gone.some((g) => g.c.id === c.id));
        for (const { c, i } of gone) next.splice(Math.min(i, next.length), 0, c);
        return next;
      });
      for (const { c } of gone) emit(onContactCreate, c);
      if (wasOpen) setOpen(wasOpen);
    };
  };
  const bulkActions = [{ icon: <Trash2Icon className="size-3.5" />, id: "delete", label: "Delete", run: remove, tone: "destructive" as const }];
  const copy = (text: string) => {
    void navigator.clipboard?.writeText(text).then(() => say("Copied"), () => say("Couldn't copy"));
  };

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (isTyping(e.target) || e.defaultPrevented) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && toast?.undo) {
      e.preventDefault();
      toast.undo();
      setToast(null);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "n" || e.key === "N") {
      e.preventDefault();
      setAdding(true);
      return;
    }
    if (e.key === "l" || e.key === "L") {
      const note = root.current?.querySelector<HTMLInputElement>("[data-peek] [data-log-note]");
      if (!note) return;
      e.preventDefault();
      note.focus();
    }
  };

  const columns = React.useMemo<DataViewColumn<NetworkContact>[]>(
    () => [
      {
        id: "name",
        label: "Person",
        render: (c, { query }) => (
          <span className="flex min-w-0 items-center gap-2">
            <GradientAvatar name={c.name} size="md" />
            <span className="truncate" title={c.role ? `${c.name} · ${c.role}` : c.name}>
              <Highlight query={query} text={c.name} />
              {c.role && <span className="ml-1.5 font-normal text-muted-foreground">{c.role}</span>}
            </span>
          </span>
        ),
        value: (c) => c.name,
        width: 260,
      },
      {
        id: "company",
        label: "Company",
        render: (c, { query }) => (
          <span className="flex min-w-0 items-center gap-2">
            <GradientAvatar name={c.company} shape="square" size="sm" />
            <span className="max-w-48 truncate" title={c.company}>
              <Highlight query={query} text={c.company} />
            </span>
          </span>
        ),
        value: (c) => c.company,
      },
      {
        filter: "select",
        group: true,
        id: "strength",
        label: "Strength",
        options: STRENGTH_ORDER.map((s) => CONTACT_STRENGTHS[s].label),
        render: (c) => <StrengthPill reading={readingOf(c)} />,
        renderValue: (v) => {
          const s = STRENGTH_ORDER.find((k) => CONTACT_STRENGTHS[k].label === v) ?? "cold";
          return <StatusPill tone={CONTACT_STRENGTHS[s].tone}>{v}</StatusPill>;
        },
        search: false,
        sort: (a, b) => readingOf(a).score - readingOf(b).score,
        value: (c) => CONTACT_STRENGTHS[readingOf(c).strength].label,
      },
      {
        csv: (c) => readingOf(c).last ?? "",
        id: "last",
        label: "Last touch",
        render: (c) => <LastTouch contact={c} reading={readingOf(c)} />,
        type: "number",
        value: (c) => readingOf(c).last,
      },
      {
        filter: "range",
        id: "recent",
        label: "90 days",
        render: (c) => (readingOf(c).recent ? <span className="tabular-nums">{readingOf(c).recent}</span> : <span className="text-muted-foreground">—</span>),
        type: "number",
        value: (c) => readingOf(c).recent,
      },
      {
        filter: "select",
        id: "knownBy",
        label: "Known by",
        options: team,
        render: (c) => (c.knownBy.length ? <AvatarStack max={3} names={c.knownBy} size="sm" variant="initials" /> : <span className="text-muted-foreground">—</span>),
        search: false,
        value: (c) => c.knownBy,
      },
      {
        filter: "select",
        group: true,
        id: "kind",
        label: "Type",
        options: KIND_ORDER.map((k) => CONTACT_KINDS[k]),
        render: (c) => <span className="text-muted-foreground">{CONTACT_KINDS[c.kind]}</span>,
        search: false,
        value: (c) => CONTACT_KINDS[c.kind],
      },
      { filter: "select", group: true, id: "location", label: "Location", options: locations, search: false, value: (c) => c.location },
    ],
    [readingOf, team, locations],
  );

  const renderPeek = (c: NetworkContact) => (
    <Peek
      byId={byId}
      contact={c}
      locations={locations}
      onCopy={copy}
      onDelete={() => say(`Deleted ${c.name}`, remove([c.id]))}
      onJump={jump}
      onLog={(kind, date, note) => logTouch(c, kind, date, note)}
      onUpdate={(after, text) => update(c, after, text)}
      readingOf={readingOf}
      today={today}
      you={you}
    />
  );

  const counts = STRENGTH_ORDER.map((s) => ({ n: list.filter((c) => readingOf(c).strength === s).length, s }));

  const addButton = (
    <Button aria-label="Add contact" onClick={() => setAdding(true)} size="sm">
      <PlusIcon className="size-3.5" />
      <span className="max-sm:hidden">Add contact</span>
      <Kbd className="max-sm:hidden">N</Kbd>
    </Button>
  );

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)} onKeyDown={onKey} ref={root} tabIndex={-1}>
      {heading && (
        <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-5 py-4">
          <h1 className="text-balance font-semibold text-lg tracking-tight">Network</h1>
          <p className="mr-auto flex items-center gap-3 text-muted-foreground text-xs tabular-nums">
            {counts.map(({ s, n }) => (
              <span className="flex items-center gap-1.5" key={s}>
                <span aria-hidden className={cn("size-1.5 rounded-full", s === "strong" ? "bg-success" : s === "warm" ? "bg-warning" : "bg-muted-foreground/50")} />
                {n} {CONTACT_STRENGTHS[s].label.toLowerCase()}
              </span>
            ))}
          </p>
          {addButton}
        </header>
      )}

      <DataView
        // Without the heading the strength counts are already the filter chips, so Add sits in the view's own tools row.
        actions={heading ? undefined : addButton}
        bulkActions={bulkActions}
        initialPeekSize={initialPeekSize}
        onPeekSizeChange={onPeekSizeChange}
        className="min-h-0 flex-1 rounded-none border-0"
        columns={columns}
        defaultSort={DEFAULT_SORT}
        empty={
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 p-8 text-center">
            <span className="grid size-10 place-items-center rounded-xl border bg-card text-muted-foreground shadow-xs">
              <UsersIcon className="size-5" />
            </span>
            <p className="font-medium text-sm">No contacts yet</p>
            <Button onClick={() => setAdding(true)} size="sm" variant="outline">
              <PlusIcon className="size-3.5" />
              Add contact
            </Button>
          </div>
        }
        exportName="network"
        getId={getId}
        initialState={initialState}
        layouts={LAYOUTS}
        list={LIST}
        noun={NOUN}
        onPeekChange={setOpen}
        onStateChange={onStateChange}
        peek={renderPeek}
        peekFooter={contactAction}
        peekId={open}
        quickFilter="strength"
        rows={list}
      />

      <AnimatePresence>
        {adding && (
          <motion.aside
            animate={{ opacity: 1, x: 0 }}
            aria-label="Add contact"
            data-add-contact=""
            className="absolute inset-y-2 right-2 z-40 flex w-[24rem] flex-col overflow-hidden rounded-xl border bg-popover shadow-lg max-sm:left-2 max-sm:w-auto"
            exit={{ opacity: 0, transition: { duration: duration.fast }, x: reduce ? 0 : 16 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, x: 16 }}
            onKeyDown={(event) => {
              if (event.key !== "Escape" || event.defaultPrevented || (event.target instanceof HTMLElement && event.target.closest("[role=dialog], [role=listbox], [role=menu]"))) return;
              event.stopPropagation();
              closeAdd();
            }}
            transition={{ duration: duration.slow, ease: ease.out }}
          >
            <AddContact
              contacts={list}
              locations={locations}
              onClose={closeAdd}
              onCreate={create}
              onOpen={(c) => {
                closeAdd();
                jump(c);
              }}
              team={team}
              today={today}
              you={you}
            />
          </motion.aside>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {toast && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-12 left-3 z-40 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
            exit={{ opacity: 0, transition: { duration: duration.fast }, y: 6 }}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
            key={toast.id}
            role="status"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <span className="max-w-72 truncate">{toast.text}</span>
            {toast.undo && (
              <button
                className="focus-ring flex shrink-0 items-center gap-1.5 rounded font-medium text-primary hover:underline"
                onClick={() => {
                  toast.undo?.();
                  setToast(null);
                }}
                type="button"
              >
                Undo <Kbd className="max-sm:hidden">⌘Z</Kbd>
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

const DEFAULT_SORT = [{ dir: "desc" as const, id: "strength" }];

/* ------------------------------------------------------------------ */
/* Peek                                                                */
/* ------------------------------------------------------------------ */

const TOUCH_ORDER: TouchKind[] = ["meeting", "call", "email", "note"];
const WEEKS = 13;

interface PeekProps {
  contact: NetworkContact;
  byId: Map<string, NetworkContact>;
  readingOf: (c: NetworkContact) => StrengthReading;
  locations: readonly string[];
  today: string;
  you: string;
  onLog: (kind: TouchKind, date: string, note: string) => void;
  onUpdate: (after: NetworkContact, text: string) => void;
  onJump: (contact: NetworkContact) => void;
  onCopy: (text: string) => void;
  onDelete: () => void;
}

function Section({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-1.5">
      <div className="flex h-6 items-center justify-between gap-2">
        <h3 className="text-muted-foreground text-xs">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

/** One contact at a glance: how warm it is, a quick touch, who knows them, who they know and every touch. */
function Peek({ contact, byId, readingOf, locations, today, you, onLog, onUpdate, onJump, onCopy, onDelete }: PeekProps) {
  const reading = readingOf(contact);
  const [kind, setKind] = React.useState<TouchKind>("call");
  const [date, setDate] = React.useState(today);
  const [note, setNote] = React.useState("");
  const [all, setAll] = React.useState(false);
  const touches = contact.touches.toSorted((a, b) => b.date.localeCompare(a.date));
  const weeks = Array.from({ length: WEEKS }, (_, i) => touches.filter((t) => Math.floor(between(t.date, today) / 7) === WEEKS - 1 - i).length);
  const peak = Math.max(1, ...weeks);
  const knowers = contact.knownBy
    .map((name) => ({ n: contact.touches.filter((t) => t.by === name).length, name }))
    .toSorted((a, b) => b.n - a.n);
  const mutuals = (contact.connections ?? [])
    .flatMap((id) => byId.get(id) ?? [])
    .toSorted((a, b) => readingOf(b).score - readingOf(a).score);
  const wayIn = reading.strength !== "strong" ? mutuals.find((m) => readingOf(m).strength === "strong") : undefined;
  const youKnow = contact.knownBy.includes(you);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <span className="flex min-w-0 items-center gap-2 text-sm">
          <GradientAvatar name={contact.company} shape="square" size="sm" />
          <span className="truncate" title={contact.company}>
            {contact.company}
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <StrengthPill reading={reading} />
          <Menu>
            <MenuTrigger render={<button className="focus-ring inline-flex h-5 items-center rounded-full border px-2 text-subtle-foreground text-xs hover:bg-accent" type="button" />}>{CONTACT_KINDS[contact.kind]}</MenuTrigger>
            <MenuContent className="w-44">
              <MenuRadioGroup onValueChange={(v) => v !== contact.kind && onUpdate({ ...contact, kind: v as ContactKind }, `${contact.name}: ${CONTACT_KINDS[v as ContactKind]}`)} value={contact.kind}>
                {KIND_ORDER.map((k) => (
                  <MenuRadioItem key={k} value={k}>
                    {CONTACT_KINDS[k]}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
          <Menu>
            <MenuTrigger render={<button className="focus-ring inline-flex h-5 items-center rounded-full border px-2 text-subtle-foreground text-xs hover:bg-accent" type="button" />}>{contact.location}</MenuTrigger>
            <MenuContent className="w-44">
              <MenuRadioGroup onValueChange={(v) => v !== contact.location && onUpdate({ ...contact, location: String(v) }, `${contact.name}: ${String(v)}`)} value={contact.location}>
                {locations.map((l) => (
                  <MenuRadioItem key={l} value={l}>
                    {l}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuContent>
          </Menu>
        </div>
      </div>

      {/* Thirteen weeks of touches, oldest first: the shape says more than the score. */}
      <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
        <div aria-label={`${plural(reading.recent, "touch", "touches")} in 13 weeks`} className="flex h-6 items-end gap-0.5" role="img">
          {weeks.map((n, i) => (
            <span
              className={cn("flex-1 rounded-[2px]", n ? "bg-foreground" : "bg-foreground/8")}
              // Weeks are positional: the n-th bar is that many weeks back.
              // oxlint-disable-next-line react/no-array-index-key
              key={i}
              style={{ height: n ? `${30 + (n / peak) * 70}%` : "18%", opacity: n ? 0.3 + (n / peak) * 0.6 : 1 }}
            />
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-xs tabular-nums">
          <span className="text-muted-foreground">Last</span>
          {ago(reading.last)}
          <span aria-hidden className="text-muted-foreground">·</span>
          {plural(reading.recent, "touch", "touches")} <span className="text-muted-foreground">in 90 days</span>
        </p>
      </div>

      <form
        aria-label="Log a touch"
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onLog(kind, date, note);
          setNote("");
          setDate(today);
        }}
      >
        <div className="flex items-center gap-2">
          <SegmentedControl aria-label="Kind of touch" onValueChange={(v) => v && setKind(v as TouchKind)} value={kind}>
            {TOUCH_ORDER.map((k) => {
              const Icon = TOUCH_KINDS[k].Icon;
              return (
                <SegmentedControlItem aria-label={TOUCH_KINDS[k].label} key={k} size="sm" title={TOUCH_KINDS[k].label} value={k}>
                  <Icon className="size-3.5" />
                </SegmentedControlItem>
              );
            })}
          </SegmentedControl>
          <DatePicker aria-label="When" className="min-w-0 flex-1" clearable={false} max={today} onValueChange={(v) => v && setDate(v)} quickPicks={false} today={today} value={date} weekStartsOn={1} />
        </div>
        <div className="flex items-center gap-2">
          <Input aria-label="Note" className="min-w-0 flex-1" data-log-note="" onChange={(event) => setNote(event.target.value)} placeholder={`${TOUCH_KINDS[kind].label} note`} value={note} />
          <Button size="sm" type="submit" variant="secondary">
            Log
            <Kbd className="max-sm:hidden">L</Kbd>
          </Button>
        </div>
      </form>

      <Section
        aside={
          <Button
            onClick={() => onUpdate({ ...contact, knownBy: youKnow ? contact.knownBy.filter((n) => n !== you) : [...contact.knownBy, you] }, youKnow ? `You no longer know ${contact.name}` : `You know ${contact.name}`)}
            size="xs"
            variant="ghost"
          >
            {youKnow ? <XIcon className="size-3" variant="stroke" /> : <CheckIcon className="size-3" variant="stroke" />}
            {youKnow ? "Not me" : "I know them"}
          </Button>
        }
        title="Who knows them"
      >
        {knowers.length === 0 && <p className="text-muted-foreground/70 text-xs">Nobody yet</p>}
        {knowers.map((k, i) => (
          <div className="flex items-center gap-2 text-sm" key={k.name}>
            <GradientAvatar name={k.name} size="sm" variant="initials" />
            <span className="min-w-0 flex-1 truncate">
              {k.name}
              {k.name === you && <span className="text-muted-foreground"> (you)</span>}
            </span>
            {i === 0 && k.n > 0 && knowers.length > 1 && <StatusPill variant="outline">Closest</StatusPill>}
            <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{k.n}</span>
          </div>
        ))}
      </Section>

      {mutuals.length > 0 && (
        <Section title="Knows">
          {mutuals.map((m) => {
            const r = readingOf(m);
            return (
              <button className="focus-ring -mx-1.5 flex items-center gap-2 rounded-md px-1.5 py-1 text-left text-sm hover:bg-accent" key={m.id} onClick={() => onJump(m)} title={m === wayIn ? `Ask ${m.name} for an intro` : undefined} type="button">
                <GradientAvatar name={m.name} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{m.name}</span>
                  <span className="truncate text-muted-foreground text-xs">{m.company}</span>
                </span>
                {m === wayIn && <StatusPill tone="violet">Way in</StatusPill>}
                <StatusDot aria-label={CONTACT_STRENGTHS[r.strength].label} tone={CONTACT_STRENGTHS[r.strength].tone} />
              </button>
            );
          })}
        </Section>
      )}

      <Section
        aside={
          touches.length > 4 && (
            <Button onClick={() => setAll((a) => !a)} size="xs" variant="ghost">
              {all ? "Fewer" : `All ${touches.length}`}
            </Button>
          )
        }
        title="Touches"
      >
        {touches.length === 0 ? (
          <p className="text-muted-foreground/70 text-xs">None yet</p>
        ) : (
          <ol className="relative flex flex-col gap-3 before:absolute before:inset-y-2 before:left-[11px] before:w-px before:bg-border">
            {(all ? touches : touches.slice(0, 4)).map((t) => {
              const Icon = TOUCH_KINDS[t.kind].Icon;
              return (
                <li className="relative flex gap-2.5" key={t.id}>
                  <span className="z-1 flex size-6 shrink-0 items-center justify-center rounded-full border bg-popover">
                    <Icon className="size-3 text-muted-foreground" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
                    <p className="flex items-baseline gap-1.5 text-xs">
                      <span className="font-medium">{TOUCH_KINDS[t.kind].label}</span>
                      <span className="min-w-0 truncate text-muted-foreground">{t.by}</span>
                      <span className="ml-auto shrink-0 text-muted-foreground tabular-nums" title={longDay(t.date)}>
                        {ago(between(t.date, today))}
                      </span>
                    </p>
                    {t.note && <p className="text-pretty text-sm">{t.note}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </Section>

      <Section title="Details">
        <dl className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5 text-sm">
          <dt className="text-muted-foreground text-xs">Email</dt>
          <dd className="flex min-w-0 items-center gap-1">
            {contact.email ? (
              <>
                <span className="min-w-0 truncate" title={contact.email}>
                  {contact.email}
                </span>
                <Button aria-label="Copy email" className="shrink-0" onClick={() => contact.email && onCopy(contact.email)} size="icon-xs" variant="ghost">
                  <CopyIcon className="size-3" />
                </Button>
              </>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </dd>
          <dt className="text-muted-foreground text-xs">Phone</dt>
          <dd className="truncate tabular-nums">{contact.phone ?? <span className="text-muted-foreground">—</span>}</dd>
          <dt className="text-muted-foreground text-xs">Since</dt>
          <dd className="tabular-nums">{longDay(contact.since)}</dd>
        </dl>
      </Section>

      <Button className="-ml-2 self-start text-destructive" onClick={onDelete} size="xs" variant="ghost">
        <Trash2Icon className="size-3" />
        Delete
      </Button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Add contact                                                         */
/* ------------------------------------------------------------------ */

const FIRST_TOUCH = ["none", "meeting", "call", "email"] as const;
const SHORT_KINDS: Record<ContactKind, string> = { admin: "Admin", broker: "Broker", landlord: "Landlord", supplier: "Supplier" };
const same = (a: string, b: string) => a.trim().toLocaleLowerCase() === b.trim().toLocaleLowerCase();

interface AddContactProps {
  contacts: readonly NetworkContact[];
  team: readonly string[];
  locations: readonly string[];
  today: string;
  you: string;
  onCreate: (contact: Omit<NetworkContact, "id">) => void;
  /** Opens a contact that is already in the network. */
  onOpen: (contact: NetworkContact) => void;
  onClose: () => void;
}

/** A new contact. Warns when they are already in the network, and offers the people who work with them as connections. */
function AddContact({ contacts, team, locations, today, you, onCreate, onOpen, onClose }: AddContactProps) {
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [kind, setKind] = React.useState<ContactKind>("broker");
  const [location, setLocation] = React.useState(locations[0] ?? "");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [knownBy, setKnownBy] = React.useState<string[]>(() => (team.includes(you) ? [you] : []));
  const [first, setFirst] = React.useState<(typeof FIRST_TOUCH)[number]>("none");
  const [links, setLinks] = React.useState<string[]>([]);
  const focusOnce = React.useCallback((el: HTMLInputElement | null) => el?.focus({ preventScroll: true }), []);

  const twin = contacts.find((c) => (name.trim() && same(c.name, name)) || (email.trim() && c.email && same(c.email, email)));
  const colleagues = company.trim() ? contacts.filter((c) => same(c.company, company)) : [];
  const ready = name.trim().length > 0 && company.trim().length > 0;

  return (
    <form
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (!ready) return;
        onCreate({
          company: company.trim(),
          connections: links.filter((id) => colleagues.some((c) => c.id === id)),
          email: email.trim() || undefined,
          kind,
          knownBy,
          location,
          name: name.trim(),
          phone: phone.trim() || undefined,
          role: role.trim() || undefined,
          since: today,
          touches: first === "none" ? [] : [{ by: you, date: today, id: `first-${today}`, kind: first }],
        });
      }}
    >
      <div className="flex items-center gap-2 border-b px-4 py-3">
        <h2 className="flex-1 font-semibold text-base">New contact</h2>
        <Button aria-label="Close" onClick={onClose} size="icon-xs" type="button" variant="ghost">
          <XIcon className="size-3.5" variant="stroke" />
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
        <div className="grid grid-cols-2 gap-2">
          <Input aria-label="Name" className="col-span-2" onChange={(event) => setName(event.target.value)} placeholder="Name" ref={focusOnce} value={name} />
          <Input aria-label="Role" onChange={(event) => setRole(event.target.value)} placeholder="Role" value={role} />
          <Input aria-label="Company" onChange={(event) => setCompany(event.target.value)} placeholder="Company" value={company} />
        </div>
        {twin && (
          <p className="flex items-center gap-2 rounded-lg bg-warning/10 p-2.5 text-xs">
            <CircleAlertIcon className="size-3.5 shrink-0 text-warning" />
            <span className="min-w-0 flex-1 truncate">
              {twin.name} · {twin.company}
            </span>
            <Button onClick={() => onOpen(twin)} size="xs" type="button" variant="outline">
              Open
            </Button>
          </p>
        )}
        <SegmentedControl aria-label="Type" className="w-full" onValueChange={(v) => v && setKind(v as ContactKind)} value={kind}>
          {KIND_ORDER.map((k) => (
            <SegmentedControlItem className="flex-1" key={k} size="sm" value={k}>
              {SHORT_KINDS[k]}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <Select onValueChange={(v) => typeof v === "string" && setLocation(v)} value={location}>
          <SelectTrigger aria-label="Location" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {locations.map((l) => (
              <SelectItem key={l} value={l}>
                {l}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="grid grid-cols-2 gap-2">
          <Input aria-label="Email" autoComplete="off" inputMode="email" onChange={(event) => setEmail(event.target.value)} placeholder="Email" value={email} />
          <Input aria-label="Phone" autoComplete="off" inputMode="tel" onChange={(event) => setPhone(event.target.value)} placeholder="Phone" value={phone} />
        </div>
        <Section title="Who knows them">
          <FilterChips aria-label="Who knows them" multiple onValueChange={setKnownBy} options={team.map((t) => ({ label: t === you ? `${t} (you)` : t, value: t }))} value={knownBy} />
        </Section>
        {colleagues.length > 0 && (
          <Section title="Knows">
            <FilterChips aria-label="Knows" multiple onValueChange={setLinks} options={colleagues.map((c) => ({ label: c.name, value: c.id }))} value={links} />
          </Section>
        )}
        <Section title="First touch">
          <SegmentedControl aria-label="First touch" className="w-full" onValueChange={(v) => v && setFirst(v as (typeof FIRST_TOUCH)[number])} value={first}>
            {FIRST_TOUCH.map((k) => {
              const Icon = k === "none" ? null : TOUCH_KINDS[k].Icon;
              return (
                <SegmentedControlItem className="flex-1" key={k} size="sm" value={k}>
                  {Icon && <Icon className="size-3.5" />}
                  {k === "none" ? "None" : TOUCH_KINDS[k].label}
                </SegmentedControlItem>
              );
            })}
          </SegmentedControl>
        </Section>
      </div>
      <div className="flex items-center justify-end gap-2 border-t px-4 py-2.5">
        <Button onClick={onClose} size="sm" type="button" variant="ghost">
          Cancel
        </Button>
        <Button disabled={!ready} size="sm" type="submit">
          Add contact
        </Button>
      </div>
    </form>
  );
}
