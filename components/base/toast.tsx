"use client";

import {
  ToastAction as ToastActionPrimitive,
  ToastClose,
  ToastDescription,
  Toast as ToastPrimitive,
  ToastRegion,
  ToastTitle,
  toast as sdkToast,
} from "@ui-sdk/react/toast";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { BreathingMark } from "@/components/base/breathing-mark";
import { CircleAlertIcon, CircleCheckIcon, InfoIcon, TriangleAlertIcon, XIcon } from "@/components/base/icons";
import { caesura } from "@/lib/caesura";
import { duration } from "@/lib/motion";
import { cn } from "@/lib/utils";

type Toaster = typeof sdkToast;
type Message = Parameters<Toaster>[0];
type Options = NonNullable<Parameters<Toaster>[1]>;

/** The toaster's own default, in ms. */
const SHOWN_MS = 5000;

const isOptions = (m: Message): m is Options =>
  typeof m === "object" && m !== null && !Array.isArray(m) && !React.isValidElement(m) && !(Symbol.iterator in m);

/** A success's countdown, one beat longer, so the news holds before its quiet exit starts. */
const held = (ms: number | undefined) => {
  const base = ms ?? SHOWN_MS;
  return Number.isFinite(base) ? base + caesura.beatMs : base;
};

/** A success message as options with the beat added, whatever shape it came in. */
const beat = (message: Message, fallback?: number): Options =>
  isOptions(message) ? { ...message, duration: held(message.duration ?? fallback) } : { duration: held(fallback), title: message };

const withBeat = (message: Message, options?: Options) =>
  ({ ...options, duration: held(options?.duration ?? (isOptions(message) ? message.duration : undefined)) }) satisfies Options;

const show = (message: Message, options?: Options) =>
  options?.type === "success" ? sdkToast(message, withBeat(message, options)) : sdkToast(message, options);

/**
 * Brief news about something that just happened, with an optional undo.
 * Call `toast("Saved")`, `toast.success(...)` or `toast.promise(...)`;
 * mount one Toaster near the root. A success holds one beat before its
 * countdown starts, so the news is read before it leaves. This wraps the
 * UI SDK's shared toaster: the region shows it without a `toaster` prop.
 */
export const toast: Toaster = Object.assign(show, {
  ...sdkToast,
  promise: ((promise, messages, options) => {
    const success = messages.success;
    return sdkToast.promise(
      promise,
      {
        ...messages,
        success:
          success === undefined
            ? undefined
            : typeof success === "function"
              ? (value: unknown) => beat((success as (v: unknown) => Message)(value), options?.duration)
              : beat(success, options?.duration),
      },
      options,
    );
  }) as Toaster["promise"],
  success: (message: Message, options?: Options) => sdkToast.success(message, withBeat(message, options)),
  update: (id: string, options: Message) => sdkToast.update(id, isOptions(options) && options.type === "success" ? beat(options) : options),
});

const typeIcon = {
  error: <CircleAlertIcon className="text-destructive-foreground" />,
  info: <InfoIcon className="text-info-foreground" />,
  loading: <BreathingMark className="size-4 text-muted-foreground" />,
  success: <CircleCheckIcon className="text-success-foreground" />,
  warning: <TriangleAlertIcon className="text-warning-foreground" />,
} as const;

/**
 * The toast's mark. While it works the ‖ breathes; when the work lands,
 * the outcome takes its place on the settle curve, with no pop.
 */
function TypeMark({ type }: { type?: string }) {
  const reduce = useReducedMotion();
  const mark = type && type in typeIcon ? typeIcon[type as keyof typeof typeIcon] : null;
  if (!mark) return null;
  return (
    <span className="grid size-4 shrink-0 place-items-center *:col-start-1 *:row-start-1">
      <AnimatePresence initial={false}>
        <motion.span
          animate={{ opacity: 1, scale: 1 }}
          className="flex"
          exit={{ opacity: 0, transition: { duration: duration.fast } }}
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
          key={type}
          transition={caesura.settle}
        >
          {mark}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export function Toaster({ className, ...props }: Omit<React.ComponentProps<typeof ToastRegion>, "children">) {
  return (
    <ToastRegion align="end" className={cn("toast-region", className)} side="bottom" {...props}>
      {(state) => (
        <ToastPrimitive className="toast-item flex items-center gap-3 overflow-hidden rounded-lg border bg-popover p-3 text-popover-foreground text-sm shadow-lg [&_svg]:size-4 [&_svg]:shrink-0">
          <TypeMark type={state.type} />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <ToastTitle className="break-words font-medium" />
            <ToastDescription className="break-words text-pretty text-muted-foreground text-xs" />
          </div>
          <ToastActionPrimitive className="focus-ring h-6 shrink-0 cursor-pointer rounded-md border bg-background px-2 font-medium text-xs shadow-xs transition-colors duration-(--duration-fast) hover:bg-accent empty:hidden" />
          <ToastClose
            aria-label="Dismiss"
            className="focus-ring -my-0.5 -me-1 flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm text-muted-foreground transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
          >
            <XIcon className="size-3.5!" variant="stroke" />
          </ToastClose>
        </ToastPrimitive>
      )}
    </ToastRegion>
  );
}
