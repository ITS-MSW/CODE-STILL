"use client";

import { AgentChat } from "@/components/screens/agent-chat";
import { agentChat } from "@/demo/screens/agent-chat";

export default function AgentChatPreview() {
  return <AgentChat {...agentChat} className="w-full" />;
}
