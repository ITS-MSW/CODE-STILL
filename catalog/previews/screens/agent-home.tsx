"use client";

import type { PreviewProps } from "@/catalog/types";
import { AgentHome } from "@/components/screens/agent-home";
import { agentHome, worstAgentHome } from "@/demo/screens/agent-home";

export default function AgentHomePreview({ data }: PreviewProps) {
  return <AgentHome {...(data === "worst" ? worstAgentHome : agentHome)} className="h-svh w-full rounded-none border-0" key={data} />;
}
