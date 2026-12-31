"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { RotateCcwIcon } from "@/components/base/icons";
import { AgentApproval } from "@/components/blocks/agent-approval";
import { AgentMessage } from "@/components/blocks/agent-message";
import { AgentToolCalls, groupAgentParts } from "@/components/blocks/agent-tool-calls";
import type { PreviewProps } from "@/catalog/types";
import { agentApprovalAfter, agentApprovalScript, agentApprovalTargets, worstAgentApprovalScript, worstAgentApprovalTargets } from "@/demo/agent-approval";
import { type AgentRun, emptyRun, playAgentScript, reduceAgentRun } from "@/lib/agent";
import { sample } from "../sample";

export default function AgentApprovalPreview({ data }: PreviewProps) {
  const script = sample(data, agentApprovalScript, worstAgentApprovalScript);
  const targets = sample(data, agentApprovalTargets, worstAgentApprovalTargets);
  const [run, dispatch] = React.useReducer(reduceAgentRun, emptyRun);
  // A new key per replay, so the card starts again from the agent's draft.
  const [take, setTake] = React.useState(0);
  const cancel = React.useRef<(() => void) | null>(null);

  const play = React.useCallback(() => {
    cancel.current?.();
    setTake((n) => n + 1);
    cancel.current = playAgentScript(script, dispatch);
  }, [script]);

  React.useEffect(() => {
    const first = setTimeout(play, 300);
    return () => {
      clearTimeout(first);
      cancel.current?.();
    };
  }, [play]);

  const answer = (id: string, approved: boolean) => {
    dispatch({ approved, id, type: "approval.resolve" });
    cancel.current?.();
    cancel.current = playAgentScript(agentApprovalAfter[approved ? "approved" : "declined"], dispatch);
  };

  return (
    <div className="flex min-h-[24rem] w-full max-w-xl flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={play} size="xs" variant="ghost">
          <RotateCcwIcon className="size-3" variant="stroke" />
          Replay
        </Button>
      </div>
      {groupAgentParts((run as AgentRun).parts).map((group) =>
        group.kind === "approval" ? (
          <AgentApproval key={`${take}-${group.id}`} onApprove={() => answer(group.id, true)} onDecline={() => answer(group.id, false)} part={group} targets={targets} />
        ) : group.kind === "tools" ? (
          <AgentToolCalls key={group.id} tools={group.tools} />
        ) : group.kind === "text" ? (
          <AgentMessage actions="none" key={group.id} part={group} />
        ) : null,
      )}
    </div>
  );
}
