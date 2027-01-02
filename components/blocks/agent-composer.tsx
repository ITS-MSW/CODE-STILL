"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { type Aura, auraFor, auraGradient } from "@/components/base/agent-mark";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { FileIcon } from "@/components/base/file-icon";
import { FileDropZone, FileTrigger } from "@/components/base/file-trigger";
import {
  ArrowUpIcon,
  AtSignIcon,
  CircleAlertIcon,
  Building2Icon,
  CalendarClockIcon,
  HandshakeIcon,
  type Icon,
  MapPinIcon,
  PaperclipIcon,
  PlusIcon,
  ReceiptIcon,
  ScrollTextIcon,
  SparklesIcon,
  SquareIcon,
  TagIcon,
  XIcon,
} from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { useControllableState } from "@/hooks/use-controllable-state";
import { caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { AgentDepthButton, AgentSources } from "@/components/blocks/agent-depth";
import { clampDepth, depthTone, type DepthGuesser, type DepthId, type DepthSource, guessDepth } from "@/lib/agent-depth";

export type AgentRecordKind = "member" | "invoice" | "booking" | "lead" | "contract" | "room" | (string & {});

/** Something the agent can be pointed at with @: a member, an invoice, a room. */
export interface AgentRecord {
  id: string;
  kind: AgentRecordKind;
  /** What the token reads, like "Fjord Robotics" or "MW-2377". */
  label: string;
  /** A few words beside it in the list, like "€5,760 · 118 days late". */
  hint?: string;
}

/** A saved way of working the agent knows, picked with / at the start of a line. */
export interface AgentSkill {
  id: string;
  name: string;
  hint?: string;
  /** The colours of its tile in the / list. Falls back to a steady pick from its id. */
  tone?: Aura;
  /** Drawn on its tile. Without it the tile shows the name's first letter. */
  icon?: Icon;
}

/** A ready prompt under the box. */
export interface AgentSuggestion {
  id: string;
  label: string;
  /** What it puts in the box. Falls back to `label`. */
  prompt?: string;
  /** A skill's id to pick along with it. */
  skill?: string;
}

export interface AgentComposerMessage {
  text: string;
  /** Every record whose token is in the text, once each, in reading order. */
  mentions: AgentRecord[];
  skill?: AgentSkill;
  files: File[];
  /** How deeply to think, when the box sets depth: the guess, or the level you locked. */
  depth?: DepthId;
  /** The sources it lit for this request. */
  sources?: string[];
}

export interface AgentComposerProps {
  /** Names the box for screen readers. */
  label?: string;
  placeholder?: string;
  /** A prompt shown in the empty box that Tab accepts. Takes the placeholder's place. */
  example?: string;
  records?: AgentRecord[];
  skills?: AgentSkill[];
  suggestions?: AgentSuggestion[];
  /** Sits in the toolbar before Send: a ModelPicker, usually. */
  modelSlot?: React.ReactNode;
  /** The agent's colours: Send wears them, with a soft glow, while there is something to send. */
  aura?: Aura;
  /**
   * What the agent can read. Given, the box sets how deeply to think as you
   * type: a depth button in the toolbar and the sources it will read under
   * the text. Tap the depth to lock it.
   */
  depthSources?: readonly DepthSource[];
  /** Replaces the keyword guess, say with a model's. */
  guessDepth?: DepthGuesser;
  /** The deepest it may go; the guess stays at or under it. */
  maxDepth?: DepthId;
  /** A locked depth, or null to let the guess choose. Leave it out to let the box keep it. */
  lockedDepth?: DepthId | null;
  onLockedDepthChange?: (depth: DepthId | null) => void;
  /** The depth shown as it changes, for a host that mirrors it, like a larger mark. */
  onDepthChange?: (depth: DepthId) => void;
  /** The agent is working: Send becomes Stop, and Escape stops too. */
  busy?: boolean;
  onSend: (message: AgentComposerMessage) => void;
  onStop?: () => void;
  /** The text, for a host that keeps drafts. */
  text?: string;
  defaultText?: string;
  onTextChange?: (text: string) => void;
  /** Types of file to take, like "image/*" or ".pdf". */
  accept?: string | readonly string[];
  /** Largest file to take, in bytes. Bigger ones are turned away with a note. */
  maxFileSize?: number;
  /** Tallest the box grows before it scrolls, in px. */
  maxHeight?: number;
  autoFocus?: boolean;
  /** The textarea, for a host that moves focus to it. */
  inputRef?: React.Ref<HTMLTextAreaElement>;
  className?: string;
}

const NO_RECORDS: AgentRecord[] = [];
const NO_SKILLS: AgentSkill[] = [];
const NO_SUGGESTIONS: AgentSuggestion[] = [];

const KINDS: Record<string, { label: string; icon: Icon }> = {
  booking: { icon: CalendarClockIcon, label: "Bookings" },
  contract: { icon: ScrollTextIcon, label: "Contracts" },
  invoice: { icon: ReceiptIcon, label: "Invoices" },
  lead: { icon: HandshakeIcon, label: "Leads" },
  member: { icon: Building2Icon, label: "Members" },
  room: { icon: MapPinIcon, label: "Rooms" },
};

const kindOf = (kind: string) => KINDS[kind] ?? { icon: TagIcon, label: `${kind.charAt(0).toUpperCase()}${kind.slice(1)}s` };

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Files differ at the end, so long names keep their last characters.
const shortName = (name: string) => (name.length > 30 ? `${name.slice(0, 17)}…${name.slice(-11)}` : name);

const fileKey = (f: File) => `${f.name}:${f.size}:${f.lastModified}`;

const sizeOf = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : bytes < 1024 ** 2 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 ** 2).toFixed(1)} MB`;

type Segment = { text: string; record?: AgentRecord };

/** Splits the text into plain runs and record tokens, longest label first. */
function segment(text: string, re: RegExp | null, byLabel: Map<string, AgentRecord>): Segment[] {
  if (!re) return [{ text }];
  const out: Segment[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    if (at > last) out.push({ text: text.slice(last, at) });
    out.push({ record: byLabel.get(m[1] ?? ""), text: m[0] });
    last = at + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

type Group = { kind: string; label: string; icon: Icon; items: AgentRecord[] };

/** The records that match a query, grouped by kind in the order kinds first appear. */
function matchRecords(records: AgentRecord[], query: string): Group[] {
  const q = query.toLowerCase();
  const score = (r: AgentRecord) => {
    const label = r.label.toLowerCase();
    if (!q || label.startsWith(q)) return 0;
    if (label.includes(q) || r.id.toLowerCase().includes(q)) return 1;
    if (r.hint?.toLowerCase().includes(q) || kindOf(r.kind).label.toLowerCase().startsWith(q)) return 2;
    return -1;
  };
  const hits = records
    .map((r, i) => ({ i, r, s: score(r) }))
    .filter((h) => h.s >= 0)
    .toSorted((a, b) => a.s - b.s || a.i - b.i);
  const perKind = q ? 5 : 2;
  const groups: Group[] = [];
  let total = 0;
  for (const { r } of hits) {
    if (total >= 10) break;
    let g = groups.find((x) => x.kind === r.kind);
    if (!g) {
      g = { ...kindOf(r.kind), items: [], kind: r.kind };
      groups.push(g);
    }
    if (g.items.length >= perKind) continue;
    g.items.push(r);
    total++;
  }
  // Keep kinds in the order the host listed them, not the order they matched.
  const order = [...new Set(records.map((r) => r.kind))];
  return groups.toSorted((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

function setRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as React.RefObject<T | null>).current = value;
}

type Trigger = { kind: "record" | "skill"; query: string; start: number };

/**
 * The prompt box for an agent. It grows as you write, up to `maxHeight`.
 * Type @ to point the agent at a record: the list groups records by kind,
 * arrows pick, Enter or Tab puts the token in, and tokens read as chips.
 * Type / at the start of a line to pick a skill, which sits above the
 * text as a chip; each skill wears a small tile in its own colours.
 * + attaches files. Enter sends, Shift Enter adds a line.
 * Sending holds a beat: the prompt lifts out, a still ‖ takes Send's place
 * (Escape takes the message back), then `onSend` fires. While `busy` the ‖
 * breathes, shows Stop under the pointer, and Escape stops; when the run
 * ends it rests a beat before Send returns. Given the agent's `aura`, Send
 * wears it, with a soft glow, whenever there is something to send.
 */
export function AgentComposer({
  label = "Message the agent",
  placeholder = "Ask, @ for a record, / for a skill",
  example,
  records = NO_RECORDS,
  skills = NO_SKILLS,
  suggestions = NO_SUGGESTIONS,
  modelSlot,
  aura,
  depthSources,
  guessDepth: guess = guessDepth,
  maxDepth,
  lockedDepth: lockedProp,
  onLockedDepthChange,
  onDepthChange,
  busy = false,
  onSend,
  onStop,
  text: textProp,
  defaultText = "",
  onTextChange,
  accept,
  maxFileSize,
  maxHeight = 240,
  autoFocus,
  inputRef,
  className,
}: AgentComposerProps) {
  const reduce = useReducedMotion() ?? false;
  const id = React.useId();
  const [text, setText] = useControllableState({ defaultValue: defaultText, onChange: onTextChange, value: textProp });
  const [locked, setLocked] = useControllableState<DepthId | null>({ defaultValue: null, onChange: onLockedDepthChange, value: lockedProp });
  // The depth follows the words unless you locked it; the sources always follow the words.
  const guessed = React.useMemo(() => (depthSources ? guess(text, depthSources) : null), [depthSources, guess, text]);
  const depth: DepthId = locked ?? clampDepth(guessed?.depth ?? "quick", maxDepth);
  const lit = guessed ? (depth === "max" && depthSources ? depthSources.map((s) => s.id) : guessed.sources) : [];
  React.useEffect(() => {
    if (depthSources) onDepthChange?.(depth);
  }, [depth, depthSources, onDepthChange]);
  const [caret, setCaret] = React.useState(0);
  const [skill, setSkill] = React.useState<AgentSkill>();
  const [files, setFiles] = React.useState<File[]>([]);
  const [pick, setPick] = React.useState(0);
  // Escape hides the list for the text and caret as they stand; typing on brings it back.
  const [dismissed, setDismissed] = React.useState<string | null>(null);
  const root = React.useRef<HTMLDivElement>(null);
  const area = React.useRef<HTMLTextAreaElement | null>(null);
  // The textarea as state too, so pasted files can be taken from it.
  const [areaEl, setAreaEl] = React.useState<HTMLTextAreaElement | null>(null);
  const [refused, setRefused] = React.useState<{ at: number; files: { name: string; why: string }[] } | null>(null);
  const lastSent = React.useRef<{ text: string; skill?: AgentSkill } | null>(null);
  const mirror = React.useRef<HTMLDivElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  // Where the caret goes after an edit the composer makes itself. A new object each time, so it lands even when the text didn't change.
  const [jump, setJump] = React.useState<{ at: number } | null>(null);
  // The message held for the beat between Send and the run, and what it looked like as it left the box.
  const [pending, setPending] = React.useState<AgentComposerMessage | null>(null);
  const [leaving, setLeaving] = React.useState<{ at: number; text: string } | null>(null);
  const leaves = React.useRef(0);
  const held = React.useRef<{ timer: ReturnType<typeof setTimeout>; message: AgentComposerMessage; skill?: AgentSkill } | null>(null);
  const sendRef = React.useRef(onSend);
  React.useEffect(() => {
    sendRef.current = onSend;
  });
  // A composer that goes away mid-beat still sends what it was holding.
  React.useEffect(
    () => () => {
      const h = held.current;
      if (!h) return;
      clearTimeout(h.timer);
      sendRef.current(h.message);
    },
    [],
  );
  const run = useBeat(busy);

  const { byLabel, tokenRe } = React.useMemo(() => {
    const map = new Map<string, AgentRecord>();
    for (const r of records) if (!map.has(r.label)) map.set(r.label, r);
    const labels = [...map.keys()].toSorted((a, b) => b.length - a.length).map(escapeRe);
    return { byLabel: map, tokenRe: labels.length ? new RegExp(`@(${labels.join("|")})(?![\\p{L}\\p{N}_])`, "gu") : null };
  }, [records]);
  const segments = React.useMemo(() => segment(text, tokenRe, byLabel), [text, tokenRe, byLabel]);

  const before = text.slice(0, caret);
  const atMatch = records.length ? /(?:^|\s)@([^\s@]{0,40})$/.exec(before) : null;
  const slashMatch = skills.length ? /(?:^|\n)\/([^\s/]{0,40})$/.exec(before) : null;
  const trigger: Trigger | null =
    dismissed === `${caret}:${text}` ? null
    : atMatch ? { kind: "record", query: atMatch[1] ?? "", start: caret - (atMatch[1]?.length ?? 0) - 1 }
    : slashMatch ? { kind: "skill", query: slashMatch[1] ?? "", start: caret - (slashMatch[1]?.length ?? 0) - 1 }
    : null;
  const groups = trigger?.kind === "record" ? matchRecords(records, trigger.query) : [];
  const skillHits =
    trigger?.kind === "skill"
      ? skills.filter((s) => s.name.toLowerCase().includes(trigger.query.toLowerCase()) || s.id.toLowerCase().includes(trigger.query.toLowerCase())).slice(0, 6)
      : [];
  const options: (AgentRecord | AgentSkill)[] = trigger?.kind === "record" ? groups.flatMap((g) => g.items) : skillHits;
  const open = options.length > 0;
  // The list can shrink under the highlight as more is typed.
  const active = pick < options.length ? pick : 0;
  const optionId = (i: number) => `${id}-option-${i}`;

  const canSend = !busy && !pending && (text.trim().length > 0 || !!skill);
  // The ‖ stands in Send's place from the beat after sending, through the run, to the beat after it ends.
  const mark = !!pending || busy || (run === "beat" && !canSend);
  const glowing = !!aura && !mark && canSend;

  // Grow to fit, up to maxHeight; keep the token layer scrolled with the text.
  const fit = React.useCallback(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    if (mirror.current) mirror.current.scrollTop = el.scrollTop;
  }, [maxHeight]);
  // oxlint-disable-next-line react/exhaustive-effect-dependencies -- the new text's height is read from the DOM
  React.useLayoutEffect(fit, [text, fit]);

  // A narrower box wraps more lines, so measure again when the width changes.
  React.useEffect(() => {
    const el = area.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    let width = el.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width) return;
      width = el.offsetWidth;
      fit();
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [fit]);

  // A note on files that weren't taken goes away by itself.
  React.useEffect(() => {
    if (!refused) return;
    const timer = setTimeout(() => setRefused(null), 5000);
    return () => clearTimeout(timer);
  }, [refused]);

  const attachArea = React.useCallback(
    (el: HTMLTextAreaElement | null) => {
      area.current = el;
      setAreaEl(el);
      setRef(inputRef, el);
    },
    [inputRef],
  );

  React.useLayoutEffect(() => {
    if (!jump) return;
    area.current?.setSelectionRange(jump.at, jump.at);
  }, [jump]);

  React.useEffect(() => {
    if (autoFocus) area.current?.focus({ preventScroll: true });
  }, [autoFocus]);

  React.useEffect(() => {
    if (!open) return;
    list.current?.querySelector(`#${CSS.escape(`${id}-option-${active}`)}`)?.scrollIntoView({ block: "nearest" });
  }, [open, active, id]);

  const edit = (next: string, at: number) => {
    setJump({ at });
    setCaret(at);
    setText(next);
    setPick(0);
  };

  const choose = (option: AgentRecord | AgentSkill) => {
    if (!trigger) return;
    if (trigger.kind === "record" && "label" in option) {
      const token = `@${option.label} `;
      edit(text.slice(0, trigger.start) + token + text.slice(caret).replace(/^ /, ""), trigger.start + token.length);
    } else if ("name" in option) {
      setSkill(option);
      edit(text.slice(0, trigger.start) + text.slice(caret), trigger.start);
    }
    area.current?.focus();
  };

  // Puts a trigger character in, as if typed: @ after a space, / at the start.
  const insertTrigger = (char: "@" | "/") => {
    const el = area.current;
    const at = el?.selectionStart ?? text.length;
    if (char === "/") edit(`/${text}`, 1);
    else {
      const pad = at > 0 && !/\s/.test(text[at - 1] ?? "") ? " " : "";
      edit(`${text.slice(0, at)}${pad}@${text.slice(at)}`, at + pad.length + 1);
    }
    setDismissed(null);
    el?.focus();
  };

  const send = () => {
    if (!canSend) return;
    const mentions: AgentRecord[] = [];
    for (const s of segments) if (s.record && !mentions.includes(s.record)) mentions.push(s.record);
    const message: AgentComposerMessage = { files, mentions, skill, text: text.trim(), ...(depthSources ? { depth, sources: lit } : {}) };
    lastSent.current = { skill, text: text.trim() };
    // The prompt leaves, the ‖ holds the pause, then the run starts.
    leaves.current += 1;
    setLeaving({ at: leaves.current, text });
    setPending(message);
    const timer = setTimeout(() => {
      held.current = null;
      setPending(null);
      onSend(message);
    }, caesura.beatMs);
    held.current = { message, skill, timer };
    edit("", 0);
    setSkill(undefined);
    setFiles([]);
    // A lock holds for one request; the next one starts from the guess.
    if (locked) setLocked(null);
  };

  // Escape or the ‖ during the beat takes the message back into the box, untouched.
  const takeBack = () => {
    const h = held.current;
    if (!h) return;
    clearTimeout(h.timer);
    held.current = null;
    setPending(null);
    setLeaving(null);
    setSkill(h.skill);
    setFiles((now) => [...h.message.files, ...now]);
    // Anything typed during the beat stays, after the prompt that came back.
    const back = text ? `${h.message.text} ${text}` : h.message.text;
    edit(back, back.length);
    area.current?.focus();
  };

  const addFiles = (picked: File[]) => {
    setRefused(null);
    setFiles((all) => {
      const seen = new Set(all.map(fileKey));
      return [...all, ...picked.filter((f) => !seen.has(fileKey(f)))];
    });
  };

  const applySuggestion = (s: AgentSuggestion) => {
    const prompt = s.prompt ?? s.label;
    const withSkill = s.skill ? skills.find((k) => k.id === s.skill) : undefined;
    if (withSkill) setSkill(withSkill);
    edit(prompt, prompt.length);
    area.current?.focus();
  };

  const chipMotion = {
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: reduce ? 1 : 0.96, transition: { duration: duration.instant } },
    initial: reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 },
    transition: { duration: duration.fast, ease: ease.out },
  };
  const hasChips = !!skill || files.length > 0 || !!refused;
  const removeFile = (f: File) => {
    setFiles((all) => all.filter((x) => x !== f));
    area.current?.focus();
  };

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape bubbling up from the box's buttons
    <div
      className={cn("relative flex w-full flex-col gap-2", className)}
      data-slot="agent-composer"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || (!busy && !pending) || event.defaultPrevented) return;
        // Escape from a menu that portals out of here, like the model picker, isn't ours.
        if (!(event.target instanceof Node) || !root.current?.contains(event.target)) return;
        event.preventDefault();
        if (pending) takeBack();
        else onStop?.();
      }}
      ref={root}
    >
      {open && (
        <div
          aria-label={trigger?.kind === "record" ? "Records" : "Skills"}
          className="surface-popup scrollbar-none absolute bottom-full left-0 z-20 mb-1.5 max-h-72 w-full max-w-sm overflow-y-auto p-1"
          id={`${id}-list`}
          ref={list}
          role="listbox"
        >
          {trigger?.kind === "record"
            ? groups.map((g, gi) => {
                const offset = options.indexOf(g.items[0] as AgentRecord);
                return (
                  <div aria-labelledby={`${id}-group-${gi}`} key={g.kind} role="group">
                    <div className="px-2 pt-1.5 pb-1 font-medium text-muted-foreground text-xs" id={`${id}-group-${gi}`}>
                      {g.label}
                    </div>
                    {g.items.map((r, j) => (
                      <Option active={active === offset + j} id={optionId(offset + j)} key={`${r.kind}:${r.id}`} onChoose={() => choose(r)} onHover={() => setPick(offset + j)}>
                        <g.icon />
                        <span className="min-w-0 truncate" title={r.label}>
                          {r.label}
                        </span>
                        {r.hint && <span className="ms-auto min-w-0 max-w-1/2 truncate ps-3 text-muted-foreground text-xs tabular-nums">{r.hint}</span>}
                      </Option>
                    ))}
                  </div>
                );
              })
            : skillHits.map((s, i) => (
                <Option active={active === i} id={optionId(i)} key={s.id} onChoose={() => choose(s)} onHover={() => setPick(i)}>
                  <SkillTile skill={s} />
                  <span className="min-w-0 truncate" title={s.name}>
                    {s.name}
                  </span>
                  {s.hint && <span className="ms-auto min-w-0 max-w-1/2 truncate ps-3 text-muted-foreground text-xs">{s.hint}</span>}
                </Option>
              ))}
        </div>
      )}

      <FileTrigger
        accept={accept}
        maxSize={maxFileSize}
        multiple
        onReject={(rejected) =>
          setRefused({
            at: Date.now(),
            files: rejected.map((r) => ({ name: r.file.name, why: r.reasons.includes("file-too-large") ? `over ${sizeOf(maxFileSize ?? 0)}` : "not a type it takes" })),
          })
        }
        onSelect={addFiles}
      >
        {({ open: openFiles }) => (
          <FileDropZone pasteTarget={areaEl}>
            {({ dragging, rejected: badDrag }) => (
              <form
                className={cn(
                  "relative flex flex-col rounded-2xl border bg-card transition-[border-color] duration-(--duration-fast) focus-within:border-border-strong",
                  dragging && (badDrag ? "border-destructive/60" : "border-ring"),
                )}
                // While the box sets depth, its edge takes the depth's colour once there are words.
                style={depthSources && text.trim() && !dragging ? { borderColor: `color-mix(in oklab, ${depthTone(depth)} 40%, var(--border))` } : undefined}
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}
              >
                <AnimatePresence>
                  {dragging && (
                    <motion.div
                      animate={{ opacity: 1 }}
                      aria-hidden
                      className={cn("pointer-events-none absolute inset-0 z-10 flex items-center justify-center rounded-2xl bg-card/90", badDrag ? "text-destructive-foreground" : "text-primary")}
                      exit={{ opacity: 0, transition: { duration: duration.instant } }}
                      initial={{ opacity: 0 }}
                      transition={{ duration: duration.fast, ease: ease.out }}
                    >
                      <PaperclipIcon className="size-5" />
                    </motion.div>
                  )}
                </AnimatePresence>
                <AnimatePresence initial={false}>
                  {hasChips && (
                    <motion.div
                      animate={{ height: "auto", opacity: 1 }}
                      className="overflow-hidden"
                      exit={{ height: 0, opacity: 0 }}
                      initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: duration.base, ease: ease.out }}
                    >
                      <ul aria-label="Attached" className="scrollbar-none flex max-h-24 flex-wrap gap-1.5 overflow-y-auto px-2.5 pt-2.5">
                        <AnimatePresence initial={false} mode="popLayout">
                          {skill && (
                            <motion.li {...chipMotion} className="flex h-6.5 max-w-full items-center gap-1.5 rounded-lg bg-muted ps-1 pe-0.5 text-xs" key={`skill:${skill.id}`} layout={!reduce}>
                              <SkillTile size="sm" skill={skill} />
                              <span className="min-w-0 truncate font-medium" title={skill.name}>
                                {skill.name}
                              </span>
                              <ChipRemove
                                label={`Remove ${skill.name}`}
                                onRemove={() => {
                                  setSkill(undefined);
                                  area.current?.focus();
                                }}
                              />
                            </motion.li>
                          )}
                          {files.map((f) => (
                            <motion.li {...chipMotion} className="flex h-6.5 max-w-full items-center gap-1.5 rounded-lg bg-muted ps-1.5 pe-0.5 text-xs" key={fileKey(f)} layout={!reduce}>
                              <FileIcon name={f.name} />
                              <span className="min-w-0 truncate" title={f.name}>
                                {shortName(f.name)}
                              </span>
                              <span className="shrink-0 text-muted-foreground tabular-nums">{sizeOf(f.size)}</span>
                              <ChipRemove label={`Remove ${f.name}`} onRemove={() => removeFile(f)} />
                            </motion.li>
                          ))}
                          {refused && (
                            <motion.li {...chipMotion} className="flex h-6.5 max-w-full items-center gap-1.5 px-1 text-destructive-foreground text-xs" key={`refused:${refused.at}`} layout={!reduce} role="status">
                              <CircleAlertIcon className="size-3.5 shrink-0" />
                              {refused.files.length === 1 ? (
                                <>
                                  <span className="min-w-0 truncate" title={refused.files[0]?.name}>
                                    {shortName(refused.files[0]?.name ?? "")}
                                  </span>
                                  <span className="shrink-0 text-muted-foreground">{refused.files[0]?.why}</span>
                                </>
                              ) : (
                                <span className="truncate tabular-nums">{refused.files.length} files not attached</span>
                              )}
                            </motion.li>
                          )}
                        </AnimatePresence>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="relative">
                  {/* Paints the record tokens as chips behind the text, letter for letter. */}
                  <div aria-hidden className={cn(fieldText, "pointer-events-none absolute inset-0 overflow-hidden text-transparent")} ref={mirror}>
                    {segments.map((s, i) =>
                      s.record ? (
                        // oxlint-disable-next-line react/no-array-index-key
                        <mark className="box-decoration-clone rounded-[0.3rem] bg-muted text-transparent" key={i}>
                          {s.text}
                        </mark>
                      ) : (
                        // oxlint-disable-next-line react/no-array-index-key
                        <React.Fragment key={i}>{s.text}</React.Fragment>
                      ),
                    )}
                    {"\u200b"}
                  </div>
                  <AnimatePresence>
                    {leaving && (
                      <motion.div
                        animate={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
                        aria-hidden
                        className={cn(fieldText, "pointer-events-none absolute inset-x-0 top-0 max-h-full overflow-hidden")}
                        initial={{ opacity: 1, y: 0 }}
                        key={leaving.at}
                        onAnimationComplete={() => setLeaving((l) => (l?.at === leaving.at ? null : l))}
                        transition={{ duration: duration.base, ease: ease.out }}
                      >
                        {leaving.text}
                      </motion.div>
                    )}
                  </AnimatePresence>
                  {!text && !leaving && (
                    <div aria-hidden className={cn(fieldText, "pointer-events-none absolute inset-x-0 top-0 flex items-center gap-2 text-muted-foreground")}>
                      <span className="min-w-0 truncate">{example ?? placeholder}</span>
                      {example && <Kbd className="shrink-0">Tab</Kbd>}
                    </div>
                  )}
                  <textarea
                    aria-activedescendant={open ? optionId(active) : undefined}
                    aria-autocomplete={records.length || skills.length ? "list" : undefined}
                    aria-controls={open ? `${id}-list` : undefined}
                    aria-label={label}
                    className={cn(fieldText, "relative block w-full resize-none bg-transparent outline-none placeholder:text-transparent")}
                    onChange={(event) => {
                      setText(event.target.value);
                      setCaret(event.target.selectionStart);
                      setPick(0);
                      setDismissed(null);
                    }}
                    onKeyDown={(event) => {
                      // Enter that confirms an input method's word must not send.
                      if (event.nativeEvent.isComposing || event.keyCode === 229) return;
                      const el = event.currentTarget;
                      if (open) {
                        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                          event.preventDefault();
                          setPick((p) => (p + (event.key === "ArrowDown" ? 1 : options.length - 1)) % options.length);
                          return;
                        }
                        if (event.key === "Enter" || event.key === "Tab") {
                          event.preventDefault();
                          const option = options[active];
                          if (option) choose(option);
                          return;
                        }
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setDismissed(`${el.selectionStart}:${text}`);
                          return;
                        }
                      }
                      if ((event.key === "Backspace" || event.key === "Delete") && el.selectionStart === el.selectionEnd) {
                        const at = el.selectionStart;
                        // Backspace at the very start takes off the last chip above the text.
                        if (event.key === "Backspace" && at === 0 && (files.length || skill)) {
                          event.preventDefault();
                          if (files.length) setFiles((all) => all.slice(0, -1));
                          else setSkill(undefined);
                          return;
                        }
                        // A record token goes in one piece, as it came in.
                        let pos = 0;
                        for (const seg of segments) {
                          const end = pos + seg.text.length;
                          if (seg.record && (event.key === "Backspace" ? at === end : at === pos)) {
                            event.preventDefault();
                            edit(text.slice(0, pos) + text.slice(end), pos);
                            return;
                          }
                          pos = end;
                        }
                      }
                      if (event.key === "ArrowUp" && !text && lastSent.current) {
                        // Up in an empty box brings back the last prompt, to fix and send again.
                        event.preventDefault();
                        const last = lastSent.current;
                        if (last.skill) setSkill(last.skill);
                        edit(last.text, last.text.length);
                        return;
                      }
                      if (event.key === "Tab" && !event.shiftKey && !text && example) {
                        event.preventDefault();
                        edit(example, example.length);
                      } else if (event.key === "Enter" && !event.shiftKey) {
                        event.preventDefault();
                        send();
                      }
                    }}
                    onScroll={(event) => {
                      if (mirror.current) mirror.current.scrollTop = event.currentTarget.scrollTop;
                    }}
                    // The caret is read after keys and clicks have moved it, never mid-keydown.
                    onKeyUp={(event) => setCaret(event.currentTarget.selectionStart)}
                    onPointerUp={(event) => setCaret(event.currentTarget.selectionStart)}
                    placeholder={example ? `${example} (Tab to use it)` : placeholder}
                    ref={attachArea}
                    rows={1}
                    value={text}
                  />
                </div>

                {depthSources && lit.length > 0 && text.trim() && <AgentSources className="px-3 pb-1.5" depth={depth} lit={lit} sources={depthSources} />}

                <div className="isolate flex items-center gap-0.5 px-1.5 pb-1.5">
                  <IconAction label="Attach files" onPress={openFiles}>
                    <PlusIcon variant="stroke" />
                  </IconAction>
                  {records.length > 0 && (
                    <IconAction label="Add a record" onPress={() => insertTrigger("@")} shortcut="@">
                      <AtSignIcon variant="stroke" />
                    </IconAction>
                  )}
                  {skills.length > 0 && (
                    <IconAction label="Skills" onPress={() => insertTrigger("/")} shortcut="/">
                      <SparklesIcon />
                    </IconAction>
                  )}
                  {modelSlot && <div className="ms-0.5 flex min-w-0 items-center">{modelSlot}</div>}
                  {depthSources && <AgentDepthButton className="ms-0.5" depth={depth} locked={!!locked} max={maxDepth} onLock={setLocked} />}
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <Button
                          aria-label={pending ? "Take back" : busy ? "Stop" : "Send"}
                          className="group/send ms-auto"
                          disabled={pending ? false : busy ? !onStop : !canSend}
                          onClick={pending ? takeBack : busy ? onStop : send}
                          size="icon"
                          type="button"
                          // Violet only when there is something to send, so it never competes with the view's own primary.
                          variant={!mark && canSend ? "default" : mark ? "secondary" : "ghost"}
                        />
                      }
                    >
                      {aura && (
                        <>
                          {/* The aura's glow under Send: behind the button, inside the toolbar's own layer. */}
                          <span
                            aria-hidden
                            className={cn("pointer-events-none absolute inset-0.5 -z-10 rounded-full blur-[10px] transition-opacity duration-(--duration-base) ease-out", glowing ? "opacity-70" : "opacity-0")}
                            style={{ background: auraGradient(aura) }}
                          />
                          <span
                            aria-hidden
                            className={cn(
                              "pointer-events-none absolute -inset-px rounded-[inherit] transition-opacity duration-(--duration-base) ease-out",
                              glowing ? "opacity-100 [@media(hover:hover)]:group-hover/send:opacity-90" : "opacity-0",
                            )}
                            style={{ background: auraGradient(aura) }}
                          />
                        </>
                      )}
                      <AnimatePresence initial={false} mode="popLayout">
                        <motion.span
                          animate={{ filter: "blur(0px)", opacity: 1, scale: 1 }}
                          className="relative flex items-center justify-center"
                          exit={reduce ? { opacity: 0 } : { filter: "blur(2px)", opacity: 0, scale: 0.8 }}
                          initial={reduce ? { opacity: 0 } : { filter: "blur(2px)", opacity: 0, scale: 0.8 }}
                          // The ‖ stays one element from the beat through the run, so it never swaps for itself.
                          key={mark ? "mark" : "send"}
                          transition={{ duration: duration.fast, ease: ease.out }}
                        >
                          {mark ? (
                            <>
                              <BreathingMark
                                breathing={busy}
                                className={cn("transition-opacity duration-(--duration-fast)", busy && "[@media(hover:hover)]:group-hover/send:opacity-0")}
                              />
                              {/* Under the pointer the breathing ‖ shows what a press does. */}
                              {busy && (
                                <SquareIcon
                                  className="absolute size-3 opacity-0 transition-opacity duration-(--duration-fast) [@media(hover:hover)]:group-hover/send:opacity-100"
                                  variant="fill"
                                />
                              )}
                            </>
                          ) : (
                            <ArrowUpIcon variant="stroke" />
                          )}
                        </motion.span>
                      </AnimatePresence>
                    </TooltipTrigger>
                    <TooltipContent>
                      {pending ? "Take back" : busy ? "Stop" : "Send"} <TooltipShortcut>{pending || busy ? "Esc" : "Enter"}</TooltipShortcut>
                    </TooltipContent>
                  </Tooltip>
                  <span aria-live="polite" className="sr-only">
                    {pending ? "Sending. Escape takes it back." : ""}
                  </span>
                </div>
              </form>
            )}
          </FileDropZone>
        )}
      </FileTrigger>

      {suggestions.length > 0 && (
        <ul aria-label="Suggestions" className="scrollbar-none -m-1 flex gap-1.5 overflow-x-auto overflow-y-hidden p-1 sm:flex-wrap">
          {suggestions.map((s) => {
            const withSkill = s.skill ? skills.find((k) => k.id === s.skill) : undefined;
            return (
              <li className="min-w-0 max-w-72 shrink-0" key={s.id}>
                <button
                  className="focus-ring flex h-7 max-w-full items-center gap-1.5 rounded-full bg-muted px-3 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
                  onClick={() => applySuggestion(s)}
                  title={s.label}
                  type="button"
                >
                  {withSkill ? <SkillTile size="xs" skill={withSkill} /> : s.skill && <SparklesIcon className="size-3.5 shrink-0" />}
                  <span className="truncate">{s.label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// The textarea, its token layer and its placeholder share one box so the letters line up.
const fieldText = "scrollbar-none whitespace-pre-wrap break-words px-3.5 pt-3 pb-1.5 text-sm leading-6";

const TILE = {
  md: { box: "size-5 rounded-md", glyph: "size-3" },
  sm: { box: "size-4.5 rounded-[5px]", glyph: "size-2.5" },
  xs: { box: "size-3 rounded-[3px]", glyph: "" },
} as const;

/** The first letter as a reader sees it, so an accent or an emoji stays whole. */
const initialOf = (name: string) => ([...new Intl.Segmenter().segment(name.trim())][0]?.segment ?? "").toUpperCase();

/** A skill's tile: its colours, with its icon or first letter. The smallest is colour alone. */
function SkillTile({ skill, size = "md" }: { skill: AgentSkill; size?: keyof typeof TILE }) {
  const Glyph = skill.icon;
  const t = TILE[size];
  return (
    <span
      aria-hidden
      className={cn("flex shrink-0 items-center justify-center font-semibold text-2xs text-primary-foreground leading-none", t.box)}
      style={{ background: auraGradient(skill.tone ?? auraFor(skill.id)) }}
    >
      {size === "xs" ? null : Glyph ? <Glyph className={t.glyph} variant="fill" /> : initialOf(skill.name)}
    </span>
  );
}

function Option({ active, id, onChoose, onHover, children }: { active: boolean; id: string; onChoose: () => void; onHover: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-selected={active}
      className="item-row w-full text-left"
      data-highlighted={active ? "" : undefined}
      id={id}
      onClick={onChoose}
      onMouseDown={(event) => event.preventDefault()}
      onPointerMove={onHover}
      role="option"
      tabIndex={-1}
      type="button"
    >
      {children}
    </button>
  );
}

function ChipRemove({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <button
      aria-label={label}
      className="focus-ring flex size-5 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
      onClick={onRemove}
      type="button"
    >
      <XIcon className="size-3" variant="stroke" />
    </button>
  );
}

function IconAction({ label, shortcut, onPress, children }: { label: string; shortcut?: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button aria-label={label} className="text-muted-foreground hover:text-foreground" onClick={onPress} size="icon" type="button" variant="ghost" />}>{children}</TooltipTrigger>
      <TooltipContent>
        {label}
        {shortcut && <TooltipShortcut>{shortcut}</TooltipShortcut>}
      </TooltipContent>
    </Tooltip>
  );
}
