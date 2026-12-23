"use client";

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import * as React from "react";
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
 * Flips between light and dark with a short crossfade of colors. Under
 * reduced motion the switch is instant.
 */
export function useToggleTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  return () => {
    const next = resolvedTheme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) {
      root.classList.add("theme-transition");
      window.setTimeout(() => root.classList.remove("theme-transition"), 250);
    }
    setTheme(next);
  };
}
