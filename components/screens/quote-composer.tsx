"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { ContentSwap } from "@/components/base/content-swap";
import { Field, FieldLabel } from "@/components/base/field";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { CheckIcon, CircleAlertIcon, CopyIcon, EyeIcon, MinusIcon, MonitorIcon, PlusIcon, ShieldCheckIcon, SmartphoneIcon, StarIcon, Trash2Icon, XIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/base/menu";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Slider, SliderValue } from "@/components/base/slider";
import { Switch } from "@/components/base/switch";
import { Textarea } from "@/components/base/textarea";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface QuoteLine {
  id: string;
  name: string;
  unit: string;
  /** Price per unit, per month. */
  price: number;
  /** What one unit costs Meridian, per month. */
  cost: number;
  quantity: number;
  /** Lines the member can leave out. */
  optional?: boolean;
}

export interface QuoteComposerProps {
  currency: string;
  customer: string;
  contact: string;
  reference: string;
  /** Everything that can go on a quote. */
  catalog: QuoteLine[];
  /** Catalog ids on the first option. */
  lines: string[];
  /** 0 to 1: below this margin, a manager has to approve the quote. */
  floor: number;
  /** Who approves quotes under the floor. */
  approver: string;
  /** Today, as YYYY-MM-DD, for the expiry date. */
  today: string;
  /** A saved quote to open instead of one option built from `lines`. */
  initialDraft?: QuoteComposerDraft;
  initialStatus?: QuoteStatus;
  initialVersion?: number;
  /** The draft changed: fires once an edit settles, not on every keystroke or slider step. `monthly` is the recommended option's total a month after discounts; `margin` is the lowest margin of all options (0 to 1). */
  onChange?: (draft: QuoteComposerDraft, figures: { monthly: number; margin: number }) => void;
  /** The quote went to the member. */
  onSend?: (version: number, draft: QuoteComposerDraft) => void;
  /** The send was undone from its button. */
  onUnsend?: () => void;
  /** Edits after sending became a new version, back in draft. */
  onNewVersion?: (version: number) => void;
  /** A quote under the margin floor was sent to the approver. */
  onAskApproval?: () => void;
  /** Any status change, the approver's answer included. */
  onStatusChange?: (status: QuoteStatus) => void;
  className?: string;
}

/** A line on an option: a catalog line with its agreed price and quantity. */
export type QuoteDraftLine = QuoteLine & {
  /** An optional line the member leaves out. */
  off?: boolean;
  /** The catalog price, shown struck through when the price differs. */
  listPrice: number;
};
export interface QuoteOption {
  id: string;
  name: string;
  lines: QuoteDraftLine[];
}
export interface QuoteComposerDraft {
  /** One to three options. */
  options: QuoteOption[];
  /** Id of the recommended option. */
  recommended: string;
  /** 0 to 0.3, on every option. */
  discount: number;
  yearly: boolean;
  validDays: 7 | 14 | 30;
  note: string;
}
export type QuoteStatus = "draft" | "asked" | "approved" | "sent";

type Line = QuoteDraftLine;
type Option = QuoteOption;
type Status = QuoteStatus;

const NOTES = ["Happy to walk you through it on a call.", "Prices hold if you sign before the expiry date.", "We can start you on a smaller plan and grow."];
const fromCatalog = (l: QuoteLine): Line => ({ ...l, listPrice: l.price });

/**
 * A quote written next to the page the member will read. Build up to
 * three options for them to choose from, add lines from the catalog,
 * change a price or quantity, leave optional lines out, pick monthly or
 * yearly billing, set how long it's valid and add a note. The margin
 * meter watches the floor; under it, the quote waits for approval. Once
 * sent, edits become a new version and you see when the member opens it.
 */
export function QuoteComposer(props: QuoteComposerProps) {
  const { currency, customer, contact, reference, catalog, lines: firstLines, floor, approver, today, initialDraft, initialStatus = "draft", initialVersion = 1, className } = props;
  const reduce = useReducedMotion();
  const noteId = React.useId();
  const [options, setOptions] = React.useState<Option[]>(
    () => initialDraft?.options ?? [{ id: "o1", lines: firstLines.map((id) => catalog.find((c) => c.id === id)).filter((l): l is QuoteLine => !!l).map(fromCatalog), name: "Option 1" }],
  );
  const [activeId, setActiveId] = React.useState(() => options[0]?.id ?? "o1");
  const [recommended, setRecommended] = React.useState(() => initialDraft?.recommended ?? options[0]?.id ?? "o1");
  const [discount, setDiscount] = React.useState(initialDraft?.discount ?? 0.08);
  const [yearly, setYearly] = React.useState(initialDraft?.yearly ?? false);
  const [valid, setValid] = React.useState(String(initialDraft?.validDays ?? 14));
  const [note, setNote] = React.useState(initialDraft?.note ?? "");
  const [status, setStatusState] = React.useState<Status>(initialStatus);
  const [version, setVersion] = React.useState(initialVersion);
  const [events, setEvents] = React.useState<string[]>(() => (initialStatus === "sent" ? [`Version ${initialVersion} sent to ${contact}`] : []));
  const [editing, setEditing] = React.useState<string | null>(null);
  const [device, setDevice] = React.useState<"desktop" | "phone">("desktop");
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  // New option ids start after the highest one a saved draft holds.
  const counter = React.useRef(Math.max(1, ...options.map((o) => Number(o.id.replace(/\D/g, "")) || 0)) + 1);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const money = (n: number) => `${currency}${Math.round(n).toLocaleString("en-US")}`;
  const active = options.find((o) => o.id === activeId) ?? options[0];
  const yearlyOff = yearly ? 0.05 : 0;
  const figures = (o: Option) => {
    const kept = o.lines.filter((l) => !l.off);
    const list = kept.reduce((n, l) => n + l.price * l.quantity, 0);
    const cost = kept.reduce((n, l) => n + l.cost * l.quantity, 0);
    const total = list * (1 - discount) * (1 - yearlyOff);
    return { cost, kept, list, margin: total > 0 ? (total - cost) / total : 0, total };
  };
  const f = active ? figures(active) : { cost: 0, kept: [], list: 0, margin: 0, total: 0 };
  const worst = Math.min(...options.map((o) => figures(o).margin));
  const under = worst < floor;
  const ceiling = f.list > 0 ? Math.max(0, 1 - f.cost / (f.list * (1 - floor) * (1 - yearlyOff))) : 0;
  const snapshot = JSON.stringify([options, discount, yearly, valid, note, recommended]);
  // A quote that opens as sent counts as sent the way it opens.
  const [sentAs, setSentAs] = React.useState<string | null>(() => (initialStatus === "sent" ? snapshot : null));
  const changedSinceSent = sentAs !== null && sentAs !== snapshot;
  const expires = (() => {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + Number(valid));
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", year: "numeric" });
  })();

  const later = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, reduce ? 0 : ms));

  // The host's callbacks, read from timers without going stale.
  const host = React.useRef(props);
  React.useEffect(() => {
    host.current = props;
  });
  const draftNow = (): QuoteComposerDraft => ({ discount, note, options, recommended, validDays: Number(valid) as QuoteComposerDraft["validDays"], yearly });
  const pick = options.find((o) => o.id === recommended) ?? options[0];
  const figuresNow = { margin: Number.isFinite(worst) ? worst : 0, monthly: pick ? figures(pick).total : 0 };
  const latest = React.useRef({ draft: draftNow(), figures: figuresNow, snapshot });
  React.useEffect(() => {
    latest.current = { draft: draftNow(), figures: figuresNow, snapshot };
  });
  /** Tells the host about the draft once edits settle; a price being typed waits for its field to close. */
  const reported = React.useRef(snapshot);
  const settle = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const report = React.useCallback(() => {
    clearTimeout(settle.current);
    const now = latest.current;
    if (now.snapshot === reported.current) return;
    reported.current = now.snapshot;
    host.current.onChange?.(now.draft, now.figures);
  }, []);
  React.useEffect(() => {
    if (snapshot === reported.current || editing) return;
    settle.current = setTimeout(report, 400);
    return () => clearTimeout(settle.current);
  }, [snapshot, editing, report]);
  React.useEffect(() => report, [report]);
  // A quote that opens waiting for approval gets its answer, as one asked here would.
  const [openedAs] = React.useState(initialStatus);
  React.useEffect(() => {
    if (openedAs !== "asked") return;
    const t = setTimeout(() => {
      setStatusState("approved");
      host.current.onStatusChange?.("approved");
    }, 2600);
    return () => clearTimeout(t);
  }, [openedAs]);
  const setStatus = (next: Status) => {
    setStatusState(next);
    host.current.onStatusChange?.(next);
  };
  const patchLine = (id: string, p: Partial<Line>) => setOptions((all) => all.map((o) => (o.id === activeId ? { ...o, lines: o.lines.map((l) => (l.id === id ? { ...l, ...p } : l)) } : o)));
  const ask = () => {
    setStatus("asked");
    host.current.onAskApproval?.();
    later(2600, () => setStatus("approved"));
  };
  const send = () => {
    report();
    setStatus("sent");
    setSentAs(snapshot);
    host.current.onSend?.(version, draftNow());
    setEvents([`Version ${version} sent to ${contact}`]);
    later(2200, () => setEvents((e) => [...e, `${contact.split(" ")[0]} opened the quote`]));
    if (options.length > 1) later(4200, () => setEvents((e) => [...e, `${contact.split(" ")[0]} looked at ${options.at(-1)?.name} twice`]));
  };
  const unsend = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setStatus(under ? "approved" : "draft");
    setSentAs(null);
    setEvents([]);
    host.current.onUnsend?.();
  };
  const newVersion = () => {
    setVersion(version + 1);
    setStatus("draft");
    setSentAs(null);
    host.current.onNewVersion?.(version + 1);
  };

  return (
    <div className={cn("relative grid items-start gap-5 rounded-2xl border bg-background p-5 lg:grid-cols-[1fr_26rem]", className)}>
      <section className="flex min-w-0 flex-col gap-4">
        <header className="flex flex-wrap items-end gap-3">
          <div className="mr-auto">
            <h1 className="font-semibold text-lg tracking-tight">Quote for {customer}</h1>
            <p className="text-muted-foreground text-sm">
              {reference} · version {version} · {status === "sent" ? (changedSinceSent ? "edited since it was sent" : `sent to ${contact}`) : status === "asked" ? `waiting for ${approver}` : status === "approved" ? `approved by ${approver}` : "draft"}
            </p>
          </div>
        </header>

        {/* Options */}
        <div className="flex flex-wrap items-center gap-1">
          {options.map((o) => (
            <button
              aria-pressed={o.id === activeId}
              className={cn("focus-ring flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm transition-colors duration-(--duration-fast)", o.id === activeId ? "border-ring/50 bg-card shadow-xs" : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground")}
              key={o.id}
              onClick={() => setActiveId(o.id)}
              type="button"
            >
              {recommended === o.id && options.length > 1 && <StarIcon className="size-3 text-primary" variant="fill" />}
              {o.name}
              <span className="font-mono text-muted-foreground text-xs tabular-nums">{money(figures(o).total)}</span>
            </button>
          ))}
          {options.length < 3 && (
            <Button
              onClick={() => {
                const id = `o${counter.current++}`;
                setOptions((all) => [...all, { id, lines: (active?.lines ?? []).map((l) => ({ ...l })), name: `Option ${all.length + 1}` }]);
                setActiveId(id);
              }}
              size="sm"
              variant="ghost"
            >
              <CopyIcon className="size-3.5" /> Add an option
            </Button>
          )}
          {options.length > 1 && (
            <div className="ml-auto flex gap-1">
              <Button aria-pressed={recommended === activeId} onClick={() => setRecommended(activeId)} size="sm" variant="ghost">
                <StarIcon className={cn("size-3.5", recommended === activeId && "text-primary")} variant={recommended === activeId ? "fill" : "duotone"} /> Recommend
              </Button>
              <Button
                aria-label={`Remove ${active?.name}`}
                onClick={() => {
                  const rest = options.filter((o) => o.id !== activeId);
                  setOptions(rest.map((o, i) => ({ ...o, name: `Option ${i + 1}` })));
                  setActiveId(rest[0]?.id ?? "");
                  if (recommended === activeId) setRecommended(rest[0]?.id ?? "");
                }}
                size="icon-sm"
                variant="ghost"
              >
                <Trash2Icon className="size-3.5" />
              </Button>
            </div>
          )}
        </div>

        <ContentSwap className="flex flex-col gap-2" id={activeId}>
          <ul className="flex flex-col rounded-xl border bg-card">
            <AnimatePresence initial={false}>
              {active?.lines.map((l) => (
                <motion.li
                  animate={{ height: "auto", opacity: 1 }}
                  className={cn("group flex items-center gap-3 border-b px-3 py-2.5 last:border-b-0", l.off && "opacity-50")}
                  exit={{ height: 0, opacity: 0 }}
                  initial={reduce ? false : { height: 0, opacity: 0 }}
                  key={l.id}
                  transition={spring.snappy}
                >
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium text-sm">{l.name}</span>
                    {editing === l.id ? (
                      <form
                        className="flex items-center gap-1 text-xs"
                        onSubmit={(e) => {
                          e.preventDefault();
                          setEditing(null);
                        }}
                      >
                        {currency}
                        <Input
                          aria-label={`Price per ${l.unit}`}
                          className="h-5 w-16 px-1 tabular-nums"
                          inputMode="numeric"
                          onBlur={() => setEditing(null)}
                          onChange={(e) => patchLine(l.id, { price: Math.max(0, Number(e.target.value.replace(/\D/g, "")) || 0) })}
                          onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                          ref={focusSelect}
                          value={String(l.price)}
                        />
                        per {l.unit}
                      </form>
                    ) : (
                      <button className="focus-ring self-start rounded text-left text-muted-foreground text-xs hover:text-foreground" onClick={() => setEditing(l.id)} type="button">
                        {l.price !== l.listPrice && <span className="mr-1 line-through">{money(l.listPrice)}</span>}
                        <span className={cn(l.price !== l.listPrice && "text-foreground")}>{money(l.price)}</span> per {l.unit}
                      </button>
                    )}
                  </span>
                  <span aria-label={`${l.name} quantity`} className="flex items-center gap-1" role="group">
                    <Button aria-label={`Fewer ${l.unit}s`} disabled={l.off || l.quantity <= 1} onClick={() => patchLine(l.id, { quantity: l.quantity - 1 })} size="icon-xs" variant="ghost">
                      <MinusIcon variant="stroke" />
                    </Button>
                    <span className="w-6 text-center text-sm tabular-nums">{l.quantity}</span>
                    <Button aria-label={`More ${l.unit}s`} disabled={l.off} onClick={() => patchLine(l.id, { quantity: l.quantity + 1 })} size="icon-xs" variant="ghost">
                      <PlusIcon variant="stroke" />
                    </Button>
                  </span>
                  <span className="w-20 text-right text-sm tabular-nums">{money(l.price * l.quantity)}</span>
                  <span className="flex w-16 items-center justify-end gap-1">
                    {l.optional && <Switch aria-label={`Include ${l.name}`} checked={!l.off} onCheckedChange={(on) => patchLine(l.id, { off: !on })} />}
                    <button
                      aria-label={`Remove ${l.name}`}
                      className="focus-ring rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover:opacity-100 focus-visible:opacity-100"
                      onClick={() => setOptions((all) => all.map((o) => (o.id === activeId ? { ...o, lines: o.lines.filter((x) => x.id !== l.id) } : o)))}
                      type="button"
                    >
                      <XIcon className="size-3" variant="stroke" />
                    </button>
                  </span>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <Menu>
            <MenuTrigger render={<Button className="self-start" size="sm" variant="outline" />}>
              <PlusIcon className="size-3.5" variant="stroke" /> Add a line
            </MenuTrigger>
            <MenuContent className="w-72">
              {catalog
                .filter((c) => !active?.lines.some((l) => l.id === c.id))
                .map((c) => (
                  <MenuItem key={c.id} onSelect={() => setOptions((all) => all.map((o) => (o.id === activeId ? { ...o, lines: [...o.lines, fromCatalog(c)] } : o)))}>
                    <span className="flex-1">{c.name}</span>
                    <span className="text-muted-foreground text-xs tabular-nums">
                      {money(c.price)}/{c.unit}
                    </span>
                  </MenuItem>
                ))}
            </MenuContent>
          </Menu>
        </ContentSwap>

        <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
          <Field>
            <Slider format={{ maximumFractionDigits: 0, style: "percent" }} max={0.3} onValueChange={(v) => setDiscount(typeof v === "number" ? v : (v[0] ?? 0))} step={0.01} value={discount}>
              <div className="flex items-center justify-between text-sm">
                <FieldLabel>Discount on every option</FieldLabel>
                <SliderValue />
              </div>
            </Slider>
          </Field>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Margin on {active?.name}</span>
              <span className={cn("font-medium tabular-nums", f.margin < floor ? "text-warning-foreground" : "text-success")}>{Math.round(f.margin * 100)}%</span>
            </div>
            <div className="relative h-2 rounded-full bg-muted">
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <motion.div animate={{ x: `${(Math.max(0, Math.min(1, f.margin)) - 1) * 100}%` }} className={cn("h-full rounded-full", f.margin < floor ? "bg-warning" : "bg-success")} initial={false} transition={reduce ? { duration: 0 } : spring.snappy} />
              </div>
              <span aria-hidden className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground" style={{ left: `${floor * 100}%` }} />
            </div>
            <p className="text-muted-foreground text-xs">
              The floor is {Math.round(floor * 100)}%.{" "}
              {ceiling > 0 ? `Up to ${Math.round(ceiling * 100)}% off keeps ${active?.name} above it.` : `Even with no discount, ${active?.name} is under it: raise a price or drop a line.`}
              {options.length > 1 && under && f.margin >= floor ? " Another option is under it." : ""}
            </p>
          </div>
          <div className="grid gap-3 border-t pt-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Billing</span>
              <SegmentedControl aria-label="Billing" onValueChange={(v) => v && setYearly(v === "yearly")} value={yearly ? "yearly" : "monthly"}>
                <SegmentedControlItem size="sm" value="monthly">
                  Monthly
                </SegmentedControlItem>
                <SegmentedControlItem size="sm" value="yearly">
                  Yearly −5%
                </SegmentedControlItem>
              </SegmentedControl>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>Valid for</span>
              <SegmentedControl aria-label="Valid for" onValueChange={(v) => v && setValid(v)} value={valid}>
                <SegmentedControlItem size="sm" value="7">
                  7 days
                </SegmentedControlItem>
                <SegmentedControlItem size="sm" value="14">
                  14 days
                </SegmentedControlItem>
                <SegmentedControlItem size="sm" value="30">
                  30 days
                </SegmentedControlItem>
              </SegmentedControl>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm" htmlFor={noteId}>
              Note to {contact.split(" ")[0]}
            </label>
            <Textarea
              id={noteId}
              onChange={(e) => setNote(e.target.value)}
              placeholder="A line or two above the prices"
              value={note}
            />
            <div className="flex flex-wrap gap-1">
              {NOTES.map((n) => (
                <button className="focus-ring rounded-full border px-2 py-0.5 text-muted-foreground text-xs hover:bg-accent hover:text-foreground" key={n} onClick={() => setNote((v) => (v ? `${v} ${n}` : n))} type="button">
                  + {n}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* What the member sees */}
      <aside aria-label="The quote as the member sees it" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
            <EyeIcon className="size-3.5" /> What {contact.split(" ")[0]} sees
          </p>
          <SegmentedControl aria-label="Preview size" onValueChange={(v) => v && setDevice(v as "desktop" | "phone")} value={device}>
            <SegmentedControlItem aria-label="Desktop" size="sm" value="desktop">
              <MonitorIcon className="size-3.5" />
            </SegmentedControlItem>
            <SegmentedControlItem aria-label="Phone" size="sm" value="phone">
              <SmartphoneIcon className="size-3.5" />
            </SegmentedControlItem>
          </SegmentedControl>
        </div>
        <motion.div
          animate={{ maxWidth: device === "phone" ? 300 : 640 }}
          className="mx-auto flex w-full flex-col gap-4 rounded-xl border bg-card p-5 shadow-sm"
          initial={false}
          transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-mono text-2xs text-muted-foreground uppercase tracking-wider">
                Quote {reference}
                {version > 1 ? ` v${version}` : ""}
              </p>
              <p className="font-semibold text-xl tracking-tight">Meridian Works</p>
            </div>
            <div className="text-right text-xs">
              <p className="font-medium">{customer}</p>
              <p className="text-muted-foreground">{contact}</p>
            </div>
          </div>
          {note && <p className="rounded-lg bg-muted/50 p-2.5 text-sm">{note}</p>}
          <div className="flex flex-col gap-3">
            {options.map((o) => {
              const of = figures(o);
              return (
                <div className={cn("flex flex-col gap-2 rounded-lg border p-3 transition-colors", o.id === activeId && options.length > 1 && "border-primary/40", recommended === o.id && options.length > 1 && "bg-primary/5")} key={o.id}>
                  {options.length > 1 && (
                    <p className="flex items-center gap-2 font-medium text-sm">
                      {o.name}
                      {recommended === o.id && <span className="rounded-full bg-primary px-1.5 text-2xs text-primary-foreground">Recommended</span>}
                    </p>
                  )}
                  <ul className="flex flex-col gap-1 text-sm">
                    <AnimatePresence initial={false}>
                      {of.kept.map((l) => (
                        <motion.li animate={{ height: "auto", opacity: 1 }} className="flex justify-between gap-3 overflow-hidden" exit={{ height: 0, opacity: 0 }} initial={reduce ? false : { height: 0, opacity: 0 }} key={l.id} transition={spring.snappy}>
                          <span className="min-w-0">
                            {l.quantity} × {l.name}
                          </span>
                          <span className="shrink-0 tabular-nums">{money(l.price * l.quantity)}</span>
                        </motion.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                  <dl className="flex flex-col gap-0.5 border-t pt-2 text-sm">
                    {discount > 0 && (
                      <div className="flex justify-between text-muted-foreground">
                        <dt>Discount, {Math.round(discount * 100)}%</dt>
                        <dd className="tabular-nums">−{money(of.list * discount)}</dd>
                      </div>
                    )}
                    {yearly && (
                      <div className="flex justify-between text-muted-foreground">
                        <dt>Paid yearly, 5%</dt>
                        <dd className="tabular-nums">−{money(of.list * (1 - discount) * 0.05)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between font-semibold">
                      <dt>{yearly ? "Per year" : "Per month"}</dt>
                      <dd className="tabular-nums">{money(yearly ? of.total * 12 : of.total)}</dd>
                    </div>
                  </dl>
                </div>
              );
            })}
          </div>
          <p className="text-muted-foreground text-xs">Valid until {expires}.</p>
        </motion.div>

        <div className="flex flex-col gap-2 rounded-xl border bg-card p-3">
          {under && status !== "sent" && (
            <p className={cn("flex items-center gap-2 text-xs", status === "approved" ? "text-success" : "text-warning-foreground")}>
              {status === "approved" ? <ShieldCheckIcon className="size-3.5 shrink-0" /> : <CircleAlertIcon className="size-3.5 shrink-0 text-warning" />}
              {status === "approved" ? `${approver} approved it.` : `Under the floor, so ${approver.split(" ")[0]} approves it first.`}
              <GradientAvatar className="ml-auto" name={approver} size="sm" />
            </p>
          )}
          {events.length > 0 && (
            <ol className="flex flex-col gap-1 border-l pl-3 text-xs">
              <AnimatePresence initial={false}>
                {events.map((e) => (
                  <motion.li animate={{ opacity: 1, x: 0 }} initial={reduce ? false : { opacity: 0, x: -4 }} key={e} transition={{ duration: duration.fast, ease: ease.out }}>
                    {e} <span className="text-muted-foreground">· just now</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ol>
          )}
          <div className="flex items-center justify-end gap-2">
            {status === "sent" && changedSinceSent && (
              <Button onClick={newVersion} size="sm" variant="outline">
                Make version {version + 1}
              </Button>
            )}
            {status === "sent" && !changedSinceSent ? (
              <span className="flex items-center gap-1 text-success text-sm">
                <CheckIcon className="size-3.5" variant="stroke" /> Sent
              </span>
            ) : under && status === "draft" ? (
              <Button onClick={ask} size="sm">
                Ask {approver.split(" ")[0]} to approve
              </Button>
            ) : status === "asked" ? (
              <Button disabled size="sm">
                <BreathingMark /> Waiting for {approver.split(" ")[0]}
              </Button>
            ) : status !== "sent" ? (
              <CaesuraButton done={`Sent to ${contact.split(" ")[0]}`} key={version} onAct={send} onUndo={unsend} pending="Sending" size="sm">
                Send to {contact.split(" ")[0]}
              </CaesuraButton>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
}

function focusSelect(el: HTMLInputElement | null) {
  el?.focus();
  el?.select();
}
