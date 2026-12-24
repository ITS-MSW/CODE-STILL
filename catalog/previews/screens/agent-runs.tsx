"use client";

import { AgentRuns } from "@/components/screens/agent-runs";
import { agentRuns } from "@/demo/screens/agent-runs";

/** The demo approves into thin air: nothing is sent. */
export default function AgentRunsPreview() {
  return <AgentRuns {...agentRuns} className="min-h-svh w-full rounded-none border-0" onApprove={() => new Promise((r) => setTimeout(r, 400))} />;
}
