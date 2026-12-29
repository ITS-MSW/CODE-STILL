"use client";

import { Integrations } from "@/components/screens/integrations";
import { integrations } from "@/demo/screens/integrations";

export default function IntegrationsPreview() {
  return <Integrations {...integrations} className="h-svh w-full rounded-none border-0" />;
}
