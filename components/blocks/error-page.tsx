"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/base/button";
import { CheckIcon, CopyIcon, type Icon, LockIcon, TriangleAlertIcon, WrenchIcon } from "@/components/base/icons";
import { StatusDot } from "@/components/base/status-pill";
import { cn } from "@/lib/utils";

export type ErrorKind = "forbidden" | "server" | "maintenance";

const KINDS: Record<ErrorKind, { code: string; Icon: Icon; tone: "warning" | "destructive" | "info" }> = {
  forbidden: { code: "403", Icon: LockIcon, tone: "warning" },
  server: { code: "500", Icon: TriangleAlertIcon, tone: "destructive" },
  maintenance: { code: "503", Icon: WrenchIcon, tone: "info" },
};

const toneClass = {
  warning: "bg-warning/12 text-warning-foreground",
  destructive: "bg-destructive/12 text-destructive-foreground",
  info: "bg-info/12 text-info-foreground",
};

export interface ErrorPageProps {
  kind: ErrorKind;
  title: string;
  description: string;
  /** The main way out, like Go to dashboard or Try again. */
  primary?: { label: string; onClick?: () => void };
  secondary?: { label: string; onClick?: () => void };
  /** A reference people can paste into a support message. Shown with a copy button. */
  reference?: string;
  /** For maintenance: how far along the work is, from 0 to 1, and a line on when it ends. */
  progress?: { value: number; label: string };
  className?: string;
}

/**
 * A full error or status page: 403 when someone lacks access, 500 when the
 * app broke, 503 while it is down for maintenance. The code sits large and
 * quiet behind the message; the way out comes first.
 */
export function ErrorPage({ kind, title, description, primary, secondary, reference, progress, className }: ErrorPageProps) {
  const reduce = useReducedMotion();
  const { code, Icon, tone } = KINDS[kind];
  const [copied, setCopied] = useState(false);
  // A second copy restarts the check's time instead of an older timer cutting it short.
  const copiedTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copiedTimer.current), []);

  const copy = async () => {
    if (!reference) return;
    await navigator.clipboard?.writeText(reference).catch(() => undefined);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = setTimeout(() => setCopied(false), 1400);
  };

  const rise = (i: number) =>
    reduce
      ? {}
      : {
          animate: { opacity: 1, y: 0 },
          initial: { opacity: 0, y: 6 },
          transition: { delay: 0.04 * i, duration: 0.32, ease: [0.23, 1, 0.32, 1] as const },
        };

  return (
    <div className={cn("relative flex w-full flex-col items-center overflow-hidden rounded-xl border bg-card px-6 pt-10 pb-12 text-center shadow-xs/5", className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute top-4 select-none bg-linear-to-b from-foreground/9 to-transparent to-80% bg-clip-text font-mono font-semibold text-[7rem] text-transparent leading-none tracking-tight sm:text-[9rem]"
      >
        {code}
      </span>
      <motion.div {...rise(0)} className={cn("relative mt-16 flex size-10 items-center justify-center rounded-lg", toneClass[tone])}>
        <Icon className="size-5" />
      </motion.div>
      <motion.p {...rise(1)} className="relative mt-4 font-mono text-muted-foreground text-xs">
        Error {code}
      </motion.p>
      <motion.h2 {...rise(2)} className="relative mt-1 text-balance font-semibold text-lg">
        {title}
      </motion.h2>
      <motion.p {...rise(3)} className="relative mt-1.5 max-w-sm text-balance text-muted-foreground text-sm">
        {description}
      </motion.p>

      {progress && (
        <motion.div {...rise(4)} className="relative mt-5 w-full max-w-xs">
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              animate={{ scaleX: Math.min(1, Math.max(0, progress.value)) }}
              className="h-full origin-left rounded-full bg-info"
              initial={reduce ? false : { scaleX: 0 }}
              transition={{ duration: 0.8, ease: [0.23, 1, 0.32, 1] }}
            />
          </div>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-muted-foreground text-xs">
            <StatusDot live tone="blue" />
            {progress.label}
          </p>
        </motion.div>
      )}

      {(primary || secondary) && (
        <motion.div {...rise(5)} className="relative mt-6 flex flex-wrap items-center justify-center gap-2">
          {primary && <Button onClick={primary.onClick}>{primary.label}</Button>}
          {secondary && (
            <Button onClick={secondary.onClick} variant="outline">
              {secondary.label}
            </Button>
          )}
        </motion.div>
      )}

      {reference && (
        <motion.div {...rise(6)} className="relative mt-5 flex items-center gap-1.5 text-muted-foreground text-xs">
          <span>Reference</span>
          <code className="rounded-sm bg-muted px-1.5 py-0.5 font-mono text-foreground">{reference}</code>
          <Button aria-label={copied ? "Copied" : "Copy reference"} onClick={copy} size="icon-xs" variant="ghost">
            {copied ? <CheckIcon className="text-success-foreground" /> : <CopyIcon variant="stroke" />}
          </Button>
        </motion.div>
      )}
    </div>
  );
}
