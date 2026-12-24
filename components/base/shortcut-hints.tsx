"use client";

import * as React from "react";
import { Kbd } from "@/components/base/kbd";
import { cn } from "@/lib/utils";

export interface ShortcutHintsProps {
  children: React.ReactNode;
  /** Hold this key to see the hints. Pressing it with a letter runs that shortcut. */
  modifier?: "Alt" | "Control" | "Meta";
  /** How long to hold before the hints show, so a quick shortcut doesn't flash them. */
  delay?: number;
  className?: string;
}

type Hint = { key: string; label: string; top: number; left: number };

const symbol = { Alt: "⌥", Control: "Ctrl", Meta: "⌘" } as const;

/**
 * Shows every shortcut where it lives. Hold the modifier and the controls
 * dim while a key cap lands on each one that has a shortcut, read from its
 * `data-shortcut` attribute, so people learn shortcuts in place instead
 * of from a list. With the modifier held, the letter presses the control.
 *
 * Mark a control with `data-shortcut="B"`; its accessible name labels the
 * hint for screen readers through `aria-keyshortcuts`, which this adds.
 */
export function ShortcutHints({ children, modifier = "Alt", delay = 350, className }: ShortcutHintsProps) {
  const rootRef = React.useRef<HTMLDivElement>(null);
  const [hints, setHints] = React.useState<Hint[] | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const targets = React.useCallback(
    () => Array.from(rootRef.current?.querySelectorAll<HTMLElement>("[data-shortcut]") ?? []),
    [],
  );

  // Tell assistive tech about each shortcut once the controls are on the page.
  React.useEffect(() => {
    for (const el of targets()) el.setAttribute("aria-keyshortcuts", `${modifier}+${el.dataset.shortcut}`);
  }, [modifier, targets]);

  React.useEffect(() => {
    const hide = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      setHints(null);
    };
    const show = () => {
      const root = rootRef.current?.getBoundingClientRect();
      if (!root) return;
      setHints(
        targets().map((el) => {
          const box = el.getBoundingClientRect();
          return {
            key: el.dataset.shortcut ?? "",
            label: el.getAttribute("aria-label") ?? el.textContent?.trim() ?? "",
            left: box.left + box.width / 2 - root.left,
            top: box.top + box.height / 2 - root.top,
          };
        }),
      );
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === modifier) {
        if (!timer.current) timer.current = setTimeout(show, delay);
        return;
      }
      const held = modifier === "Alt" ? event.altKey : modifier === "Control" ? event.ctrlKey : event.metaKey;
      if (!held) return;
      // event.code keeps the letter even when the modifier changes the character (Option on a Mac).
      const letter = event.code.startsWith("Key") ? event.code.slice(3) : event.key.toUpperCase();
      const target = targets().find((el) => el.dataset.shortcut?.toUpperCase() === letter);
      if (!target) return;
      event.preventDefault();
      target.click();
      target.focus();
      hide();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.key === modifier) hide();
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", hide);
    };
  }, [delay, modifier, targets]);

  return (
    <div
      className={cn(
        "relative [&_[data-shortcut]]:transition-opacity [&_[data-shortcut]]:duration-(--duration-fast)",
        hints && "[&_[data-shortcut]]:opacity-30",
        className,
      )}
      ref={rootRef}
    >
      {children}
      {hints && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
          {hints.map((hint, i) => (
            <span
              className="absolute flex -translate-x-1/2 -translate-y-1/2 animate-drop items-center gap-0.5 rounded-md bg-foreground px-1 py-0.5 text-background shadow-md motion-reduce:animate-none"
              key={`${hint.key}-${hint.label}`}
              style={{ animationDelay: `${i * 25}ms`, left: hint.left, top: hint.top }}
            >
              <Kbd className="h-4 min-w-4 border-0 bg-background/15 px-1 text-2xs text-background">{symbol[modifier]}</Kbd>
              <Kbd className="h-4 min-w-4 border-0 bg-background/15 px-1 text-2xs text-background">{hint.key}</Kbd>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
