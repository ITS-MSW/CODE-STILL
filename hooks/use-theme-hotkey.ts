"use client";

import * as React from "react";

/** True when a key press belongs to whatever has focus: a field or an editor. */
export function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target.closest("input, textarea, select, [contenteditable=''], [contenteditable='true'], [role='textbox']") !== null
  );
}

/** True for a bare D: no modifier keys, not held down, not while typing. */
export function isThemeHotkey(event: KeyboardEvent) {
  return (
    event.key.toLowerCase() === "d" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !event.repeat &&
    !isTypingTarget(event.target)
  );
}

/** Calls `onToggle` when the D key is pressed outside a field or editor. */
export function useThemeHotkey(onToggle: () => void) {
  const toggle = React.useEffectEvent(onToggle);
  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isThemeHotkey(event)) return;
      event.preventDefault();
      toggle();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}
