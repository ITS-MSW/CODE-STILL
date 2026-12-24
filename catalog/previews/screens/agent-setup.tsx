"use client";

import { AgentSetup } from "@/components/screens/agent-setup";
import { agentSetup } from "@/demo/screens/agent-setup";

export default function AgentSetupPreview() {
  return <AgentSetup {...agentSetup} className="min-h-svh w-full rounded-none border-0" />;
}
