"use client";

import { AgentApprovals } from "@/components/screens/agent-approvals";
import { agentApprovals } from "@/demo/screens/agent-approvals";

export default function AgentApprovalsPreview() {
  return <AgentApprovals {...agentApprovals} className="w-full" />;
}
