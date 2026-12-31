"use client";

import { AgentTaskList } from "@/components/blocks/agent-task-list";
import { Button } from "@/components/base/button";
import { RotateCcwIcon, SquareIcon } from "@/components/base/icons";
import type { PreviewProps } from "@/catalog/types";
import { agentPlanScript, worstAgentPlanScript } from "@/demo/agent-plan";
import { useScriptedRun } from "@/demo/agent-run";
import type { AgentTasksPart } from "@/lib/agent";
import { sample } from "../sample";

export default function AgentTaskListPreview({ data }: PreviewProps) {
  const { run, playing, play, stop } = useScriptedRun(sample(data, agentPlanScript, worstAgentPlanScript));
  const plan = run.parts.find((p): p is AgentTasksPart => p.kind === "tasks");
  return (
    <div className="flex min-h-80 w-full max-w-md flex-col gap-3">
      <div className="flex justify-end">
        <Button onClick={playing ? stop : play} size="xs" variant="ghost">
          {playing ? <SquareIcon className="size-3" variant="fill" /> : <RotateCcwIcon className="size-3" variant="stroke" />}
          {playing ? "Stop" : "Replay"}
        </Button>
      </div>
      {plan && <AgentTaskList autoCollapse part={plan} stopped={run.stop === "stopped"} />}
    </div>
  );
}
