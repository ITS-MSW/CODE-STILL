"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { StepDialog } from "@/components/blocks/step-dialog";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/base/combobox";
import { DatePicker } from "@/components/base/date-picker";
import { Field, FieldError, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  Building2Icon,
  CalendarIcon,
  CircleAlertIcon,
  GlobeIcon,
  HandshakeIcon,
  HouseIcon,
  LaptopIcon,
  MailIcon,
  MapPinIcon,
  MegaphoneIcon,
  MonitorIcon,
  PartyPopperIcon,
  PencilIcon,
  PlusIcon,
  SmartphoneIcon,
  TagIcon,
  UserIcon,
  UsersIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { type Country, PhoneField } from "@/components/base/phone-field";
import { RadioCard, RadioCardContent, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { StatusPill } from "@/components/base/status-pill";
import { TagInput } from "@/components/base/tag-input";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type NewLeadSpaceKind = "hot-desk" | "dedicated" | "office" | "meeting" | "event";
export type NewLeadSource = "website" | "referral" | "event" | "walk-in" | "phone" | "partner" | "broker";

/** Someone already on file, to catch a lead that is added twice. */
export interface LeadWizardRecord {
  id: string;
  kind: "lead" | "client";
  /** The company, or the person for a person. */
  name: string;
  email?: string;
  /** Their bare domain, like "halcyon.bio". */
  domain?: string;
  owner?: string;
}

export interface LeadWizardLocation {
  name: string;
  city?: string;
  /** Desks free now. */
  free?: number;
}

/** The new lead, as onCreate reports it. Shaped like the Lead Record's lead without its id, stage and dates. */
export interface NewLead {
  kind: "company" | "person";
  /** The company, or the person's name for a person. */
  name: string;
  /** Seed for the gradient logo. */
  logo: string;
  contact: { name: string; role: string; email: string; phone: string };
  /** A bare domain from the email, or "" for free mail and people. */
  website: string;
  needs: {
    kinds: NewLeadSpaceKind[];
    teamSize: number;
    /** ISO date, or null when unknown. */
    moveIn: string | null;
    /** A month. */
    budget: { min: number | null; max: number | null };
    /** Location names, in order of preference. */
    locations: string[];
    mustHaves: string[];
  };
  /** Estimated value a month. */
  value: number;
  source: NewLeadSource;
  /** Who sent them, for referrals, partners and brokers; "" otherwise. */
  referrer: string;
  owner: string;
  next: { text: string; due: string } | null;
  /** Set when it was added even though it matched this record by email. */
  duplicateOf?: string;
}

export interface LeadWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The last step was confirmed. Return a Promise to keep the dialog open until it settles. */
  onCreate: (lead: NewLead) => void | Promise<void>;
  /** The filled-in form was closed and thrown away. */
  onDiscard?: () => void;
  /** Leads and clients already on file, for the duplicate check. */
  existing?: LeadWizardRecord[];
  /** Open a record the duplicate check found. */
  onOpenExisting?: (record: LeadWizardRecord) => void;
  locations: LeadWizardLocation[];
  /** Staff who can own the lead. */
  owners: string[];
  /** Who is signed in; owns the lead unless changed. */
  me?: string;
  mustHaveOptions?: string[];
  /** A month per person for each kind of space, for the value estimate. */
  rates?: Partial<Record<NewLeadSpaceKind, number>>;
  phoneCountries?: Country[];
  /** ISO 3166 code the phone field starts on. */
  defaultCountry?: string;
  currency?: string;
  /** Today, YYYY-MM-DD. */
  today: string;
  /** Values to start from, for a form a host restores. */
  initialValues?: Partial<NewLead>;
  className?: string;
}

const KINDS: { id: NewLeadSpaceKind; label: string; icon: typeof UserIcon }[] = [
  { icon: LaptopIcon, id: "hot-desk", label: "Hot desks" },
  { icon: MonitorIcon, id: "dedicated", label: "Dedicated desks" },
  { icon: Building2Icon, id: "office", label: "Private office" },
  { icon: UsersIcon, id: "meeting", label: "Meeting rooms" },
  { icon: PartyPopperIcon, id: "event", label: "Events" },
];
const SOURCES: { id: NewLeadSource; label: string; icon: typeof UserIcon }[] = [
  { icon: GlobeIcon, id: "website", label: "Website" },
  { icon: HandshakeIcon, id: "referral", label: "Referral" },
  { icon: MegaphoneIcon, id: "event", label: "Event" },
  { icon: HouseIcon, id: "walk-in", label: "Walk-in" },
  { icon: SmartphoneIcon, id: "phone", label: "Phone" },
  { icon: Building2Icon, id: "partner", label: "Partner" },
  { icon: TagIcon, id: "broker", label: "Broker" },
];
const REFERRED = new Set<NewLeadSource>(["referral", "partner", "broker"]);
const RATES: Record<NewLeadSpaceKind, number> = { dedicated: 320, event: 0, "hot-desk": 180, meeting: 0, office: 400 };
const COUNTRIES: Country[] = [
  { code: "NL", dial: "31", groups: [1, 4, 4], name: "Netherlands" },
  { code: "PT", dial: "351", groups: [3, 3, 3], name: "Portugal" },
  { code: "MA", dial: "212", groups: [3, 2, 2, 2], name: "Morocco" },
  { code: "FR", dial: "33", groups: [1, 2, 2, 2, 2], name: "France" },
  { code: "ES", dial: "34", groups: [3, 3, 3], name: "Spain" },
  { code: "DE", dial: "49", groups: [3, 4, 4], name: "Germany" },
  { code: "BE", dial: "32", groups: [3, 2, 2, 2], name: "Belgium" },
  { code: "GB", dial: "44", groups: [4, 6], name: "United Kingdom" },
];
const TEAM_PICKS = [1, 5, 10, 25];
const FIRST_STEPS = ["Call to qualify", "Email pricing", "Book a tour"];
const FREE_MAIL = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "yahoo.com", "icloud.com", "me.com", "proton.me", "protonmail.com"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NO_RECORDS: LeadWizardRecord[] = [];
const NO_OPTIONS: string[] = [];
const NO_VALUES: Partial<NewLead> = {};
const NO_RATES: Partial<Record<NewLeadSpaceKind, number>> = {};
const DAY = 86_400_000;

const epoch = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const addDays = (iso: string, n: number) => new Date(epoch(iso) + n * DAY).toISOString().slice(0, 10);
const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const formatDate = (iso: string | null) => (iso ? dateFormat.format(epoch(iso)) : "");
const domainOf = (email: string) => email.split("@")[1]?.toLowerCase() ?? "";
/** "Halcyon Bio B.V." and "halcyon bio" compare equal. */
const simplify = (name: string) =>
  name
    .toLowerCase()
    .replace(/\b(b\.?v\.?|ltd|llc|inc|gmbh|sarl|sa|lda|s\.?l\.?)\b\.?/g, "")
    .replace(/[^a-z0-9]/g, "");
const groupDigits = (digits: string, groups: number[]) => {
  const out: string[] = [];
  let i = 0;
  for (const size of groups) {
    if (i >= digits.length) break;
    out.push(digits.slice(i, i + size));
    i += size;
  }
  if (i < digits.length) out.push(digits.slice(i));
  return out.join(" ");
};

interface Draft {
  kind: "company" | "person";
  company: string;
  contact: string;
  role: string;
  email: string;
  /** E.164, or "" when not given. */
  phone: string;
  /** The phone as it reads, for showing it again. */
  phoneShown: string;
  kinds: NewLeadSpaceKind[];
  teamSize: number | null;
  moveIn: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  /** Null follows the estimate. */
  value: number | null;
  locations: string[];
  mustHaves: string[];
  source: NewLeadSource | "";
  referrer: string;
  owner: string;
  nextText: string;
  nextDue: string | null;
  /** The email matched someone and they chose to add it anyway. */
  addAnyway: boolean;
}

/**
 * The "new lead" flow, in four steps: who it is (with a check against
 * leads and clients already on file), what they need (space, team, move-in
 * and budget, with a live value estimate), where they want to be (ranked
 * locations, with free desks against the team size) and where they came
 * from, who owns them and the first next step. The card on the left builds
 * the lead as the fields change.
 */
export function LeadWizard({
  open,
  onOpenChange,
  onCreate,
  onDiscard,
  existing = NO_RECORDS,
  onOpenExisting,
  locations,
  owners,
  me,
  mustHaveOptions = NO_OPTIONS,
  rates: rateProp = NO_RATES,
  phoneCountries = COUNTRIES,
  defaultCountry,
  currency = "EUR",
  today,
  initialValues = NO_VALUES,
  className,
}: LeadWizardProps) {
  const reduce = useReducedMotion();
  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency, maximumFractionDigits: 0, style: "currency" }), [currency]);
  const rates = { ...RATES, ...rateProp };

  const blank = (): Draft => {
    const v = initialValues;
    const person = v.kind === "person";
    return {
      addAnyway: false,
      budgetMax: v.needs?.budget.max ?? null,
      budgetMin: v.needs?.budget.min ?? null,
      company: person ? "" : (v.name ?? ""),
      contact: v.contact?.name ?? (person ? (v.name ?? "") : ""),
      email: v.contact?.email ?? "",
      kind: v.kind ?? "company",
      kinds: v.needs?.kinds ?? [],
      locations: v.needs?.locations ?? [],
      moveIn: v.needs?.moveIn ?? null,
      mustHaves: v.needs?.mustHaves ?? [],
      nextDue: v.next?.due ?? addDays(today, 1),
      nextText: v.next?.text ?? "",
      owner: v.owner ?? me ?? owners[0] ?? "",
      phone: v.contact?.phone ?? "",
      phoneShown: v.contact?.phone ?? "",
      referrer: v.referrer ?? "",
      role: v.contact?.role ?? "",
      source: v.source ?? "",
      teamSize: v.needs?.teamSize ?? null,
      value: v.value ?? null,
    };
  };
  const [draft, setDraft] = React.useState<Draft>(blank);
  const [pristine, setPristine] = React.useState<Draft>(draft);
  const [step, setStep] = React.useState(0);
  const [emailTouched, setEmailTouched] = React.useState(false);
  // The phone field can't be given a number back, so a saved one shows as text until changed.
  const [phoneEditing, setPhoneEditing] = React.useState(!draft.phone);
  const [wasOpen, setWasOpen] = React.useState(open);

  // Each opening starts on the first step, as the dialog does.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep(0);
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const reset = () => {
    const next = blank();
    setDraft(next);
    setPristine(next);
    setEmailTouched(false);
    setPhoneEditing(!next.phone);
  };

  const company = draft.kind === "company";
  const contact = draft.contact.trim();
  const name = company ? draft.company.trim() : contact;
  const email = draft.email.trim().toLowerCase();
  const emailOk = EMAIL.test(email);
  const domain = emailOk && !FREE_MAIL.has(domainOf(email)) ? domainOf(email) : "";
  const teamSize = draft.teamSize ?? 0;

  // Who might this already be? The same email is a duplicate; the same company or domain is worth a look.
  const matches = React.useMemo(() => {
    const key = simplify(company ? draft.company : "");
    return existing
      .map((r) => {
        if (emailOk && r.email && r.email.toLowerCase() === email) return { record: r, why: "email" as const };
        if (domain && r.domain === domain) return { record: r, why: "domain" as const };
        if (key.length >= 3 && simplify(r.name) === key) return { record: r, why: "name" as const };
        return null;
      })
      .filter((m) => m !== null)
      .toSorted((a, b) => Number(b.why === "email") - Number(a.why === "email"))
      .slice(0, 3);
  }, [existing, emailOk, email, domain, company, draft.company]);
  const exact = matches.find((m) => m.why === "email");

  // The estimate: the dearest desk kind picked, per person, a month.
  const perPerson = Math.max(0, ...draft.kinds.map((k) => rates[k] ?? 0));
  const estimate = perPerson * teamSize;
  const value = draft.value ?? estimate;
  // The money field keeps its own text, so it is drawn afresh when the estimate it follows moves.
  const [followed, setFollowed] = React.useState({ estimate, key: 0 });
  if (draft.value === null && followed.estimate !== estimate) setFollowed((f) => ({ estimate, key: f.key + 1 }));
  const followEstimate = () => {
    set("value", null);
    setFollowed((f) => ({ estimate, key: f.key + 1 }));
  };
  const budgetBad = draft.budgetMin !== null && draft.budgetMax !== null && draft.budgetMin > draft.budgetMax;
  const short = draft.budgetMax !== null && value > 0 && draft.budgetMax < value;
  const referred = draft.source !== "" && REFERRED.has(draft.source);
  const dirty = JSON.stringify(draft) !== JSON.stringify(pristine);

  const steps = [
    {
      id: "who",
      valid: contact.length >= 2 && (!company || name.length >= 2) && (emailOk || !!draft.phone) && (!draft.email.trim() || emailOk) && (!exact || draft.addAnyway),
    },
    { id: "needs", valid: draft.kinds.length > 0 && teamSize >= 1 && !budgetBad },
    { id: "where", optional: true, valid: true },
    { id: "source", valid: draft.source !== "" && !!draft.owner && (!draft.nextText.trim() || !!draft.nextDue) },
  ] as const;

  const lead = (): NewLead => ({
    contact: { email, name: contact, phone: draft.phone, role: company ? draft.role.trim() : "" },
    ...(exact && draft.addAnyway ? { duplicateOf: exact.record.id } : {}),
    kind: draft.kind,
    logo: name,
    name,
    needs: {
      budget: { max: draft.budgetMax, min: draft.budgetMin },
      kinds: draft.kinds,
      locations: draft.locations,
      moveIn: draft.moveIn,
      mustHaves: draft.mustHaves,
      teamSize,
    },
    next: draft.nextText.trim() && draft.nextDue ? { due: draft.nextDue, text: draft.nextText.trim() } : null,
    owner: draft.owner,
    referrer: referred ? draft.referrer.trim() : "",
    source: draft.source || "website",
    value,
    website: company ? domain : "",
  });

  const toggleKind = (kind: NewLeadSpaceKind, on: boolean) => set("kinds", on ? [...draft.kinds.filter((k) => k !== kind), kind] : draft.kinds.filter((k) => k !== kind));
  const toggleLocation = (place: string) => set("locations", draft.locations.includes(place) ? draft.locations.filter((l) => l !== place) : [...draft.locations, place]);

  const fields: React.ReactNode[] = [
    // 1 · Who
    <React.Fragment key="who">
      <SegmentedControl aria-label="Lead is a" className="self-start" onValueChange={(v) => v && set("kind", v as Draft["kind"])} value={draft.kind}>
        <SegmentedControlItem size="sm" value="company">
          <Building2Icon className="size-3.5" /> Company
        </SegmentedControlItem>
        <SegmentedControlItem size="sm" value="person">
          <UserIcon className="size-3.5" /> Person
        </SegmentedControlItem>
      </SegmentedControl>
      <AnimatePresence initial={false}>
        {company && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="-m-1 overflow-hidden p-1"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <Field>
              <FieldLabel>Company</FieldLabel>
              <Input autoComplete="organization" data-step-focus="" onChange={(e) => set("company", e.target.value)} placeholder="Halcyon Bio" value={draft.company} />
            </Field>
          </motion.div>
        )}
      </AnimatePresence>
      <div className={cn("grid gap-3", company && "sm:grid-cols-2")}>
        <Field>
          <FieldLabel>{company ? "Contact" : "Name"}</FieldLabel>
          <Input autoComplete="name" data-step-focus={company ? undefined : ""} onChange={(e) => set("contact", e.target.value)} placeholder="Inés Varga" value={draft.contact} />
        </Field>
        {company && (
          <Field>
            <FieldLabel>Role</FieldLabel>
            <Input autoComplete="organization-title" onChange={(e) => set("role", e.target.value)} placeholder="Head of Operations" value={draft.role} />
          </Field>
        )}
      </div>
      <Field invalid={emailTouched && !!draft.email.trim() && !emailOk}>
        <FieldLabel>Email</FieldLabel>
        <div className="relative">
          <MailIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            autoComplete="email"
            className="pl-8"
            inputMode="email"
            onBlur={() => setEmailTouched(true)}
            onChange={(e) => setDraft((d) => ({ ...d, addAnyway: false, email: e.target.value }))}
            placeholder="name@company.com"
            spellCheck={false}
            type="email"
            value={draft.email}
          />
        </div>
        <FieldError match={emailTouched && !!draft.email.trim() && !emailOk}>Not an email address</FieldError>
      </Field>
      <AnimatePresence initial={false}>
        {matches.length > 0 && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className={cn("flex flex-col gap-1 rounded-lg border p-1.5", exact ? "border-warning/40 bg-warning/6" : "bg-muted/40")} role="status">
              {matches.map((m) => (
                <div className="flex items-center gap-2.5 rounded-md px-1.5 py-1" key={m.record.id}>
                  <GradientAvatar aria-hidden name={m.record.name} shape="square" size="md" />
                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 items-center gap-1.5 text-sm">
                      <span className="truncate font-medium">{m.record.name}</span>
                      <StatusPill tone={m.record.kind === "client" ? "green" : "blue"} variant="outline">
                        {m.record.kind === "client" ? "Client" : "Lead"}
                      </StatusPill>
                    </p>
                    <p className="truncate text-muted-foreground text-xs">
                      {m.why === "email" ? "Same email" : m.why === "domain" ? `Same domain · ${m.record.domain}` : "Same name"}
                      {m.record.owner ? ` · ${m.record.owner}` : ""}
                    </p>
                  </div>
                  {onOpenExisting && (
                    <Button onClick={() => onOpenExisting(m.record)} size="xs" variant="ghost">
                      Open
                    </Button>
                  )}
                </div>
              ))}
              {exact && (
                <label className="flex cursor-pointer items-center gap-2 border-t px-1.5 pt-2 pb-1 text-sm" htmlFor="lead-add-anyway">
                  <Checkbox checked={draft.addAnyway} id="lead-add-anyway" onCheckedChange={(v) => set("addAnyway", !!v)} />
                  Add it anyway
                </label>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <div className="flex flex-col gap-1.5">
        <span className="font-medium text-sm" id="lead-phone">
          Phone
        </span>
        {phoneEditing ? (
          <PhoneField
            aria-label="Phone"
            countries={phoneCountries}
            defaultCountry={defaultCountry ?? phoneCountries[0]?.code ?? "NL"}
            onValueChange={(e164, country) => {
              const digits = e164.slice(country.dial.length + 1);
              setDraft((d) => ({ ...d, phone: digits.length >= 6 ? e164 : "", phoneShown: digits.length >= 6 ? `+${country.dial} ${groupDigits(digits, country.groups)}` : "" }));
            }}
          />
        ) : (
          <div aria-labelledby="lead-phone" className="field-control flex h-8 items-center gap-2 px-2.5 text-sm" role="group">
            <SmartphoneIcon className="size-3.5 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate tabular-nums">{draft.phoneShown || draft.phone}</span>
            <Button
              aria-label="Change phone"
              className="-me-1.5 text-muted-foreground"
              onClick={() => {
                set("phone", "");
                set("phoneShown", "");
                setPhoneEditing(true);
              }}
              size="icon-xs"
              variant="ghost"
            >
              <PencilIcon />
            </Button>
          </div>
        )}
      </div>
    </React.Fragment>,

    // 2 · What they need
    <React.Fragment key="needs">
      <div aria-label="Space" className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group">
        {KINDS.map((k) => {
          const Icon = k.icon;
          const on = draft.kinds.includes(k.id);
          return (
            <label
              htmlFor={`lead-kind-${k.id}`}
              className={cn(
                "relative flex cursor-pointer flex-col gap-2 rounded-lg border bg-background px-3 py-2.5 text-sm transition-[border-color,box-shadow] duration-(--duration-fast) ease-out",
                "hover:border-border-strong has-focus-visible:ring-2 has-focus-visible:ring-ring",
                on && "border-foreground/70 shadow-sm",
              )}
              key={k.id}
            >
              <span className="flex items-center justify-between">
                <Icon className={cn("size-4 transition-colors duration-(--duration-fast)", on ? "text-foreground" : "text-muted-foreground")} />
                <Checkbox
                  checked={on}
                  className="focus-visible:ring-0"
                  data-step-focus={k.id === KINDS[0]?.id ? "" : undefined}
                  id={`lead-kind-${k.id}`}
                  onCheckedChange={(v) => toggleKind(k.id, !!v)} />
              </span>
              <span className="font-medium leading-tight">{k.label}</span>
              {(rates[k.id] ?? 0) > 0 && <span className="-mt-1.5 text-muted-foreground text-xs tabular-nums">{money.format(rates[k.id] ?? 0)}</span>}
            </label>
          );
        })}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Team</FieldLabel>
          <NumberInput max={999} min={1} onValueChange={(v) => set("teamSize", v)} value={draft.teamSize} />
          <div className="flex gap-1">
            {TEAM_PICKS.map((n) => (
              <button
                aria-pressed={draft.teamSize === n}
                className="focus-ring h-6 cursor-pointer rounded-full border px-2 text-muted-foreground text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground aria-pressed:border-foreground/60 aria-pressed:bg-accent aria-pressed:text-foreground"
                key={n}
                onClick={() => set("teamSize", n)}
                type="button"
              >
                {n === 25 ? "25+" : n}
              </button>
            ))}
          </div>
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-sm" id="lead-move-in">
            Move-in
          </span>
          <DatePicker aria-labelledby="lead-move-in" min={today} onValueChange={(v) => set("moveIn", v)} placeholder="Not known yet" today={today} value={draft.moveIn} />
        </div>
      </div>
      <Field invalid={budgetBad}>
        <FieldLabel>Budget a month</FieldLabel>
        <div className="flex items-center gap-1.5">
          <MoneyInput aria-label="Budget from" className="min-w-0 flex-1" currency={currency} min={0} onValueChange={(v) => set("budgetMin", v)} value={draft.budgetMin} />
          <span aria-hidden className="text-muted-foreground">
            –
          </span>
          <MoneyInput aria-label="Budget up to" className="min-w-0 flex-1" currency={currency} min={0} onValueChange={(v) => set("budgetMax", v)} value={draft.budgetMax} />
        </div>
        <FieldError match={budgetBad}>From is above up to</FieldError>
      </Field>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-medium text-sm" id="lead-value">
            Value a month
          </span>
          <AnimatePresence initial={false}>
            {short && (
              <motion.span
                animate={{ opacity: 1 }}
                className="text-warning-foreground text-xs tabular-nums"
                exit={{ opacity: 0 }}
                initial={reduce ? false : { opacity: 0 }}
                transition={{ duration: duration.fast }}
              >
                {money.format(value - (draft.budgetMax ?? 0))} over budget
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-2">
          <MoneyInput aria-label="Value a month" className="flex-1" currency={currency} key={followed.key} min={0} onValueChange={(v) => set("value", v)} value={value || null} />
          {draft.value !== null && estimate > 0 && draft.value !== estimate && (
            <Button onClick={followEstimate} size="sm" variant="ghost">
              {money.format(estimate)}
            </Button>
          )}
        </div>
      </div>
    </React.Fragment>,

    // 3 · Where
    <React.Fragment key="where">
      <div aria-label="Locations, in order" className="grid gap-2" role="group">
        {locations.map((l) => {
          const rank = draft.locations.indexOf(l.name);
          const tight = l.free !== undefined && teamSize > 0 && l.free < teamSize;
          return (
            <button
              aria-pressed={rank >= 0}
              className={cn(
                "focus-ring flex min-w-0 cursor-pointer items-center gap-3 rounded-lg border bg-background px-3 py-2.5 text-left transition-[border-color,box-shadow] duration-(--duration-fast) active:scale-[0.99]",
                rank >= 0 ? "border-foreground/70 shadow-sm" : "hover:border-border-strong",
              )}
              data-step-focus={l === locations[0] ? "" : undefined}
              key={l.name}
              onClick={() => toggleLocation(l.name)}
              type="button"
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border font-mono text-xs tabular-nums transition-colors duration-(--duration-fast)",
                  rank >= 0 ? "border-primary bg-primary text-primary-foreground" : "border-dashed text-transparent",
                )}
              >
                {rank >= 0 ? rank + 1 : ""}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium text-sm">{l.name}</span>
                {l.city && <span className="block truncate text-muted-foreground text-xs">{l.city}</span>}
              </span>
              {l.free !== undefined && (
                <span className={cn("flex shrink-0 items-center gap-1 text-xs tabular-nums", tight ? "text-warning-foreground" : "text-muted-foreground")}>
                  {tight && <CircleAlertIcon className="size-3.5" />}
                  {l.free} free
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Field>
        <FieldLabel>Must-haves</FieldLabel>
        <TagInput aria-label="Must-haves" onValueChange={(v) => set("mustHaves", v)} placeholder="Add one" value={draft.mustHaves} />
      </Field>
      {mustHaveOptions.some((m) => !draft.mustHaves.includes(m)) && (
        <div className="-mt-2 flex flex-wrap gap-1">
          {mustHaveOptions
            .filter((m) => !draft.mustHaves.includes(m))
            .map((m) => (
              <Chip key={m} label={m} onClick={() => set("mustHaves", [...draft.mustHaves, m])} />
            ))}
        </div>
      )}
    </React.Fragment>,

    // 4 · Source, owner, next step
    <React.Fragment key="source">
      <RadioGroup aria-label="Source" className="grid grid-cols-2 gap-2 sm:grid-cols-4" onValueChange={(v) => set("source", String(v) as NewLeadSource)} value={draft.source || null}>
        {SOURCES.map((s) => {
          const Icon = s.icon;
          return (
            <RadioCard className="px-2.5 py-2" key={s.id} value={s.id}>
              <Icon className="size-4 shrink-0 text-muted-foreground" />
              <RadioCardContent>
                <RadioCardTitle className="truncate">{s.label}</RadioCardTitle>
              </RadioCardContent>
            </RadioCard>
          );
        })}
      </RadioGroup>
      <AnimatePresence initial={false}>
        {referred && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="-m-1 overflow-hidden p-1"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <Field>
              <FieldLabel>{draft.source === "broker" ? "Broker" : draft.source === "partner" ? "Partner" : "Referred by"}</FieldLabel>
              <Input onChange={(e) => set("referrer", e.target.value)} placeholder="Name or company" value={draft.referrer} />
            </Field>
          </motion.div>
        )}
      </AnimatePresence>
      <Field>
        <FieldLabel>Owner</FieldLabel>
        <Combobox onValueChange={(v) => typeof v === "string" && set("owner", v)} value={draft.owner || null}>
          <ComboboxInput placeholder="Choose someone" />
          <ComboboxContent>
            <ComboboxEmpty>No one matches.</ComboboxEmpty>
            <ComboboxList>
              {owners.map((o) => (
                <ComboboxItem key={o} label={o} value={o}>
                  <GradientAvatar name={o} size="xs" />
                  <span className="truncate">{o}</span>
                </ComboboxItem>
              ))}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="font-medium text-sm" id="lead-next">
          Next step
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <Input aria-labelledby="lead-next" className="min-w-0 flex-1 basis-44" onChange={(e) => set("nextText", e.target.value)} placeholder="Call to qualify" value={draft.nextText} />
          <DatePicker aria-label="Due" className="w-36" clearable={false} min={today} onValueChange={(v) => set("nextDue", v)} today={today} value={draft.nextDue} />
        </div>
        <div className="flex flex-wrap gap-1">
          {FIRST_STEPS.filter((s) => s !== draft.nextText).map((s) => (
            <Chip key={s} label={s} onClick={() => set("nextText", s)} />
          ))}
        </div>
      </div>
    </React.Fragment>,
  ];

  const titles = ["Who is it?", "What they need", "Where", "Source and owner"];
  const preview = <LeadPreview active={step} draft={draft} locations={locations} money={money} name={name} reduce={!!reduce} site={domain} value={value} />;

  return (
    <StepDialog
      className={className}
      compactPreview={
        <div className="flex items-center gap-2.5">
          <GradientAvatar aria-label={name || "New lead"} name={name || "New lead"} shape={company ? "square" : "circle"} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{name || "New lead"}</p>
            <p className="truncate text-muted-foreground text-xs">{[company ? contact : "", teamSize ? `${teamSize} ${teamSize === 1 ? "person" : "people"}` : ""].filter(Boolean).join(" · ") || email}</p>
          </div>
          {value > 0 && <span className="shrink-0 font-medium text-sm tabular-nums">{money.format(value)}</span>}
        </div>
      }
      completeLabel="Add lead"
      dirty={dirty}
      onComplete={async () => {
        await onCreate(lead());
        reset();
      }}
      onDiscard={() => {
        reset();
        onDiscard?.();
      }}
      onOpenChange={onOpenChange}
      onStepChange={(index) => {
        setStep(index);
        if (index !== 0 && draft.phone) setPhoneEditing(false);
      }}
      open={open}
      preview={preview}
      steps={steps.map((s, i) => ({ ...s, content: fields[i], title: titles[i] ?? s.id }))}
      title="New lead"
    />
  );
}

/** A dashed suggestion that fills a field in one click. */
function Chip({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      className="focus-ring flex h-6 cursor-pointer items-center gap-1 rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
      onClick={onClick}
      type="button"
    >
      <PlusIcon className="size-3" variant="stroke" />
      {label}
    </button>
  );
}

/**
 * The lead card on the left: who, what, where and who owns it, each
 * section arriving as its step is reached and marked while it is edited.
 * The stage track under it starts at New.
 */
function LeadPreview({
  active,
  draft,
  name,
  site,
  value,
  locations,
  money,
  reduce,
}: {
  active: number;
  draft: Draft;
  name: string;
  site: string;
  value: number;
  locations: LeadWizardLocation[];
  money: Intl.NumberFormat;
  reduce: boolean;
}) {
  const company = draft.kind === "company";
  const source = SOURCES.find((s) => s.id === draft.source);
  return (
    <div className="flex w-full max-w-72 flex-col gap-3">
      <div className="flex flex-col rounded-2xl border bg-card p-1.5 shadow-lg">
        <Section active={active === 0} reduce={reduce} show>
          <div className="flex items-center gap-3">
            <GradientAvatar aria-label={name || "New lead"} name={name || "New lead"} shape={company ? "square" : "circle"} size="xl" />
            <div className="min-w-0 flex-1">
              <p className={cn("truncate font-semibold text-base tracking-tight", !name && "text-muted-foreground")}>{name || "New lead"}</p>
              <p className="flex min-h-4 items-center gap-1.5 text-muted-foreground text-xs">
                <StatusPill tone="gray" variant="plain">
                  New
                </StatusPill>
                {site && <span className="truncate">{site}</span>}
              </p>
            </div>
          </div>
          {company && draft.contact.trim() && (
            <Row icon={<UserIcon />}>
              <span className="truncate">
                {draft.contact.trim()}
                {draft.role.trim() && <span className="text-muted-foreground"> · {draft.role.trim()}</span>}
              </span>
            </Row>
          )}
        </Section>

        <Section active={active === 1} reduce={reduce} show={active >= 1 || draft.kinds.length > 0}>
          {draft.kinds.length > 0 && (
            <span className="flex flex-wrap gap-1">
              {draft.kinds.map((k) => (
                <span className="rounded-full bg-muted px-1.5 py-px text-[0.6875rem]" key={k}>
                  {KINDS.find((x) => x.id === k)?.label}
                </span>
              ))}
            </span>
          )}
          <Row icon={<UsersIcon />}>
            <span className="tabular-nums">{draft.teamSize ?? "—"}</span>
            {draft.moveIn && (
              <span className="flex min-w-0 items-center gap-1 text-muted-foreground">
                <CalendarIcon className="size-3.5 shrink-0" />
                <span className="truncate tabular-nums">{formatDate(draft.moveIn)}</span>
              </span>
            )}
          </Row>
          {(draft.budgetMin !== null || draft.budgetMax !== null) && (
            <p className="ps-5.5 text-muted-foreground text-xs tabular-nums">
              {[draft.budgetMin, draft.budgetMax].map((n) => (n === null ? "…" : money.format(n))).join(" – ")}
            </p>
          )}
        </Section>

        <Section active={active === 2} reduce={reduce} show={active >= 2 || draft.locations.length > 0}>
          <Row icon={<MapPinIcon />}>
            <span className="flex min-w-0 flex-wrap items-center gap-1">
              {draft.locations.length > 0
                ? draft.locations.map((l, i) => (
                    <span className="flex items-center gap-1" key={l}>
                      <span className="flex size-3.5 items-center justify-center rounded-full bg-primary font-mono text-[0.5625rem] text-primary-foreground">{i + 1}</span>
                      <span className="truncate">{l}</span>
                      {locations.find((x) => x.name === l)?.free !== undefined && (locations.find((x) => x.name === l)?.free ?? 0) < (draft.teamSize ?? 0) && (
                        <CircleAlertIcon aria-label="Not enough free desks" className="size-3 text-warning-foreground" />
                      )}
                    </span>
                  ))
                : "—"}
            </span>
          </Row>
          {draft.mustHaves.length > 0 && <p className="truncate ps-5.5 text-muted-foreground text-xs">{draft.mustHaves.join(" · ")}</p>}
        </Section>

        <Section active={active === 3} reduce={reduce} show={active >= 3}>
          <div className="flex items-center gap-2">
            <GradientAvatar name={draft.owner || "?"} size="sm" />
            <span className="min-w-0 flex-1 truncate text-xs">{draft.owner || "—"}</span>
            {source && (
              <span className="flex shrink-0 items-center gap-1 text-muted-foreground text-xs">
                <source.icon className="size-3.5" />
                {source.label}
              </span>
            )}
          </div>
          {draft.nextText.trim() && (
            <p className="truncate text-muted-foreground text-xs tabular-nums">
              {draft.nextText.trim()}
              {draft.nextDue ? ` · ${formatDate(draft.nextDue)}` : ""}
            </p>
          )}
        </Section>

        <div className="flex items-baseline justify-between gap-2 border-t px-3 pt-2.5 pb-1.5">
          <span className="text-muted-foreground text-xs">a month</span>
          <span className={cn("font-semibold text-lg tabular-nums transition-opacity duration-(--duration-fast)", value === 0 && "opacity-30")}>{money.format(value)}</span>
        </div>
      </div>
      <div aria-hidden className="grid grid-cols-5 gap-1 px-2">
        {["New", "Contacted", "Tour", "Proposal", "Won"].map((s, i) => (
          <span className="flex flex-col gap-1" key={s}>
            <span className={cn("h-[3px] rounded-full", i === 0 ? "bg-foreground" : "bg-border")} />
            <span className={cn("truncate text-[0.625rem]", i === 0 ? "font-medium text-foreground" : "text-muted-foreground")}>{s}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function Section({ show, active, reduce, children }: { show: boolean; active: boolean; reduce: boolean; children: React.ReactNode }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          animate={{ height: "auto", opacity: 1 }}
          className="overflow-hidden"
          exit={{ height: 0, opacity: 0 }}
          initial={reduce ? false : { height: 0, opacity: 0 }}
          transition={{ duration: duration.slow, ease: ease.out }}
        >
          <div className={cn("flex flex-col gap-1.5 rounded-xl px-3 py-2.5 text-sm transition-colors duration-(--duration-base)", active ? "bg-primary/6" : "bg-transparent")} data-active={active || undefined}>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-xs [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground">
      {icon}
      {children}
    </p>
  );
}
