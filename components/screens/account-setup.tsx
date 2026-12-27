"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CodeEntry } from "@/components/base/code-entry";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, ChevronLeftIcon, CopyIcon, LinkIcon, MinusIcon, PlusIcon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuRadioGroup, MenuRadioItem, MenuTrigger } from "@/components/base/menu";
import { RadioCard, RadioCardContent, RadioCardDescription, RadioCardTitle } from "@/components/base/radio-card";
import { RadioGroup } from "@/components/base/radio-group";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface SetupLocation {
  id: string;
  name: string;
  note: string;
  /** Opening hours, as shown. */
  open: string;
}

export interface SetupPlan {
  id: string;
  name: string;
  note: string;
  /** Price per seat a month, in euros. */
  price: number;
}

export interface AccountSetupProps {
  host: string;
  locations: SetupLocation[];
  plans: SetupPlan[];
  industries: string[];
  /** The first move-in day offered, as YYYY-MM-DD. */
  startFrom: string;
  /** Company handles already in use. */
  takenCompanies: string[];
  /** The code the demo accepts. */
  code: string;
  className?: string;
}

type Role = "Admin" | "Member";

const STEPS = ["Account", "Verify", "Company", "Space", "Team"] as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FREE_MAIL = ["gmail.com", "outlook.com", "hotmail.com", "yahoo.com", "icloud.com", "proton.me"];
const SIZES = ["Just me", "2 to 10", "11 to 50", "51 or more"];
const NEXT_STEPS = ["Add a payment method", "Book a tour before you move in", "Read the house rules"];
const euro = (n: number) => new Intl.NumberFormat("en-IE", { currency: "EUR", maximumFractionDigits: 0, style: "currency" }).format(n);

function distance(a: string, b: string) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0] ?? 0;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const keep = row[j] ?? 0;
      row[j] = Math.min((row[j] ?? 0) + 1, (row[j - 1] ?? 0) + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = keep;
    }
  }
  return row[b.length] ?? 0;
}

/** Suggests a fix for a likely typo in a common mail domain, like gmial.com. */
function domainTypo(email: string) {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain || FREE_MAIL.includes(domain)) return undefined;
  const near = FREE_MAIL.find((d) => distance(domain, d) <= 2);
  return near ? `${email.split("@")[0]}@${near}` : undefined;
}

/** Guesses a company name from a work email, like noah@fjord-robotics.io. */
function companyFromEmail(email: string) {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain || FREE_MAIL.includes(domain) || !domain.includes(".")) return "";
  return (domain.split(".")[0] ?? "")
    .split(/[-_]/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

const handle = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The next ten weekdays from a start date. */
function weekdays(from: string) {
  const days: Date[] = [];
  const d = new Date(`${from}T12:00:00`);
  while (days.length < 10) {
    if (d.getDay() !== 0 && d.getDay() !== 6) days.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

/**
 * A new member company gets set up in five steps: an account (with typo
 * and company hints from the email), the emailed code, the company, the
 * space with a live monthly price and move-in day, then invites with roles
 * and a share link. Done steps can be revisited; the summary builds as you go.
 */
export function AccountSetup({ host, locations, plans, industries, startFrom, takenCompanies, code, className }: AccountSetupProps) {
  const reduce = useReducedMotion();
  const [step, setStep] = React.useState(0);
  const [reached, setReached] = React.useState(0);
  const [dir, setDir] = React.useState(1);
  const [touched, setTouched] = React.useState<string[]>([]);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [company, setCompany] = React.useState("");
  const [companyEdited, setCompanyEdited] = React.useState(false);
  const [industry, setIndustry] = React.useState<string | null>(null);
  const [size, setSize] = React.useState(SIZES[1] as string);
  const [location, setLocation] = React.useState(locations[0]?.id ?? "");
  const [plan, setPlan] = React.useState(plans[1]?.id ?? plans[0]?.id ?? "");
  const [seats, setSeats] = React.useState(4);
  const days = weekdays(startFrom);
  const [moveIn, setMoveIn] = React.useState(0);
  const [invites, setInvites] = React.useState<{ email: string; role: Role }[]>([]);
  const [draft, setDraft] = React.useState("");
  const [linkCopied, setLinkCopied] = React.useState(false);
  const [checked, setChecked] = React.useState<string[]>([]);

  const chosenPlan = plans.find((p) => p.id === plan);
  const chosenPlace = locations.find((l) => l.id === location);
  const monthly = (chosenPlan?.price ?? 0) * seats;
  const companyHandle = handle(company);
  const typo = domainTypo(email);
  const guessed = companyFromEmail(email);

  const errors: Record<string, string | undefined> = {
    company: !company.trim() ? "Add your company's name" : takenCompanies.includes(companyHandle) ? `${company} already has a ${host} account. Ask its admin to invite you.` : undefined,
    email: !EMAIL.test(email) ? "Enter a work email, like you@company.com" : undefined,
    name: !name.trim() ? "Add your name" : undefined,
  };
  const valid = [!errors.name && !errors.email, false, !errors.company, seats > 0, true][step] ?? true;
  const show = (key: string) => touched.includes(key) && errors[key];
  const touch = (...keys: string[]) => setTouched((t) => [...new Set([...t, ...keys])]);

  const go = (to: number) => {
    setDir(to > step ? 1 : -1);
    setStep(to);
    setReached((r) => Math.max(r, to));
  };

  const next = () => {
    const keys = [["name", "email"], [], ["company"], [], []][step] ?? [];
    touch(...keys);
    if (!valid) return;
    // Fill the company from a work email the first time we get there.
    if (step === 0 && !companyEdited && guessed) setCompany(guessed);
    go(step + 1);
  };

  const addInvites = (text: string) => {
    const found = text
      .split(/[\s,;]+/)
      .map((t) => t.trim().toLowerCase())
      .filter((t) => EMAIL.test(t) && t !== email.toLowerCase());
    if (found.length === 0) return false;
    setInvites((list) => [...list, ...found.filter((f) => !list.some((x) => x.email === f)).map((f) => ({ email: f, role: "Member" as Role }))]);
    setDraft("");
    return true;
  };

  const seatsLeft = seats - 1 - invites.length;

  const slide = {
    animate: { opacity: 1, x: 0 },
    exit: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * -20 }),
    initial: (d: number) => ({ opacity: 0, x: reduce ? 0 : d * 20 }),
  };

  const fieldError = (key: string) => (
    <AnimatePresence initial={false}>
      {show(key) && (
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
  );

  return (
    <div className={cn("grid h-[38rem] overflow-hidden rounded-2xl border bg-background md:grid-cols-[1fr_17rem]", className)}>
      <div className="flex min-h-0 flex-col">
        {/* Progress */}
        <div className="flex shrink-0 items-center justify-center gap-3 px-6 pt-6 sm:px-10">
          <ol aria-label="Steps" className="flex items-center gap-1.5">
            {STEPS.map((s, i) => {
              const doneStep = i < reached || step === STEPS.length;
              const canGo = i <= reached && i !== 1 && step < STEPS.length;
              return (
                <li className="flex items-center gap-1.5" key={s}>
                  <button
                    aria-current={i === step ? "step" : undefined}
                    className={cn("group flex items-center gap-1.5 rounded-full py-0.5 pr-2 pl-0.5 text-xs transition-colors", canGo && i !== step ? "hover:bg-accent" : "cursor-default")}
                    disabled={!canGo || i === step}
                    onClick={() => go(i)}
                    type="button"
                  >
                    <span
                      className={cn(
                        "flex size-5 items-center justify-center rounded-full border font-mono text-2xs transition-colors duration-(--duration-base)",
                        doneStep && i !== step ? "border-primary bg-primary text-primary-foreground" : i === step ? "border-foreground text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {doneStep && i !== step ? <CheckIcon className="size-3" variant="stroke" /> : i + 1}
                    </span>
                    <span className={cn("max-sm:hidden", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
                  </button>
                  {i < STEPS.length - 1 && <span className={cn("h-px w-4 transition-colors duration-(--duration-base)", i < reached ? "bg-primary" : "bg-border")} />}
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col overflow-y-auto px-6 py-8 sm:px-10 [&>form]:my-auto">
          <AnimatePresence custom={dir} initial={false} mode="wait">
            <motion.form
              animate="animate"
              className="mx-auto flex w-full max-w-md flex-col gap-5"
              custom={dir}
              exit="exit"
              initial="initial"
              key={step}
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                next();
              }}
              transition={{ duration: duration.fast, ease: ease.out }}
              variants={slide}
            >
              {step === 0 && (
                <>
                  <div>
                    <h1 className="font-semibold text-xl tracking-tight">Join {host}</h1>
                    <p className="text-muted-foreground text-sm">Set up your company's space in a few minutes.</p>
                  </div>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Your name</FieldLabel>
                    <Input aria-invalid={!!show("name")} autoComplete="name" onBlur={() => name && touch("name")} onChange={(e) => setName(e.target.value)} placeholder="Noah Berger" value={name} />
                    {fieldError("name")}
                  </Field>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel>Work email</FieldLabel>
                    <Input aria-invalid={!!show("email")} autoComplete="email" onBlur={() => email && touch("email")} onChange={(e) => setEmail(e.target.value.trim())} placeholder="you@company.com" type="email" value={email} />
                    {fieldError("email")}
                    <AnimatePresence initial={false}>
                      {typo && (
                        <motion.button
                          animate={{ opacity: 1, y: 0 }}
                          className="self-start text-muted-foreground text-xs"
                          exit={{ opacity: 0 }}
                          initial={reduce ? false : { opacity: 0, y: -2 }}
                          onClick={() => setEmail(typo)}
                          transition={{ duration: duration.fast }}
                          type="button"
                        >
                          Did you mean <span className="font-medium text-primary underline-offset-2 hover:underline">{typo}</span>?
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </Field>
                  <p className="text-muted-foreground text-xs">We'll send a 6-digit code to confirm it's you. No password needed.</p>
                </>
              )}

              {step === 1 && (
                <>
                  <div>
                    <h1 className="font-semibold text-xl tracking-tight">Check your email</h1>
                    <p className="text-muted-foreground text-sm">
                      Code sent to <span className="text-foreground">{email}</span>
                    </p>
                  </div>
                  {/* The code field takes focus as the step opens, so the code can be typed or pasted straight away. */}
                  <div ref={(el) => el?.querySelector("input")?.focus()}>
                    <CodeEntry
                      className="items-start"
                      onResend={() => {}}
                      onVerify={async (value) => {
                        await new Promise((r) => setTimeout(r, 500));
                        const ok = value === code;
                        if (ok) setTimeout(() => go(2), 700);
                        return ok;
                      }}
                    />
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h1 className="font-semibold text-xl tracking-tight">Your company</h1>
                  <Field className="flex flex-col gap-1.5">
                    <FieldLabel className="flex items-center gap-2">
                      Company name
                      {guessed && company === guessed && !companyEdited && <span className="font-normal text-muted-foreground text-xs">from your email</span>}
                    </FieldLabel>
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary font-semibold text-primary-foreground text-sm transition-colors">{(company.trim()[0] ?? "?").toUpperCase()}</span>
                      <Input
                        aria-invalid={!!show("company")}
                        autoComplete="organization"
                        onBlur={() => company && touch("company")}
                        onChange={(e) => {
                          setCompany(e.target.value);
                          setCompanyEdited(true);
                        }}
                        value={company}
                      />
                    </div>
                    {companyHandle && !errors.company && <p className="font-mono text-muted-foreground text-xs">meridian.app/{companyHandle}</p>}
                    {fieldError("company")}
                  </Field>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm">What do you do?</p>
                    <div className="flex flex-wrap gap-1.5">
                      {industries.map((i) => (
                        <button
                          aria-pressed={industry === i}
                          className={cn(
                            "h-7 rounded-full border px-3 text-xs transition-[background-color,border-color,transform] duration-(--duration-fast) active:scale-97",
                            industry === i ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:border-border-strong hover:text-foreground",
                          )}
                          key={i}
                          onClick={() => setIndustry(industry === i ? null : i)}
                          type="button"
                        >
                          {i}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm">Team size</p>
                    <RadioGroup aria-label="Team size" className="grid grid-cols-2 gap-1.5" onValueChange={(v) => setSize(v as string)} value={size}>
                      {SIZES.map((s) => (
                        <RadioCard className="py-2" key={s} value={s}>
                          <RadioCardContent>
                            <RadioCardTitle className="text-xs">{s}</RadioCardTitle>
                          </RadioCardContent>
                        </RadioCard>
                      ))}
                    </RadioGroup>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h1 className="font-semibold text-xl tracking-tight">Your space</h1>
                  <RadioGroup aria-label="Location" className="grid gap-1.5" onValueChange={(v) => setLocation(v as string)} value={location}>
                    {locations.map((l) => (
                      <RadioCard key={l.id} value={l.id}>
                        <RadioCardContent>
                          <RadioCardTitle>{l.name}</RadioCardTitle>
                          <RadioCardDescription>
                            {l.note} · {l.open}
                          </RadioCardDescription>
                        </RadioCardContent>
                      </RadioCard>
                    ))}
                  </RadioGroup>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm">Plan</p>
                    <RadioGroup aria-label="Plan" className="grid gap-1.5" onValueChange={(v) => setPlan(v as string)} value={plan}>
                      {plans.map((p) => (
                        <RadioCard key={p.id} value={p.id}>
                          <RadioCardContent className="flex-1">
                            <RadioCardTitle>{p.name}</RadioCardTitle>
                            <RadioCardDescription>{p.note}</RadioCardDescription>
                          </RadioCardContent>
                          <span className="ml-auto shrink-0 text-right text-sm tabular-nums">
                            {euro(p.price)}
                            <span className="block text-muted-foreground text-xs">a seat</span>
                          </span>
                        </RadioCard>
                      ))}
                    </RadioGroup>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm">Seats</span>
                    <span className="flex items-center gap-1">
                      <Button aria-label="Fewer seats" disabled={seats <= 1} onClick={() => setSeats((s) => s - 1)} size="icon-sm" type="button" variant="outline">
                        <MinusIcon variant="stroke" />
                      </Button>
                      <input
                        aria-label="Seats"
                        className="h-7 w-12 rounded-md bg-transparent text-center font-mono text-sm tabular-nums outline-none focus-visible:bg-muted"
                        inputMode="numeric"
                        onChange={(e) => setSeats(Math.max(1, Math.min(200, Number(e.target.value.replace(/\D/g, "")) || 1)))}
                        onKeyDown={(e) => {
                          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                            e.preventDefault();
                            setSeats((s) => Math.max(1, Math.min(200, s + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1))));
                          }
                        }}
                        value={seats}
                      />
                      <Button aria-label="More seats" disabled={seats >= 200} onClick={() => setSeats((s) => s + 1)} size="icon-sm" type="button" variant="outline">
                        <PlusIcon variant="stroke" />
                      </Button>
                    </span>
                  </div>
                  <div className="flex flex-col gap-2">
                    <p className="text-sm">Move in</p>
                    <div className="scrollbar-none -mx-1 flex gap-1.5 overflow-x-auto overflow-y-hidden px-1 pb-1">
                      {days.map((d, i) => (
                        <button
                          aria-pressed={moveIn === i}
                          className={cn(
                            "flex w-12 shrink-0 flex-col items-center rounded-lg border py-1.5 transition-[background-color,border-color,transform] duration-(--duration-fast) active:scale-97",
                            moveIn === i ? "border-primary bg-primary/10" : "hover:border-border-strong",
                          )}
                          key={d.toISOString()}
                          onClick={() => setMoveIn(i)}
                          type="button"
                        >
                          <span className="text-2xs text-muted-foreground uppercase">{d.toLocaleDateString("en-GB", { weekday: "short" })}</span>
                          <span className="font-medium text-sm tabular-nums">{d.getDate()}</span>
                          <span className="text-2xs text-muted-foreground">{d.toLocaleDateString("en-GB", { month: "short" })}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <div>
                    <h1 className="font-semibold text-xl tracking-tight">Invite your team</h1>
                    <p className="text-muted-foreground text-sm tabular-nums">
                      {seatsLeft >= 0 ? `${seatsLeft} of ${seats} seats left after these` : `${-seatsLeft} more than your ${seats} seats`}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      aria-label="Emails to invite"
                      onChange={(e) => setDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === ",") {
                          e.preventDefault();
                          addInvites(draft);
                        }
                      }}
                      onPaste={(e) => {
                        if (addInvites(e.clipboardData.getData("text"))) e.preventDefault();
                      }}
                      placeholder="Paste a list or type an email"
                      value={draft}
                    />
                    <Button disabled={!EMAIL.test(draft.trim())} onClick={() => addInvites(draft)} type="button" variant="outline">
                      Add
                    </Button>
                  </div>
                  <ul className="flex flex-col divide-y rounded-xl border empty:hidden">
                    <AnimatePresence initial={false}>
                      {invites.map((inv, i) => (
                        <motion.li animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }} key={inv.email} transition={spring.snappy}>
                          <div className={cn("flex items-center gap-2.5 px-3 py-1.5", i >= seats - 1 && "bg-status-amber/8")}>
                            <GradientAvatar name={inv.email} size="xs" />
                            <span className="min-w-0 flex-1 truncate text-sm">{inv.email}</span>
                            <Menu>
                              <MenuTrigger render={<Button className="text-muted-foreground" size="xs" type="button" variant="ghost" />}>{inv.role}</MenuTrigger>
                              <MenuContent align="end" className="w-40">
                                <MenuRadioGroup onValueChange={(v) => setInvites((list) => list.map((x) => (x.email === inv.email ? { ...x, role: v as Role } : x)))} value={inv.role}>
                                  <MenuRadioItem value="Admin">Admin</MenuRadioItem>
                                  <MenuRadioItem value="Member">Member</MenuRadioItem>
                                </MenuRadioGroup>
                              </MenuContent>
                            </Menu>
                            <Button aria-label={`Remove ${inv.email}`} onClick={() => setInvites((list) => list.filter((x) => x.email !== inv.email))} size="icon-xs" type="button" variant="ghost">
                              <XIcon className="size-3" variant="stroke" />
                            </Button>
                          </div>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  <div className="flex items-center gap-2 rounded-xl border border-dashed p-3">
                    <LinkIcon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate font-mono text-muted-foreground text-xs">meridian.app/join/{companyHandle || "your-company"}</span>
                    <Button
                      className="gap-1.5"
                      onClick={() => {
                        navigator.clipboard?.writeText(`https://meridian.app/join/${companyHandle}`).catch(() => {});
                        setLinkCopied(true);
                        setTimeout(() => setLinkCopied(false), 1600);
                      }}
                      size="xs"
                      type="button"
                      variant="outline"
                    >
                      {linkCopied ? <CheckIcon className="size-3 text-success" variant="stroke" /> : <CopyIcon className="size-3" />}
                      {linkCopied ? "Copied" : "Copy link"}
                    </Button>
                  </div>
                </>
              )}

              {step === STEPS.length && (
                <motion.div animate={{ opacity: 1, scale: 1 }} className="flex flex-col items-start gap-4" initial={reduce ? false : { opacity: 0, scale: 0.97 }} transition={spring.smooth}>
                  <span className="flex size-10 items-center justify-center rounded-full bg-success/15 text-success">
                    <CheckIcon className="size-5" variant="stroke" />
                  </span>
                  <div>
                    <h1 className="font-semibold text-xl tracking-tight">{company} is set up</h1>
                    <p className="text-muted-foreground text-sm">
                      {invites.length ? `${invites.length} ${invites.length === 1 ? "invite" : "invites"} sent. ` : ""}
                      Badges are ready at the {chosenPlace?.name} front desk from {days[moveIn]?.toLocaleDateString("en-GB", { day: "numeric", month: "long", weekday: "long" })}.
                    </p>
                  </div>
                  <div className="flex w-full flex-col gap-1.5">
                    <p className="flex justify-between text-muted-foreground text-xs tabular-nums">
                      Before you move in <span>{checked.length} of {NEXT_STEPS.length}</span>
                    </p>
                    {NEXT_STEPS.map((label) => {
                      const on = checked.includes(label);
                      return (
                        <button
                          aria-pressed={on}
                          className="flex items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-sm transition-[background-color,transform] duration-(--duration-fast) hover:bg-accent/40 active:scale-[0.99]"
                          key={label}
                          onClick={() => setChecked((c) => (on ? c.filter((x) => x !== label) : [...c, label]))}
                          type="button"
                        >
                          <span className={cn("grid size-4 place-items-center rounded-full border transition-colors", on && "border-success bg-success text-success-foreground")}>
                            {on && <CheckIcon className="size-2.5" variant="stroke" />}
                          </span>
                          <span className={cn("transition-colors", on && "text-muted-foreground line-through")}>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}

              {step !== 1 && step < STEPS.length && (
                <div className="mt-1 flex items-center gap-2">
                  {step > 0 && (
                    <Button onClick={() => go(step === 2 ? 0 : step - 1)} type="button" variant="ghost">
                      <ChevronLeftIcon variant="stroke" /> Back
                    </Button>
                  )}
                  <span className="ml-auto flex items-center gap-1 text-muted-foreground text-xs max-sm:hidden">
                    <Kbd>↵</Kbd>
                  </span>
                  <Button type="submit">{step === 4 ? (invites.length ? `Send ${invites.length} ${invites.length === 1 ? "invite" : "invites"}` : "Skip for now") : "Continue"}</Button>
                </div>
              )}
              {step === 1 && (
                <Button className="self-start" onClick={() => go(0)} type="button" variant="ghost">
                  <ChevronLeftIcon variant="stroke" /> Change email
                </Button>
              )}
            </motion.form>
          </AnimatePresence>
        </div>
      </div>

      {/* Summary */}
      <aside aria-label="Summary" className="flex min-h-0 flex-col gap-4 overflow-y-auto border-l bg-sunken p-5 max-md:hidden">
        {!name && <p className="text-muted-foreground text-xs">Your summary builds here as you go.</p>}
        <AnimatePresence initial={false}>
          {name && (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2.5" initial={reduce ? false : { opacity: 0, y: 6 }} key="you" layout={!reduce}>
              <GradientAvatar name={name} size="lg" />
              <div className="min-w-0">
                <p className="truncate font-medium text-sm">{name}</p>
                <p className="truncate text-muted-foreground text-xs">{email || " "}</p>
              </div>
            </motion.div>
          )}
          {reached >= 2 && company && (
            <motion.dl animate={{ opacity: 1, y: 0 }} className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t pt-4 text-xs" initial={reduce ? false : { opacity: 0, y: 6 }} key="company" layout={!reduce}>
              <dt className="text-muted-foreground">Company</dt>
              <dd className="truncate text-right">{company}</dd>
              {industry && (
                <>
                  <dt className="text-muted-foreground">Field</dt>
                  <dd className="text-right">{industry}</dd>
                </>
              )}
              <dt className="text-muted-foreground">Team</dt>
              <dd className="text-right">{size}</dd>
            </motion.dl>
          )}
          {reached >= 3 && (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-1.5 border-t pt-4 text-xs" initial={reduce ? false : { opacity: 0, y: 6 }} key="space" layout={!reduce}>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Location</span>
                <span>{chosenPlace?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Move in</span>
                <span>{days[moveIn]?.toLocaleDateString("en-GB", { day: "numeric", month: "short", weekday: "short" })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {chosenPlan?.name} × {seats}
                </span>
                <span className="tabular-nums">{euro(monthly)}</span>
              </div>
              <div className="mt-2 flex items-baseline justify-between border-t pt-3">
                <span className="text-muted-foreground">A month</span>
                <span className="relative overflow-hidden font-semibold text-lg tabular-nums tracking-tight">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      animate={{ opacity: 1, y: 0 }}
                      className="inline-block"
                      exit={{ opacity: 0, y: -8 }}
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      key={monthly}
                      transition={{ duration: duration.fast, ease: ease.out }}
                    >
                      {euro(monthly)}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </div>
            </motion.div>
          )}
          {invites.length > 0 && (
            <motion.div animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-2 border-t pt-4" initial={reduce ? false : { opacity: 0, y: 6 }} key="team" layout={!reduce}>
              <p className="text-muted-foreground text-xs tabular-nums">{invites.length} invited</p>
              <div className="flex flex-wrap gap-1">
                <AnimatePresence initial={false}>
                  {invites.map((i) => (
                    <motion.span animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} initial={reduce ? false : { opacity: 0, scale: 0.8 }} key={i.email} title={i.email} transition={spring.snappy}>
                      <GradientAvatar name={i.email} size="sm" />
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </aside>
    </div>
  );
}
