"use client";

import { AgentSetup } from "@/components/screens/agent-setup";
import { agentSetup } from "@/demo/screens/agent-setup";

export default function AgentSetupPreview() {
  return <AgentSetup {...agentSetup} className="w-full" />;
}
