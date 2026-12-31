"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { Button } from "@/components/base/button";
import { ContentSwap } from "@/components/base/content-swap";
import { Dialog, DialogContent, DialogTitle } from "@/components/base/dialog";
import { ArrowLeftIcon, CornerDownLeftIcon, XIcon } from "@/components/base/icons";
import { duration, ease } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface StepDialogStep {
  id: string;
  title: string;
  /** The step is filled in well enough to go on. Defaults to true. */
  valid?: boolean;
  /** The step can be skipped: a Skip button shows next to Continue. */
  optional?: boolean;
  content: React.ReactNode;
}

export interface StepDialogProps {
  open: boolean;
  /** Fires on every close, including after a discard or a completed last step. */
  onOpenChange: (open: boolean) => void;
  steps: StepDialogStep[];
  /** The live preview on the left. Updates as the host's fields change. */
  preview: React.ReactNode;
  /**
   * `live` (default) keeps the preview mounted so it can grow in place;
   * `swap` swaps it with a content swap whenever the step changes.
   */
  previewMode?: "live" | "swap";
  /** A one-line version of the preview, shown above the fields on phones. */
  compactPreview?: React.ReactNode;
  /** Runs on the last step. Return a Promise to keep the dialog open, with a spinner, until it settles; a rejection keeps it open. */
  onComplete: () => void | Promise<void>;
  completeLabel?: string;
  /** Something was entered. Closing then asks to discard first. */
  dirty?: boolean;
  /** Names the dialog for screen readers; shown small above the step title. */
  title?: string;
  /** Step to open on, by index. */
  initialStep?: number;
  /** The visible step changed, by index and id. */
  onStepChange?: (index: number, id: string) => void;
  /** A step was skipped with Skip. */
  onSkip?: (id: string) => void;
  /** The entered values were thrown away by closing a dirty dialog. */
  onDiscard?: () => void;
  className?: string;
}

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target.tagName === "TEXTAREA" || target.tagName === "SELECT");

/** What gets focus when a step comes in: a field marked for it, else the first one. */
const FIRST_FIELD = 'input:not([type="hidden"]):not([disabled]), textarea, [role="radio"], [role="slider"], [role="combobox"], button[aria-pressed]';

/**
 * A creation flow split into steps, inside a dialog. The preview on the
 * left shows what is being made as the fields change; the step's fields
 * sit on the right under a row of progress dashes you can click to go
 * back. Enter continues when the step is valid, ⌘Enter from anywhere.
 * Closing with something entered asks to discard it first.
 */
export function StepDialog({
  open,
  onOpenChange,
  steps,
  preview,
  previewMode = "live",
  compactPreview,
  onComplete,
  completeLabel = "Create",
  dirty = false,
  title = "New",
  initialStep = 0,
  onStepChange,
  onSkip,
  onDiscard,
  className,
}: StepDialogProps) {
  const reduce = useReducedMotion();
  const clamp = (i: number) => Math.min(Math.max(i, 0), Math.max(steps.length - 1, 0));
  const [index, setIndex] = React.useState(() => clamp(initialStep));
  // The furthest step reached, so the dashes up to it stay clickable.
  const [reached, setReached] = React.useState(() => clamp(initialStep));
  const [confirming, setConfirming] = React.useState(false);
  const [wasOpen, setWasOpen] = React.useState(open);
  const fieldsRef = React.useRef<HTMLDivElement>(null);
  const keepRef = React.useRef<HTMLButtonElement>(null);
  const focusNext = React.useRef(false);

  // Each opening starts fresh.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setIndex(clamp(initialStep));
      setReached(clamp(initialStep));
      setConfirming(false);
    }
  }

  const current = steps[clamp(index)];
  const last = index === steps.length - 1;
  const valid = current?.valid !== false;
  // A step can be jumped to when every step before it is valid.
  const openUpTo = (() => {
    const blocked = steps.findIndex((s) => s.valid === false);
    return blocked === -1 ? steps.length - 1 : blocked;
  })();

  const go = (next: number) => {
    const target = clamp(next);
    if (target === index) return;
    focusNext.current = true;
    setIndex(target);
    setReached((r) => Math.max(r, target));
    setConfirming(false);
    const step = steps[target];
    if (step) onStepChange?.(target, step.id);
  };

  const close = () => {
    setConfirming(false);
    onOpenChange(false);
  };
  const requestClose = () => {
    if (dirty) setConfirming((c) => !c);
    else close();
  };
  const discard = () => {
    onDiscard?.();
    close();
  };

  const completing = React.useRef(false);
  const complete = async () => {
    if (completing.current) return;
    completing.current = true;
    try {
      await onComplete();
      close();
    } catch {
      // A rejected create keeps the dialog open with everything still filled in.
    } finally {
      completing.current = false;
    }
  };
  const advance = () => {
    if (!valid) return;
    if (last) return complete();
    go(index + 1);
  };

  React.useEffect(() => {
    if (confirming) keepRef.current?.focus();
  }, [confirming]);

  // A step that just came in gets its first field focused, so typing carries on.
  const onFieldsMount = React.useCallback((node: HTMLDivElement | null) => {
    if (!node || !focusNext.current) return;
    focusNext.current = false;
    (node.querySelector<HTMLElement>("[data-step-focus]") ?? node.querySelector<HTMLElement>(FIRST_FIELD))?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" || event.defaultPrevented || event.nativeEvent.isComposing || confirming) return;
    // Popups (selects, menus, calendars) render elsewhere in the page: their Enter is theirs.
    if (!(event.target instanceof Node) || !fieldsRef.current?.contains(event.target)) return;
    const mod = event.metaKey || event.ctrlKey;
    if (!mod && (typing(event.target) || (event.target instanceof HTMLElement && event.target.closest("button, a, [role=radio], [role=slider]")))) return;
    event.preventDefault();
    advance();
  };

  const previewNode = previewMode === "swap" ? <ContentSwap className="w-full" id={current?.id ?? "none"}>{preview}</ContentSwap> : preview;

  return (
    <Dialog
      dismissible={!dirty}
      // Escape a second time takes the question back; a press outside only asks.
      onDismissAttempt={(details) => setConfirming((c) => (details.reason === "escape-key" ? !c : true))}
      onOpenChange={(next) => {
        if (!next) setConfirming(false);
        onOpenChange(next);
      }}
      open={open}
    >
      <DialogContent
        className={cn(
          "w-[min(54rem,calc(100%-1.5rem))] overflow-hidden p-0 md:h-[min(35rem,calc(100dvh-2rem))] md:flex-row",
          className,
        )}
        // Open on the step's first field, not on the close button.
        initialFocus={() => fieldsRef.current?.querySelector<HTMLElement>("[data-step-focus]") ?? fieldsRef.current?.querySelector<HTMLElement>(FIRST_FIELD)}
        showClose={false}
      >
        <aside aria-label="Preview" className="relative flex min-h-0 items-center justify-center overflow-hidden border-e bg-aurora p-8 max-md:hidden md:w-[44%]">
          {previewNode}
        </aside>

        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- Enter bubbling up from the step's fields */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col" onKeyDown={onKeyDown}>
          <header className="flex flex-col gap-3 px-5 pt-4 pb-3">
            <div className="flex items-center gap-3">
              <StepDashes current={index} onPick={go} openUpTo={openUpTo} reached={reached} steps={steps} />
              <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
                {index + 1}/{steps.length}
              </span>
              <Button aria-label="Close" className="-me-1.5 shrink-0 text-muted-foreground" onClick={requestClose} size="icon-xs" variant="ghost">
                <XIcon variant="stroke" />
              </Button>
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-muted-foreground text-xs font-normal">{title}</DialogTitle>
              <ContentSwap id={current?.id ?? "none"}>
                <h3 className="truncate font-semibold text-base tracking-tight" title={current?.title}>
                  {current?.title}
                </h3>
              </ContentSwap>
            </div>
          </header>

          {compactPreview && <div className="mx-5 mb-2 rounded-lg border bg-muted/40 px-3 py-2 md:hidden">{compactPreview}</div>}

          <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-1 pb-5" ref={fieldsRef}>
            <ContentSwap id={current?.id ?? "none"}>
              <div className="flex flex-col gap-4" ref={onFieldsMount}>
                {current?.content}
              </div>
            </ContentSwap>
          </div>

          <footer className="relative flex min-h-13 items-center gap-2 border-t bg-muted/40 px-5 py-2.5">
            <AnimatePresence initial={false} mode="popLayout">
              {confirming ? (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="flex w-full items-center gap-2"
                  exit={{ opacity: 0, transition: { duration: duration.instant } }}
                  initial={reduce ? false : { opacity: 0, y: 4 }}
                  key="confirm"
                  role="alert"
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  <span className="min-w-0 flex-1 truncate font-medium text-sm">Discard changes?</span>
                  <Button onClick={() => setConfirming(false)} ref={keepRef} size="sm" variant="ghost">
                    Keep editing
                  </Button>
                  <Button onClick={discard} size="sm" variant="destructive">
                    Discard
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  animate={{ opacity: 1, y: 0 }}
                  className="flex w-full items-center gap-2"
                  exit={{ opacity: 0, transition: { duration: duration.instant } }}
                  initial={reduce ? false : { opacity: 0, y: -4 }}
                  key="nav"
                  transition={{ duration: duration.fast, ease: ease.out }}
                >
                  <Button className={cn(index === 0 && "invisible")} onClick={() => go(index - 1)} size="sm" tabIndex={index === 0 ? -1 : undefined} variant="ghost">
                    <ArrowLeftIcon variant="stroke" />
                    Back
                  </Button>
                  <span className="flex-1" />
                  {current?.optional && !last && (
                    <Button
                      className="text-muted-foreground"
                      onClick={() => {
                        onSkip?.(current.id);
                        go(index + 1);
                      }}
                      size="sm"
                      variant="ghost"
                    >
                      Skip
                    </Button>
                  )}
                  <Button className="min-w-24" disabled={!valid} onClick={advance} size="sm">
                    {last ? completeLabel : "Continue"}
                    <CornerDownLeftIcon aria-hidden className="size-3.5 opacity-60 max-sm:hidden" variant="stroke" />
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The progress row: one dash per step. Done dashes are solid, the current
 * one fills in, later ones are dashed outlines. A reachable dash is a
 * button that jumps to its step.
 */
function StepDashes({
  steps,
  current,
  reached,
  openUpTo,
  onPick,
}: {
  steps: StepDialogStep[];
  current: number;
  reached: number;
  openUpTo: number;
  onPick: (index: number) => void;
}) {
  return (
    <ol aria-label="Steps" className="flex min-w-0 flex-1 items-center gap-1">
      {steps.map((step, i) => {
        const done = i < current;
        const here = i === current;
        // Back to anything, forward only as far as you've been and every step before is valid.
        const reachable = !here && (i < current || (i <= reached && i <= openUpTo));
        return (
          <li className="flex min-w-0 flex-1" key={step.id}>
            <button
              aria-current={here ? "step" : undefined}
              aria-label={`${i + 1}. ${step.title}${step.valid === false && i < current ? ", needs attention" : ""}`}
              className="group/dash focus-ring flex h-4 w-full cursor-pointer items-center rounded-sm disabled:cursor-default"
              disabled={!reachable}
              onClick={() => onPick(i)}
              title={step.title}
              type="button"
            >
              <span
                className={cn(
                  "relative h-[3px] w-full overflow-hidden rounded-full transition-[background-color,border-color] duration-(--duration-base)",
                  done || here ? "bg-border" : "border border-border border-dashed bg-transparent",
                  reachable && "group-hover/dash:bg-border-strong",
                )}
              >
                <span
                  className={cn(
                    "absolute inset-0 origin-left rounded-full transition-transform duration-(--duration-slow) ease-out",
                    here ? "bg-primary" : step.valid === false ? "bg-warning" : "bg-foreground",
                    // The current dash fills once its step is valid.
                    done || (here && step.valid !== false) ? "scale-x-100" : here ? "scale-x-[0.35]" : "scale-x-0",
                  )}
                />
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
