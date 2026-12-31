"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { StepDialog } from "@/components/blocks/step-dialog";
import { Button } from "@/components/base/button";
import { Calendar } from "@/components/base/calendar";
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from "@/components/base/combobox";
import { Field, FieldError, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CalendarIcon, CheckIcon, MapPinIcon, PlusIcon, Repeat2Icon, StarIcon, UsersIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { RadioCard, RadioCardContent, RadioCardDescription, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { Rating } from "@/components/base/rating";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/base/select";
import { Switch } from "@/components/base/switch";
import { TagInput } from "@/components/base/tag-input";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** A building the client can move into. */
export interface ClientLocation {
  id: string;
  name: string;
  city: string;
  /** Desks free right now, shown on its card. */
  free?: number;
}

/** A seat-count band. Picking it suggests `plan`. `max: null` is open-ended. */
export interface ClientSeatRange {
  id: string;
  min: number;
  max: number | null;
  plan: string;
}

export interface ClientPlan {
  name: string;
  /** Price per seat per month. */
  perSeat: number;
}

/** A country for the address, and how its VAT numbers look. */
export interface ClientCountry {
  code: string;
  name: string;
  /** `pattern` is a regex source for the whole number, prefix included. Leave out for no check. */
  vat?: { prefix: string; pattern: string; example: string };
}

export type ClientBilling = "monthly" | "quarterly" | "yearly";

/** The new client company, as onCreate reports it. */
export interface NewClient {
  name: string;
  /** A bare domain like "northwind.io", or "" when none was given. */
  website: string;
  /** Seed for the client's gradient logo (GradientAvatar name). */
  logo: string;
  locationId: string;
  address: string;
  city: string;
  /** Country code from `countries`. */
  country: string;
  /** Normalised, upper case, no spaces; "" when none was given. */
  vat: string;
  seatRange: string;
  seats: number;
  plan: string;
  /** Price a month before any billing discount. */
  monthly: number;
  tags: string[];
  /** Health from 1 to 5; 0 when not rated. */
  health: number;
  owner: string;
  billing: ClientBilling;
  termMonths: number;
  /** ISO dates, YYYY-MM-DD. `end` is the term's last day. */
  start: string;
  end: string;
  deposit: number;
  autoRenew: boolean;
}

export interface ClientWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The last step was confirmed. Return a Promise to keep the dialog open until it settles. */
  onCreate: (client: NewClient) => void | Promise<void>;
  /** The filled-in form was closed and thrown away. */
  onDiscard?: () => void;
  locations: ClientLocation[];
  /** Staff who can own the account. */
  owners: string[];
  /** Tags offered as one-click suggestions. */
  tags?: string[];
  seatRanges: ClientSeatRange[];
  plans: ClientPlan[];
  countries?: ClientCountry[];
  /** ISO currency code. */
  currency?: string;
  /** Today, YYYY-MM-DD: the earliest start date and the base for quick picks. */
  today: string;
  /** Fractions off for paying ahead. */
  discounts?: { quarterly: number; yearly: number };
  /** Values to start from, for a form a host restores. */
  initialValues?: Partial<NewClient>;
  className?: string;
}

const COUNTRIES: ClientCountry[] = [
  { code: "MA", name: "Morocco", vat: { example: "001525487000088", pattern: "\\d{15}", prefix: "" } },
  { code: "PT", name: "Portugal", vat: { example: "PT123456789", pattern: "PT\\d{9}", prefix: "PT" } },
  { code: "NL", name: "Netherlands", vat: { example: "NL123456789B01", pattern: "NL\\d{9}B\\d{2}", prefix: "NL" } },
  { code: "ES", name: "Spain", vat: { example: "ESX1234567X", pattern: "ES[0-9A-Z]\\d{7}[0-9A-Z]", prefix: "ES" } },
  { code: "FR", name: "France", vat: { example: "FR12345678901", pattern: "FR[0-9A-Z]{2}\\d{9}", prefix: "FR" } },
  { code: "DE", name: "Germany", vat: { example: "DE123456789", pattern: "DE\\d{9}", prefix: "DE" } },
  { code: "BE", name: "Belgium", vat: { example: "BE0123456789", pattern: "BE[01]\\d{9}", prefix: "BE" } },
  { code: "GB", name: "United Kingdom", vat: { example: "GB123456789", pattern: "GB(\\d{9}|\\d{12})", prefix: "GB" } },
  { code: "NO", name: "Norway", vat: { example: "NO123456789MVA", pattern: "NO\\d{9}MVA", prefix: "NO" } },
];
const DISCOUNTS = { quarterly: 0.03, yearly: 0.1 };
const NO_TAGS: string[] = [];
const NO_VALUES: Partial<NewClient> = {};
const TERMS = [3, 6, 12, 24];
const CYCLE_MONTHS: Record<ClientBilling, number> = { monthly: 1, quarterly: 3, yearly: 12 };
const LOGO_VARIANTS = 6;
const HEALTH_WORDS: [string, string, string, string, string] = ["At risk", "Shaky", "Steady", "Healthy", "Thriving"];
const DOMAIN = /^(?=.{3,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;

/** "https://www.Northwind.io/about" -> "northwind.io". */
const bareDomain = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .replace(/[/?#].*$/, "");

/** Upper case without spaces, dots or dashes, with the country's prefix added if it was left off. */
const normaliseVat = (text: string, country?: ClientCountry) => {
  const raw = text.toUpperCase().replace(/[\s.-]/g, "");
  const prefix = country?.vat?.prefix ?? "";
  return raw && prefix && /^\d/.test(raw) ? `${prefix}${raw}` : raw;
};

const vatState = (vat: string, country?: ClientCountry): "empty" | "valid" | "invalid" | "unchecked" => {
  if (!vat) return "empty";
  if (!country?.vat) return "unchecked";
  return new RegExp(`^${country.vat.pattern}$`).test(vat) ? "valid" : "invalid";
};

const parseIso = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
};
const toIso = (time: number) => new Date(time).toISOString().slice(0, 10);
/** The last day of a term that starts on `iso` and runs `months`. */
const termEnd = (iso: string, months: number) => {
  const start = new Date(parseIso(iso));
  return toIso(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, start.getUTCDate() - 1));
};
const firstOfNextMonth = (iso: string) => {
  const day = new Date(parseIso(iso));
  return toIso(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1));
};
const dateFormat = new Intl.DateTimeFormat("en", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
const formatDate = (iso: string) => (iso ? dateFormat.format(parseIso(iso)) : "");

const seatLabel = (r: ClientSeatRange) => (r.max === null ? `${r.min}+` : r.min === r.max ? `${r.min}` : `${r.min}–${r.max}`);

/**
 * The "new client company" flow, in five steps: the company and its logo,
 * where it sits and its VAT number, how big it is (with a plan suggested
 * from the seat count), tags with a health rating and an owner, then
 * billing and the term. The card on the left grows a section with each
 * step and lights up the one being edited.
 */
export function ClientWizard({
  open,
  onOpenChange,
  onCreate,
  onDiscard,
  locations,
  owners,
  tags: suggestions = NO_TAGS,
  seatRanges,
  plans,
  countries = COUNTRIES,
  currency = "EUR",
  today,
  discounts = DISCOUNTS,
  initialValues = NO_VALUES,
  className,
}: ClientWizardProps) {
  const reduce = useReducedMotion();
  const money = React.useMemo(() => new Intl.NumberFormat("en", { currency, maximumFractionDigits: 0, style: "currency" }), [currency]);

  const blank = (): Draft => ({
    address: initialValues.address ?? "",
    autoRenew: initialValues.autoRenew ?? true,
    billing: initialValues.billing ?? "monthly",
    city: initialValues.city ?? "",
    country: initialValues.country ?? countries[0]?.code ?? "",
    deposit: initialValues.deposit ?? null,
    health: initialValues.health ?? 0,
    locationId: initialValues.locationId ?? "",
    logoVariant: 0,
    name: initialValues.name ?? "",
    owner: initialValues.owner ?? owners[0] ?? "",
    plan: initialValues.plan ?? "",
    seatRange: initialValues.seatRange ?? "",
    seats: initialValues.seats ?? null,
    start: initialValues.start ?? firstOfNextMonth(today),
    tags: initialValues.tags ?? [],
    termMonths: initialValues.termMonths ?? 12,
    vat: initialValues.vat ?? "",
    website: initialValues.website ?? "",
  });
  const [draft, setDraft] = React.useState<Draft>(blank);
  const [pristine, setPristine] = React.useState<Draft>(draft);
  const [step, setStep] = React.useState(0);
  const [wasOpen, setWasOpen] = React.useState(open);
  const [vatTouched, setVatTouched] = React.useState(false);
  const [siteTouched, setSiteTouched] = React.useState(false);
  const [dateOpen, setDateOpen] = React.useState(false);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep(0);
  }

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const reset = () => {
    const next = blank();
    setDraft(next);
    setPristine(next);
    setVatTouched(false);
    setSiteTouched(false);
  };

  const name = draft.name.trim();
  const domain = bareDomain(draft.website);
  const siteOk = !domain || DOMAIN.test(domain);
  const country = countries.find((c) => c.code === draft.country);
  const vat = normaliseVat(draft.vat, country);
  const vatCheck = vatState(vat, country);
  // A wrong number shows once the field is left, or once it is as long as a right one would be.
  const vatError = vatCheck === "invalid" && (vatTouched || vat.length >= (country?.vat?.example.length ?? Number.POSITIVE_INFINITY));
  const location = locations.find((l) => l.id === draft.locationId);
  const range = seatRanges.find((r) => r.id === draft.seatRange);
  const suggested = range?.plan;
  const planName = draft.plan || suggested || "";
  const plan = plans.find((p) => p.name === planName);
  const seats = draft.seats ?? range?.min ?? 0;
  const monthly = (plan?.perSeat ?? 0) * seats;
  const discount = draft.billing === "monthly" ? 0 : discounts[draft.billing];
  const perCycle = Math.round(monthly * CYCLE_MONTHS[draft.billing] * (1 - discount));
  const end = draft.start ? termEnd(draft.start, draft.termMonths) : "";
  const logo = `${name || "New client"}${draft.logoVariant ? ` ${draft.logoVariant}` : ""}`;
  const dirty = JSON.stringify(draft) !== JSON.stringify(pristine);

  const seatsOk = !!range && seats >= range.min && (range.max === null || seats <= range.max);
  const steps = [
    { id: "company", valid: name.length >= 2 && siteOk },
    { id: "where", valid: !!location && draft.city.trim() !== "" && !!country && vatCheck !== "invalid" },
    { id: "size", valid: seatsOk && !!plan },
    { id: "team", valid: !!draft.owner },
    { id: "billing", valid: !!draft.start && draft.termMonths > 0 },
  ] as const;

  const client = (): NewClient => ({
    address: draft.address.trim(),
    autoRenew: draft.autoRenew,
    billing: draft.billing,
    city: draft.city.trim(),
    country: draft.country,
    deposit: draft.deposit ?? 0,
    end,
    health: draft.health,
    locationId: draft.locationId,
    logo,
    monthly,
    name,
    owner: draft.owner,
    plan: planName,
    seatRange: draft.seatRange,
    seats,
    start: draft.start,
    tags: draft.tags,
    termMonths: draft.termMonths,
    vat,
    website: domain,
  });

  const pickRange = (id: string) => {
    const next = seatRanges.find((r) => r.id === id);
    if (!next) return;
    // A seat count that no longer fits the band snaps into it, and the plan follows the suggestion again.
    setDraft((d) => {
      const fits = d.seats !== null && d.seats >= next.min && (next.max === null || d.seats <= next.max);
      return { ...d, plan: "", seatRange: id, seats: fits ? d.seats : next.min };
    });
  };

  const fields: React.ReactNode[] = [
    // 1 · Company
    <React.Fragment key="company">
      <Field>
        <FieldLabel>Company name</FieldLabel>
        <Input autoComplete="organization" data-step-focus="" onChange={(e) => set("name", e.target.value)} placeholder="Northwind Analytics" value={draft.name} />
      </Field>
      <Field invalid={siteTouched && !siteOk}>
        <FieldLabel>Website</FieldLabel>
        <div className="relative">
          <span className="pointer-events-none absolute top-1/2 left-1.5 flex -translate-y-1/2">
            {domain && siteOk ? (
              <GradientAvatar className="size-4.5 text-[0.5625rem]" name={domain} shape="square" size="xs" variant="initials" />
            ) : (
              <span className="size-4.5 rounded-[28%] border border-dashed" />
            )}
          </span>
          <Input
            autoComplete="url"
            className="pl-8"
            inputMode="url"
            onBlur={() => setSiteTouched(true)}
            onChange={(e) => set("website", e.target.value)}
            placeholder="northwind.io"
            spellCheck={false}
            value={draft.website}
          />
        </div>
        <FieldError match={siteTouched && !siteOk}>Not a web address</FieldError>
      </Field>
      <div className="flex flex-col gap-2">
        <span className="font-medium text-sm" id="client-logo-label">
          Logo
        </span>
        <div aria-labelledby="client-logo-label" className="flex flex-wrap gap-2" role="group">
          {Array.from({ length: LOGO_VARIANTS }, (_, i) => {
            const seed = `${name || "New client"}${i ? ` ${i}` : ""}`;
            const picked = draft.logoVariant === i;
            return (
              <button
                aria-label={`Logo ${i + 1}`}
                aria-pressed={picked}
                className={cn(
                  "focus-ring relative cursor-pointer rounded-[30%] p-0.5 outline-offset-2 transition-[box-shadow,scale] duration-(--duration-fast) ease-out active:scale-95",
                  picked ? "ring-2 ring-foreground" : "ring-1 ring-transparent hover:ring-border-strong",
                )}
                key={seed}
                onClick={() => set("logoVariant", i)}
                type="button"
              >
                <GradientAvatar aria-hidden name={seed} shape="square" size="xl" />
              </button>
            );
          })}
        </div>
      </div>
    </React.Fragment>,

    // 2 · Where
    <React.Fragment key="where">
      <RadioGroup aria-label="Location" className="grid gap-2 sm:grid-cols-3" onValueChange={(v) => set("locationId", String(v))} value={draft.locationId || null}>
        {locations.map((l) => (
          <RadioCard className="items-start px-3 py-2.5 [&>button]:mt-0.5" key={l.id} value={l.id}>
            <RadioCardContent>
              <RadioCardTitle>{l.name}</RadioCardTitle>
              <RadioCardDescription>
                {l.city}
                {l.free !== undefined && <span className="tabular-nums"> · {l.free} free</span>}
              </RadioCardDescription>
            </RadioCardContent>
          </RadioCard>
        ))}
      </RadioGroup>
      <Field>
        <FieldLabel>Address</FieldLabel>
        <Input autoComplete="street-address" onChange={(e) => set("address", e.target.value)} placeholder="Street and number" value={draft.address} />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>City</FieldLabel>
          <Input autoComplete="address-level2" onChange={(e) => set("city", e.target.value)} value={draft.city} />
        </Field>
        <Field>
          <FieldLabel>Country</FieldLabel>
          <Select onValueChange={(v) => typeof v === "string" && set("country", v)} value={draft.country}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {countries.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
      <Field invalid={vatError}>
        <FieldLabel>{country?.vat?.prefix === "" ? "Tax ID" : "VAT number"}</FieldLabel>
        <div className="relative">
          <Input
            autoComplete="off"
            className="pr-8 font-mono uppercase"
            onBlur={() => {
              setVatTouched(true);
              if (vat !== draft.vat) set("vat", vat);
            }}
            onChange={(e) => set("vat", e.target.value)}
            placeholder={country?.vat?.example ?? ""}
            spellCheck={false}
            value={draft.vat}
          />
          <AnimatePresence initial={false}>
            {vatCheck === "valid" && (
              <motion.span
                animate={{ opacity: 1, scale: 1 }}
                className="pointer-events-none absolute top-1/2 right-2 -mt-2 flex text-success"
                exit={{ opacity: 0, scale: 0.9 }}
                initial={reduce ? false : { opacity: 0, scale: 0.9 }}
                transition={{ duration: duration.fast, ease: ease.out }}
              >
                <CheckIcon aria-label="Valid format" className="size-4" variant="stroke" />
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <FieldError match={vatError}>Expected {country?.vat?.example}</FieldError>
      </Field>
    </React.Fragment>,

    // 3 · Size
    <React.Fragment key="size">
      <RadioGroup aria-label="Seats" className="grid grid-cols-2 gap-2" onValueChange={(v) => pickRange(String(v))} value={draft.seatRange || null}>
        {seatRanges.map((r) => (
          <RadioCard className="items-start px-3 py-2.5 [&>button]:mt-1" key={r.id} value={r.id}>
            <RadioCardContent>
              <RadioCardTitle className="font-semibold text-base tabular-nums">{seatLabel(r)}</RadioCardTitle>
              <RadioCardDescription>{r.plan}</RadioCardDescription>
            </RadioCardContent>
            <SeatGlyph max={r.max} min={r.min} />
          </RadioCard>
        ))}
      </RadioGroup>
      <AnimatePresence initial={false}>
        {range && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex flex-col gap-3 pt-1">
              <div className="flex flex-wrap items-end gap-3">
                <Field className="w-32">
                  <FieldLabel>Seats</FieldLabel>
                  <NumberInput max={range.max ?? 999} min={range.min} onValueChange={(v) => set("seats", v)} value={draft.seats} />
                </Field>
                <div className="ml-auto flex flex-col items-end">
                  <span className="font-semibold text-lg tabular-nums">{money.format(monthly)}</span>
                  <span className="text-muted-foreground text-xs">a month</span>
                </div>
              </div>
              <div aria-label="Plan" className="flex flex-wrap gap-1.5" role="group">
                {plans.map((p) => {
                  const picked = p.name === planName;
                  return (
                    <button
                      aria-pressed={picked}
                      className={cn(
                        "focus-ring flex h-7 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 text-xs transition-colors duration-(--duration-fast)",
                        picked ? "border-foreground/60 bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                      )}
                      key={p.name}
                      onClick={() => set("plan", p.name === suggested ? "" : p.name)}
                      type="button"
                    >
                      {p.name === suggested && <span aria-label="Suggested" className="size-1.5 shrink-0 rounded-full bg-primary" role="img" />}
                      {p.name}
                      <span className="text-muted-foreground tabular-nums">{money.format(p.perSeat)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </React.Fragment>,

    // 4 · Tags, health, owner
    <React.Fragment key="team">
      <Field>
        <FieldLabel>Tags</FieldLabel>
        <TagInput aria-label="Tags" onValueChange={(v) => set("tags", v)} placeholder="Add a tag" value={draft.tags} />
      </Field>
      {suggestions.some((t) => !draft.tags.includes(t)) && (
        <div className="-mt-2 flex flex-wrap gap-1">
          {suggestions
            .filter((t) => !draft.tags.includes(t))
            .map((t) => (
              <button
                className="focus-ring flex h-6 cursor-pointer items-center gap-1 rounded-full border border-dashed px-2 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:border-solid hover:bg-accent hover:text-foreground"
                key={t}
                onClick={() => set("tags", [...draft.tags, t])}
                type="button"
              >
                <PlusIcon className="size-3" variant="stroke" />
                {t}
              </button>
            ))}
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <span className="font-medium text-sm">Health</span>
        <Rating aria-label="Health" className="items-start" onValueChange={(v) => set("health", v)} value={draft.health} words={HEALTH_WORDS} />
      </div>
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
    </React.Fragment>,

    // 5 · Billing and term
    <React.Fragment key="billing">
      <div className="flex flex-col gap-1.5">
        <span className="font-medium text-sm">Billing</span>
        <SegmentedControl aria-label="Billing" className="self-start" onValueChange={(v) => v && set("billing", v as ClientBilling)} value={draft.billing}>
          {(["monthly", "quarterly", "yearly"] as const).map((b) => (
            <SegmentedControlItem className="capitalize" key={b} size="sm" value={b}>
              {b}
              {b !== "monthly" && discounts[b] > 0 && <span className="text-success tabular-nums">−{Math.round(discounts[b] * 100)}%</span>}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-sm">Term</span>
          <SegmentedControl aria-label="Term" onValueChange={(v) => v && set("termMonths", Number(v))} value={String(draft.termMonths)}>
            {TERMS.map((t) => (
              <SegmentedControlItem key={t} size="sm" value={String(t)}>
                <span className="tabular-nums">{t}</span> mo
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="font-medium text-sm" id="client-start-label">
            Starts
          </span>
          <Popover onOpenChange={setDateOpen} open={dateOpen}>
            <PopoverTrigger aria-labelledby="client-start-label" render={<Button className="justify-start tabular-nums" variant="outline" />}>
              <CalendarIcon className="text-muted-foreground" />
              {formatDate(draft.start) || "Pick a day"}
            </PopoverTrigger>
            <PopoverContent className="w-fit p-1">
              <Calendar
                defaultMonth={draft.start.slice(0, 7) || today.slice(0, 7)}
                min={today}
                onValueChange={(v) => {
                  if (typeof v !== "string") return;
                  set("start", v);
                  setDateOpen(false);
                }}
                today={today}
                value={draft.start || null}
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>
      <p className="-mt-1 text-muted-foreground text-xs tabular-nums">
        {formatDate(draft.start)} → {formatDate(end)}
      </p>
      <Field>
        <FieldLabel>Deposit</FieldLabel>
        <MoneyInput currency={currency} min={0} onValueChange={(v) => set("deposit", v)} value={draft.deposit} />
        <div className="flex gap-1">
          {[1, 2, 3].map((months) => (
            <button
              aria-pressed={monthly > 0 && draft.deposit === monthly * months}
              className="focus-ring h-6 cursor-pointer rounded-full border px-2 text-muted-foreground text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-foreground/60 aria-pressed:bg-accent aria-pressed:text-foreground"
              disabled={monthly === 0}
              key={months}
              onClick={() => set("deposit", monthly * months)}
              type="button"
            >
              {months} mo
            </button>
          ))}
        </div>
      </Field>
      <Field className="flex-row items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
        <FieldLabel className="flex items-center gap-2">
          <Repeat2Icon className="size-4 text-muted-foreground" />
          Renew automatically
        </FieldLabel>
        <Switch checked={draft.autoRenew} onCheckedChange={(v) => set("autoRenew", v)} />
      </Field>
    </React.Fragment>,
  ];

  const titles = ["Company", "Where they sit", "Size and plan", "Tags and owner", "Billing and term"];

  const preview = (
    <PreviewCard
      active={step}
      draft={{ ...draft, city: draft.city.trim() }}
      end={end}
      locationName={location?.name}
      logo={logo}
      money={money}
      monthly={monthly}
      name={name}
      perCycle={perCycle}
      plan={planName}
      reduce={!!reduce}
      seats={range ? seats : 0}
      site={siteOk ? domain : ""}
      vat={vatCheck === "valid" || vatCheck === "unchecked" ? vat : ""}
      country={country?.name}
    />
  );

  return (
    <StepDialog
      className={className}
      compactPreview={
        <div className="flex items-center gap-2.5">
          <GradientAvatar aria-label={name || "New client"} name={logo} shape="square" size="lg" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium text-sm">{name || "New client"}</p>
            <p className="truncate text-muted-foreground text-xs">{[location?.name, planName].filter(Boolean).join(" · ") || domain}</p>
          </div>
          {monthly > 0 && <span className="shrink-0 font-medium text-sm tabular-nums">{money.format(monthly)}</span>}
        </div>
      }
      completeLabel="Create client"
      dirty={dirty}
      onComplete={async () => {
        await onCreate(client());
        reset();
      }}
      onDiscard={() => {
        reset();
        onDiscard?.();
      }}
      onOpenChange={onOpenChange}
      onStepChange={setStep}
      open={open}
      preview={preview}
      steps={steps.map((s, i) => ({ ...s, content: fields[i], optional: s.id === "team", title: titles[i] ?? s.id }))}
      title="New client"
    />
  );
}

interface Draft {
  name: string;
  website: string;
  logoVariant: number;
  locationId: string;
  address: string;
  city: string;
  country: string;
  vat: string;
  seatRange: string;
  seats: number | null;
  plan: string;
  tags: string[];
  health: number;
  owner: string;
  billing: ClientBilling;
  termMonths: number;
  start: string;
  deposit: number | null;
  autoRenew: boolean;
}

/** A small seat map for a band: one dot per seat up to twelve, a fading tail past that. */
function SeatGlyph({ min, max }: { min: number; max: number | null }) {
  const top = Math.min(max ?? min * 2, 12);
  return (
    <span aria-hidden className="grid w-11 shrink-0 grid-cols-4 gap-0.5 self-center">
      {Array.from({ length: 12 }, (_, i) => (
        // Seats are positional.
        // oxlint-disable-next-line react/no-array-index-key
        <span className={cn("size-1.5 rounded-[2px]", i < Math.min(min, 12) ? "bg-foreground/70" : i < top ? "bg-foreground/25" : "bg-border/60")} key={i} />
      ))}
    </span>
  );
}

/** The client card on the left: a section appears as each step is reached, and the one being edited is marked. */
function PreviewCard({
  active,
  draft,
  name,
  logo,
  site,
  locationName,
  country,
  vat,
  seats,
  plan,
  monthly,
  perCycle,
  end,
  money,
  reduce,
}: {
  active: number;
  draft: Draft;
  name: string;
  logo: string;
  site: string;
  locationName?: string;
  country?: string;
  vat: string;
  seats: number;
  plan: string;
  monthly: number;
  perCycle: number;
  end: string;
  money: Intl.NumberFormat;
  reduce: boolean;
}) {
  const shown = draft.tags.slice(0, 5);
  const more = draft.tags.length - shown.length;
  return (
    <div className="flex w-full max-w-72 flex-col rounded-2xl border bg-card p-1.5 shadow-lg">
      <Section active={active === 0} reduce={reduce} show>
        <div className="flex items-center gap-3">
          <GradientAvatar aria-label={name || "New client"} name={logo} shape="square" size="xl" />
          <div className="min-w-0 flex-1">
            <p className={cn("truncate font-semibold text-base tracking-tight", !name && "text-muted-foreground")}>{name || "New client"}</p>
            <p className="flex min-h-4 items-center gap-1.5 text-muted-foreground text-xs">
              {site && <GradientAvatar aria-hidden className="size-3.5 text-[0.4375rem]" name={site} shape="square" size="xs" variant="initials" />}
              <span className="truncate">{site}</span>
            </p>
          </div>
        </div>
      </Section>

      <Section active={active === 1} reduce={reduce} show={active >= 1 || !!draft.locationId}>
        <Row icon={<MapPinIcon />}>
          <span className="truncate">{[locationName, [draft.city, country].filter(Boolean).join(", ")].filter(Boolean).join(" · ") || "—"}</span>
        </Row>
        {vat && <p className="truncate ps-5.5 font-mono text-[0.6875rem] text-muted-foreground">{vat}</p>}
      </Section>

      <Section active={active === 2} reduce={reduce} show={active >= 2 || seats > 0}>
        <Row icon={<UsersIcon />}>
          <span className="tabular-nums">{seats || "—"}</span>
          {plan && <span className="truncate text-muted-foreground">· {plan}</span>}
          {monthly > 0 && <span className="ml-auto shrink-0 font-medium tabular-nums">{money.format(monthly)}</span>}
        </Row>
        {seats > 0 && (
          <span aria-hidden className="flex flex-wrap gap-0.5 ps-5.5">
            {Array.from({ length: Math.min(seats, 40) }, (_, i) => (
              // Seats are positional.
              // oxlint-disable-next-line react/no-array-index-key
              <span className="size-1.5 rounded-[2px] bg-primary/70" key={i} />
            ))}
            {seats > 40 && <span className="text-[0.625rem] text-muted-foreground leading-1.5 tabular-nums">+{seats - 40}</span>}
          </span>
        )}
      </Section>

      <Section active={active === 3} reduce={reduce} show={active >= 3 || draft.tags.length > 0 || draft.health > 0}>
        <div className="flex items-center gap-2">
          <GradientAvatar name={draft.owner || "?"} size="sm" />
          <span className="min-w-0 flex-1 truncate text-xs">{draft.owner || "—"}</span>
          <span aria-label={`Health ${draft.health} of 5`} className="flex shrink-0 gap-px" role="img">
            {[1, 2, 3, 4, 5].map((n) => (
              <StarIcon className={cn("size-3 transition-colors duration-(--duration-fast)", n <= draft.health ? "text-warning" : "text-border")} key={n} variant="fill" />
            ))}
          </span>
        </div>
        {shown.length > 0 && (
          <span className="flex flex-wrap gap-1">
            {shown.map((t) => (
              <span className="max-w-full truncate rounded-full bg-muted px-1.5 py-px text-[0.6875rem]" key={t}>
                {t}
              </span>
            ))}
            {more > 0 && <span className="px-1 text-[0.6875rem] text-muted-foreground tabular-nums">+{more}</span>}
          </span>
        )}
      </Section>

      <Section active={active === 4} reduce={reduce} show={active >= 4}>
        <Row icon={<CalendarIcon />}>
          <span className="truncate tabular-nums">
            {draft.termMonths} mo · {formatDate(draft.start)} → {formatDate(end)}
          </span>
        </Row>
        <div className="flex items-baseline justify-between gap-2 ps-5.5 text-xs">
          <span className="capitalize text-muted-foreground">
            {draft.billing}
            {draft.autoRenew && <Repeat2Icon aria-label="Renews automatically" className="ms-1 inline size-3 align-[-2px]" />}
          </span>
          <span className="font-medium tabular-nums">{money.format(perCycle)}</span>
        </div>
        {(draft.deposit ?? 0) > 0 && (
          <div className="flex justify-between gap-2 ps-5.5 text-muted-foreground text-xs tabular-nums">
            <span>Deposit</span>
            <span>{money.format(draft.deposit ?? 0)}</span>
          </div>
        )}
      </Section>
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
          <div
            className={cn(
              "flex flex-col gap-1.5 rounded-xl px-3 py-2.5 text-sm transition-colors duration-(--duration-base)",
              active ? "bg-primary/6" : "bg-transparent",
            )}
            data-active={active || undefined}
          >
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
