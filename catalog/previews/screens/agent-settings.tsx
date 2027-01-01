"use client";

import type { PreviewProps } from "@/catalog/types";
import { AgentSettings } from "@/components/screens/agent-settings";
import { agentSettings, worstAgentSettings } from "@/demo/screens/agent-settings";

export default function AgentSettingsPreview({ data }: PreviewProps) {
  return <AgentSettings {...(data === "worst" ? worstAgentSettings : agentSettings)} className="min-h-svh w-full rounded-none border-0" key={data} />;
}
