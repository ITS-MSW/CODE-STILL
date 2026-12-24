"use client";

import { Settings } from "@/components/screens/settings";
import { settings } from "@/demo/screens/settings";

export default function SettingsPreview() {
  return <Settings {...settings} className="h-svh w-full rounded-none border-0" />;
}
