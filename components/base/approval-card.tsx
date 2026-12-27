"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { ContentSwap } from "@/components/base/content-swap";
import { FilterChips } from "@/components/base/filter-chips";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  ChevronDownIcon,
  CircleCheckIcon,
  CircleXIcon,
  FileTextIcon,
  type Icon,
  MessageSquareIcon,
  PencilIcon,
  SendIcon,
  TriangleAlertIcon,
  UndoIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { MoneyInput } from "@/components/base/money-input";
import { NumberInput } from "@/components/base/number-input";
import { formatRelative } from "@/components/base/relative-time";
import { StatusPill } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { useControllableState } from "@/hooks/use-controllable-state";
import { useNow } from "@/hooks/use-now";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ApprovalCheckResult = "pass" | "warn" | "fail";

export interface ApprovalCheck {
  id: string;
  label: string;
  result: ApprovalCheckResult;
  /** A short figure beside the rule, like "15% asked". */
  detail?: string;
}

export interface ApprovalStep {
  id: string;
  name: string;
  role?: string;
  /** Teams and desks show as rounded squares, people as circles. */
  team?: boolean;
  /** The chain as it stands before this card's viewer decides. */
  state: "approved" | "current" | "waiting" | "rejected";
  at?: Date;
}

export interface ApprovalComment {
  id: string;
  author: string;
  text: string;
  at: Date;
}

export interface ApprovalAmount {
  value: number;
  unit: "percent" | "money";
  /** ISO 4217 code for money, like EUR. */
  currency?: string;
  period?: "month" | "year";
  /** For a percent: what it is a percent of, so the card can show the money. */
  of?: { value: number; currency: string; period?: "month" | "year" };
}

export interface ApprovalRequest {
  title: string;
  icon?: Icon;
  amount: ApprovalAmount;
  requester: string;
  requestedAt: Date;
  /** Who or what the request is about, usually a member company. */
  subject: { name: string; detail?: string };
  /** The requester's own words, if they left any. */
  note?: string;
  checks?: ApprovalCheck[];
  chain?: ApprovalStep[];
  thread?: ApprovalComment[];
}

/** A decision already made, for cards that load decided. */
export interface ApprovalDecision {
  by: string;
  at: Date;
  /** The amount it was approved at, when it differs from the ask. */
  amount?: number;
  reason?: string;
}

export interface ApprovalCardProps {
  request: ApprovalRequest;
  /** The person looking at the card. Their step in the chain reads "You". */
  viewer: string;
  status?: ApprovalStatus;
  defaultStatus?: ApprovalStatus;
  onStatusChange?: (status: ApprovalStatus) => void;
  decision?: ApprovalDecision;
  /** Runs after the breath. `amount` is set only when it was changed. */
  onApprove?: (amount?: number) => void;
  onReject?: (reason: string) => void;
  onComment?: (text: string) => void;
  /** Runs when a fresh decision is taken back. */
  onUndo?: () => void;
  /** Lets the approver change the amount. `options` are one-tap values. */
  adjust?: { options?: number[]; min?: number; max?: number; step?: number };
  /** Quick reasons offered when rejecting. */
  reasons?: string[];
  className?: string;
}

type Panel = "adjust" | "reject" | "ask";

/** How long Undo stays after a decision. */
const UNDO_MS = 5000;
/** How long the chain is left open after approving, so the step can be seen moving on. */
const SETTLE_MS = 650;
const DEFAULT_REASONS = ["Over policy", "Needs Finance first", "Wrong amount", "Member in arrears"];
const NO_CHECKS: ApprovalCheck[] = [];
const NO_STEPS: ApprovalStep[] = [];
const NO_COMMENTS: ApprovalComment[] = [];
const RESULT_ORDER: Record<ApprovalCheckResult, number> = { fail: 0, warn: 1, pass: 2 };
const percent = new Intl.NumberFormat("en", { maximumFractionDigits: 1 });
const absolute = new Intl.DateTimeFormat("en", { day: "numeric", month: "short" });

function money(value: number, currency: string) {
  return new Intl.NumberFormat("en", {
    currency,
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
    style: "currency",
  }).format(value);
}

function formatAmount(value: number, amount: ApprovalAmount) {
  return amount.unit === "percent" ? `${percent.format(value)}%` : money(value, amount.currency ?? "EUR");
}

/** "€1,368 of €9,120 a year" for a percent, "a month" for money with a period. */
function amountLine(value: number, amount: ApprovalAmount) {
  if (amount.unit === "percent" && amount.of) {
    const { of } = amount;
    const per = of.period ? ` a ${of.period}` : "";
    return `${money(Math.round((of.value * value) / 100), of.currency)} of ${money(of.value, of.currency)}${per}`;
  }
  return amount.period ? `a ${amount.period}` : null;
}

function ago(date: Date, now: Date) {
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  return formatRelative(date, now);
}

function Ago({ date, className }: { date: Date; className?: string }) {
  const now = useNow();
  return (
    <time className={cn("tabular-nums", className)} dateTime={date.toISOString()} suppressHydrationWarning title={date.toLocaleString("en")}>
      {now ? ago(date, now) : absolute.format(date)}
    </time>
  );
}

/** The chain as it reads after the viewer's decision. */
function settleChain(chain: ApprovalStep[], status: ApprovalStatus, at?: Date): ApprovalStep[] {
  if (status === "pending") return chain;
  const index = chain.findIndex((step) => step.state === "current");
  if (index < 0) return chain;
  return chain.map((step, i) => {
    if (i === index) return { ...step, at: at ?? step.at, state: status };
    if (status === "approved" && i === index + 1 && step.state === "waiting") return { ...step, state: "current" };
    return step;
  });
}

function useHeight<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [height, setHeight] = React.useState<number | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setHeight(entry.borderBoxSize[0]?.blockSize ?? el.getBoundingClientRect().height));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, height] as const;
}

/** Folds content in and out by height, so nothing below it jumps. */
function Reveal({ open, children, className }: { open: boolean; children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          animate={{ height: "auto", opacity: 1 }}
          className="overflow-hidden"
          exit={{ height: 0, opacity: 0, transition: reduce ? { duration: 0 } : { duration: duration.base, ease: ease.inOut } }}
          initial={{ height: 0, opacity: 0 }}
          key="reveal"
          transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
        >
          <div className={className}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * One request that needs sign-off: a discount, a refund, a new contract.
 * The header says what is asked, how much, for whom and by whom; below it
 * the policy checks it passes or breaks and the chain of approvers.
 *
 * Approve breathes before it acts (the Caesura), Reject asks for a
 * reason, and Ask adds a question to the card's thread. The amount can be
 * changed before approving, and the change stays visible as the old figure
 * struck through. Once decided, the chain steps on to the next approver,
 * then the card folds into one line with Undo for five seconds, and can be
 * opened again.
 */
export function ApprovalCard({
  request,
  viewer,
  status: statusProp,
  defaultStatus = "pending",
  onStatusChange,
  decision,
  onApprove,
  onReject,
  onComment,
  onUndo,
  adjust,
  reasons = DEFAULT_REASONS,
  className,
}: ApprovalCardProps) {
  const reduce = useReducedMotion();
  const titleId = React.useId();
  const panelId = React.useId();
  const [status, setStatus] = useControllableState<ApprovalStatus>({ defaultValue: defaultStatus, onChange: onStatusChange, value: statusProp });
  const [record, setRecord] = React.useState<ApprovalDecision | null>(decision ?? null);
  const [panel, setPanel] = React.useState<Panel | null>(null);
  const [adjusted, setAdjusted] = React.useState<number | null>(null);
  /** Bumped when a chip or Reset sets the amount, so the money field picks up the new figure. */
  const [picked, setPicked] = React.useState(0);
  const pick = (value: number | null) => {
    setAdjusted(value === amount.value ? null : value);
    setPicked((n) => n + 1);
  };
  const [reason, setReason] = React.useState<string | null>(null);
  const [reasonNote, setReasonNote] = React.useState("");
  const [draft, setDraft] = React.useState("");
  const [thread, setThread] = React.useState<ApprovalComment[]>(request.thread ?? NO_COMMENTS);
  const [expanded, setExpanded] = React.useState(false);
  const [settling, setSettling] = React.useState(false);
  const [undoOpen, setUndoOpen] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [panelRef, panelHeight] = useHeight<HTMLDivElement>();
  /** Which control gets focus once the view it lives in mounts. */
  const returnTo = React.useRef<string | null>(null);
  const rootRef = React.useRef<HTMLElement>(null);

  const { amount } = request;
  const pending = status === "pending";
  const decided = pending ? null : record;
  const shown = pending ? (adjusted ?? amount.value) : (decided?.amount ?? amount.value);
  const changed = shown !== amount.value;
  const chain = settleChain(request.chain ?? NO_STEPS, status, decided?.at);
  const mine = chain.findIndex((step) => step.state === "current" && step.name === viewer);
  const next = status === "approved" ? chain.find((step) => step.state === "current") : undefined;
  const reasonText = reason && reasonNote.trim() ? `${reason}: ${reasonNote.trim()}` : (reason ?? reasonNote.trim());
  const footer = panel === "reject" || panel === "ask" ? panel : "decide";
  const TileIcon = request.icon ?? FileTextIcon;

  React.useEffect(() => {
    if (!settling) return;
    const timer = setTimeout(() => setSettling(false), reduce ? 0 : SETTLE_MS);
    return () => clearTimeout(timer);
  }, [settling, reduce]);

  React.useEffect(() => {
    if (!undoOpen || held) return;
    const timer = setTimeout(() => setUndoOpen(false), UNDO_MS);
    return () => clearTimeout(timer);
  }, [undoOpen, held]);

  /** Focuses the first field of a panel as it mounts. Stable, so it runs once per mount. */
  const focusFirst = React.useCallback((el: HTMLDivElement | null) => {
    el?.querySelector<HTMLElement>("textarea, input, button")?.focus({ preventScroll: true });
  }, []);

  /** Hands focus back to the control named in `returnTo` once its view mounts. */
  const focusReturn = React.useCallback((el: HTMLElement | null) => {
    const key = returnTo.current;
    if (!el || !key) return;
    const target = el.matches(`[data-return="${key}"]`) ? el : el.querySelector<HTMLElement>(`[data-return="${key}"]`);
    if (!target) return;
    returnTo.current = null;
    const focusable = target.matches("button, [tabindex]") ? target : target.querySelector<HTMLElement>("button");
    focusable?.focus({ preventScroll: true });
  }, []);

  const toggle = (which: Panel) => setPanel((open) => (open === which ? null : which));
  const close = () => {
    if (panel === "adjust") rootRef.current?.querySelector<HTMLElement>('[data-return="adjust"]')?.focus();
    else if (panel) returnTo.current = panel;
    setPanel(null);
  };

  const decide = (outcome: "approved" | "rejected") => {
    const at = new Date();
    const amountNow = adjusted !== null && adjusted !== amount.value ? adjusted : undefined;
    setRecord({ amount: outcome === "approved" ? amountNow : undefined, at, by: viewer, reason: outcome === "rejected" ? reasonText : undefined });
    if (outcome === "approved") onApprove?.(amountNow);
    else onReject?.(reasonText);
    returnTo.current = "strip";
    setPanel(null);
    setExpanded(false);
    setSettling(outcome === "approved");
    setHeld(false);
    setUndoOpen(true);
    setStatus(outcome);
  };

  const undo = () => {
    onUndo?.();
    setUndoOpen(false);
    setHeld(false);
    setSettling(false);
    setRecord(decision ?? null);
    returnTo.current = "approve";
    setStatus("pending");
  };

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onComment?.(text);
    setThread((t) => [...t, { at: new Date(), author: viewer, id: `${Date.now()}`, text }]);
    setDraft("");
    returnTo.current = "ask";
    setPanel(null);
  };

  const bodyOpen = pending || expanded || settling;

  return (
    <article
      aria-labelledby={titleId}
      className={cn("flex w-full flex-col rounded-xl border bg-card text-card-foreground shadow-xs", className)}
      data-slot="approval-card"
      data-status={status}
      ref={rootRef}
    >
      <header className="flex gap-3 p-4">
        <span
          className={cn(
            "relative flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-(--duration-base)",
            status === "approved" ? "bg-success/12 text-success" : status === "rejected" ? "bg-destructive/12 text-destructive" : "bg-muted text-muted-foreground",
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="flex"
              exit={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
              key={status}
              transition={reduce ? { duration: 0 } : spring.snappy}
            >
              {status === "approved" ? (
                <CircleCheckIcon className="size-5" />
              ) : status === "rejected" ? (
                <CircleXIcon className="size-5" />
              ) : (
                <TileIcon className="size-4.5" />
              )}
            </motion.span>
          </AnimatePresence>
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-start justify-between gap-3">
            <h3 className="min-w-0 truncate pt-0.5 font-medium text-sm" id={titleId}>
              {request.title}
            </h3>
            <AmountView amount={amount} changed={changed} reduce={Boolean(reduce)} value={shown} />
          </div>
          <div className="flex min-w-0 items-center justify-between gap-3 text-muted-foreground text-xs">
            <span className="flex min-w-0 items-center gap-1.5">
              <GradientAvatar name={request.subject.name} shape="square" size="xs" />
              <span className="truncate text-foreground">{request.subject.name}</span>
              {request.subject.detail && <span className="hidden truncate sm:inline">· {request.subject.detail}</span>}
            </span>
            {amountLine(shown, amount) && <span className="shrink-0 tabular-nums">{amountLine(shown, amount)}</span>}
          </div>
          <div className="flex min-w-0 items-center gap-1.5 text-muted-foreground text-xs">
            <GradientAvatar name={request.requester} size="xs" />
            <span className="truncate">{request.requester === viewer ? "You" : request.requester}</span>
            <span aria-hidden>·</span>
            <Ago className="shrink-0" date={request.requestedAt} />
          </div>
        </div>
      </header>

      <AnimatePresence initial={false}>
        {!pending && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            key="strip"
            transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
          >
            <div
              className="flex items-center gap-2 border-t px-4 py-2.5 outline-none"
              data-return="strip"
              ref={focusReturn}
              role="status"
              tabIndex={-1}
            >
              <StatusPill tone={status === "approved" ? "green" : "red"}>{status === "approved" ? "Approved" : "Rejected"}</StatusPill>
              <span className="flex min-w-0 flex-1 items-center gap-1 text-muted-foreground text-xs">
                {decided && (
                  <>
                    <span className="truncate">{decided.by === viewer ? "by you" : `by ${decided.by}`}</span>
                    <span aria-hidden>·</span>
                    <Ago className="shrink-0" date={decided.at} />
                  </>
                )}
                {next && <span className="truncate">· {next.name} next</span>}
                {status === "rejected" && decided?.reason && <span className="truncate">· {decided.reason}</span>}
              </span>
              <AnimatePresence initial={false} mode="popLayout">
                {undoOpen && (
                  <motion.span
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
                    initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
                    key="undo"
                    transition={reduce ? { duration: 0 } : spring.snappy}
                  >
                    <Button
                      className="overflow-hidden"
                      onBlur={() => setHeld(false)}
                      onClick={undo}
                      onFocus={() => setHeld(true)}
                      onPointerEnter={() => setHeld(true)}
                      onPointerLeave={() => setHeld(false)}
                      size="xs"
                      variant="outline"
                    >
                      <UndoIcon variant="stroke" />
                      Undo
                      <motion.span
                        animate={{ scaleX: held ? 1 : 0 }}
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-foreground/30"
                        initial={{ scaleX: 1 }}
                        key={held ? "held" : "drain"}
                        transition={held || reduce ? { duration: 0.2 } : { duration: UNDO_MS / 1000, ease: "linear" }}
                      />
                    </Button>
                  </motion.span>
                )}
              </AnimatePresence>
              <Button
                aria-controls={panelId}
                aria-expanded={expanded}
                aria-label={expanded ? "Hide details" : "Show details"}
                onClick={() => setExpanded((open) => !open)}
                size="icon-xs"
                variant="ghost"
              >
                <ChevronDownIcon className={cn("transition-transform duration-(--duration-base) ease-out", expanded && "rotate-180")} variant="stroke" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div id={panelId}>
        <Reveal className="flex flex-col gap-4 border-t px-4 pt-3.5 pb-4" open={bodyOpen}>
          {request.note && (
            <blockquote className="border-border-strong border-l-2 pl-2.5 text-pretty text-sm">{request.note}</blockquote>
          )}
          {(request.checks ?? NO_CHECKS).length > 0 && <Checks checks={request.checks ?? NO_CHECKS} />}
          {chain.length > 0 && <Chain chain={chain} viewer={viewer} />}
          {thread.length > 0 && <Thread thread={thread} viewer={viewer} />}
        </Reveal>
      </div>

      <AnimatePresence initial={false}>
        {pending && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={{ height: 0, opacity: 0 }}
            initial={{ height: 0, opacity: 0 }}
            key="actions"
            // Escape closes an open panel; the Caesura keeps its own Escape while it breathes.
            // oxlint-disable-next-line jsx-a11y/no-static-element-interactions
            onKeyDown={(event) => {
              if (event.key === "Escape" && panel && !event.defaultPrevented) {
                event.preventDefault();
                close();
              }
            }}
            transition={reduce ? { duration: 0 } : { duration: duration.slow, ease: ease.out }}
          >
            <motion.div
              animate={{ height: panelHeight ?? "auto" }}
              className="overflow-hidden"
              initial={false}
              transition={reduce ? { duration: 0 } : { duration: duration.base, ease: ease.out }}
            >
              <div ref={panelRef}>
                <ContentSwap id={panel ?? "none"}>
                  {panel === "adjust" && (
                    <div className="flex flex-wrap items-center gap-2 border-t px-4 py-3" ref={focusFirst}>
                      <span className="text-muted-foreground text-xs">Approve at</span>
                      {adjust?.options && adjust.options.length > 0 && (
                        <FilterChips
                          aria-label="Quick amounts"
                          onValueChange={(v) => pick(v === null ? null : Number(v))}
                          options={adjust.options.map((v) => ({ label: formatAmount(v, amount), value: String(v) }))}
                          value={adjusted === null ? null : String(adjusted)}
                        />
                      )}
                      {amount.unit === "percent" ? (
                        <span className="flex items-center gap-1.5">
                          <NumberInput
                            aria-label="Approved percent"
                            className="w-24"
                            max={adjust?.max ?? amount.value}
                            min={adjust?.min ?? 0}
                            onValueChange={(v) => setAdjusted(v === null || v === amount.value ? null : v)}
                            step={adjust?.step ?? 1}
                            value={adjusted ?? amount.value}
                          />
                          <span aria-hidden className="text-muted-foreground text-sm">
                            %
                          </span>
                        </span>
                      ) : (
                        <MoneyInput
                          aria-label="Approved amount"
                          className="w-36"
                          currency={amount.currency ?? "EUR"}
                          key={picked}
                          max={adjust?.max ?? amount.value}
                          min={adjust?.min ?? 0}
                          onValueChange={(v) => setAdjusted(v === null || v === amount.value ? null : v)}
                          value={adjusted ?? amount.value}
                        />
                      )}
                      {adjusted !== null && (
                        <Button className="ms-auto" onClick={() => pick(null)} size="xs" variant="ghost">
                          Reset
                        </Button>
                      )}
                    </div>
                  )}
                  {panel === "reject" && (
                    <div className="flex flex-col gap-2.5 border-t px-4 py-3" ref={focusFirst}>
                      <FilterChips
                        aria-label="Reason"
                        className="-ms-1"
                        onValueChange={setReason}
                        options={reasons.map((r) => ({ label: r, value: r }))}
                        value={reason}
                      />
                      <Textarea
                        aria-label="Note for the requester"
                        className="min-h-12"
                        onChange={(event) => setReasonNote(event.target.value)}
                        placeholder={reason ? "Add a note" : "Why not?"}
                        value={reasonNote}
                      />
                    </div>
                  )}
                  {panel === "ask" && (
                    <div className="flex flex-col gap-2 border-t px-4 py-3" ref={focusFirst}>
                      <Textarea
                        aria-label={`Question for ${request.requester}`}
                        className="min-h-12"
                        onChange={(event) => setDraft(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                            event.preventDefault();
                            send();
                          }
                        }}
                        placeholder={`Ask ${request.requester.split(" ")[0]}…`}
                        value={draft}
                      />
                    </div>
                  )}
                </ContentSwap>
              </div>
            </motion.div>

            <div className="border-t px-4 py-3">
              <ContentSwap id={footer}>
                {footer === "decide" && (
                  <div className="flex items-center gap-1.5" ref={focusReturn}>
                    <Button aria-expanded={false} data-return="ask" onClick={() => toggle("ask")} size="sm" variant="ghost">
                      <MessageSquareIcon />
                      Ask
                    </Button>
                    <Button
                      aria-expanded={false}
                      className="text-destructive-foreground"
                      data-return="reject"
                      onClick={() => toggle("reject")}
                      size="sm"
                      variant="ghost"
                    >
                      Reject
                    </Button>
                    <span className="ms-auto flex items-center gap-1.5">
                      {adjust && (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <Button
                                aria-expanded={panel === "adjust"}
                                aria-label="Change amount"
                                aria-pressed={panel === "adjust"}
                                className={cn(panel === "adjust" && "bg-accent")}
                                data-return="adjust"
                                onClick={() => toggle("adjust")}
                                size="icon"
                                variant="outline"
                              />
                            }
                          >
                            <PencilIcon />
                          </TooltipTrigger>
                          <TooltipContent>Change amount</TooltipContent>
                        </Tooltip>
                      )}
                      <span data-return="approve">
                        <CaesuraButton
                          breath={1200}
                          disabled={mine < 0 && chain.length > 0}
                          done="Approved"
                          onAct={() => decide("approved")}
                          pending={changed ? `Approving at ${formatAmount(shown, amount)}` : "Approving"}
                        >
                          {changed ? `Approve at ${formatAmount(shown, amount)}` : "Approve"}
                        </CaesuraButton>
                      </span>
                    </span>
                  </div>
                )}
                {footer === "reject" && (
                  <div className="flex items-center gap-1.5">
                    <Button onClick={close} size="sm" variant="ghost">
                      Cancel
                    </Button>
                    <span className="ms-auto flex items-center gap-2">
                      <AnimatePresence initial={false}>
                        {!reasonText && (
                          <motion.span
                            animate={{ opacity: 1 }}
                            className="text-muted-foreground text-xs"
                            exit={{ opacity: 0 }}
                            initial={{ opacity: 0 }}
                            transition={{ duration: duration.fast }}
                          >
                            Reason needed
                          </motion.span>
                        )}
                      </AnimatePresence>
                      <CaesuraButton breath={1200} disabled={!reasonText} done="Rejected" onAct={() => decide("rejected")} pending="Rejecting" variant="destructive">
                        Reject
                      </CaesuraButton>
                    </span>
                  </div>
                )}
                {footer === "ask" && (
                  <div className="flex items-center gap-1.5">
                    <Button onClick={close} size="sm" variant="ghost">
                      Cancel
                    </Button>
                    <span className="ms-auto flex items-center gap-2">
                      <span className="hidden items-center gap-1 text-muted-foreground text-xs sm:flex">
                        <Kbd>⌘</Kbd>
                        <Kbd>↵</Kbd>
                      </span>
                      <Button disabled={!draft.trim()} onClick={send} size="sm">
                        <SendIcon />
                        Send
                      </Button>
                    </span>
                  </div>
                )}
              </ContentSwap>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

/** The figure asked for, with the original struck through once it changes. */
function AmountView({ amount, value, changed, reduce }: { amount: ApprovalAmount; value: number; changed: boolean; reduce: boolean }) {
  return (
    <span className="flex shrink-0 items-baseline gap-1.5 tabular-nums">
      <AnimatePresence initial={false}>
        {changed && (
          <motion.s
            animate={{ opacity: 1, x: 0 }}
            className="text-muted-foreground text-xs decoration-muted-foreground/70"
            exit={{ opacity: 0, x: reduce ? 0 : 4 }}
            initial={{ opacity: 0, x: reduce ? 0 : 4 }}
            transition={{ duration: duration.fast, ease: ease.out }}
          >
            {formatAmount(amount.value, amount)}
          </motion.s>
        )}
      </AnimatePresence>
      <span className={cn("font-semibold text-base tracking-tight transition-colors duration-(--duration-fast)", changed && "text-primary")}>
        {formatAmount(value, amount)}
      </span>
    </span>
  );
}

const resultMark: Record<ApprovalCheckResult, { Icon: Icon; tone: string; label: string }> = {
  fail: { Icon: CircleXIcon, label: "Breaks", tone: "text-destructive" },
  warn: { Icon: TriangleAlertIcon, label: "Watch", tone: "text-warning" },
  pass: { Icon: CircleCheckIcon, label: "Passes", tone: "text-success" },
};

function CheckRow({ check }: { check: ApprovalCheck }) {
  const { Icon, tone, label } = resultMark[check.result];
  return (
    <li className="flex items-center gap-2 py-1 text-sm">
      <Icon aria-label={label} className={cn("size-4", tone)} role="img" />
      <span className={cn("min-w-0 flex-1 truncate", check.result === "pass" && "text-muted-foreground")}>{check.label}</span>
      {check.detail && <span className="shrink-0 text-muted-foreground text-xs tabular-nums">{check.detail}</span>}
    </li>
  );
}

/** Broken and watched rules first; passing rules fold into one line when there are a few. */
function Checks({ checks }: { checks: ApprovalCheck[] }) {
  const [open, setOpen] = React.useState(false);
  const sorted = checks.toSorted((a, b) => RESULT_ORDER[a.result] - RESULT_ORDER[b.result]);
  const flagged = sorted.filter((c) => c.result !== "pass");
  const passes = sorted.filter((c) => c.result === "pass");
  const fold = passes.length > 1;
  const counts = (["fail", "warn", "pass"] as const).map((r) => [r, checks.filter((c) => c.result === r).length] as const).filter(([, n]) => n > 0);

  return (
    <section aria-label="Checks" className="flex flex-col">
      <div className="mb-1 flex items-center justify-between">
        <span className="font-medium text-muted-foreground text-xs">Checks</span>
        <span className="flex items-center gap-2 text-muted-foreground text-xs tabular-nums">
          {counts.map(([r, n]) => {
            const { Icon, tone, label } = resultMark[r];
            return (
              <span aria-label={`${n} ${label.toLowerCase()}`} className="flex items-center gap-0.5" key={r} role="img">
                <Icon aria-hidden className={cn("size-3.5", tone)} />
                {n}
              </span>
            );
          })}
        </span>
      </div>
      <ul className="flex flex-col">
        {flagged.map((c) => (
          <CheckRow check={c} key={c.id} />
        ))}
        {!fold && passes.map((c) => <CheckRow check={c} key={c.id} />)}
      </ul>
      {fold && (
        <>
          <button
            aria-expanded={open}
            className="focus-ring -mx-1 flex items-center gap-2 rounded-md px-1 py-1 text-left text-muted-foreground text-sm transition-colors duration-(--duration-fast) hover:text-foreground"
            onClick={() => setOpen((o) => !o)}
            type="button"
          >
            <CircleCheckIcon aria-hidden className="size-4 text-success" />
            <span className="flex-1">{flagged.length ? `${passes.length} more pass` : `All ${passes.length} pass`}</span>
            <ChevronDownIcon aria-hidden className={cn("size-3.5 transition-transform duration-(--duration-base) ease-out", open && "rotate-180")} variant="stroke" />
          </button>
          <Reveal open={open}>
            <ul className="flex flex-col">
              {passes.map((c) => (
                <CheckRow check={c} key={c.id} />
              ))}
            </ul>
          </Reveal>
        </>
      )}
    </section>
  );
}

const stepWord: Record<ApprovalStep["state"], string> = {
  approved: "approved",
  current: "deciding now",
  rejected: "rejected",
  waiting: "waiting",
};

/** Approvers in order: done ones carry a mark, the one deciding now has a ring, later ones wait dimmed. */
function Chain({ chain, viewer }: { chain: ApprovalStep[]; viewer: string }) {
  const reduce = useReducedMotion();
  const done = chain.filter((s) => s.state === "approved").length;
  return (
    <section aria-label="Sign-off" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-muted-foreground text-xs">Sign-off</span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {done} of {chain.length}
        </span>
      </div>
      <ol className="flex items-start">
        {chain.map((step, i) => {
          const you = step.name === viewer;
          const linkDone = step.state === "approved";
          return (
            <React.Fragment key={step.id}>
              <li className="flex w-12 shrink-0 flex-col items-center gap-1">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        aria-label={`${you ? "You" : step.name}, ${stepWord[step.state]}`}
                        className="focus-ring relative rounded-full"
                        type="button"
                      />
                    }
                  >
                    <span
                      className={cn(
                        "flex rounded-full ring-offset-2 ring-offset-card transition-[opacity,box-shadow,filter] duration-(--duration-slow) ease-out",
                        step.team && "rounded-[28%]",
                        step.state === "current" && "ring-2 ring-primary",
                        step.state === "waiting" && "opacity-45 grayscale",
                      )}
                    >
                      <GradientAvatar name={step.name} shape={step.team ? "square" : "circle"} size="lg" />
                    </span>
                    <AnimatePresence initial={false}>
                      {(step.state === "approved" || step.state === "rejected") && (
                        <motion.span
                          animate={{ opacity: 1, scale: 1 }}
                          className="absolute -right-1 -bottom-1 flex rounded-full bg-card"
                          exit={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
                          initial={{ opacity: 0, scale: reduce ? 1 : 0.4 }}
                          key={step.state}
                          transition={reduce ? { duration: 0 } : spring.snappy}
                        >
                          {step.state === "approved" ? (
                            <CircleCheckIcon aria-hidden className="size-4 text-success" variant="fill" />
                          ) : (
                            <CircleXIcon aria-hidden className="size-4 text-destructive" variant="fill" />
                          )}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </TooltipTrigger>
                  <TooltipContent>
                    {step.name}
                    {step.role && <span className="text-background/70">· {step.role}</span>}
                    {step.at && (step.state === "approved" || step.state === "rejected") && (
                      <span className="text-background/70">
                        · <Ago date={step.at} />
                      </span>
                    )}
                  </TooltipContent>
                </Tooltip>
                <span
                  className={cn(
                    "w-full truncate text-center text-2xs",
                    step.state === "current" ? "font-medium text-foreground" : "text-muted-foreground",
                    you && step.state === "current" && "text-primary",
                  )}
                >
                  {you ? "You" : step.name.split(" ")[0]}
                </span>
              </li>
              {i < chain.length - 1 && (
                <li aria-hidden className="relative mt-4 h-px min-w-3 flex-1 overflow-hidden rounded-full bg-border">
                  <motion.span
                    animate={{ scaleX: linkDone ? 1 : 0 }}
                    className="absolute inset-0 origin-left bg-success"
                    initial={false}
                    transition={reduce ? { duration: 0 } : { delay: 0.1, duration: duration.panel, ease: ease.inOut }}
                  />
                </li>
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </section>
  );
}

/** Questions on the request, newest last. Older ones fold behind a count. */
function Thread({ thread, viewer }: { thread: ApprovalComment[]; viewer: string }) {
  const reduce = useReducedMotion();
  const [all, setAll] = React.useState(false);
  const hidden = all ? 0 : Math.max(0, thread.length - 2);
  const shown = thread.slice(hidden);
  return (
    <section aria-label="Thread" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="font-medium text-muted-foreground text-xs">Thread</span>
        {hidden > 0 && (
          <button
            className="focus-ring rounded-sm text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:text-foreground"
            onClick={() => setAll(true)}
            type="button"
          >
            {hidden} earlier
          </button>
        )}
      </div>
      <ol className="flex flex-col gap-2.5">
        <AnimatePresence initial={false}>
          {shown.map((c) => (
            <motion.li
              animate={{ opacity: 1, y: 0 }}
              className="flex gap-2"
              initial={{ opacity: 0, y: reduce ? 0 : 6 }}
              key={c.id}
              transition={{ duration: duration.base, ease: ease.out }}
            >
              <GradientAvatar className="mt-0.5" name={c.author} size="sm" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex items-baseline gap-1.5 text-xs">
                  <span className="truncate font-medium">{c.author === viewer ? "You" : c.author}</span>
                  <Ago className="shrink-0 text-2xs text-muted-foreground" date={c.at} />
                </span>
                <p className="text-pretty text-sm">{c.text}</p>
              </div>
            </motion.li>
          ))}
        </AnimatePresence>
      </ol>
    </section>
  );
}
