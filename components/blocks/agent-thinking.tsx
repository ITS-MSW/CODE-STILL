"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { ContentSwap } from "@/components/base/content-swap";
import { ChevronRightIcon } from "@/components/base/icons";
import { useControllableState } from "@/hooks/use-controllable-state";
import { formatElapsed, useElapsed } from "@/hooks/use-elapsed";
import type { AgentThinkingPart } from "@/lib/agent";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** Light passing over muted text, left to right; plain muted text with reduced motion. */
const SHIMMER =
  "animate-skeleton bg-[linear-gradient(90deg,var(--color-muted-foreground)_30%,var(--color-foreground)_50%,var(--color-muted-foreground)_70%)] bg-size-[200%_100%] bg-clip-text text-transparent motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-muted-foreground";

/** The sentence being written now, with where it starts, so a new one can swap in. */
function latestThought(text: string): { at: number; text: string } | null {
  const re = /[^.!?\n]+(?:[.!?]+|$)/g;
  let last: { at: number; text: string } | null = null;
  for (let m = re.exec(text); m; m = re.exec(text)) {
    const clean = m[0].trim();
    if (clean) last = { at: m.index, text: clean };
  }
  return last;
}

/** One line that always shows its newest words: when it runs long, the start slips away under a fade. */
function LatestLine({ text, at }: { text: string; at: number }) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLDivElement>(null);
  const [over, setOver] = React.useState(false);
  // Measured as words arrive, before paint, so the line never flashes at the wrong end.
  React.useLayoutEffect(() => {
    const el = box.current;
    // The words' own width, not scrollWidth: once pinned to the end they overflow leftwards, which doesn't scroll.
    const widest = el ? Math.max(0, ...Array.from(el.children, (c) => (c as HTMLElement).offsetWidth)) : 0;
    if (el) setOver(text.length > 0 && widest > el.clientWidth + 1);
  }, [text]);
  return (
    <div
      className={cn(
        "relative flex h-5 overflow-hidden whitespace-nowrap text-muted-foreground text-xs leading-5",
        over && "justify-end mask-[linear-gradient(to_right,transparent,black_2.5rem)]",
      )}
      ref={box}
    >
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          animate={{ opacity: 1, y: 0 }}
          className="shrink-0"
          exit={{ opacity: 0, transition: { duration: duration.fast * 0.7 }, y: reduce ? 0 : -6 }}
          initial={{ opacity: 0, y: reduce ? 0 : 6 }}
          key={at}
          transition={{ duration: duration.base, ease: ease.out }}
        >
          {text}
        </motion.span>
      </AnimatePresence>
    </div>
  );
}

export interface AgentThinkingProps {
  part: AgentThinkingPart;
  /** Whether the full reasoning shows. Left to the block when not given. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
}

/**
 * What the agent is turning over before it acts. While it thinks: one
 * calm "Thinking" line with a live count and its newest thought beneath.
 * Once done it folds to "Thought for 4.2s", which opens to the full
 * reasoning. It can be opened while thinking too, and follows the text.
 */
export function AgentThinking({ part, open: openProp, defaultOpen = false, onOpenChange, className }: AgentThinkingProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useControllableState({ defaultValue: defaultOpen, onChange: onOpenChange, value: openProp });
  const elapsed = useElapsed(part.startedAt, part.endedAt);
  const live = part.streaming;
  const hasText = part.text.trim().length > 0;
  const latest = live ? latestThought(part.text) : null;
  const panelId = React.useId();
  const panel = React.useRef<HTMLDivElement>(null);
  const follow = React.useRef(true);
  const shown = open && hasText;

  // While it's open and still thinking, keep the newest line in view unless they scrolled up.
  const text = part.text;
  React.useEffect(() => {
    const el = panel.current;
    if (el && live && follow.current && text) el.scrollTop = el.scrollHeight;
  }, [text, live]);

  const swap = { duration: duration.base, ease: ease.out };
  const fold = reduce ? { opacity: 0 } : { height: 0, opacity: 0 };

  return (
    <div className={cn("flex min-w-0 flex-col", className)}>
      <button
        aria-controls={hasText ? panelId : undefined}
        aria-expanded={hasText ? shown : undefined}
        className="focus-ring group/think -mx-1.5 flex h-7 w-fit max-w-full items-center gap-1.5 rounded-md px-1.5 text-muted-foreground text-sm transition-colors duration-(--duration-fast) enabled:hover:text-foreground disabled:cursor-default"
        disabled={!hasText}
        onClick={() => setOpen(!open)}
        type="button"
      >
        <ContentSwap className="flex items-center gap-1.5" id={live ? "live" : "done"}>
          {live ? (
            <>
              <span className={SHIMMER}>Thinking</span>
              <span className="text-subtle-foreground tabular-nums">{formatElapsed(elapsed)}</span>
            </>
          ) : (
            <span className="tabular-nums">Thought for {formatElapsed(elapsed)}</span>
          )}
        </ContentSwap>
        {hasText && (
          <ChevronRightIcon
            aria-hidden
            className={cn("size-3.5 shrink-0 transition-transform duration-(--duration-base) motion-reduce:transition-none", shown && "rotate-90")}
            variant="stroke"
          />
        )}
      </button>

      <AnimatePresence initial={false}>
        {latest && !shown && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={fold} initial={fold} key="latest" transition={swap}>
            <div className="ml-0.5 border-l pl-3">
              <LatestLine at={latest.at} text={latest.text} />
            </div>
          </motion.div>
        )}
        {shown && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={fold} id={panelId} initial={fold} key="full" transition={swap}>
            <div
              className="mt-0.5 ml-0.5 max-h-72 overflow-y-auto overscroll-contain whitespace-pre-wrap text-pretty border-l pl-3 text-muted-foreground text-sm leading-relaxed wrap-anywhere"
              onScroll={(event) => {
                const el = event.currentTarget;
                follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24;
              }}
              ref={panel}
            >
              {part.text.trim()}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
