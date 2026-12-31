"use client";

import { AgentThinking } from "@/components/blocks/agent-thinking";
import { Button } from "@/components/base/button";
import { RotateCcwIcon, SquareIcon } from "@/components/base/icons";
import type { PreviewProps } from "@/catalog/types";
import { agentRunSteps, useScriptedRun, worstAgentRunScript } from "@/demo/agent-run";
import type { AgentThinkingPart } from "@/lib/agent";
import { sample } from "../sample";

const THINKING = agentRunSteps(["thinking"]);
const WORST = agentRunSteps(["thinking"], worstAgentRunScript);

export default function AgentThinkingPreview({ data }: PreviewProps) {
  const { run, playing, play, stop } = useScriptedRun(sample(data, THINKING, WORST));
  const thought = run.parts.find((p): p is AgentThinkingPart => p.kind === "thinking");
  return (
    <div className="flex min-h-52 w-full max-w-lg flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={playing ? stop : play} size="xs" variant="ghost">
          {playing ? <SquareIcon className="size-3" variant="fill" /> : <RotateCcwIcon className="size-3" variant="stroke" />}
          {playing ? "Stop" : "Replay"}
        </Button>
      </div>
      {thought && <AgentThinking part={thought} />}
    </div>
  );
}
