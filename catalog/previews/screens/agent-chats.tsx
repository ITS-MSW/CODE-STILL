"use client";

import type { PreviewProps } from "@/catalog/types";
import { AgentChats } from "@/components/screens/agent-chats";
import { agentChats, worstAgentChats } from "@/demo/screens/agent-chats";

const noop = () => {};

export default function AgentChatsPreview({ data }: PreviewProps) {
  return (
    <AgentChats
      {...(data === "worst" ? worstAgentChats : agentChats)}
      className="h-svh w-full rounded-none border-0"
      key={data}
      onDelete={noop}
      onNew={noop}
      onOpen={noop}
      onRename={noop}
    />
  );
}
