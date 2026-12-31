"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { FileIcon } from "@/components/base/file-icon";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import {
  Building2Icon,
  CalendarIcon,
  CheckIcon,
  CircleDotIcon,
  CopyIcon,
  FileTextIcon,
  HandshakeIcon,
  type Icon,
  LinkIcon,
  ListChecksIcon,
  MapPinIcon,
  PencilIcon,
  ReceiptIcon,
  RotateCcwIcon,
  ScrollTextIcon,
  ThumbsUpIcon,
  TrendingUpIcon,
  UserIcon,
} from "@/components/base/icons";
import { Textarea } from "@/components/base/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/base/tooltip";
import { useControllableState } from "@/hooks/use-controllable-state";
import type { AgentTextPart } from "@/lib/agent";
import { useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** A record the agent points at, written `[[invoice:MW-2026-0414]]` or `[[member:m4|Quantum Innovations]]`. */
export interface AgentRefToken {
  kind: string;
  id: string;
  /** Shown instead of the id when given. */
  label?: string;
}

export type AgentFeedback = "up" | "down";

/* ------------------------------------------------------------------ */
/* Light formatting: paragraphs, **bold**, `code`, lists, [[refs]]     */
/* ------------------------------------------------------------------ */

type Seg =
  | { t: "text"; at: number; bold: boolean; text: string }
  | { t: "code"; at: number; bold: boolean; text: string }
  | { t: "ref"; at: number; bold: boolean; ref: AgentRefToken };

type Item = { at: number; segs: Seg[] };
type Block = { t: "p"; at: number; lines: Item[] } | { t: "ul"; at: number; items: Item[] } | { t: "ol"; at: number; start: number; items: Item[] };

const REF = /^([a-z][\w-]*):([^|]+?)(?:\|(.+))?$/i;
const BULLET = /^\s*[-*•]\s+/;
const NUMBER = /^\s*(\d+)[.)]\s+/;
const LONE_MARKER = /^\s*([-*•]|\d+[.)]?)$/;

/**
 * Splits one line into runs. Offsets are absolute in the whole text, so a
 * run keeps its key as more text arrives. While `open` (the line is still
 * arriving) a half-written `[[ref` or trailing marker stays hidden, and an
 * unclosed `code` or **bold** runs to the end instead of showing its marks.
 */
function inline(src: string, base: number, open: boolean): Seg[] {
  const out: Seg[] = [];
  let bold = false;
  let buf = "";
  let bufAt = base;
  const flush = () => {
    if (buf) out.push({ at: bufAt, bold, t: "text", text: buf });
    buf = "";
  };
  let i = 0;
  while (i < src.length) {
    if (src.startsWith("**", i)) {
      flush();
      bold = !bold;
      i += 2;
      continue;
    }
    if (src[i] === "`") {
      const end = src.indexOf("`", i + 1);
      if (end !== -1 || open) {
        flush();
        out.push({ at: base + i, bold, t: "code", text: src.slice(i + 1, end === -1 ? undefined : end) });
        i = end === -1 ? src.length : end + 1;
        continue;
      }
    }
    if (src.startsWith("[[", i)) {
      const end = src.indexOf("]]", i + 2);
      if (end === -1 && open) break;
      const m = end === -1 ? null : REF.exec(src.slice(i + 2, end));
      if (m) {
        flush();
        out.push({ at: base + i, bold, ref: { id: m[2].trim(), kind: m[1].toLowerCase(), label: m[3]?.trim() }, t: "ref" });
        i = end + 2;
        continue;
      }
    }
    if (!buf) bufAt = base + i;
    buf += src[i];
    i++;
  }
  if (open) buf = buf.replace(/[*[]$/, "");
  flush();
  return out;
}

function parse(text: string, open: boolean): Block[] {
  const blocks: Block[] = [];
  const lines = text.split("\n");
  let at = 0;
  let cur: Block | null = null;
  lines.forEach((line, n) => {
    const lineAt = at;
    at += line.length + 1;
    const last = open && n === lines.length - 1;
    if (!line.trim() || (last && LONE_MARKER.test(line))) {
      if (!line.trim()) cur = null;
      return;
    }
    const bullet = BULLET.exec(line);
    const num = bullet ? null : NUMBER.exec(line);
    const marker = bullet ?? num;
    if (marker) {
      const segs = inline(line.slice(marker[0].length), lineAt + marker[0].length, last);
      if (bullet && cur?.t !== "ul") {
        cur = { at: lineAt, items: [], t: "ul" };
        blocks.push(cur);
      } else if (num && cur?.t !== "ol") {
        cur = { at: lineAt, items: [], start: Number(num[1]), t: "ol" };
        blocks.push(cur);
      }
      if (cur && cur.t !== "p") cur.items.push({ at: lineAt, segs });
      return;
    }
    // An indented line under a list item carries on that item.
    if (cur && cur.t !== "p" && /^\s+/.test(line)) {
      cur.items.at(-1)?.segs.push({ at: lineAt, bold: false, t: "text", text: " " }, ...inline(line.trim(), lineAt + line.search(/\S/), last));
      return;
    }
    if (cur?.t !== "p") {
      cur = { at: lineAt, lines: [], t: "p" };
      blocks.push(cur);
    }
    cur.lines.push({ at: lineAt, segs: inline(line, lineAt, last) });
  });
  return blocks;
}

/** The text as someone would paste it: refs become their names, marks go. */
export function agentPlainText(text: string): string {
  return text
    .replace(/\[\[([a-z][\w-]*):([^|]+?)(?:\|(.+?))?\]\]/gi, (_, _kind: string, id: string, label?: string) => (label ?? id).trim())
    .replace(/\*\*/g, "")
    .replace(/`/g, "");
}

/* ------------------------------------------------------------------ */
/* Record chips                                                        */
/* ------------------------------------------------------------------ */

const REF_ICON: Record<string, Icon> = {
  booking: CalendarIcon,
  company: Building2Icon,
  contact: UserIcon,
  contract: ScrollTextIcon,
  credit: ReceiptIcon,
  deal: HandshakeIcon,
  file: FileTextIcon,
  invoice: ReceiptIcon,
  issue: CircleDotIcon,
  lead: TrendingUpIcon,
  location: MapPinIcon,
  member: Building2Icon,
  person: UserIcon,
  room: MapPinIcon,
  task: ListChecksIcon,
};

export interface AgentRefProps extends AgentRefToken {
  /** Makes the chip a button, for opening the record in place. */
  onSelect?: (ref: AgentRefToken) => void;
  /** Makes the chip a link. */
  href?: string;
  className?: string;
}

/**
 * A record named inline in an agent's answer: a small chip with the
 * record's kind as an icon. Plain by default; give it `onSelect` or `href`
 * and it opens the record. `AgentMessage` draws one for each `[[kind:id]]`.
 */
export function AgentRef({ kind, id, label, onSelect, href, className }: AgentRefProps) {
  const Glyph = REF_ICON[kind] ?? LinkIcon;
  const name = label ?? id;
  const chip = cn(
    "inline-flex h-5 max-w-56 items-center gap-1 whitespace-nowrap rounded-md border bg-card px-1.5 align-baseline font-medium text-foreground text-xs tabular-nums",
    (onSelect || href) && "focus-ring transition-colors duration-(--duration-fast) hover:border-border-strong hover:bg-accent",
    className,
  );
  const inner = (
    <>
      <Glyph aria-hidden className="size-3 shrink-0 text-muted-foreground" />
      <span className="truncate">{name}</span>
    </>
  );
  if (href)
    return (
      <a className={chip} href={href} title={name}>
        {inner}
      </a>
    );
  if (onSelect)
    return (
      <button className={chip} onClick={() => onSelect({ id, kind, label })} title={name} type="button">
        {inner}
      </button>
    );
  return (
    <span className={chip} title={name}>
      {inner}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Rendering                                                           */
/* ------------------------------------------------------------------ */

/** A word that arrives fades in where it lands, without moving; the words before it stay put. */
const ARRIVE = "transition-opacity duration-(--duration-slow) starting:opacity-0";

/** Each word that arrives fades in where it lands; the words before it stay put. */
function Words({ text, at }: { text: string; at: number }) {
  let offset = at;
  return text.split(/(\s+)/).map((piece) => {
    const key = offset;
    offset += piece.length;
    if (!piece || /^\s+$/.test(piece)) return piece;
    return (
      <span className={ARRIVE} key={key}>
        {piece}
      </span>
    );
  });
}

function Runs({ segs: raw, live, renderRef }: { segs: Seg[]; live: boolean; renderRef?: (ref: AgentRefToken) => React.ReactNode }) {
  const node = (s: Seg) => {
    if (s.t === "text") return <React.Fragment key={s.at}>{live ? <Words at={s.at} text={s.text} /> : s.text}</React.Fragment>;
    if (s.t === "code")
      return (
        <code className={cn("wrap-anywhere rounded-sm bg-muted px-1 py-px font-mono text-[0.92em]", live && ARRIVE)} key={s.at}>
          {s.text}
        </code>
      );
    // Punctuation right after a record stays on its line, never starting the next one.
    const next = glued.get(s.at);
    return (
      <span className={cn("whitespace-nowrap", live && ARRIVE)} key={s.at}>
        {renderRef ? renderRef(s.ref) : <AgentRef {...s.ref} />}
        {next}
      </span>
    );
  };
  const glued = new Map<number, string>();
  const segs = raw.flatMap((s, k): Seg[] => {
    const prev = raw[k - 1];
    if (s.t !== "text" || prev?.t !== "ref" || prev.bold !== s.bold) return [s];
    const m = /^[,.;:!?)\]]+/.exec(s.text);
    if (!m) return [s];
    glued.set(prev.at, m[0]);
    const rest = s.text.slice(m[0].length);
    return rest ? [{ ...s, at: s.at + m[0].length, text: rest }] : [];
  });
  // Neighbouring bold runs share one <strong>, so a ref inside bold stays bold.
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < segs.length) {
    const s = segs[i];
    if (!s.bold) {
      out.push(node(s));
      i++;
      continue;
    }
    const run: Seg[] = [];
    while (i < segs.length && segs[i].bold) run.push(segs[i++]);
    out.push(
      <strong className="font-semibold" key={`b${s.at}`}>
        {run.map(node)}
      </strong>,
    );
  }
  return out;
}

/**
 * The live end of the answer: one still stroke, since the words arriving
 * already move. It takes no width, so it never pushes a word onto the next
 * line, and leaving takes nothing with it.
 */
function Caret() {
  return (
    <span aria-hidden className="relative inline-block h-[1lh] w-0 align-top">
      <span className="absolute top-[calc((1lh-1.05em)/2)] left-0.5 h-[1.05em] w-0.5 rounded-full bg-foreground/35" />
    </span>
  );
}

function ActionButton({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<Button aria-label={label} aria-pressed={pressed} className="text-muted-foreground hover:text-foreground" onClick={onClick} size="icon-xs" variant="ghost" />}>
        {children}
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

/** Copy with a check that answers for a moment. */
function CopyButton({ text, onCopy, label = "Copy" }: { text: string; onCopy?: (text: string) => void; label?: string }) {
  const reduce = useReducedMotion();
  const [copied, setCopied] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  React.useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  return (
    <ActionButton
      label={copied ? "Copied" : label}
      onClick={() => {
        navigator.clipboard?.writeText(text).catch(() => {});
        onCopy?.(text);
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 1400);
      }}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="flex"
          exit={{ opacity: 0, scale: reduce ? 1 : 0.7 }}
          initial={{ opacity: 0, scale: reduce ? 1 : 0.7 }}
          key={copied ? "done" : "copy"}
          transition={{ duration: duration.fast, ease: ease.out }}
        >
          {copied ? <CheckIcon className="size-3.5 text-success" variant="stroke" /> : <CopyIcon className="size-3.5" variant="stroke" />}
        </motion.span>
      </AnimatePresence>
    </ActionButton>
  );
}

export interface AgentMessageProps {
  /** The answer, or several text parts of one turn read as one. */
  part: AgentTextPart | AgentTextPart[];
  /** Draws a `[[kind:id]]` record; a plain `AgentRef` chip by default. */
  renderRef?: (ref: AgentRefToken) => React.ReactNode;
  /** The run was stopped before this answer finished. */
  stopped?: boolean;
  /** After it finishes: always shown (the latest answer), on hover (older ones), or none. */
  actions?: "always" | "hover" | "none";
  /** Called with the plain text after it's copied. */
  onCopy?: (text: string) => void;
  /** Shows Retry. */
  onRetry?: () => void;
  /** Shows thumbs up and down. Controlled with `feedback`, or left to the block. */
  onFeedback?: (feedback: AgentFeedback | null) => void;
  feedback?: AgentFeedback | null;
  defaultFeedback?: AgentFeedback | null;
  className?: string;
}

/**
 * An agent's answer as it streams: paragraphs, bold, inline code, lists and
 * record chips. New words fade in where they land and a still caret marks
 * the live end, taking no room, so nothing shifts while it writes. Once it
 * finishes and a beat has passed, copy, feedback and retry fade into a row
 * that was held for them.
 */
export function AgentMessage({ part, renderRef, stopped, actions = "always", onCopy, onRetry, onFeedback, feedback, defaultFeedback = null, className }: AgentMessageProps) {
  const parts = Array.isArray(part) ? part : [part];
  const text = parts.map((p) => p.text).join("\n\n");
  const streaming = parts.some((p) => p.streaming);
  const blocks = React.useMemo(() => parse(text, streaming), [text, streaming]);
  const [rating, setRating] = useControllableState<AgentFeedback | null>({ defaultValue: defaultFeedback, onChange: onFeedback, value: feedback });
  const lastBlock = blocks.at(-1);

  const caretAt = (b: Block, i: number, count: number) => streaming && b === lastBlock && i === count - 1 ? <Caret /> : null;
  // The row waits out the beat after the last word, so the answer lands before anything else asks for attention.
  const phase = useBeat(streaming);
  const done = phase === "idle" || phase === "settled";

  return (
    <div aria-busy={streaming} className={cn("group/msg flex min-w-0 flex-col gap-1", className)}>
      <div className="flex flex-col gap-2.5 text-pretty text-sm leading-relaxed wrap-anywhere">
        {blocks.length === 0 && streaming && (
          <p>
            <Caret />
          </p>
        )}
        {blocks.map((b) => {
          if (b.t === "p")
            return (
              <p key={b.at}>
                {b.lines.map((line, i) => (
                  <React.Fragment key={line.at}>
                    {i > 0 && <br />}
                    <Runs live={streaming} renderRef={renderRef} segs={line.segs} />
                    {caretAt(b, i, b.lines.length)}
                  </React.Fragment>
                ))}
              </p>
            );
          const List = b.t === "ul" ? "ul" : "ol";
          return (
            <List
              className={cn("flex flex-col gap-1 pl-5 marker:text-muted-foreground", b.t === "ul" ? "list-disc" : "list-decimal marker:tabular-nums")}
              key={b.at}
              start={b.t === "ol" ? b.start : undefined}
            >
              {b.items.map((item, i) => (
                <li className="pl-0.5" key={item.at}>
                  <Runs live={streaming} renderRef={renderRef} segs={item.segs} />
                  {caretAt(b, i, b.items.length)}
                </li>
              ))}
            </List>
          );
        })}
      </div>
      {actions !== "none" && (
        // The row is held while the answer streams, so it appears without moving anything.
        <div
          aria-hidden={!done}
          className={cn(
            "-ml-1 flex h-6 items-center gap-0.5 transition-opacity duration-(--duration-base)",
            !done ? "pointer-events-none opacity-0" : actions === "hover" ? "opacity-0 group-focus-within/msg:opacity-100 group-hover/msg:opacity-100" : "opacity-100",
          )}
          inert={!done}
        >
          <CopyButton onCopy={onCopy} text={agentPlainText(text)} />
          {onFeedback && (
            <>
              <ActionButton label="Good answer" onClick={() => setRating(rating === "up" ? null : "up")} pressed={rating === "up"}>
                <ThumbsUpIcon className={cn("size-3.5", rating === "up" && "text-foreground")} variant={rating === "up" ? "fill" : "stroke"} />
              </ActionButton>
              <ActionButton label="Bad answer" onClick={() => setRating(rating === "down" ? null : "down")} pressed={rating === "down"}>
                <ThumbsUpIcon className={cn("size-3.5 rotate-180", rating === "down" && "text-foreground")} variant={rating === "down" ? "fill" : "stroke"} />
              </ActionButton>
            </>
          )}
          {onRetry && (
            <ActionButton label="Retry" onClick={onRetry}>
              <RotateCcwIcon className="size-3.5" variant="stroke" />
            </ActionButton>
          )}
          {stopped && <span className="ml-1.5 text-muted-foreground text-xs">Stopped</span>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The person's own message                                            */
/* ------------------------------------------------------------------ */

/** Long file names lose their middle, so the extension and version stay readable. */
function middle(name: string, max = 30) {
  if (name.length <= max) return name;
  const tail = Math.min(12, Math.floor(max / 2.5));
  return `${name.slice(0, max - tail - 1).trimEnd()}…${name.slice(-tail)}`;
}

// Opening the editor puts the cursor after the last word.
const focusAtEnd = (el: HTMLTextAreaElement | null) => {
  if (!el) return;
  el.focus({ preventScroll: true });
  el.setSelectionRange(el.value.length, el.value.length);
};

export interface AgentUserMessageProps {
  text: string;
  /** Attached file names, shown as chips above the message. */
  files?: string[];
  /** Shows their avatar beside the message. */
  author?: string;
  /** Shows Edit; called with the new text once saved. */
  onEdit?: (text: string) => void;
  onCopy?: (text: string) => void;
  className?: string;
}

/**
 * What the person asked, on the right, with any files above it. Copy and
 * Edit show on hover; Edit turns the bubble into a field in place: Enter
 * saves (Shift+Enter for a new line), Esc puts it back.
 */
export function AgentUserMessage({ text, files, author, onEdit, onCopy, className }: AgentUserMessageProps) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(text);
  const editButton = React.useRef<HTMLButtonElement>(null);

  const close = (save: boolean) => {
    const clean = draft.trim();
    if (save && clean && clean !== text) onEdit?.(clean);
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus({ preventScroll: true }));
  };

  return (
    <div className={cn("group/msg ml-auto flex w-full min-w-0 items-start justify-end gap-2", className)}>
      <div className="flex min-w-0 max-w-[min(85%,36rem)] flex-col items-end gap-1">
        {files && files.length > 0 && (
          <ul aria-label="Attached files" className="flex max-w-full flex-wrap justify-end gap-1">
            {files.map((f) => (
              <li className="flex h-7 min-w-0 max-w-full items-center gap-1.5 rounded-lg border bg-card pr-2 pl-1.5 text-xs" key={f} title={f}>
                <FileIcon name={f} />
                <span className="truncate">{middle(f)}</span>
              </li>
            ))}
          </ul>
        )}
        {editing ? (
          <form
            className="flex w-[min(36rem,100%)] flex-col gap-1.5"
            onSubmit={(event) => {
              event.preventDefault();
              close(true);
            }}
          >
            <Textarea
              aria-label="Edit message"
              className="min-h-10 bg-card"
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  event.stopPropagation();
                  close(false);
                } else if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  close(true);
                }
              }}
              ref={focusAtEnd}
              value={draft}
            />
            <div className="flex justify-end gap-1.5">
              <Button onClick={() => close(false)} size="xs" type="button" variant="ghost">
                Cancel
              </Button>
              <Button disabled={!draft.trim() || draft.trim() === text} size="xs" type="submit" variant="secondary">
                Save
              </Button>
            </div>
          </form>
        ) : (
          <p className="whitespace-pre-wrap text-pretty rounded-2xl rounded-br-md bg-muted px-3 py-2 text-sm leading-relaxed wrap-anywhere">{text}</p>
        )}
        {!editing && (
          <div className="-mr-1 flex h-6 items-center gap-0.5 opacity-0 transition-opacity duration-(--duration-base) group-focus-within/msg:opacity-100 group-hover/msg:opacity-100">
            <CopyButton onCopy={onCopy} text={text} />
            {onEdit && (
              <Tooltip>
                <TooltipTrigger
                  render={
                    <Button
                      aria-label="Edit"
                      className="text-muted-foreground hover:text-foreground"
                      onClick={() => {
                        setDraft(text);
                        setEditing(true);
                      }}
                      ref={editButton}
                      size="icon-xs"
                      variant="ghost"
                    />
                  }
                >
                  <PencilIcon className="size-3.5" />
                </TooltipTrigger>
                <TooltipContent>Edit</TooltipContent>
              </Tooltip>
            )}
          </div>
        )}
      </div>
      {/* Level with the bubble, below any file chips (h-7 plus the gap). */}
      {author && <GradientAvatar className={files?.length ? "mt-[2.125rem]" : "mt-0.5"} name={author} size="sm" />}
    </div>
  );
}
