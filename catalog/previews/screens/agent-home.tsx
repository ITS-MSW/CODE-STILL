"use client";

import * as React from "react";
import type { PreviewProps } from "@/catalog/types";
import { AgentHome, type AgentHomeChat, type AgentHomeProps, type AgentHomeStart } from "@/components/screens/agent-home";
import { agentHome, worstAgentHome } from "@/demo/screens/agent-home";

/** How long a started chat "works" in the preview before it's done. */
const RUN_MS = 2600;

const noop = () => {};

export default function AgentHomePreview({ data }: PreviewProps) {
  return <Live base={data === "worst" ? worstAgentHome : agentHome} key={data} />;
}

/** Sending starts a chat that works for a moment and then finishes, so the row's ‖ and its beat can be seen. */
function Live({ base }: { base: Omit<AgentHomeProps, "className"> }) {
  const [chats, setChats] = React.useState<AgentHomeChat[]>(base.chats ?? []);
  const [busy, setBusy] = React.useState<Record<string, number>>({});
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const n = React.useRef(0);

  const start = ({ agent, text, skill }: AgentHomeStart) => {
    n.current += 1;
    const id = `live-${n.current}`;
    const title = text || skill?.name || "New chat";
    setChats((all) => [{ agent, id, status: "working", title, when: "Now" }, ...all]);
    setBusy((all) => ({ ...all, [agent]: (all[agent] ?? 0) + 1 }));
    timers.current.push(
      setTimeout(() => {
        setChats((all) => all.map((c) => (c.id === id ? { ...c, status: "done" } : c)));
        setBusy((all) => ({ ...all, [agent]: Math.max(0, (all[agent] ?? 1) - 1) }));
      }, RUN_MS),
    );
  };

  const agents = base.agents.map((a) => ((busy[a.id] ?? 0) > 0 ? { ...a, working: true } : a));
  return <AgentHome {...base} agents={agents} chats={chats} className="h-svh w-full rounded-none border-0" onOpenApproval={noop} onOpenChat={noop} onShowAll={noop} onStart={start} />;
}
