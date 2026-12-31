"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/base/alert-dialog";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Checkbox } from "@/components/base/checkbox";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/base/dialog";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BellIcon,
  BuildingIcon,
  CheckIcon,
  ChevronDownIcon,
  CreditCardIcon,
  DownloadIcon,
  FingerprintIcon,
  GlobeIcon,
  LockIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  SettingsIcon,
  Trash2Icon,
  UserIcon,
  UsersIcon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/base/menu";
import { Meter } from "@/components/base/meter";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";
import { TagInput } from "@/components/base/tag-input";
import { Textarea } from "@/components/base/textarea";
import { TimePicker } from "@/components/base/time-picker";
import { SaveBar } from "@/components/blocks/save-bar";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Channel = "email" | "push";
type NotifyEvent = "bookings" | "payments" | "mentions" | "contracts" | "digest";

export interface SettingsValues {
  name: string;
  email: string;
  bio: string;
  timeZone: string;
  dateFormat: string;
  weekStart: string;
  location: string;
  notify: Record<NotifyEvent, Channel[]>;
  quietHours: boolean;
  quietFrom: string;
  quietTo: string;
  twoFactor: boolean;
  workspace: string;
  slug: string;
  locations: string[];
}

export interface SettingsSession {
  id: string;
  device: string;
  place: string;
  seen: string;
  current?: boolean;
}

export type MemberRole = "Owner" | "Admin" | "Member" | "Guest";

export interface SettingsMember {
  name: string;
  email: string;
  role: MemberRole;
  /** Last active, as shown. */
  seen: string;
}

export interface SettingsProps {
  /** The saved form. Changes are held until Save. */
  values: SettingsValues;
  sessions: SettingsSession[];
  passkeys: SettingsPasskey[];
  members: SettingsMember[];
  invites: SettingsInvite[];
  billing: { plan: string; price: string; seats: number; renews: string; card: string };
  invoices: { id: string; date: string; amount: string; status: "Paid" | "Refunded" | "Due" }[];
  timeZones: string[];
  /** Workspace addresses already in use. */
  takenSlugs: string[];
  /** Section shown first, for restoring the view after a remount. */
  initialSection?: SettingsSection;
  /** A different section was opened. */
  onSectionChange?: (section: SettingsSection) => void;
  /** The form was saved: only the changed fields, then the whole saved form. */
  onSave?: (changes: Partial<SettingsValues>, values: SettingsValues) => void | Promise<void>;
  /** Devices were signed out (one, or every other device at once). */
  onSignOut?: (sessionIds: string[]) => void | Promise<void>;
  /** A sign-out was undone: these sessions are back. */
  onSignOutUndo?: (sessions: SettingsSession[]) => void | Promise<void>;
  /** A passkey was added. */
  onAddPasskey?: (passkey: SettingsPasskey) => void | Promise<void>;
  /** A passkey was removed. */
  onRemovePasskey?: (passkeyId: string) => void | Promise<void>;
  /** A passkey removal was undone: the passkey is back. */
  onRemovePasskeyUndo?: (passkey: SettingsPasskey) => void | Promise<void>;
  /** Invites were sent, new addresses only. */
  onInvite?: (invites: SettingsInvite[]) => void | Promise<void>;
  /** An invite was sent again. */
  onResendInvite?: (email: string) => void | Promise<void>;
  /** A pending invite was withdrawn. */
  onCancelInvite?: (email: string) => void | Promise<void>;
  /** A withdrawn invite was restored by undo. */
  onCancelInviteUndo?: (invite: SettingsInvite) => void | Promise<void>;
  /** A member's role changed; undo fires it again with the old role. */
  onRoleChange?: (email: string, role: MemberRole) => void | Promise<void>;
  /** A member was removed from the workspace. */
  onRemoveMember?: (email: string) => void | Promise<void>;
  /** A member removal was undone: the member is back with their role. */
  onRemoveMemberUndo?: (member: SettingsMember) => void | Promise<void>;
  /** A deletion scheduled earlier, as onScheduleDeletion reported it, so the screen opens with it scheduled. */
  deletion?: SettingsDeletion | null;
  /** Workspace deletion was scheduled, 30 days out. */
  onScheduleDeletion?: (deletion: SettingsDeletion) => void | Promise<void>;
  /** Scheduled deletion was cancelled (button or undo). */
  onCancelDeletion?: () => void | Promise<void>;
  /** Change plan was pressed. Without it, a notice says where plans open. */
  onChangePlan?: () => void;
  /** Update card was pressed. Without it, a notice says where card details open. */
  onUpdateCard?: () => void;
  /** An invoice download was asked for. Without it, a notice confirms the download. */
  onDownloadInvoice?: (invoiceId: string) => void;
  className?: string;
}

export interface SettingsDeletion {
  /** The day everything goes, YYYY-MM-DD. */
  scheduledFor: string;
}

export interface SettingsPasskey {
  id: string;
  name: string;
  added: string;
}

export interface SettingsInvite {
  email: string;
  role: MemberRole;
  sent: string;
}

export type SettingsSection = "profile" | "preferences" | "notifications" | "security" | "general" | "members" | "billing";
type Section = SettingsSection;

/** A YYYY-MM-DD day in the shape of the chosen date format sample; anything else is shown as given. */
const formatDay = (day: string, sample: string) => {
  const [y, m, d] = day.split("-");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !y || !m || !d) return day;
  if (/^\d{4}-/.test(sample)) return day;
  if (sample.includes("/")) return `${d}/${m}/${y}`;
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
};

const SECTIONS: { id: Section; name: string; group: "Account" | "Workspace"; Icon: typeof UserIcon; keys: (keyof SettingsValues)[] }[] = [
  { group: "Account", Icon: UserIcon, id: "profile", keys: ["name", "email", "bio"], name: "Profile" },
  { group: "Account", Icon: GlobeIcon, id: "preferences", keys: ["timeZone", "dateFormat", "weekStart", "location"], name: "Preferences" },
  { group: "Account", Icon: BellIcon, id: "notifications", keys: ["notify", "quietHours", "quietFrom", "quietTo"], name: "Notifications" },
  { group: "Account", Icon: LockIcon, id: "security", keys: ["twoFactor"], name: "Security" },
  { group: "Workspace", Icon: SettingsIcon, id: "general", keys: ["workspace", "slug", "locations"], name: "General" },
  { group: "Workspace", Icon: UsersIcon, id: "members", keys: [], name: "Members" },
  { group: "Workspace", Icon: CreditCardIcon, id: "billing", keys: [], name: "Billing" },
];

/** Every setting you can search for, and where it lives. */
const INDEX: { id: string; label: string; section: Section; words: string }[] = [
  { id: "name", label: "Name", section: "profile", words: "display name" },
  { id: "email", label: "Email", section: "profile", words: "address login" },
  { id: "bio", label: "About", section: "profile", words: "bio description" },
  { id: "timeZone", label: "Time zone", section: "preferences", words: "timezone clock region" },
  { id: "dateFormat", label: "Date format", section: "preferences", words: "dates calendar" },
  { id: "weekStart", label: "Week starts on", section: "preferences", words: "monday sunday calendar" },
  { id: "location", label: "Default location", section: "preferences", words: "building office home" },
  { id: "notify", label: "Email and push alerts", section: "notifications", words: "bookings payments mentions contracts digest" },
  { id: "quietHours", label: "Quiet hours", section: "notifications", words: "do not disturb night mute" },
  { id: "twoFactor", label: "Two-step sign-in", section: "security", words: "2fa mfa code authenticator" },
  { id: "passkeys", label: "Passkeys", section: "security", words: "touch id face id fingerprint" },
  { id: "sessions", label: "Signed-in devices", section: "security", words: "sessions sign out logout" },
  { id: "workspace", label: "Workspace name", section: "general", words: "company organisation" },
  { id: "slug", label: "Workspace address", section: "general", words: "url link slug domain" },
  { id: "locations", label: "Locations", section: "general", words: "buildings sites offices" },
  { id: "danger", label: "Delete workspace", section: "general", words: "danger remove close" },
  { id: "members", label: "Members and roles", section: "members", words: "people team invite admin guest" },
  { id: "plan", label: "Plan and seats", section: "billing", words: "subscription upgrade price" },
  { id: "invoices", label: "Invoices", section: "billing", words: "receipts download history" },
];

const EVENTS: { id: NotifyEvent; name: string; hint: string }[] = [
  { hint: "A member books a room or desk", id: "bookings", name: "New bookings" },
  { hint: "A card is declined or refunded", id: "payments", name: "Payments" },
  { hint: "Someone mentions you", id: "mentions", name: "Mentions" },
  { hint: "A contract is signed or ends", id: "contracts", name: "Contracts" },
  { hint: "The day ahead at 8:00", id: "digest", name: "Morning digest" },
];

const ROLES: { id: MemberRole; hint: string }[] = [
  { hint: "Everything, including billing", id: "Admin" },
  { hint: "Bookings, members and inbox", id: "Member" },
  { hint: "Only what is shared with them", id: "Guest" },
];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
/** Calls a host callback without waiting; a rejected promise leaves the screen as it is. */
const emit = <A extends unknown[]>(callback: ((...args: A) => void | Promise<void>) | undefined, ...args: A) => {
  const result = callback?.(...args);
  if (result instanceof Promise) result.catch(() => {});
};
const typing = (el: EventTarget | null) => el instanceof HTMLElement && (el.isContentEditable || /^(input|textarea|select)$/i.test(el.tagName));

/**
 * Account and workspace settings. Search jumps to any setting, form changes
 * are held until you save (⌘S) with a dot and reset on each, members can be
 * invited, re-roled and removed with undo, and billing shows seats in use.
 */
export function Settings({
  values: initial,
  sessions: initialSessions,
  passkeys: initialPasskeys,
  members: initialMembers,
  invites: initialInvites,
  billing,
  invoices,
  timeZones,
  takenSlugs,
  initialSection = "profile",
  onSectionChange,
  onSave,
  onSignOut,
  onSignOutUndo,
  onAddPasskey,
  onRemovePasskey,
  onRemovePasskeyUndo,
  onInvite,
  onResendInvite,
  onCancelInvite,
  onCancelInviteUndo,
  onRoleChange,
  onRemoveMember,
  onRemoveMemberUndo,
  deletion: scheduledDeletion = null,
  onScheduleDeletion,
  onCancelDeletion,
  onChangePlan,
  onUpdateCard,
  onDownloadInvoice,
  className,
}: SettingsProps) {
  const reduce = useReducedMotion();
  const [saved, setSaved] = React.useState(initial);
  const [values, setValues] = React.useState(initial);
  const [section, setSectionState] = React.useState<Section>(initialSection);
  const [query, setQuery] = React.useState("");
  const [hit, setHit] = React.useState(0);
  const [flash, setFlash] = React.useState<string | null>(null);
  const [sessions, setSessions] = React.useState(initialSessions);
  const [passkeys, setPasskeys] = React.useState(initialPasskeys);
  const [members, setMembers] = React.useState(initialMembers);
  const [invites, setInvites] = React.useState(initialInvites);
  const [notice, setNotice] = React.useState<{ id: number; text: string; undo?: () => void } | null>(null);
  const [checked, setChecked] = React.useState<{ slug: string; taken: boolean } | null>(null);
  const ids = React.useRef(0);
  const scroller = React.useRef<HTMLDivElement>(null);
  const search = React.useRef<HTMLInputElement>(null);

  const slugCheck: "idle" | "checking" | "free" | "taken" =
    values.slug === saved.slug || values.slug.length < 3 ? "idle" : checked?.slug !== values.slug ? "checking" : checked.taken ? "taken" : "free";
  const changed = (Object.keys(values) as (keyof SettingsValues)[]).filter((k) => !same(values[k], saved[k]));
  const errors: Partial<Record<keyof SettingsValues, string>> = {};
  if (!values.name.trim()) errors.name = "Add your name";
  if (!EMAIL.test(values.email)) errors.email = "That email looks incomplete";
  if (values.bio.length > 160) errors.bio = `${values.bio.length - 160} characters over`;
  if (!values.workspace.trim()) errors.workspace = "Give the workspace a name";
  if (values.slug.length < 3) errors.slug = "At least 3 characters";
  else if (slugCheck === "taken") errors.slug = "Already in use";
  if (values.locations.some((l) => !l.trim())) errors.locations = "Name every location";

  const say = (text: string, undo?: () => void) => setNotice({ id: ++ids.current, text, undo });
  const setSection = (next: Section) => {
    if (next === section) return;
    setSectionState(next);
    emit(onSectionChange, next);
  };
  const set = <K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const reset = (key: keyof SettingsValues) => setValues((v) => ({ ...v, [key]: saved[key] }));

  React.useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(id);
  }, [notice]);

  // Check the workspace address a moment after typing stops.
  React.useEffect(() => {
    if (values.slug === saved.slug || values.slug.length < 3) return;
    const slug = values.slug;
    const id = setTimeout(() => setChecked({ slug, taken: takenSlugs.includes(slug) }), 600);
    return () => clearTimeout(id);
  }, [values.slug, saved.slug, takenSlugs]);

  React.useEffect(() => {
    if (!flash) return;
    const id = setTimeout(() => setFlash(null), 1400);
    return () => clearTimeout(id);
  }, [flash]);

  const results = query.trim()
    ? INDEX.filter((i) => `${i.label} ${i.words} ${i.section}`.toLowerCase().includes(query.trim().toLowerCase()))
    : [];

  const go = (target: (typeof INDEX)[number]) => {
    setSection(target.section);
    setQuery("");
    // Wait for the section to swap in before scrolling to the setting.
    setTimeout(() => {
      const el = scroller.current?.querySelector(`[data-setting="${target.id}"]`);
      el?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      setFlash(target.id);
      const control = el?.querySelector<HTMLElement>("input, textarea, button[role=switch], button");
      control?.focus({ preventScroll: true });
    }, 220);
  };

  const save = async () => {
    if (Object.keys(errors).length) {
      const first = INDEX.find((i) => i.id === Object.keys(errors)[0]);
      if (first) go(first);
      throw new Error("invalid");
    }
    await new Promise((r) => setTimeout(r, 700));
    const changes = Object.fromEntries(changed.map((k) => [k, values[k]])) as Partial<SettingsValues>;
    setSaved(values);
    emit(onSave, changes, values);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "/" && !typing(event.target)) {
      event.preventDefault();
      search.current?.focus();
    } else if (event.key === "Escape" && changed.length && !typing(event.target)) {
      setValues(saved);
    }
  };

  /* ----- shared field chrome ----- */
  const dirtyMark = (key: keyof SettingsValues, label: string) => (
    <AnimatePresence>
      {changed.includes(key) && (
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-1"
          exit={{ opacity: 0, scale: 0.8 }}
          initial={reduce ? false : { opacity: 0, scale: 0.8 }}
          transition={{ duration: duration.fast }}
        >
          <span className="size-1.5 rounded-full bg-primary" />
          <button aria-label={`Reset ${label}`} className="focus-ring rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={() => reset(key)} title="Reset" type="button">
            <RotateCcwIcon className="size-3" variant="stroke" />
          </button>
        </motion.span>
      )}
    </AnimatePresence>
  );

  const row = (id: string, children: React.ReactNode) => (
    <div className={cn("-mx-2 rounded-lg px-2 transition-[background-color,box-shadow] duration-(--duration-slow)", flash === id && "bg-primary/8 ring-2 ring-primary/30")} data-setting={id}>
      {children}
    </div>
  );

  const field = (key: keyof SettingsValues, label: string, control: React.ReactNode, hint?: React.ReactNode) =>
    row(
      key,
      <Field className="flex flex-col gap-1.5 py-1">
        <div className="flex min-h-5 items-center gap-2">
          <FieldLabel className="text-sm">{label}</FieldLabel>
          {dirtyMark(key, label)}
          {hint && <span className="ml-auto text-muted-foreground text-xs tabular-nums">{hint}</span>}
        </div>
        {control}
        <AnimatePresence initial={false}>
          {errors[key] && changed.includes(key) && (
            <motion.p
              animate={{ height: "auto", opacity: 1 }}
              className="overflow-hidden text-destructive text-xs"
              exit={{ height: 0, opacity: 0 }}
              initial={reduce ? false : { height: 0, opacity: 0 }}
              role="alert"
              transition={{ duration: duration.fast, ease: ease.out }}
            >
              {errors[key]}
            </motion.p>
          )}
        </AnimatePresence>
      </Field>,
    );

  const segmented = (key: "weekStart" | "location" | "dateFormat", options: string[]) => (
    <SegmentedControl aria-label={key} className="scrollbar-none max-w-full overflow-x-auto overflow-y-hidden" onValueChange={(v) => v && set(key, v as string)} value={values[key]}>
      {options.map((o) => (
        <SegmentedControlItem key={o} value={o}>
          {o}
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );

  /* ----- members ----- */
  const [memberQuery, setMemberQuery] = React.useState("");
  const [inviteOpen, setInviteOpen] = React.useState(false);
  const [inviteEmails, setInviteEmails] = React.useState<string[]>([]);
  const [inviteRole, setInviteRole] = React.useState<MemberRole>("Member");
  const [resent, setResent] = React.useState<string | null>(null);
  const shownMembers = members.filter((m) => `${m.name} ${m.email} ${m.role}`.toLowerCase().includes(memberQuery.toLowerCase()));
  const seatsUsed = members.length + invites.length;

  const setRole = (email: string, role: MemberRole) => {
    const before = members;
    const member = members.find((m) => m.email === email);
    if (!member || member.role === role) return;
    setMembers((list) => list.map((m) => (m.email === email ? { ...m, role } : m)));
    emit(onRoleChange, email, role);
    say(`${member.name} is now ${role === "Admin" ? "an" : "a"} ${role.toLowerCase()}`, () => {
      setMembers(before);
      emit(onRoleChange, email, member.role);
    });
  };
  const removeMember = (email: string) => {
    const before = members;
    const member = members.find((m) => m.email === email);
    if (!member) return;
    setMembers((list) => list.filter((m) => m.email !== email));
    emit(onRemoveMember, email);
    say(`Removed ${member.name}`, () => {
      setMembers(before);
      emit(onRemoveMemberUndo, member);
    });
  };
  const badEmails = inviteEmails.filter((e) => !EMAIL.test(e)).length;
  const sendInvites = () => {
    const fresh = inviteEmails.filter((e) => EMAIL.test(e)).filter((e) => !members.some((m) => m.email === e) && !invites.some((i) => i.email === e));
    const sent = fresh.map((email) => ({ email, role: inviteRole, sent: "Just now" }));
    setInvites((list) => [...sent, ...list]);
    if (sent.length) emit(onInvite, sent);
    setInviteOpen(false);
    setInviteEmails([]);
    say(fresh.length === 1 ? `Invite sent to ${fresh[0]}` : `${fresh.length} invites sent`);
  };

  /* ----- delete workspace ----- */
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [deleteText, setDeleteText] = React.useState("");
  const [deletion, setDeletion] = React.useState<SettingsDeletion | null>(scheduledDeletion);

  const groups = ["Account", "Workspace"] as const;
  const current = SECTIONS.find((s) => s.id === section);

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- settings shortcuts work anywhere inside
    <div className={cn("relative grid h-[38rem] grid-cols-1 overflow-hidden rounded-2xl border bg-background md:grid-cols-[14rem_1fr]", className)} onKeyDown={onKeyDown}>
      {/* Navigation */}
      <nav aria-label="Settings" className="flex min-h-0 flex-col gap-3 border-r bg-sunken p-2 max-md:hidden">
        <label className="flex h-8 items-center gap-2 rounded-md border bg-background px-2 text-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
          <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
          <input
            aria-label="Search settings"
            className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground"
            onChange={(event) => {
              setQuery(event.target.value);
              setHit(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                if (results.length) setHit((h) => (h + (event.key === "ArrowDown" ? 1 : results.length - 1)) % results.length);
              } else if (event.key === "Enter" && results[hit]) {
                event.preventDefault();
                go(results[hit]);
              } else if (event.key === "Escape") {
                setQuery("");
                event.currentTarget.blur();
              }
            }}
            placeholder="Search settings"
            ref={search}
            value={query}
          />
          {query ? (
            <button aria-label="Clear search" className="focus-ring -mr-1 flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground" onClick={() => setQuery("")} type="button">
              <XIcon className="size-3" variant="stroke" />
            </button>
          ) : (
            <Kbd>/</Kbd>
          )}
        </label>

        {query.trim() ? (
          <div className="flex flex-col gap-0.5" role="listbox">
            {results.length === 0 && <p className="px-2 py-4 text-center text-muted-foreground text-xs">Nothing matches “{query}”</p>}
            {results.map((r, i) => (
              <button
                aria-selected={i === hit}
                className={cn("flex flex-col rounded-md px-2 py-1.5 text-left", i === hit ? "bg-background shadow-xs" : "hover:bg-background/60")}
                key={r.id}
                onClick={() => go(r)}
                onMouseEnter={() => setHit(i)}
                role="option"
                type="button"
              >
                <span className="text-sm">{r.label}</span>
                <span className="text-muted-foreground text-xs">{SECTIONS.find((s) => s.id === r.section)?.name}</span>
              </button>
            ))}
          </div>
        ) : (
          groups.map((g) => (
            <div className="flex flex-col gap-0.5" key={g}>
              <p className="px-2 pb-1 text-muted-foreground text-xs">{g}</p>
              {SECTIONS.filter((s) => s.group === g).map((s) => {
                const dirty = s.keys.some((k) => changed.includes(k));
                const bad = s.keys.some((k) => errors[k] && changed.includes(k));
                return (
                  <button
                    aria-current={section === s.id ? "page" : undefined}
                    className={cn("focus-ring relative flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm", section === s.id ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
                    key={s.id}
                    onClick={() => setSection(s.id)}
                    type="button"
                  >
                    {section === s.id && <motion.span className="absolute inset-0 rounded-md bg-background shadow-xs" layoutId="settings-section" transition={reduce ? { duration: 0 } : spring.snappy} />}
                    <s.Icon className="relative size-4" />
                    <span className="relative">{s.name}</span>
                    {s.id === "members" && <span className="relative ml-auto text-muted-foreground text-xs tabular-nums">{members.length}</span>}
                    {dirty && <span className={cn("relative ml-auto size-1.5 rounded-full", bad ? "bg-destructive" : "bg-primary")} />}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </nav>

      {/* Content */}
      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="scrollbar-none flex shrink-0 gap-1 overflow-x-auto overflow-y-hidden border-b p-2 md:hidden">
          {SECTIONS.map((s) => (
            <Button className="shrink-0" key={s.id} onClick={() => setSection(s.id)} size="xs" variant={section === s.id ? "secondary" : "ghost"}>
              {s.name}
              {s.keys.some((k) => changed.includes(k)) && <span className="size-1.5 rounded-full bg-primary" />}
            </Button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto" ref={scroller}>
          <ContentSwap className="flex max-w-2xl flex-col gap-6 p-6 pb-28" id={section}>
              <h1 className="font-semibold text-lg tracking-tight">{current?.name}</h1>

              {section === "profile" && (
                <>
                  <div className="flex items-center gap-4">
                    <GradientAvatar name={values.name || "?"} size="xl" />
                    <div className="min-w-0">
                      <p className="truncate font-medium text-sm">{values.name || "Your name"}</p>
                      <p className="text-muted-foreground text-xs">Your avatar follows your name.</p>
                    </div>
                  </div>
                  {field("name", "Name", <Input aria-invalid={!!errors.name} onChange={(e) => set("name", e.target.value)} value={values.name} />)}
                  {field("email", "Email", <Input aria-invalid={!!errors.email && changed.includes("email")} onChange={(e) => set("email", e.target.value)} type="email" value={values.email} />)}
                  {field(
                    "bio",
                    "About",
                    <Textarea aria-invalid={!!errors.bio} className="resize-none" onChange={(e) => set("bio", e.target.value)} rows={3} value={values.bio} />,
                    <span className={cn(values.bio.length > 160 && "text-destructive")}>{160 - values.bio.length}</span>,
                  )}
                </>
              )}

              {section === "preferences" && (
                <>
                  {field(
                    "timeZone",
                    "Time zone",
                    <Menu>
                      <MenuTrigger render={<Button className="w-64 justify-between font-normal" variant="outline" />}>
                        {values.timeZone.replace("_", " ")}
                        <ChevronDownIcon className="size-3.5 text-muted-foreground" variant="stroke" />
                      </MenuTrigger>
                      <MenuContent className="w-64">
                        <MenuRadioGroup onValueChange={(v) => set("timeZone", v as string)} value={values.timeZone}>
                          {timeZones.map((z) => (
                            <MenuRadioItem key={z} value={z}>
                              {z.replace("_", " ")}
                            </MenuRadioItem>
                          ))}
                        </MenuRadioGroup>
                      </MenuContent>
                    </Menu>,
                  )}
                  {field("dateFormat", "Date format", segmented("dateFormat", ["24 Dec 2026", "24/12/2026", "2026-12-24"]))}
                  {field("weekStart", "Week starts on", segmented("weekStart", ["Monday", "Sunday"]))}
                  {field("location", "Default location", segmented("location", values.locations.filter(Boolean)))}
                </>
              )}

              {section === "notifications" &&
                row(
                  "notify",
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="font-medium text-sm">Alerts</h2>
                      {dirtyMark("notify", "alerts")}
                    </div>
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-muted-foreground text-xs">
                          <th className="py-1.5 text-left font-normal">When</th>
                          <th className="w-16 py-1.5 font-normal">Email</th>
                          <th className="w-16 py-1.5 font-normal">Push</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y border-t">
                        {EVENTS.map((e) => (
                          <tr key={e.id}>
                            <td className="py-2.5">
                              <p>{e.name}</p>
                              <p className="text-muted-foreground text-xs">{e.hint}</p>
                            </td>
                            {(["email", "push"] as Channel[]).map((c) => (
                              <td className="text-center" key={c}>
                                <Checkbox
                                  aria-label={`${e.name} by ${c}`}
                                  checked={values.notify[e.id].includes(c)}
                                  className="mx-auto"
                                  onCheckedChange={(on) =>
                                    set("notify", { ...values.notify, [e.id]: on ? [...values.notify[e.id], c] : values.notify[e.id].filter((x) => x !== c) })
                                  }
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <div className="flex gap-2 pt-1">
                      <Button
                        onClick={() => set("notify", Object.fromEntries(EVENTS.map((e) => [e.id, ["email", "push"]])) as SettingsValues["notify"])}
                        size="xs"
                        variant="ghost"
                      >
                        All on
                      </Button>
                      <Button onClick={() => set("notify", Object.fromEntries(EVENTS.map((e) => [e.id, [] as Channel[]])) as SettingsValues["notify"])} size="xs" variant="ghost">
                        All off
                      </Button>
                    </div>
                  </div>,
                )}
              {section === "notifications" &&
                row(
                  "quietHours",
                  <div className="flex flex-col gap-3 rounded-xl border p-4">
                    <div className="flex items-center gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-sm">
                          Quiet hours {dirtyMark("quietHours", "quiet hours")}
                        </p>
                        <p className="text-muted-foreground text-xs">Push alerts wait until the morning. Email still arrives.</p>
                      </div>
                      <Switch aria-label="Quiet hours" checked={values.quietHours} onCheckedChange={(on) => set("quietHours", on)} />
                    </div>
                    <AnimatePresence initial={false}>
                      {values.quietHours && (
                        <motion.div
                          animate={{ height: "auto", opacity: 1 }}
                          className="overflow-hidden"
                          exit={{ height: 0, opacity: 0 }}
                          initial={reduce ? false : { height: 0, opacity: 0 }}
                          transition={{ duration: duration.base, ease: ease.out }}
                        >
                          <div className="flex items-center gap-2 text-sm">
                            <span className="max-sm:hidden">From</span>
                            <TimePicker aria-label="Quiet from" className="w-32 max-sm:w-auto max-sm:flex-1" onValueChange={(v) => v && set("quietFrom", v)} step={30} value={values.quietFrom} />
                            to
                            <TimePicker aria-label="Quiet until" className="w-32 max-sm:w-auto max-sm:flex-1" onValueChange={(v) => v && set("quietTo", v)} step={30} value={values.quietTo} />
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>,
                )}

              {section === "security" && (
                <>
                  {row(
                    "twoFactor",
                    <div className="flex items-center gap-4 rounded-xl border p-4">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-sm">
                          Two-step sign-in {dirtyMark("twoFactor", "two-step sign-in")}
                        </p>
                        <p className="text-muted-foreground text-xs">Ask for a code from your phone when you sign in.</p>
                      </div>
                      <Switch aria-label="Two-step sign-in" checked={values.twoFactor} onCheckedChange={(on) => set("twoFactor", on)} />
                    </div>,
                  )}
                  {row(
                    "passkeys",
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <h2 className="font-medium text-sm">Passkeys</h2>
                        <Button
                          className="gap-1.5"
                          onClick={() => {
                            while (passkeys.some((x) => x.id === `pk${ids.current}`)) ids.current++;
                            const passkey = { added: "Today", id: `pk${ids.current++}`, name: "Windows Hello" };
                            setPasskeys((list) => [...list, passkey]);
                            emit(onAddPasskey, passkey);
                            say("Passkey added");
                          }}
                          size="xs"
                          variant="outline"
                        >
                          <PlusIcon className="size-3" variant="stroke" /> Add passkey
                        </Button>
                      </div>
                      <ul className="divide-y rounded-xl border">
                        <AnimatePresence initial={false}>
                          {passkeys.map((k) => (
                            <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }} key={k.id} transition={spring.snappy}>
                              <div className="flex items-center gap-3 px-4 py-2.5">
                                <FingerprintIcon className="size-4 text-muted-foreground" />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm">{k.name}</p>
                                  <p className="text-muted-foreground text-xs">Added {k.added}</p>
                                </div>
                                <Button
                                  aria-label={`Remove ${k.name}`}
                                  onClick={() => {
                                    const before = passkeys;
                                    setPasskeys((list) => list.filter((x) => x.id !== k.id));
                                    emit(onRemovePasskey, k.id);
                                    say(`Removed ${k.name}`, () => {
                                      setPasskeys(before);
                                      emit(onRemovePasskeyUndo, k);
                                    });
                                  }}
                                  size="icon-sm"
                                  variant="ghost"
                                >
                                  <Trash2Icon className="size-3.5" />
                                </Button>
                              </div>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                        {passkeys.length === 0 && <li className="px-4 py-4 text-center text-muted-foreground text-sm">No passkeys yet</li>}
                      </ul>
                    </div>,
                  )}
                  {row(
                    "sessions",
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <h2 className="font-medium text-sm">Signed in on</h2>
                        {sessions.length > 1 && (
                          <Button
                            onClick={() => {
                              const before = sessions;
                              const others = sessions.filter((s) => !s.current);
                              setSessions((all) => all.filter((s) => s.current));
                              emit(
                                onSignOut,
                                others.map((s) => s.id),
                              );
                              say(`Signed out of ${others.length} other ${others.length === 1 ? "device" : "devices"}`, () => {
                                setSessions(before);
                                emit(onSignOutUndo, others);
                              });
                            }}
                            size="xs"
                            variant="ghost"
                          >
                            Sign out of others
                          </Button>
                        )}
                      </div>
                      <ul className="divide-y rounded-xl border">
                        <AnimatePresence initial={false}>
                          {sessions.map((s) => (
                            <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} key={s.id} transition={spring.snappy}>
                              <div className="flex items-center gap-3 px-4 py-2.5">
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm">
                                    {s.device}
                                    {s.current && <span className="ml-2 text-success text-xs">This device</span>}
                                  </p>
                                  <p className="text-muted-foreground text-xs">
                                    {s.place} · {s.seen}
                                  </p>
                                </div>
                                {!s.current && (
                                  <Button
                                    onClick={() => {
                                      const before = sessions;
                                      setSessions((all) => all.filter((x) => x.id !== s.id));
                                      emit(onSignOut, [s.id]);
                                      say(`Signed out of ${s.device}`, () => {
                                        setSessions(before);
                                        emit(onSignOutUndo, [s]);
                                      });
                                    }}
                                    size="sm"
                                    variant="ghost"
                                  >
                                    Sign out
                                  </Button>
                                )}
                              </div>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                    </div>,
                  )}
                </>
              )}

              {section === "general" && (
                <>
                  <div className="flex items-center gap-4">
                    <span className="grid size-12 place-items-center rounded-xl bg-primary font-semibold text-lg text-primary-foreground">{(values.workspace.trim()[0] ?? "?").toUpperCase()}</span>
                    <p className="text-muted-foreground text-xs">The mark follows the workspace name.</p>
                  </div>
                  {field(
                    "workspace",
                    "Workspace name",
                    <Input
                      aria-invalid={!!errors.workspace}
                      onChange={(e) => {
                        const next = e.target.value;
                        // Keep the address in step while it still matches the old name.
                        setValues((v) => ({ ...v, slug: v.slug === slugify(v.workspace) ? slugify(next) : v.slug, workspace: next }));
                      }}
                      value={values.workspace}
                    />,
                  )}
                  {field(
                    "slug",
                    "Workspace address",
                    <div className="flex h-9 items-center overflow-hidden rounded-md border bg-background text-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25 aria-invalid:border-destructive" aria-invalid={!!errors.slug && changed.includes("slug")}>
                      <span className="flex h-full items-center border-r bg-muted px-2.5 text-muted-foreground">meridian.app/</span>
                      <input aria-label="Workspace address" className="h-full min-w-0 flex-1 bg-transparent px-2.5 font-mono outline-none" onChange={(e) => set("slug", slugify(e.target.value))} value={values.slug} />
                      <span className="flex w-24 items-center justify-end gap-1 pr-2.5 text-xs max-sm:w-8">
                        {slugCheck === "checking" && <BreathingMark className="text-muted-foreground" label="Checking" />}
                        {slugCheck === "free" && (
                          <span className="flex items-center gap-1 text-success">
                            <CheckIcon className="size-3.5" variant="stroke" /> <span className="max-sm:sr-only">Available</span>
                          </span>
                        )}
                      </span>
                    </div>,
                  )}
                  {row(
                    "locations",
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <h2 className="font-medium text-sm">Locations</h2>
                        {dirtyMark("locations", "locations")}
                        <span className="ml-auto text-muted-foreground text-xs tabular-nums">{values.locations.length}</span>
                      </div>
                      <ul className="divide-y rounded-xl border">
                        <AnimatePresence initial={false}>
                          {values.locations.map((l, i) => (
                            <motion.li
                              animate={{ opacity: 1 }}
                              className="group flex items-center gap-2 px-3 py-1.5"
                              exit={{ opacity: 0 }}
                              initial={reduce ? false : { opacity: 0 }}
                              // oxlint-disable-next-line react/no-array-index-key -- names change as you type, so the slot is the identity
                              key={i}
                              layout={reduce ? false : "position"}
                              transition={spring.snappy}
                            >
                              <BuildingIcon className="size-4 shrink-0 text-muted-foreground" />
                              <input
                                aria-label={`Location ${i + 1}`}
                                className="h-7 min-w-0 flex-1 rounded bg-transparent px-1 text-sm outline-none focus-visible:bg-muted"
                                onChange={(e) => set("locations", values.locations.map((x, j) => (j === i ? e.target.value : x)))}
                                onKeyDown={(e) => {
                                  if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                                    e.preventDefault();
                                    const j = i + (e.key === "ArrowUp" ? -1 : 1);
                                    if (j < 0 || j >= values.locations.length) return;
                                    const next = [...values.locations];
                                    [next[i], next[j]] = [next[j] as string, next[i] as string];
                                    set("locations", next);
                                    requestAnimationFrame(() => (e.currentTarget.closest("ul")?.querySelectorAll("input")[j] as HTMLInputElement | undefined)?.focus());
                                  }
                                }}
                                placeholder="Name this location"
                                value={l}
                              />
                              <span className="flex opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
                                <Button
                                  aria-label="Move up"
                                  disabled={i === 0}
                                  onClick={() => {
                                    const next = [...values.locations];
                                    [next[i - 1], next[i]] = [next[i] as string, next[i - 1] as string];
                                    set("locations", next);
                                  }}
                                  size="icon-xs"
                                  variant="ghost"
                                >
                                  <ArrowUpIcon className="size-3" variant="stroke" />
                                </Button>
                                <Button
                                  aria-label="Move down"
                                  disabled={i === values.locations.length - 1}
                                  onClick={() => {
                                    const next = [...values.locations];
                                    [next[i + 1], next[i]] = [next[i] as string, next[i + 1] as string];
                                    set("locations", next);
                                  }}
                                  size="icon-xs"
                                  variant="ghost"
                                >
                                  <ArrowDownIcon className="size-3" variant="stroke" />
                                </Button>
                                <Button
                                  aria-label={`Remove ${l || "location"}`}
                                  disabled={values.locations.length === 1}
                                  onClick={() => set("locations", values.locations.filter((_, j) => j !== i))}
                                  size="icon-xs"
                                  variant="ghost"
                                >
                                  <XIcon className="size-3" variant="stroke" />
                                </Button>
                              </span>
                            </motion.li>
                          ))}
                        </AnimatePresence>
                      </ul>
                      <div className="flex items-center justify-between">
                        <Button
                          className="gap-1.5 self-start"
                          onClick={() => {
                            set("locations", [...values.locations, ""]);
                            requestAnimationFrame(() => {
                              const inputs = scroller.current?.querySelectorAll<HTMLInputElement>('[data-setting="locations"] input');
                              inputs?.[inputs.length - 1]?.focus();
                            });
                          }}
                          size="xs"
                          variant="ghost"
                        >
                          <PlusIcon className="size-3" variant="stroke" /> Add location
                        </Button>
                        <span className="text-muted-foreground text-xs max-sm:hidden">
                          <Kbd>⌥↑</Kbd> <Kbd>⌥↓</Kbd> reorder
                        </span>
                      </div>
                      {errors.locations && changed.includes("locations") && <p className="text-destructive text-xs">{errors.locations}</p>}
                    </div>,
                  )}
                  {row(
                    "danger",
                    <div className="flex items-center gap-4 rounded-xl border border-destructive/30 p-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm">{deletion ? "Deletion scheduled" : "Delete workspace"}</p>
                        <p className="text-muted-foreground text-xs">
                          {deletion ? `Everything goes on ${formatDay(deletion.scheduledFor, saved.dateFormat)}. Cancel any time before then.` : "Bookings, members, invoices and files go after 30 days."}
                        </p>
                      </div>
                      {deletion ? (
                        <Button
                          onClick={() => {
                            setDeletion(null);
                            emit(onCancelDeletion);
                          }}
                          size="sm"
                          variant="outline"
                        >
                          Cancel deletion
                        </Button>
                      ) : (
                        <Button onClick={() => setDeleteOpen(true)} size="sm" variant="destructive">
                          Delete
                        </Button>
                      )}
                    </div>,
                  )}
                </>
              )}

              {section === "members" &&
                row(
                  "members",
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <label className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border px-2 text-sm focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/25">
                        <SearchIcon className="size-3.5 text-muted-foreground" />
                        <input aria-label="Search members" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-muted-foreground" onChange={(e) => setMemberQuery(e.target.value)} placeholder="Search people" value={memberQuery} />
                      </label>
                      <Button className="gap-1.5" onClick={() => setInviteOpen(true)} size="sm">
                        <PlusIcon className="size-3.5" variant="stroke" /> Invite
                      </Button>
                    </div>
                    <ul className="divide-y rounded-xl border">
                      <AnimatePresence initial={false}>
                        {shownMembers.map((m) => (
                          <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} key={m.email} transition={spring.snappy}>
                            <div className="flex items-center gap-3 px-3 py-2">
                              <GradientAvatar name={m.name} size="sm" />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm">{m.name}</p>
                                <p className="truncate text-muted-foreground text-xs">{m.email}</p>
                              </div>
                              <span className="w-20 shrink-0 text-right text-muted-foreground text-xs max-sm:hidden">{m.seen}</span>
                              {m.role === "Owner" ? (
                                <span className="w-24 shrink-0 px-2 text-right text-muted-foreground text-xs">Owner</span>
                              ) : (
                                <Menu>
                                  <MenuTrigger render={<Button className="w-24 shrink-0 justify-between gap-1 font-normal" size="xs" variant="ghost" />}>
                                    {m.role}
                                    <ChevronDownIcon className="size-3 text-muted-foreground" variant="stroke" />
                                  </MenuTrigger>
                                  <MenuContent align="end" className="w-60">
                                    <MenuRadioGroup onValueChange={(v) => setRole(m.email, v as MemberRole)} value={m.role}>
                                      {ROLES.map((r) => (
                                        <MenuRadioItem key={r.id} value={r.id}>
                                          <span className="flex flex-col">
                                            <span>{r.id}</span>
                                            <span className="text-muted-foreground text-xs">{r.hint}</span>
                                          </span>
                                        </MenuRadioItem>
                                      ))}
                                    </MenuRadioGroup>
                                    <MenuSeparator />
                                    <MenuItem className="text-destructive" onSelect={() => removeMember(m.email)}>
                                      Remove from workspace
                                    </MenuItem>
                                  </MenuContent>
                                </Menu>
                              )}
                            </div>
                          </motion.li>
                        ))}
                      </AnimatePresence>
                      {shownMembers.length === 0 && (
                        <li className="flex flex-col items-center gap-2 px-4 py-6 text-center text-muted-foreground text-sm">
                          No one matches “{memberQuery}”
                          <Button onClick={() => setMemberQuery("")} size="xs" variant="outline">
                            Clear search
                          </Button>
                        </li>
                      )}
                    </ul>
                    {invites.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <h2 className="font-medium text-sm">
                          Pending invites <span className="text-muted-foreground tabular-nums">{invites.length}</span>
                        </h2>
                        <ul className="divide-y rounded-xl border border-dashed">
                          <AnimatePresence initial={false}>
                            {invites.map((inv) => (
                              <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }} key={inv.email} transition={spring.snappy}>
                                <div className="flex items-center gap-3 px-3 py-2">
                                  <span className="grid size-6 place-items-center rounded-full border border-dashed text-muted-foreground text-xs">{inv.email[0]?.toUpperCase()}</span>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm">{inv.email}</p>
                                    <p className="text-muted-foreground text-xs">
                                      {inv.role} · sent {inv.sent}
                                    </p>
                                  </div>
                                  <Button
                                    disabled={resent === inv.email}
                                    onClick={() => {
                                      setResent(inv.email);
                                      emit(onResendInvite, inv.email);
                                      setTimeout(() => setResent(null), 1800);
                                    }}
                                    size="xs"
                                    variant="ghost"
                                  >
                                    {resent === inv.email ? (
                                      <>
                                        <CheckIcon className="size-3 text-success" variant="stroke" /> Sent
                                      </>
                                    ) : (
                                      "Resend"
                                    )}
                                  </Button>
                                  <Button
                                    onClick={() => {
                                      const before = invites;
                                      setInvites((list) => list.filter((x) => x.email !== inv.email));
                                      emit(onCancelInvite, inv.email);
                                      say(`Invite to ${inv.email} withdrawn`, () => {
                                        setInvites(before);
                                        emit(onCancelInviteUndo, inv);
                                      });
                                    }}
                                    size="xs"
                                    variant="ghost"
                                  >
                                    Revoke
                                  </Button>
                                </div>
                              </motion.li>
                            ))}
                          </AnimatePresence>
                        </ul>
                      </div>
                    )}
                    <p className="text-muted-foreground text-xs tabular-nums">
                      {seatsUsed} of {billing.seats} seats in use
                    </p>
                  </div>,
                )}

              {section === "billing" && (
                <>
                  {row(
                    "plan",
                    <div className="flex flex-col gap-4 rounded-xl border p-4">
                      <div className="flex items-start gap-4">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm">{billing.plan} plan</p>
                          <p className="text-muted-foreground text-xs">
                            {billing.price} per seat a month · renews {billing.renews}
                          </p>
                        </div>
                        <Button onClick={() => (onChangePlan ? onChangePlan() : say("Plans open in a new tab in the real app"))} size="sm">
                          Change plan
                        </Button>
                      </div>
                      <Meter aria-label="Seats in use" max={billing.seats} value={seatsUsed}>
                        <span className="text-muted-foreground text-xs">Seats</span>
                        <span className="text-xs tabular-nums">
                          {seatsUsed} of {billing.seats}
                        </span>
                      </Meter>
                      <div className="flex items-center gap-3 border-t pt-3 text-sm">
                        <CreditCardIcon className="size-4 text-muted-foreground" />
                        <span className="flex-1">{billing.card}</span>
                        <Button onClick={() => (onUpdateCard ? onUpdateCard() : say("Card details open in a secure window in the real app"))} size="xs" variant="ghost">
                          Update
                        </Button>
                      </div>
                    </div>,
                  )}
                  {row(
                    "invoices",
                    <div className="flex flex-col gap-2">
                      <h2 className="font-medium text-sm">Invoices</h2>
                      <ul className="divide-y rounded-xl border">
                        {invoices.map((inv) => (
                          <li className="flex items-center gap-3 px-3 py-2 text-sm max-sm:gap-2" key={inv.id}>
                            <span className="w-16 shrink-0 text-muted-foreground">{inv.date}</span>
                            <span className="min-w-0 flex-1 truncate whitespace-nowrap font-mono text-muted-foreground text-xs">{inv.id}</span>
                            <span className={cn("rounded-full px-2 py-0.5 text-xs", inv.status === "Paid" ? "bg-success/12 text-success" : inv.status === "Due" ? "bg-status-amber/15 text-status-amber" : "bg-muted text-muted-foreground")}>
                              {inv.status}
                            </span>
                            <span className="w-20 text-right tabular-nums max-sm:w-auto">{inv.amount}</span>
                            <Button aria-label={`Download ${inv.id}`} onClick={() => (onDownloadInvoice ? onDownloadInvoice(inv.id) : say(`${inv.id}.pdf downloaded`))} size="icon-sm" variant="ghost">
                              <DownloadIcon className="size-3.5" />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    </div>,
                  )}
                </>
              )}
          </ContentSwap>
        </div>
      </div>

      <AnimatePresence>
        {notice && (
          <motion.div
            animate={{ opacity: 1, y: 0 }}
            className="absolute bottom-3 left-3 z-30 flex items-center gap-3 rounded-lg border bg-popover px-3 py-2 text-sm shadow-lg md:left-[calc(14rem+0.75rem)]"
            exit={{ opacity: 0, y: 6 }}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            key={notice.id}
            role="status"
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            <span className="max-w-72 truncate">{notice.text}</span>
            {notice.undo && (
              <button
                className="focus-ring rounded-sm font-medium text-primary hover:underline"
                onClick={() => {
                  notice.undo?.();
                  setNotice(null);
                }}
                type="button"
              >
                Undo
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <SaveBar changes={changed.length} className="md:left-[calc(14rem+1rem)]" onDiscard={() => setValues(saved)} onSave={save} />

      <Dialog onOpenChange={setInviteOpen} open={inviteOpen}>
        <DialogContent className="w-[min(28rem,92vw)]">
          <DialogHeader>
            <DialogTitle>Invite to {values.workspace}</DialogTitle>
            <DialogDescription>
              {billing.seats - seatsUsed} {billing.seats - seatsUsed === 1 ? "seat" : "seats"} left on the {billing.plan} plan.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-4">
            <TagInput
              aria-label="Emails"
              max={Math.max(1, billing.seats - seatsUsed)}
              onValueChange={setInviteEmails}
              placeholder="Emails, separated by commas"
              validate={(e) => (EMAIL.test(e) ? undefined : "Not an email")}
              value={inviteEmails}
            />
            <SegmentedControl aria-label="Role" onValueChange={(v) => v && setInviteRole(v as MemberRole)} value={inviteRole}>
              {ROLES.map((r) => (
                <SegmentedControlItem key={r.id} value={r.id}>
                  {r.id}
                </SegmentedControlItem>
              ))}
            </SegmentedControl>
            <p className="text-muted-foreground text-xs">{ROLES.find((r) => r.id === inviteRole)?.hint}</p>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setInviteOpen(false)} variant="ghost">
              Cancel
            </Button>
            <Button disabled={inviteEmails.length === 0 || badEmails > 0} onClick={sendInvites}>
              {badEmails > 0 ? `Fix ${badEmails} ${badEmails === 1 ? "email" : "emails"}` : inviteEmails.length > 1 ? `Send ${inviteEmails.length} invites` : "Send invite"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeleteText("");
        }}
        open={deleteOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {saved.workspace}?</AlertDialogTitle>
            <AlertDialogDescription>Members lose access now and everything is removed after 30 days. Type the workspace name to confirm.</AlertDialogDescription>
          </AlertDialogHeader>
          <Input aria-label="Workspace name to confirm" onChange={(e) => setDeleteText(e.target.value)} placeholder={saved.workspace} value={deleteText} />
          <AlertDialogFooter>
            <Button onClick={() => setDeleteOpen(false)} variant="ghost">
              Keep it
            </Button>
            <Button
              disabled={deleteText.trim() !== saved.workspace}
              onClick={() => {
                setDeleteOpen(false);
                setDeleteText("");
                const next = { scheduledFor: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10) };
                setDeletion(next);
                emit(onScheduleDeletion, next);
                say("Workspace scheduled for deletion", () => {
                  setDeletion(null);
                  emit(onCancelDeletion);
                });
              }}
              variant="destructive"
            >
              Delete workspace
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
