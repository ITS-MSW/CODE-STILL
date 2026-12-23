"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import * as React from "react";
import { flushSync } from "react-dom";
import { useThemeHotkey } from "@/hooks/use-theme-hotkey";

/**
 * Light and dark, following the system until someone picks. next-themes
 * writes the `dark` class before paint, so there's no flash, and keeps the
 * choice in localStorage. The D key toggles it anywhere outside a field.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" disableTransitionOnChange enableSystem>
      <ThemeHotkey />
      {children}
    </NextThemesProvider>
  );
}

function ThemeHotkey() {
  const toggle = useToggleTheme();
  useThemeHotkey(toggle);
  // A preview iframe forwards its own D presses here.
  const onMessage = React.useEffectEvent((event: MessageEvent) => {
    if (event.origin === window.location.origin && event.data?.type === "code-still:toggle-theme") toggle();
  });
  React.useEffect(() => {
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return null;
}

/**
 * Flips between light and dark. Where the browser has view transitions,
 * the whole page crossfades in one piece, so no component animates on its
 * own mid-switch. Under reduced motion, or without them, it's instant.
 */
export function useToggleTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  return () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm || !document.startViewTransition) {
      setTheme(next);
      return;
    }
    document.startViewTransition(() => flushSync(() => setTheme(next)));
  };
}
