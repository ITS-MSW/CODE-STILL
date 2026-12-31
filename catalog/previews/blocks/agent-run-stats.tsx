"use client";

import { AgentRunStats, type AgentPricing } from "@/components/blocks/agent-run-stats";
import { Button } from "@/components/base/button";
import { RotateCcwIcon, SquareIcon } from "@/components/base/icons";
import type { PreviewProps } from "@/catalog/types";
import { agentModels, worstAgentModels } from "@/demo/agent-composer";
import { agentPlanScript, worstAgentPlanScript } from "@/demo/agent-plan";
import { useScriptedRun } from "@/demo/agent-run";
import { sample } from "../sample";

const PRICING: AgentPricing = { currency: "EUR", input: 3, output: 15 };

export default function AgentRunStatsPreview({ data }: PreviewProps) {
  const { run, playing, play, stop } = useScriptedRun(sample(data, agentPlanScript, worstAgentPlanScript));
  return (
    <div className="flex min-h-72 w-full max-w-lg flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={playing ? stop : play} size="xs" variant="ghost">
          {playing ? <SquareIcon className="size-3" variant="fill" /> : <RotateCcwIcon className="size-3" variant="stroke" />}
          {playing ? "Stop" : "Replay"}
        </Button>
      </div>
      <AgentRunStats defaultOpen models={sample(data, agentModels, worstAgentModels)} pricing={PRICING} run={run} />
    </div>
  );
}
