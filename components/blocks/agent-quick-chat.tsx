"use client";

import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { Button } from "@/components/base/button";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/base/drawer";
import { MaximizeIcon, SparklesIcon, XIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/base/popover";
import { Tooltip, TooltipContent, TooltipShortcut, TooltipTrigger } from "@/components/base/tooltip";
import { type AgentComposerMessage, AgentComposer } from "@/components/blocks/agent-composer";
import { AgentMessage } from "@/components/blocks/agent-message";
import { AgentThinking } from "@/components/blocks/agent-thinking";
import { AgentToolCalls, groupAgentParts } from "@/components/blocks/agent-tool-calls";
import { useControllableState } from "@/hooks/use-controllable-state";
import { isTypingTarget } from "@/hooks/use-theme-hotkey";
import type { AgentRun } from "@/lib/agent";
import { duration, ease } from "@/lib/motion";
import type { DepthGuess, DepthGuesser, DepthId, DepthSource } from "@/lib/agent-depth";
import { cn } from "@/lib/utils";

export interface AgentQuickChatProps {
  /** Sends the prompt, with how deeply to think when `sources` is given. The host starts a run and streams it back through `run`. */
  onSend: (text: string, depth?: DepthGuess) => void;
  /** What the agent can read. Given, the box sets how deeply it thinks as you type. */
  sources?: readonly DepthSource[];
  /** Replaces the keyword guess, say with a model's. */
  guessDepth?: DepthGuesser;
  /** The deepest it may think. */
  maxDepth?: DepthId;
  /** The reply being streamed, or the last one. */
  run?: AgentRun;
  /** Stops the run while it streams. Escape in the box stops too. */
  onStop?: () => void;
  /** Opens the full chat with this run. Without it, the panel has no expand button. */
  onExpand?: (run?: AgentRun) => void;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The key that opens and closes it with ⌘ or Ctrl. `null` for none. */
  shortcut?: string | null;
  /** The trigger's name. */
  label?: string;
  placeholder?: string;
  /** Ready prompts, one line of chips, shown only while nothing was asked yet. */
  suggestions?: string[];
  /** An icon-only trigger, for a top bar. The label stays its accessible name. */
  compact?: boolean;
  /** Where the panel opens from the trigger on wide screens. */
  side?: "top" | "bottom";
  className?: string;
}

const NO_SUGGESTIONS: string[] = [];

const subscribeWide = (onChange: () => void) => {
  const query = window.matchMedia("(min-width: 40rem)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

/** A popover from the sm breakpoint up, a bottom sheet below it and on the server. */
function useWide() {
  return React.useSyncExternalStore(
    subscribeWide,
    () => window.matchMedia("(min-width: 40rem)").matches,
    () => false,
  );
}

function Enter({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  return (
    <motion.div animate={{ opacity: 1, y: 0 }} className="min-w-0" initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} transition={{ duration: duration.base, ease: ease.out }}>
      {children}
    </motion.div>
  );
}

/**
 * A small ask-the-agent panel for any page. The trigger, or ⌘J (Ctrl J),
 * opens it above the trigger's end; on phones it is a bottom sheet. One
 * prompt and its streamed reply: thinking, tool calls and the answer, drawn
 * with the agent blocks. It never fetches: `onSend` hands the prompt to the
 * host, which streams `run` back. "Open full chat" passes the run to
 * `onExpand`. Escape closes and focus returns to the trigger.
 */
export function AgentQuickChat({
  onSend,
  sources,
  guessDepth,
  maxDepth,
  run,
  onStop,
  onExpand,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  shortcut = "j",
  label = "Ask the agent",
  placeholder = "Ask anything",
  suggestions = NO_SUGGESTIONS,
  compact = false,
  side = "top",
  className,
}: AgentQuickChatProps) {
  const wide = useWide();
  const [open, setOpen] = useControllableState({ defaultValue: defaultOpen, onChange: onOpenChange, value: openProp });
  const [asked, setAsked] = React.useState<string | null>(null);
  const [draft, setDraft] = React.useState("");
  const input = React.useRef<HTMLTextAreaElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const scroller = React.useRef<HTMLDivElement>(null);
  const focusInput = React.useCallback(() => input.current, []);

  const busy = !!asked && (!run || !run.stop);
  const live = busy && (!run || run.parts.length === 0);
  const groups = React.useMemo(() => (run ? groupAgentParts(run.parts) : []), [run]);
  const stopped = run?.stop === "stopped";
  const lastText = run?.parts.findLast((p) => p.kind === "text")?.id;
  const fresh = !asked && !run?.parts.length;

  // ⌘J anywhere opens it; inside the panel it closes it. Fields elsewhere keep the key.
  React.useEffect(() => {
    if (!shortcut) return;
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.altKey || event.shiftKey || event.repeat) return;
      if (event.key.toLowerCase() !== shortcut.toLowerCase()) return;
      const inside = event.target instanceof Node && panel.current?.contains(event.target);
      if (!inside && isTypingTarget(event.target)) return;
      event.preventDefault();
      setOpen(!open);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [shortcut, open, setOpen]);

  // Keep the newest words in view while the reply streams, unless the reader scrolled up.
  React.useEffect(() => {
    const el = scroller.current;
    if (!el || !busy) return;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 48) el.scrollTop = el.scrollHeight;
  });

  const send = (message: AgentComposerMessage) => {
    setAsked(message.text);
    onSend(message.text, message.depth ? { depth: message.depth, sources: message.sources ?? [] } : undefined);
  };

  const shortcutLabel = shortcut ? shortcut.toUpperCase() : null;
  const triggerContent = (
    <>
      <SparklesIcon />
      {!compact && <span>{label}</span>}
      {!compact && shortcutLabel && (
        <Kbd aria-hidden className="ms-1 hidden sm:inline-flex">
          ⌘{shortcutLabel}
        </Kbd>
      )}
    </>
  );
  const triggerProps = {
    "aria-keyshortcuts": shortcutLabel ? `Meta+${shortcutLabel} Control+${shortcutLabel}` : undefined,
    "aria-label": compact ? label : undefined,
    className: compact ? undefined : "rounded-full",
    size: compact ? ("icon-sm" as const) : ("lg" as const),
    variant: compact ? ("ghost" as const) : ("outline" as const),
  };

  // The compact trigger shows its name, and the shortcut, in the library's tooltip.
  const withTip = (trigger: React.ReactElement) =>
    compact ? (
      <Tooltip>
        <TooltipTrigger render={trigger} />
        <TooltipContent>
          {label}
          {shortcutLabel && <TooltipShortcut>⌘{shortcutLabel}</TooltipShortcut>}
        </TooltipContent>
      </Tooltip>
    ) : (
      trigger
    );

  const body = (
    <div className="flex min-h-0 flex-1 flex-col" data-slot="agent-quick-chat-panel" ref={panel}>
      {wide ? <PopoverTitle className="sr-only">{label}</PopoverTitle> : <DrawerTitle className="sr-only">{label}</DrawerTitle>}
      {(wide || (onExpand && !fresh)) && (
        <div className="flex h-9 shrink-0 items-center justify-end gap-0.5 px-1.5 pt-1">
          {onExpand && !fresh && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button aria-label="Open full chat" onClick={() => onExpand(run)} size="icon-sm" variant="ghost">
                    <MaximizeIcon />
                  </Button>
                }
              />
              <TooltipContent>Open full chat</TooltipContent>
            </Tooltip>
          )}
          {wide && (
            <Tooltip>
              <TooltipTrigger
                render={
                  <PopoverClose aria-label="Close" render={<Button size="icon-sm" variant="ghost" />}>
                    <XIcon variant="stroke" />
                  </PopoverClose>
                }
              />
              <TooltipContent>
                Close <TooltipShortcut>Esc</TooltipShortcut>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      )}

      {!fresh && (
        <div aria-busy={busy} aria-live="polite" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-3" ref={scroller}>
          <div className="flex flex-col gap-2 text-sm">
            {asked && (
              <p className="ms-auto max-w-[85%] whitespace-pre-wrap text-pretty wrap-anywhere rounded-2xl rounded-br-md bg-secondary px-3 py-1.5" key={asked}>
                {asked}
              </p>
            )}
            {live && (
              <span className="flex h-7 items-center">
                <BreathingMark className="text-muted-foreground" label="Starting" />
              </span>
            )}
            {stopped && !run?.parts.length && <p className="flex h-7 items-center text-muted-foreground text-xs">Stopped</p>}
            {groups.map((group) => (
              <Enter key={group.id}>
                {group.kind === "tools" ? (
                  <AgentToolCalls tools={group.tools} />
                ) : group.kind === "thinking" ? (
                  <AgentThinking part={group} />
                ) : group.kind === "text" ? (
                  <AgentMessage actions={group.id === lastText && !busy ? "always" : "none"} part={group} stopped={stopped && group.id === lastText} />
                ) : group.kind === "approval" && onExpand ? (
                  <Button onClick={() => onExpand(run)} size="sm" variant="secondary">
                    Review {group.action}
                  </Button>
                ) : null}
              </Enter>
            ))}
          </div>
        </div>
      )}

      <div className={cn("flex shrink-0 flex-col gap-2 px-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]", !wide && fresh && "pt-3")}>
        {fresh && suggestions.length > 0 && (
          <ul aria-label="Suggestions" className="scrollbar-none -m-1 flex gap-1.5 overflow-x-auto overflow-y-hidden p-1">
            {suggestions.map((s) => (
              <li className="min-w-0 max-w-64 shrink-0" key={s}>
                <button
                  className="focus-ring flex h-7 max-w-full items-center rounded-full bg-muted px-3 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
                  onClick={() => {
                    setDraft(s);
                    input.current?.focus();
                  }}
                  title={s}
                  type="button"
                >
                  <span className="truncate">{s}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <AgentComposer
          busy={busy}
          depthSources={sources}
          guessDepth={guessDepth}
          inputRef={input}
          label={label}
          maxDepth={maxDepth}
          maxHeight={120}
          onSend={send}
          onStop={onStop}
          onTextChange={setDraft}
          placeholder={placeholder}
          text={draft}
        />
      </div>
    </div>
  );

  return (
    <div className={cn("inline-flex", className)} data-slot="agent-quick-chat">
      {wide ? (
        <Popover onOpenChange={(next) => setOpen(next)} open={open}>
          {withTip(<PopoverTrigger render={<Button {...triggerProps} />}>{triggerContent}</PopoverTrigger>)}
          <PopoverContent align="end" className="flex max-h-[min(34rem,var(--available-height))] w-[26rem] flex-col p-0" initialFocus={focusInput} side={side} sideOffset={8}>
            {body}
          </PopoverContent>
        </Popover>
      ) : (
        <Drawer onOpenChange={(next) => setOpen(next)} open={open}>
          {withTip(<DrawerTrigger render={<Button {...triggerProps} />}>{triggerContent}</DrawerTrigger>)}
          <DrawerContent className={fresh ? undefined : "h-[75dvh]"} initialFocus={focusInput} showClose={false}>
            {body}
          </DrawerContent>
        </Drawer>
      )}
    </div>
  );
}
