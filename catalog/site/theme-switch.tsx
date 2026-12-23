"use client";

import { MonitorIcon, MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import * as React from "react";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";

const OPTIONS = [
  { icon: SunIcon, label: "Light theme", value: "light" },
  { icon: MoonIcon, label: "Dark theme", value: "dark" },
  { icon: MonitorIcon, label: "System theme", value: "system" },
] as const;

const subscribe = () => () => {};

/** Light, dark or system. Renders neutral until mounted to avoid a mismatch. */
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <SegmentedControl aria-label="Theme" className="max-sm:hidden" size="sm">
      {OPTIONS.map(({ icon: Icon, label, value }) => (
        <SegmentedControlItem
          aria-label={label}
          data-pressed={mounted && theme === value ? "" : undefined}
          key={value}
          onClick={() => setTheme(value)}
          title={label}
        >
          <Icon />
        </SegmentedControlItem>
      ))}
    </SegmentedControl>
  );
}
