"use client";

import * as React from "react";
import { AvatarStack, GradientAvatar } from "@/components/base/gradient-avatar";
import { Highlight } from "@/components/base/highlight";
import { ArrowDownRightIcon, CalendarIcon, MailIcon, NotebookPenIcon, SmartphoneIcon } from "@/components/base/icons";
import { StatusPill, type StatusTone } from "@/components/base/status-pill";
import { DataView, type DataViewColumn, type DataViewState } from "@/components/blocks/data-view";
import { cn } from "@/lib/utils";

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
  /** A touch was logged against a contact. */
  onTouchLog?: (contactId: string, touch: ContactTouch) => void | Promise<void>;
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
/** "Today", "Yesterday", "6d ago", "3w ago", "4mo ago" or "Never". */
const ago = (days: number | null) => (days === null ? "Never" : days === 0 ? "Today" : days === 1 ? "Yesterday" : days < 14 ? `${days}d ago` : days < 60 ? `${Math.round(days / 7)}w ago` : `${Math.round(days / 30)}mo ago`);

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
  initialState,
  onStateChange,
  className,
}: ContactNetworkProps) {
  const [list] = React.useState<NetworkContact[]>(() => [...contacts]);

  const readings = React.useMemo(() => new Map(list.map((c) => [c.id, readStrength(c, today)])), [list, today]);
  const readingOf = React.useCallback((c: NetworkContact) => readings.get(c.id) ?? readStrength(c, today), [readings, today]);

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

  const counts = STRENGTH_ORDER.map((s) => ({ n: list.filter((c) => readingOf(c).strength === s).length, s }));

  return (
    <div className={cn("relative flex min-h-0 flex-col overflow-hidden rounded-2xl border bg-background outline-none", className)}>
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
      </header>

      <DataView
        className="min-h-0 flex-1 rounded-none border-0"
        columns={columns}
        defaultSort={DEFAULT_SORT}
        exportName="network"
        getId={getId}
        initialState={initialState}
        layouts={LAYOUTS}
        list={LIST}
        noun={NOUN}
        onStateChange={onStateChange}
        quickFilter="strength"
        rows={list}
      />

    </div>
  );
}

const DEFAULT_SORT = [{ dir: "desc" as const, id: "strength" }];
