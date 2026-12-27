"use client";

import { HelpCenter } from "@/components/screens/help-center";
import { helpCenter } from "@/demo/screens/help-center";

export default function HelpCenterPreview() {
  return <HelpCenter {...helpCenter} className="h-svh w-full rounded-none border-0" />;
}
