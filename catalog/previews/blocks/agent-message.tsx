"use client";

import { AgentMessage, AgentUserMessage } from "@/components/blocks/agent-message";
import { Button } from "@/components/base/button";
import { RotateCcwIcon, SquareIcon } from "@/components/base/icons";
import type { PreviewProps } from "@/catalog/types";
import { agentRunPrompt, agentRunSteps, useScriptedRun, worstAgentAnswer, worstAgentRunPrompt } from "@/demo/agent-run";
import type { AgentTextPart } from "@/lib/agent";
import { sample } from "../sample";

const ANSWER = agentRunSteps(["text"]);

export default function AgentMessagePreview({ data }: PreviewProps) {
  const { run, playing, play, stop } = useScriptedRun(sample(data, ANSWER, worstAgentAnswer));
  const prompt = sample(data, agentRunPrompt, worstAgentRunPrompt);
  const answer = run.parts.filter((p): p is AgentTextPart => p.kind === "text");
  return (
    <div className="flex min-h-[26rem] w-full max-w-xl flex-col gap-4">
      <div className="flex justify-end">
        <Button onClick={playing ? stop : play} size="xs" variant="ghost">
          {playing ? <SquareIcon className="size-3" variant="fill" /> : <RotateCcwIcon className="size-3" variant="stroke" />}
          {playing ? "Stop" : "Replay"}
        </Button>
      </div>
      <AgentUserMessage author="Inès Laurent" files={prompt.files} onEdit={play} text={prompt.text} />
      {answer.length > 0 && <AgentMessage onFeedback={() => {}} onRetry={play} part={answer} stopped={run.stop === "stopped"} />}
    </div>
  );
}
