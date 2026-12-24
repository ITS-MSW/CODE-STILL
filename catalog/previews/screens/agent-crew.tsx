"use client";

import { AgentCrew } from "@/components/screens/agent-crew";
import { agentCrew } from "@/demo/screens/agent-crew";

export default function AgentCrewPreview() {
  return <AgentCrew {...agentCrew} className="w-full" />;
}
