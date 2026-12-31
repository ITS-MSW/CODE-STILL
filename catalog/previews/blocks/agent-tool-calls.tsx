"use client";

import { AgentToolCalls, groupAgentParts } from "@/components/blocks/agent-tool-calls";
import { Button } from "@/components/base/button";
import { RotateCcwIcon, SquareIcon } from "@/components/base/icons";
import type { PreviewProps } from "@/catalog/types";
import { agentRunSteps, useScriptedRun, worstAgentRunScript } from "@/demo/agent-run";
import { sample } from "../sample";

const TOOLS = agentRunSteps(["tool"]);
const WORST = agentRunSteps(["tool"], worstAgentRunScript);

export default function AgentToolCallsPreview({ data }: PreviewProps) {
  const { run, playing, play, stop } = useScriptedRun(sample(data, TOOLS, WORST));
  return (
    <div className="flex min-h-64 w-full max-w-lg flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={playing ? stop : play} size="xs" variant="ghost">
          {playing ? <SquareIcon className="size-3" variant="fill" /> : <RotateCcwIcon className="size-3" variant="stroke" />}
          {playing ? "Stop" : "Replay"}
        </Button>
      </div>
      {groupAgentParts(run.parts).map((group) => (group.kind === "tools" ? <AgentToolCalls defaultOpen={data === "worst"} key={group.id} tools={group.tools} /> : null))}
    </div>
  );
}
