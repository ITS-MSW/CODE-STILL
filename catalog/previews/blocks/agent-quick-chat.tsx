"use client";

import * as React from "react";
import { AgentQuickChat } from "@/components/blocks/agent-quick-chat";
import type { PreviewProps } from "@/catalog/types";
import { agentSources } from "@/demo/agent-composer";
import { agentRunScript, worstAgentRunScript } from "@/demo/agent-run";
import { type AgentRun, emptyRun, playAgentScript, reduceAgentRun } from "@/lib/agent";
import { sample } from "../sample";

const SUGGESTIONS = ["Chase overdue invoices at Atlas House", "Who renews in January?", "Free rooms at Riverside tomorrow"];
const WORST_SUGGESTIONS = [
  "Find every member at Atlas House, Riverside and Canal Studio whose contract renews before the end of the quarter",
  "Rooms",
  "Draft reminders for Fjord Robotics, Halden Health and Northwind Analytics",
  "Leads",
];

export default function AgentQuickChatPreview({ data }: PreviewProps) {
  const [run, setRun] = React.useState<AgentRun | undefined>();
  const [expanded, setExpanded] = React.useState(false);
  const cancel = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => cancel.current?.(), []);

  const send = () => {
    cancel.current?.();
    setExpanded(false);
    setRun(emptyRun);
    cancel.current = playAgentScript(sample(data, agentRunScript, worstAgentRunScript), (event) => setRun((r) => reduceAgentRun(r ?? emptyRun, event)));
  };
  const stop = () => {
    cancel.current?.();
    cancel.current = null;
    setRun((r) => reduceAgentRun(r ?? emptyRun, { at: Date.now(), stop: "stopped", type: "run.end" }));
  };

  return (
    <div className="relative flex h-[30rem] w-full max-w-3xl items-end justify-end rounded-2xl border bg-background p-4" key={data}>
      {expanded && <p className="absolute start-4 top-4 text-muted-foreground text-xs">Full chat</p>}
      <AgentQuickChat
        onExpand={() => setExpanded(true)}
        onSend={send}
        onStop={stop}
        run={run}
        sources={agentSources}
        suggestions={sample(data, SUGGESTIONS, WORST_SUGGESTIONS)}
      />
    </div>
  );
}
