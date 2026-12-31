"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { CaesuraButton } from "@/components/base/caesura-button";
import { CircleCheckIcon, CircleXIcon, HandIcon, type Icon, SquareIcon, Undo2Icon } from "@/components/base/icons";
import { Kbd, KbdGroup } from "@/components/base/kbd";
import { StatusPill } from "@/components/base/status-pill";
import { Textarea } from "@/components/base/textarea";
import { AgentRef, type AgentRefToken } from "@/components/blocks/agent-message";
import { useControllableState } from "@/hooks/use-controllable-state";
import type { AgentApprovalPart } from "@/lib/agent";
import { caesura } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Where the card stands: the part's own state, or stopped when the run ended before anyone decided. */
export type AgentApprovalState = AgentApprovalPart["state"] | "stopped";

export interface AgentApprovalProps {
  part: AgentApprovalPart;
  /** Who or what it reaches: recipients, the records it changes. Drawn as record chips. */
  targets?: AgentRefToken[];
  /** Draws a target; a plain `AgentRef` chip by default. */
  renderRef?: (ref: AgentRefToken) => React.ReactNode;
  /** The text that will go, for a host that keeps edits. Starts from `part.preview`. */
  draft?: string;
  defaultDraft?: string;
  onDraftChange?: (draft: string) => void;
  /** Lets the draft be changed before approving. On by default. */
  editable?: boolean;
  /** Runs after the breath, with the text as approved and whether it was edited. */
  onApprove?: (draft: string, edited: boolean) => void;
  onDecline?: () => void;
  /** The run ended while this waited: nothing was decided. */
  stopped?: boolean;
  /** How long Approve breathes before it acts, in ms. Press again or Escape to stop it. */
  breath?: number;
  /** The tile's icon while it waits. */
  icon?: Icon;
  className?: string;
}

const NO_TARGETS: AgentRefToken[] = [];
/** Targets shown before the rest fold into "+N". */
const FIRST_TARGETS = 6;
const isMac = () => typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

const PILL: Record<AgentApprovalState, { tone: "amber" | "green" | "gray"; label: string }> = {
  approved: { label: "Approved", tone: "green" },
  declined: { label: "Declined", tone: "gray" },
  stopped: { label: "Stopped", tone: "gray" },
  waiting: { label: "Waiting", tone: "amber" },
};

/**
 * What the agent wants to do that leaves the building, held until someone
 * says yes. It names the action and who or what it reaches, and shows the
 * draft that will go, editable in place. Approve breathes before it acts
 * (press again or Escape to stop), Decline sends nothing. Mod+Enter
 * approves from the draft, Escape leaves the draft for the buttons. Once
 * decided the buttons fold away and the card settles, without a bounce,
 * into what went.
 */
export function AgentApproval({
  part,
  targets = NO_TARGETS,
  renderRef,
  draft: draftProp,
  defaultDraft,
  onDraftChange,
  editable = true,
  onApprove,
  onDecline,
  stopped,
  breath = 1200,
  icon: WaitIcon = HandIcon,
  className,
}: AgentApprovalProps) {
  const reduce = useReducedMotion();
  const titleId = React.useId();
  const draftId = React.useId();
  const [draft, setDraft] = useControllableState({ defaultValue: defaultDraft ?? part.preview, onChange: onDraftChange, value: draftProp });
  // Decided here before the host has caught up, so the card settles at once without a host.
  const [local, setLocal] = React.useState<"approved" | "declined" | null>(null);
  const [allTargets, setAllTargets] = React.useState(false);
  const approveBox = React.useRef<HTMLSpanElement>(null);
  const field = React.useRef<HTMLTextAreaElement>(null);
  const card = React.useRef<HTMLElement>(null);
  // The buttons fold away once decided, so focus lands on the card instead of the page.
  const settle = (outcome: "approved" | "declined") => {
    setLocal(outcome);
    requestAnimationFrame(() => card.current?.focus({ preventScroll: true }));
  };

  const state: AgentApprovalState = part.state !== "waiting" ? part.state : (local ?? (stopped ? "stopped" : "waiting"));
  const waiting = state === "waiting";
  const edited = draft !== part.preview;
  const empty = !draft.trim();
  const shownTargets = allTargets ? targets : targets.slice(0, FIRST_TARGETS);
  const hidden = targets.length - shownTargets.length;
  const pill = PILL[state];
  const TileIcon = state === "approved" ? CircleCheckIcon : state === "declined" ? CircleXIcon : state === "stopped" ? SquareIcon : WaitIcon;

  // Mod+Enter presses Approve as a click would, so the breath and its Escape work the same.
  const pressApprove = () => {
    const button = approveBox.current?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    if (!button) return;
    button.focus({ preventScroll: true });
    button.click();
  };

  return (
    <article
      aria-labelledby={titleId}
      className={cn(
        "flex w-full min-w-0 flex-col rounded-xl border bg-card text-card-foreground outline-none",
        className,
      )}
      data-slot="agent-approval"
      data-state={state}
      ref={card}
      tabIndex={-1}
    >
      <header className="flex items-start gap-2.5 px-3 pt-3 pb-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-(--duration-base)",
            state === "approved" ? "bg-success/12 text-success" : state === "waiting" ? "bg-muted text-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              animate={{ opacity: 1, scale: 1 }}
              className="flex"
              exit={{ opacity: 0, scale: reduce ? 1 : 0.9, transition: { duration: duration.fast * 0.7 } }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.9 }}
              key={state}
              transition={reduce ? { duration: duration.fast } : caesura.settle}
            >
              <TileIcon aria-hidden className={state === "stopped" ? "size-3" : "size-4"} variant={state === "stopped" ? "fill" : undefined} />
            </motion.span>
          </AnimatePresence>
        </span>
        <h3 className="line-clamp-2 min-w-0 flex-1 text-pretty pt-1 font-medium text-sm leading-5 wrap-anywhere" id={titleId} title={part.action}>
          {part.action}
        </h3>
        <span className="flex shrink-0 items-center gap-1 pt-1" role="status">
          {/* While it waits, Reset already says the draft was changed; once decided the record keeps it. */}
          {edited && !waiting && state !== "declined" && (
            <StatusPill className="max-sm:hidden" variant="outline">
              Edited
            </StatusPill>
          )}
          <StatusPill live={waiting} tone={pill.tone}>
            {pill.label}
          </StatusPill>
        </span>
      </header>

      {targets.length > 0 && (
        <ul aria-label="Reaches" className="flex min-w-0 flex-wrap items-center gap-1 px-3 pb-2 sm:pl-12.5">
          {shownTargets.map((t) => (
            <li className="min-w-0 max-w-full" key={`${t.kind}:${t.id}`}>
              {renderRef ? renderRef(t) : <AgentRef {...t} />}
            </li>
          ))}
          {hidden > 0 && (
            <li>
              <button
                className="focus-ring inline-flex h-5 items-center rounded-md px-1.5 text-muted-foreground text-xs tabular-nums transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
                onClick={() => setAllTargets(true)}
                type="button"
              >
                +{hidden}
              </button>
            </li>
          )}
        </ul>
      )}

      <div className="px-3 pb-3 sm:pl-12.5">
        {waiting && editable ? (
          <Textarea
            aria-label="Draft"
            className="min-h-0 bg-sunken leading-relaxed"
            id={draftId}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
                event.preventDefault();
                pressApprove();
              } else if (event.key === "Escape") {
                // Out of the draft to the buttons; a host's Escape (stop the run) waits for the next press.
                event.preventDefault();
                event.stopPropagation();
                approveBox.current?.querySelector<HTMLButtonElement>("button")?.focus({ preventScroll: true });
              }
            }}
            ref={field}
            value={draft}
          />
        ) : (
          <Settled state={state} text={draft} />
        )}
      </div>

      <AnimatePresence initial={false}>
        {waiting && (
          <motion.div
            animate={{ height: "auto", opacity: 1 }}
            className="overflow-hidden"
            exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            key="actions"
            transition={{ duration: duration.base, ease: ease.out }}
          >
            <div className="flex items-center gap-1.5 px-3 pb-3">
              <AnimatePresence initial={false}>
                {edited && editable && (
                  <motion.span
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: duration.instant } }}
                    initial={{ opacity: 0 }}
                    key="reset"
                    transition={{ duration: duration.fast, ease: ease.out }}
                  >
                    <Button
                      className="text-muted-foreground"
                      onClick={() => {
                        setDraft(part.preview);
                        field.current?.focus({ preventScroll: true });
                      }}
                      size="xs"
                      variant="ghost"
                    >
                      <Undo2Icon variant="stroke" />
                      Reset
                    </Button>
                  </motion.span>
                )}
              </AnimatePresence>
              <span className="ms-auto flex items-center gap-1.5">
                {editable && (
                  <KbdGroup aria-hidden className="me-1 max-sm:hidden">
                    <Kbd suppressHydrationWarning>{isMac() ? "⌘" : "Ctrl"}</Kbd>
                    <Kbd>↵</Kbd>
                  </KbdGroup>
                )}
                <Button
                  onClick={() => {
                    settle("declined");
                    onDecline?.();
                  }}
                  size="sm"
                  variant="outline"
                >
                  Decline
                </Button>
                <span className="flex" ref={approveBox}>
                  <CaesuraButton
                    breath={breath}
                    disabled={empty}
                    done="Approved"
                    onAct={() => {
                      settle("approved");
                      onApprove?.(draft, edited);
                    }}
                    pending="Approving"
                    size="sm"
                  >
                    Approve
                  </CaesuraButton>
                </span>
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

/**
 * The draft once decided: quieter, and held to a few lines with a way to
 * read the rest. What went stays near full strength; what never went fades.
 */
function Settled({ state, text }: { state: AgentApprovalState; text: string }) {
  const box = React.useRef<HTMLParagraphElement>(null);
  const [long, setLong] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  // Measured while clamped, so the toggle shows only when there is more to read.
  React.useLayoutEffect(() => {
    const el = box.current;
    if (el && !open) setLong(text.length > 0 && el.scrollHeight > el.clientHeight + 1);
  }, [text, open]);
  const went = state === "approved";
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <p
        className={cn(
          "w-full whitespace-pre-wrap text-pretty rounded-md border border-transparent bg-sunken px-2.5 py-1.5 text-sm leading-relaxed wrap-anywhere transition-colors duration-(--duration-base)",
          went ? "text-foreground/80" : "text-muted-foreground",
          !open && "line-clamp-4",
        )}
        ref={box}
      >
        {text}
      </p>
      {(long || open) && (
        <Button className="-ms-1.5 text-muted-foreground" onClick={() => setOpen((o) => !o)} size="xs" variant="ghost">
          {open ? "Less" : "More"}
        </Button>
      )}
    </div>
  );
}
