"use client";

import * as React from "react";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class", "data-accent", "data-density"] });
  return () => observer.disconnect();
}

/** Shows a token's value as the active theme resolves it. */
export function TokenValue({ name, className }: { name: string; className?: string }) {
  const value = React.useSyncExternalStore(
    subscribe,
    () => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
    () => "",
  );
  return (
    <span className={className} suppressHydrationWarning>
      {value || "\u00a0"}
    </span>
  );
}
