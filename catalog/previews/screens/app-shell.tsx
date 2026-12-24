"use client";

import { AppShell } from "@/components/screens/app-shell";
import { appShell } from "@/demo/screens/app-shell";

export default function AppShellPreview() {
  return <AppShell {...appShell} className="w-full" />;
}
