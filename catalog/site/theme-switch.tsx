"use client";

import { useTheme } from "next-themes";
import { Button } from "@/components/base/button";
import { MoonIcon, SunIcon } from "@/components/base/icons";
import { Kbd } from "@/components/base/kbd";
import { useToggleTheme } from "@/components/providers/theme-provider";
import { Hint } from "./hint";

/** Light or dark. The sun and moon cross over; the D key does the same. */
export function ThemeSwitch() {
  const { resolvedTheme } = useTheme();
  const toggle = useToggleTheme();
  const label = resolvedTheme === "dark" ? "Switch to light" : "Switch to dark";
  return (
    <Hint
      label={label}
      render={<Button aria-keyshortcuts="d" aria-label="Toggle theme" className="gap-2" onClick={toggle} size="sm" variant="ghost" />}
      shortcut="D"
    >
      <span className="relative flex size-4">
        <SunIcon className="absolute inset-0 transition-[opacity,rotate,scale] duration-(--duration-base) ease-out dark:rotate-90 dark:scale-50 dark:opacity-0 motion-reduce:transition-none" />
        <MoonIcon className="absolute inset-0 -rotate-90 scale-50 opacity-0 transition-[opacity,rotate,scale] duration-(--duration-base) ease-out dark:rotate-0 dark:scale-100 dark:opacity-100 motion-reduce:transition-none" />
      </span>
      <Kbd className="max-sm:hidden">D</Kbd>
    </Hint>
  );
}
