"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { Checkbox } from "@/components/base/checkbox";
import { ContentSwap } from "@/components/base/content-swap";
import {
  AlarmClockIcon,
  BotIcon,
  CheckIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  MoreHorizontalIcon,
  PencilIcon,
  ShieldCheckIcon,
  Undo2Icon,
  XIcon,
} from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { Kbd } from "@/components/base/kbd";
import { Menu, MenuContent, MenuItem, MenuTrigger } from "@/components/base/menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/base/popover";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Textarea } from "@/components/base/textarea";
import { duration, ease, spring } from "@/lib/motion";
import { cn } from "@/lib/utils";

export type ProposalRisk = "low" | "medium" | "high";

export interface AgentProposal {
  id: string;
  agent: string;
  /** What kind of action, so similar ones can be approved together or allowed by a rule. */
  action: string;
  title: string;
  target: string;
  /** The fields the agent will change or send. */
  fields: [string, string][];
  /** Optional message the agent drafted. */
  draft?: string;
  why: string;
  confidence: number;
  risk: ProposalRisk;
  minutesAgo: number;
  /** A deadline the agent knows about. */
  expires?: string;
  /** What the agent read to get here. */
  sources?: string[];
  /** The label of one field you may change before approving. */
  editable?: string;
}

export interface AgentDecision {
  id: string;
  verdict: "approved" | "rejected";
  by: string;
  when: string;
  reason?: string;
  /** The draft as approved, when someone edited it. */
  draft?: string;
  /** The changed value as approved, when someone edited it. */
  value?: string;
}

/** Something an agent may do without asking. */
export type AgentRule = { id: string; agent: string; action: string; label: string };
export type AgentApprovalsView = "open" | "snoozed" | "decided";

export interface AgentApprovalsProps {
  proposals: AgentProposal[];
  /** Proposals already decided today, by id. */
  decided?: AgentDecision[];
  /** Proposals snoozed earlier, by id. */
  snoozed?: string[];
  /** Rules already in place. */
  rules?: AgentRule[];
  /** Proposals that arrive while the screen is open. */
  incoming?: AgentProposal[];
  /** Tab showing on first render. */
  initialView?: AgentApprovalsView;
  /** Fires when the Open, Snoozed or Decided tab changes. */
  onViewChange?: (view: AgentApprovalsView) => void;
  /** Fires when proposals are approved or rejected, by you or by a rule, one decision each with any edits. */
  onDecide?: (decisions: AgentDecision[]) => void;
  /** Fires when proposals are snoozed. */
  onSnooze?: (ids: string[]) => void;
  /** Fires when a snoozed proposal is brought back. */
  onReopen?: (id: string) => void;
  /** Fires when "Always allow" adds a rule (onDecide fires for what it approved). */
  onRuleAdd?: (rule: AgentRule) => void;
  /** Fires when a rule is removed. */
  onRuleRemove?: (ruleId: string) => void;
  /** Fires when Undo takes the last change back, with every decision, snooze and rule as they now stand. */
  onUndo?: (state: { decided: AgentDecision[]; snoozed: string[]; rules: AgentRule[] }) => void;
  className?: string;
}

type Status = { status: "open" | "snoozed" | "approved" | "rejected"; by?: string; when?: string; reason?: string; seq?: number };
type Rule = AgentRule;
type View = AgentApprovalsView;

const RISK: Record<ProposalRisk, { dot: string; label: string; badge: string }> = {
  high: { badge: "bg-destructive/10 text-destructive", dot: "bg-destructive", label: "High risk" },
  low: { badge: "bg-success/10 text-success", dot: "bg-success", label: "Low risk" },
  medium: { badge: "bg-warning/12 text-warning-foreground", dot: "bg-warning", label: "Medium risk" },
};
const WEIGHT: Record<ProposalRisk, number> = { high: 0, low: 2, medium: 1 };
const REASONS = ["Wrong details", "Not now", "I'll handle it", "Never do this"];
const ago = (m: number) => (m < 1 ? "Just now" : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`);
const isTyping = (el: EventTarget) => el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA"].includes(el.tagName));
const ruleLabel = (p: AgentProposal) => `${p.agent} may ${p.title.charAt(0).toLowerCase()}${p.title.slice(1)} without asking`;
const NONE: never[] = [];
const focusEnd = (el: HTMLTextAreaElement | HTMLInputElement | null) => {
  el?.focus();
  el?.setSelectionRange(el.value.length, el.value.length);
};

/**
 * Everything agents want to do and are waiting on a person for. Work the
 * queue from the keyboard (J/K, A approve, R reject with a reason, E edit,
 * S snooze, X pick, Z undo), filter by agent, sort by urgency, approve
 * a batch, or let an agent do one kind of thing without asking: new
 * proposals that fit the rule are approved as they arrive.
 */
export function AgentApprovals({
  proposals,
  decided = NONE,
  snoozed = NONE,
  rules: initialRules = NONE,
  incoming = NONE,
  initialView = "open",
  onViewChange,
  onDecide,
  onSnooze,
  onReopen,
  onRuleAdd,
  onRuleRemove,
  onUndo,
  className,
}: AgentApprovalsProps) {
  const reduce = useReducedMotion();
  const [list, setList] = React.useState(proposals);
  const [st, setSt] = React.useState<Record<string, Status>>(() => ({
    ...Object.fromEntries(snoozed.map((id) => [id, { status: "snoozed", when: "Back at 21:00" } satisfies Status])),
    ...Object.fromEntries(decided.map((d, i) => [d.id, { by: d.by, reason: d.reason, seq: i, status: d.verdict, when: d.when } satisfies Status])),
  }));
  const [edits, setEdits] = React.useState<Record<string, { draft?: string; value?: string }>>(() =>
    Object.fromEntries(decided.filter((d) => d.draft !== undefined || d.value !== undefined).map((d) => [d.id, { draft: d.draft, value: d.value }])),
  );
  const [rules, setRules] = React.useState<Rule[]>(initialRules);
  const [view, setView] = React.useState<View>(initialView);
  const [agent, setAgent] = React.useState<string | null>(null);
  const [sort, setSort] = React.useState<"urgent" | "newest">("urgent");
  const [focus, setFocus] = React.useState<string | undefined>();
  const [picked, setPicked] = React.useState<string[]>([]);
  const [editing, setEditing] = React.useState<"draft" | "value" | null>(null);
  const [rejecting, setRejecting] = React.useState(false);
  const [reason, setReason] = React.useState("");
  const [original, setOriginal] = React.useState(false);
  const [fresh, setFresh] = React.useState<string[]>([]);
  const [undo, setUndo] = React.useState<{ n: number; label: string; snap: { st: Record<string, Status>; rules: Rule[] } } | null>(null);
  const rulesRef = React.useRef(rules);
  const root = React.useRef<HTMLDivElement>(null);

  // Arrivals fire on a timer, so they reach the host through the latest callback.
  const decideHook = React.useRef(onDecide);
  React.useEffect(() => {
    rulesRef.current = rules;
    decideHook.current = onDecide;
  });

  // New proposals arrive while you work; a rule that fits approves them on the spot.
  React.useEffect(() => {
    const timers = incoming.map((p, i) =>
      setTimeout(
        () => {
          const ruled = rulesRef.current.some((r) => r.agent === p.agent && r.action === p.action);
          setList((all) => (all.some((x) => x.id === p.id) ? all : [p, ...all]));
          setFresh((f) => [...f, p.id]);
          if (ruled) {
            setSt((s) => ({ ...s, [p.id]: { by: "Your rule", seq: Math.max(0, ...Object.values(s).map((x) => x.seq ?? 0)) + 1, status: "approved", when: "Just now" } }));
            decideHook.current?.([{ by: "Your rule", id: p.id, verdict: "approved", when: "Just now" }]);
          }
        },
        9000 * (i + 1),
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [incoming]);

  const statusOf = (id: string) => st[id]?.status ?? "open";
  const inView = (v: View) => list.filter((p) => (v === "decided" ? ["approved", "rejected"].includes(statusOf(p.id)) : statusOf(p.id) === v));
  const shown = inView(view)
    .filter((p) => !agent || p.agent === agent)
    .toSorted((a, b) =>
      view === "decided" ? (st[b.id]?.seq ?? 0) - (st[a.id]?.seq ?? 0) : sort === "urgent" ? WEIGHT[a.risk] - WEIGHT[b.risk] || Number(!!b.expires) - Number(!!a.expires) || a.minutesAgo - b.minutesAgo : a.minutesAgo - b.minutesAgo,
    );
  const current = shown.find((p) => p.id === focus) ?? shown[0];
  const alike = current && view === "open" ? shown.filter((p) => p.action === current.action && p.agent === current.agent) : [];
  const agents = [...new Set(list.map((p) => p.agent))].toSorted();
  const edit = current ? edits[current.id] : undefined;

  const snapshot = (label: string, n: number) => setUndo({ label, n, snap: { rules, st } });
  const after = (ids: string[]) => {
    const rest = shown.filter((p) => !ids.includes(p.id));
    const at = shown.findIndex((p) => p.id === current?.id);
    setFocus((rest[Math.min(at, rest.length - 1)] ?? rest[0])?.id);
    setPicked([]);
    setEditing(null);
    setRejecting(false);
    setReason("");
    setOriginal(false);
    root.current?.focus();
  };
  const mark = (ids: string[], next: Status) =>
    setSt((s) => {
      let seq = Math.max(0, ...Object.values(s).map((x) => x.seq ?? 0));
      return { ...s, ...Object.fromEntries(ids.map((id) => [id, { ...next, seq: ++seq }])) };
    });
  /** A decision as a host keeps it, with any edits made before approving. */
  const decision = (id: string, s: Status): AgentDecision => ({
    by: s.by ?? "You",
    id,
    reason: s.reason,
    verdict: s.status === "rejected" ? "rejected" : "approved",
    when: s.when ?? "",
    ...(s.status === "approved" ? edits[id] : undefined),
  });
  const decide = (ids: string[], verdict: "approved" | "rejected", why?: string) => {
    if (!ids.length) return;
    snapshot(`${ids.length} ${verdict}`, ids.length);
    const next: Status = { by: "You", reason: why, status: verdict, when: "Just now" };
    mark(ids, next);
    onDecide?.(ids.map((id) => decision(id, next)));
    after(ids);
  };
  const snooze = (ids: string[]) => {
    if (!ids.length) return;
    snapshot(`${ids.length} snoozed`, ids.length);
    mark(ids, { status: "snoozed", when: "Back at 21:00" });
    onSnooze?.(ids);
    after(ids);
  };
  const reopen = (id: string) => {
    snapshot("Reopened", 1);
    setSt((s) => ({ ...s, [id]: { status: "open" } }));
    onReopen?.(id);
    setFocus(id);
  };
  const allow = (p: AgentProposal) => {
    const ids = inView("open").filter((x) => x.agent === p.agent && x.action === p.action).map((x) => x.id);
    snapshot(`Rule added, ${ids.length} approved`, ids.length);
    const rule: Rule = { action: p.action, agent: p.agent, id: `${p.agent}-${p.action}`, label: ruleLabel(p) };
    setRules((r) => (r.some((x) => x.id === rule.id) ? r : [...r, rule]));
    onRuleAdd?.(rule);
    const next: Status = { by: "Your rule", status: "approved", when: "Just now" };
    mark(ids, next);
    if (ids.length) onDecide?.(ids.map((id) => decision(id, next)));
    after(ids);
  };
  const takeBack = () => {
    if (!undo) return;
    setSt(undo.snap.st);
    setRules(undo.snap.rules);
    setUndo(null);
    const entries = Object.entries(undo.snap.st);
    onUndo?.({
      decided: entries.filter(([, s]) => s.status === "approved" || s.status === "rejected").map(([id, s]) => decision(id, s)),
      rules: undo.snap.rules,
      snoozed: entries.filter(([, s]) => s.status === "snoozed").map(([id]) => id),
    });
  };
  const togglePick = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const onKey = (event: React.KeyboardEvent) => {
    const k = event.key.toLowerCase();
    if (rejecting) {
      const n = Number(event.key);
      if (n >= 1 && n <= REASONS.length && !isTyping(event.target)) {
        event.preventDefault();
        setReason(REASONS[n - 1] ?? "");
      } else if (k === "escape") {
        setRejecting(false);
        root.current?.focus();
      }
      return;
    }
    if (isTyping(event.target)) {
      if (k === "escape") {
        setEditing(null);
        root.current?.focus();
      }
      return;
    }
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const at = shown.findIndex((p) => p.id === current?.id);
    const targets = picked.length ? picked : current ? [current.id] : [];
    if (k === "j" || k === "arrowdown") setFocus(shown[Math.min(shown.length - 1, at + 1)]?.id);
    else if (k === "k" || k === "arrowup") setFocus(shown[Math.max(0, at - 1)]?.id);
    else if (k === "z" && undo) takeBack();
    else if (view !== "open" || !current) return;
    else if (k === "a") decide(targets, "approved");
    else if (k === "r") setRejecting(true);
    else if (k === "s") snooze(targets);
    else if (k === "x") togglePick(current.id);
    else if (k === "e" && (current.draft || current.editable)) setEditing(current.draft ? "draft" : "value");
    else return;
    event.preventDefault();
  };

  const footer = view === "decided" ? "decided" : view === "snoozed" ? "snoozed" : rejecting ? "reject" : picked.length ? "picked" : "normal";

  return (
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the queue takes focus so its shortcuts work
    <div
      aria-label="Approvals"
      className={cn("relative grid h-[38rem] overflow-hidden rounded-2xl border bg-background outline-none md:grid-cols-[20rem_1fr]", className)}
      onKeyDown={onKey}
      ref={root}
      role="region"
      tabIndex={-1}
    >
      <aside className="flex min-h-0 flex-col border-r bg-sunken">
        <header className="flex items-center gap-2 px-4 pt-3 pb-2">
          <h1 className="font-semibold text-sm">Approvals</h1>
          <Popover>
            <PopoverTrigger render={<Button className="ml-auto gap-1.5 text-muted-foreground" size="sm" variant="ghost" />}>
              <ShieldCheckIcon className="size-3.5" /> Rules
              {rules.length > 0 && <span className="rounded-full bg-primary px-1.5 font-mono text-2xs text-primary-foreground tabular-nums">{rules.length}</span>}
            </PopoverTrigger>
            <PopoverContent align="end" className="w-72 p-2">
              <p className="px-2 pt-1 pb-2 text-muted-foreground text-xs">Things agents may do without asking</p>
              {rules.length === 0 ? (
                <p className="px-2 pb-2 text-sm">None yet. Use “Always allow” on a proposal.</p>
              ) : (
                <ul className="flex flex-col gap-1">
                  {rules.map((r) => (
                    <li className="flex items-start gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-accent" key={r.id}>
                      <span className="flex-1">{r.label}</span>
                      <Button aria-label={`Remove: ${r.label}`} onClick={() => {
                          setRules((all) => all.filter((x) => x.id !== r.id));
                          onRuleRemove?.(r.id);
                        }} size="icon-xs" variant="ghost">
                        <XIcon className="size-3" variant="stroke" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </PopoverContent>
          </Popover>
        </header>
        <div className="flex flex-col gap-2 px-3 pb-2">
          <SegmentedControl
            aria-label="Show"
            onValueChange={(v) => {
              if (!v) return;
              if (v !== view) onViewChange?.(v as View);
              setView(v as View);
              setPicked([]);
              setRejecting(false);
              setEditing(null);
            }}
            value={view}
          >
            <SegmentedControlItem size="sm" value="open">
              Waiting <span className="font-mono text-muted-foreground tabular-nums">{inView("open").length}</span>
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="snoozed">
              Snoozed
            </SegmentedControlItem>
            <SegmentedControlItem size="sm" value="decided">
              Decided
            </SegmentedControlItem>
          </SegmentedControl>
          <div className="flex items-center gap-1">
            <div className="scrollbar-none -mx-1 flex min-w-0 flex-1 gap-1 overflow-x-auto overflow-y-hidden px-1">
              {[null, ...agents].map((a) => (
                <button
                  aria-pressed={agent === a}
                  className={cn(
                    "focus-ring shrink-0 rounded-full border px-2.5 py-0.5 text-xs transition-colors duration-(--duration-fast)",
                    agent === a ? "border-primary/40 bg-primary/10 text-foreground" : "border-transparent text-muted-foreground hover:bg-background",
                  )}
                  key={a ?? "all"}
                  onClick={() => setAgent(a)}
                  type="button"
                >
                  {a ?? "All"}
                </button>
              ))}
            </div>
            {view === "open" && (
              <Button className="shrink-0 gap-1 text-muted-foreground text-xs" onClick={() => setSort((s) => (s === "urgent" ? "newest" : "urgent"))} size="xs" variant="ghost">
                {sort === "urgent" ? "Urgent" : "Newest"} <ChevronDownIcon className="size-3" variant="stroke" />
              </Button>
            )}
          </div>
        </div>
        <ContentSwap className="flex min-h-0 flex-1 flex-col" id={`${view}-${agent}`}>
          <ul className="flex min-h-0 flex-col gap-0.5 overflow-y-auto px-2 pb-2">
            <AnimatePresence initial={false}>
              {shown.map((p) => {
                const s = st[p.id];
                const on = current?.id === p.id;
                return (
                  <motion.li
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0, transition: { duration: duration.fast } }}
                    initial={reduce ? false : { height: 0, opacity: 0 }}
                    key={p.id}
                    layout={!reduce}
                    transition={spring.snappy}
                  >
                    <div className={cn("group flex items-start gap-2 rounded-lg px-2 py-2 transition-colors duration-(--duration-fast)", on ? "bg-background shadow-xs" : "hover:bg-background/60")}>
                      {view === "open" ? (
                        <span className={cn("mt-0.5 transition-opacity", picked.length || picked.includes(p.id) ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100")}>
                          <Checkbox aria-label={`Pick ${p.title} for ${p.target}`} checked={picked.includes(p.id)} onCheckedChange={() => togglePick(p.id)} />
                        </span>
                      ) : (
                        <span className="mt-0.5 flex size-4 items-center justify-center">
                          {s?.status === "approved" ? (
                            <CheckIcon className="size-3.5 text-success" variant="stroke" />
                          ) : s?.status === "rejected" ? (
                            <XIcon className="size-3.5 text-destructive" variant="stroke" />
                          ) : (
                            <ClockIcon className="size-3.5 text-muted-foreground" />
                          )}
                        </span>
                      )}
                      <button className="focus-ring min-w-0 flex-1 rounded text-left" onClick={() => setFocus(p.id)} type="button">
                        <span className="flex items-center gap-1.5">
                          <span className={cn("size-1.5 shrink-0 rounded-full", RISK[p.risk].dot)} title={RISK[p.risk].label} />
                          <span className="truncate text-sm">{p.title}</span>
                        </span>
                        <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                          <span className="truncate">
                            {p.agent} · {p.target}
                          </span>
                          {view === "open" && p.expires && <AlarmClockIcon className="size-3 shrink-0 text-warning" />}
                          <span className="ml-auto shrink-0 tabular-nums">{view === "open" ? (fresh.includes(p.id) ? <span className="font-medium text-primary">New</span> : ago(p.minutesAgo)) : s?.when}</span>
                        </span>
                      </button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
            {shown.length === 0 && (
              <li className="flex flex-col items-center gap-2 px-4 py-12 text-center text-muted-foreground text-sm">
                {view === "open" ? (
                  <>
                    <CheckIcon className="size-5 text-success" variant="stroke" />
                    All clear. Agents ask here when they need you.
                  </>
                ) : view === "snoozed" ? (
                  "Nothing snoozed. Press S to put a proposal off for an hour."
                ) : (
                  "Nothing decided yet today."
                )}
              </li>
            )}
          </ul>
        </ContentSwap>
      </aside>

      <section className="relative flex min-h-0 flex-col">
        <ContentSwap className="flex min-h-0 flex-1 flex-col" id={`${view}-${current?.id ?? "none"}`}>
          {current ? (
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
              <div className="flex flex-wrap items-center gap-2 text-muted-foreground text-xs">
                <BotIcon className="size-3.5 text-primary" />
                {current.agent} wants to
                <span className={cn("rounded-full px-2 py-0.5 font-medium", RISK[current.risk].badge)}>{RISK[current.risk].label}</span>
                <span className="ml-auto tabular-nums">{ago(current.minutesAgo)}</span>
              </div>
              <h2 className="text-balance font-semibold text-xl tracking-tight">{current.title}</h2>
              {view !== "open" && st[current.id] && (
                <p
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-2 text-sm",
                    st[current.id]?.status === "approved" ? "bg-success/10" : st[current.id]?.status === "rejected" ? "bg-destructive/8" : "bg-muted",
                  )}
                >
                  {st[current.id]?.status === "approved" ? <CheckIcon className="size-4 text-success" variant="stroke" /> : st[current.id]?.status === "rejected" ? <XIcon className="size-4 text-destructive" variant="stroke" /> : <ClockIcon className="size-4" />}
                  <span>
                    {st[current.id]?.status === "snoozed" ? `Snoozed. ${st[current.id]?.when}.` : `${st[current.id]?.status === "approved" ? "Approved" : "Rejected"} by ${st[current.id]?.by}, ${st[current.id]?.when}`}
                    {st[current.id]?.reason && <span className="text-muted-foreground">: {st[current.id]?.reason}</span>}
                  </span>
                </p>
              )}
              {view === "open" && current.expires && (
                <p className="flex items-center gap-2 text-sm text-warning-foreground">
                  <AlarmClockIcon className="size-4 text-warning" /> {current.expires}
                </p>
              )}
              <dl className="grid grid-cols-[8rem_1fr] gap-x-4 gap-y-2 rounded-xl border bg-card p-4 text-sm">
                {current.fields.map(([k, v]) => {
                  const changed = k === current.editable && edit?.value !== undefined && edit.value !== v;
                  return (
                    <React.Fragment key={k}>
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="flex min-h-6 items-center gap-2 tabular-nums">
                        {editing === "value" && k === current.editable && view === "open" ? (
                          <Input
                            aria-label={`Change ${k}`}
                            className="h-7 w-32"
                            onChange={(event) => setEdits((e) => ({ ...e, [current.id]: { ...e[current.id], value: event.target.value } }))}
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                setEditing(null);
                                root.current?.focus();
                              }
                            }}
                            ref={focusEnd}
                            size="sm"
                            value={edit?.value ?? v}
                          />
                        ) : changed ? (
                          <>
                            <span className="text-muted-foreground line-through">{v}</span>
                            <span className="font-medium">{edit?.value}</span>
                          </>
                        ) : (
                          v
                        )}
                        {k === current.editable && view === "open" && editing !== "value" && (
                          <button aria-label={`Change ${k}`} className="focus-ring rounded p-0.5 text-muted-foreground hover:text-foreground" onClick={() => setEditing("value")} type="button">
                            <PencilIcon className="size-3" />
                          </button>
                        )}
                      </dd>
                    </React.Fragment>
                  );
                })}
              </dl>
              {current.draft && (
                <div className="flex flex-col gap-1.5">
                  <p className="flex items-center gap-2 text-muted-foreground text-xs">
                    {current.action === "post" ? "Post it wrote" : "Message it drafted"}
                    {edit?.draft !== undefined && edit.draft !== current.draft && (
                      <>
                        <span className="rounded-full bg-primary/10 px-1.5 text-primary">Edited</span>
                        <button className="focus-ring rounded hover:text-foreground" onClick={() => setOriginal((o) => !o)} type="button">
                          {original ? "Hide original" : "Show original"}
                        </button>
                      </>
                    )}
                    {view === "open" && editing !== "draft" && (
                      <button className="focus-ring ml-auto rounded px-1 text-foreground hover:underline" onClick={() => setEditing("draft")} type="button">
                        Edit <Kbd>E</Kbd>
                      </button>
                    )}
                  </p>
                  {editing === "draft" && view === "open" ? (
                    <Textarea
                      aria-label="Edit the message"
                      onChange={(event) => setEdits((e) => ({ ...e, [current.id]: { ...e[current.id], draft: event.target.value } }))}
                      ref={focusEnd}
                      rows={5}
                      value={edit?.draft ?? current.draft}
                    />
                  ) : (
                    <p className="whitespace-pre-line rounded-xl border-primary/40 border-l-2 bg-card px-4 py-3 text-sm leading-relaxed">{edit?.draft ?? current.draft}</p>
                  )}
                  <AnimatePresence initial={false}>
                    {original && (
                      <motion.p
                        animate={{ height: "auto", opacity: 1 }}
                        className="overflow-hidden whitespace-pre-line rounded-xl bg-muted/50 px-4 py-3 text-muted-foreground text-sm"
                        exit={{ height: 0, opacity: 0 }}
                        initial={reduce ? false : { height: 0, opacity: 0 }}
                        transition={{ duration: duration.base, ease: ease.out }}
                      >
                        {current.draft}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              )}
              <section className="flex flex-col gap-2">
                <h3 className="flex items-center gap-2 font-medium text-sm">
                  Why
                  <span className="flex items-center gap-1.5 font-normal text-muted-foreground text-xs tabular-nums">
                    <span className="h-1 w-16 overflow-hidden rounded-full bg-muted">
                      <span className={cn("block h-full rounded-full", current.confidence >= 0.85 ? "bg-success" : current.confidence >= 0.7 ? "bg-primary" : "bg-warning")} style={{ width: `${current.confidence * 100}%` }} />
                    </span>
                    {Math.round(current.confidence * 100)}% sure
                  </span>
                </h3>
                <p className="text-pretty text-muted-foreground text-sm leading-relaxed">{current.why}</p>
                {current.sources && (
                  <ul aria-label="Based on" className="flex flex-wrap gap-1.5">
                    {current.sources.map((s) => (
                      <li className="flex items-center gap-1 rounded-md border bg-card px-2 py-0.5 text-xs" key={s}>
                        <FileTextIcon className="size-3 text-muted-foreground" /> {s}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          ) : (
            <p className="m-auto text-muted-foreground text-sm">{view === "open" ? "Nothing waiting" : "Pick one to see it"}</p>
          )}
        </ContentSwap>

        {current && (
          <footer className="border-t">
            <ContentSwap className="flex min-h-14 flex-wrap items-center gap-2 px-6 py-3" id={footer}>
              {footer === "decided" && (
                <Button className="ml-auto" onClick={() => reopen(current.id)} variant="outline">
                  <Undo2Icon className="size-3.5" /> Reopen
                </Button>
              )}
              {footer === "snoozed" && (
                <Button className="ml-auto" onClick={() => reopen(current.id)} variant="outline">
                  Bring back now
                </Button>
              )}
              {footer === "picked" && (
                <>
                  <span className="text-sm tabular-nums">{picked.length} picked</span>
                  <Button onClick={() => setPicked([])} size="sm" variant="ghost">
                    Clear
                  </Button>
                  <Button className="ml-auto" onClick={() => setRejecting(true)} variant="ghost">
                    <XIcon variant="stroke" /> Reject {picked.length}
                  </Button>
                  <Button onClick={() => snooze(picked)} variant="outline">
                    <ClockIcon className="size-3.5" /> Snooze {picked.length}
                  </Button>
                  <Button onClick={() => decide(picked, "approved")}>
                    <CheckIcon variant="stroke" /> Approve {picked.length}
                  </Button>
                </>
              )}
              {footer === "reject" && (
                <form
                  className="flex w-full flex-wrap items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    decide(picked.length ? picked : [current.id], "rejected", reason || undefined);
                  }}
                >
                  <span className="text-muted-foreground text-xs">Why not?</span>
                  {REASONS.map((r, i) => (
                    <button
                      aria-pressed={reason === r}
                      className={cn("focus-ring flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors", reason === r ? "border-primary/50 bg-primary/10" : "hover:bg-accent")}
                      key={r}
                      onClick={() => setReason(r)}
                      type="button"
                    >
                      <Kbd className="h-4 min-w-4 px-1">{i + 1}</Kbd> {r}
                    </button>
                  ))}
                  <div className="ml-auto flex gap-2">
                    <Button
                      onClick={() => {
                        setRejecting(false);
                        root.current?.focus();
                      }}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      Cancel
                    </Button>
                    <Button ref={(el) => el?.focus()} size="sm" type="submit" variant="destructive">
                      Reject{picked.length > 1 ? ` ${picked.length}` : ""}
                    </Button>
                  </div>
                </form>
              )}
              {footer === "normal" && (
                <>
                  <Button onClick={() => setRejecting(true)} variant="ghost">
                    <XIcon variant="stroke" /> Reject <Kbd>R</Kbd>
                  </Button>
                  <Button onClick={() => snooze([current.id])} variant="ghost">
                    <ClockIcon className="size-3.5" /> Snooze <Kbd>S</Kbd>
                  </Button>
                  <Menu>
                    <MenuTrigger render={<Button aria-label="More" size="icon" variant="ghost" />}>
                      <MoreHorizontalIcon className="size-4" />
                    </MenuTrigger>
                    <MenuContent className="w-72">
                      <MenuItem disabled={current.risk === "high" || rules.some((r) => r.agent === current.agent && r.action === current.action)} onSelect={() => allow(current)}>
                        <ShieldCheckIcon className="size-4" />
                        <span className="flex flex-col">
                          Always allow this
                          <span className="text-muted-foreground text-xs">{current.risk === "high" ? "High risk always needs a person" : ruleLabel(current)}</span>
                        </span>
                      </MenuItem>
                    </MenuContent>
                  </Menu>
                  {alike.length > 1 && (
                    <Button className="ml-auto" onClick={() => decide(alike.map((p) => p.id), "approved")} variant="outline">
                      Approve all {alike.length} like this
                    </Button>
                  )}
                  <CaesuraButton className={cn(alike.length <= 1 && "ml-auto")} done="Approved" onAct={() => decide([current.id], "approved")} pending="Approving">
                    <CheckIcon variant="stroke" /> Approve <Kbd className="bg-primary-foreground/15 text-primary-foreground">A</Kbd>
                  </CaesuraButton>
                </>
              )}
            </ContentSwap>
          </footer>
        )}

        <AnimatePresence>
          {undo && (
            <motion.div
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-3 right-3 flex items-center gap-3 rounded-lg border bg-popover px-3 py-1.5 text-sm shadow-md"
              exit={{ opacity: 0, transition: { duration: duration.fast }, y: -6 }}
              initial={reduce ? false : { opacity: 0, y: -6 }}
              key={`${undo.label}-${undo.n}`}
              role="status"
              transition={{ duration: duration.base, ease: ease.out }}
            >
              {undo.label}
              <button className="font-medium text-primary hover:underline" onClick={takeBack} type="button">
                Undo <Kbd>Z</Kbd>
              </button>
              <button aria-label="Dismiss" className="text-muted-foreground hover:text-foreground" onClick={() => setUndo(null)} type="button">
                <XIcon className="size-3" variant="stroke" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
