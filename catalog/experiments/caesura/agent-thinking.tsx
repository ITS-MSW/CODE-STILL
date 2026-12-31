"use client";

import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ChevronRightIcon, RotateCcwIcon, SquareIcon } from "@/components/base/icons";
import type { AgentThinkingProps } from "@/components/blocks/agent-thinking";
import { sample } from "@/catalog/previews/sample";
import type { PreviewProps } from "@/catalog/types";
import { agentRunSteps, useScriptedRun, worstAgentRunScript } from "@/demo/agent-run";
import { useControllableState } from "@/hooks/use-controllable-state";
import { formatElapsed, useElapsed } from "@/hooks/use-elapsed";
import type { AgentThinkingPart } from "@/lib/agent";
import { caesura, useBeat } from "@/lib/caesura";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

/** One slow breath of the ‖, in seconds: long enough to read as calm, not as loading. */
const BREATH = 2.4;
/** How far each stroke drifts out at the top of a breath, in px. */
const DRIFT = 1.25;

/**
 * The ‖ that says "working" without a spinner: two short strokes whose gap
 * opens and closes slowly while `breathing`. When it stops they come to
 * rest together, with the settle curve. Pauses while off screen; with
 * reduced motion it breathes in opacity only.
 */
export function BreathingMark({ breathing, className }: { breathing: boolean; className?: string }) {
  const reduce = useReducedMotion();
  const box = React.useRef<HTMLSpanElement>(null);
  const seen = useInView(box);
  const live = breathing && seen;
  const loop = { duration: BREATH, ease: ease.inOut, repeat: Infinity };
  const stroke = (side: -1 | 1) =>
    live
      ? reduce
        ? { animate: { opacity: [1, 0.45, 1], x: 0 }, transition: loop }
        : { animate: { opacity: 1, x: [0, side * DRIFT, 0] }, transition: loop }
      : { animate: { opacity: 1, x: 0 }, transition: reduce ? { duration: 0 } : caesura.settle };
  return (
    <span aria-hidden className={cn("inline-flex size-3.5 shrink-0 items-center justify-center gap-0.5", className)} ref={box}>
      <motion.span className="h-2.5 w-0.5 rounded-full bg-current" initial={false} {...stroke(-1)} />
      <motion.span className="h-2.5 w-0.5 rounded-full bg-current" initial={false} {...stroke(1)} />
    </span>
  );
}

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
  React.useLayoutEffect(() => {
    const el = box.current;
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

/**
 * Agent Thinking in the Caesura language. While it thinks, a ‖ breathes
 * beside "Thinking" and a live count, with the newest thought beneath.
 * When it stops, the count lands and holds for one beat, the ‖ comes to
 * rest, then the line settles into "Thought for 4.2s", which opens to the
 * full reasoning. Same props as AgentThinking.
 */
export function AgentThinkingTrial({ part, open: openProp, defaultOpen = false, onOpenChange, className }: AgentThinkingProps) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useControllableState({ defaultValue: defaultOpen, onChange: onOpenChange, value: openProp });
  const elapsed = useElapsed(part.startedAt, part.endedAt);
  const live = part.streaming;
  const phase = useBeat(live);
  // Thinking, or holding its final count for the beat: the line still reads as the live one.
  const thinking = phase === "active" || phase === "beat";
  const hasText = part.text.trim().length > 0;
  const latest = thinking ? latestThought(part.text) : null;
  const panelId = React.useId();
  const panel = React.useRef<HTMLDivElement>(null);
  const follow = React.useRef(true);
  const shown = open && hasText;

  const text = part.text;
  React.useEffect(() => {
    const el = panel.current;
    if (el && live && follow.current && text) el.scrollTop = el.scrollHeight;
  }, [text, live]);

  const settle = reduce ? { duration: duration.fast, ease: ease.out } : caesura.settle;
  const fold = reduce ? { opacity: 0 } : { height: 0, opacity: 0 };
  const lift = reduce ? 0 : 4;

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
        <BreathingMark breathing={phase === "active"} className={cn("transition-opacity duration-(--duration-base)", !thinking && "opacity-50")} />
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span
            animate={{ opacity: 1, y: 0 }}
            className="flex min-w-0 items-center gap-1.5 tabular-nums"
            exit={{ opacity: 0, transition: { duration: duration.fast * 0.7 }, y: -lift }}
            initial={{ opacity: 0, y: lift }}
            key={thinking ? "thinking" : "thought"}
            transition={settle}
          >
            {thinking ? (
              <>
                Thinking
                {/* The count lands in ink as thinking stops, and holds there for the beat. */}
                <span className={cn("transition-colors duration-(--duration-fast)", phase === "beat" ? "text-foreground" : "text-subtle-foreground")}>{formatElapsed(elapsed)}</span>
              </>
            ) : (
              <>Thought for {formatElapsed(elapsed)}</>
            )}
          </motion.span>
        </AnimatePresence>
        {hasText && (
          // Glides to the new end of the label as the words change, instead of jumping there.
          <motion.span className="flex shrink-0" layout={reduce ? false : "position"} transition={settle}>
            <ChevronRightIcon
              aria-hidden
              className={cn(
                "size-3.5 opacity-0 transition-[opacity,rotate] duration-(--duration-base) group-hover/think:opacity-100 group-focus-visible/think:opacity-100 motion-reduce:transition-opacity [@media(hover:none)]:opacity-100",
                shown && "rotate-90 opacity-100",
              )}
              variant="stroke"
            />
          </motion.span>
        )}
      </button>
      <span className="sr-only" role="status">
        {phase === "settled" ? `Thought for ${formatElapsed(elapsed)}` : ""}
      </span>

      <AnimatePresence initial={false}>
        {latest && !shown && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={fold} initial={fold} key="latest" transition={settle}>
            <div className="pl-5">
              <LatestLine at={latest.at} text={latest.text} />
            </div>
          </motion.div>
        )}
        {shown && (
          <motion.div animate={{ height: "auto", opacity: 1 }} className="overflow-hidden" exit={fold} id={panelId} initial={fold} key="full" transition={settle}>
            <div
              className="mt-0.5 max-h-72 overflow-y-auto overscroll-contain whitespace-pre-wrap text-pretty pl-5 text-muted-foreground text-sm leading-relaxed wrap-anywhere"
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

const THINKING = agentRunSteps(["thinking"]);
const WORST = agentRunSteps(["thinking"], worstAgentRunScript);

/** The trial beside the current preview: the same scripted run, with Replay and Stop. */
export function AgentThinkingTrialDemo({ data = "demo" }: Partial<PreviewProps>) {
  const { run, playing, play, stop } = useScriptedRun(sample(data, THINKING, WORST));
  const thought = run.parts.find((p): p is AgentThinkingPart => p.kind === "thinking");
  return (
    <div className="flex min-h-52 w-full max-w-lg flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={playing ? stop : play} size="xs" variant="ghost">
          {playing ? <SquareIcon className="size-3" variant="fill" /> : <RotateCcwIcon className="size-3" variant="stroke" />}
          {playing ? "Stop" : "Replay"}
        </Button>
      </div>
      {thought && <AgentThinkingTrial part={thought} />}
    </div>
  );
}
