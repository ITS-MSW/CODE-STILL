"use client";

import { BotIcon } from "@/components/base/icons";
import { ModelPicker } from "@/components/base/model-picker";
import type { PreviewProps } from "@/catalog/types";
import { agentEfforts, agentModels, worstAgentModels } from "@/demo/agent-composer";
import { sample } from "../sample";

export default function ModelPickerPreview({ data }: PreviewProps) {
  return (
    <div className="flex w-full max-w-xs items-center gap-1 rounded-xl border bg-card p-1.5">
      <ModelPicker efforts={agentEfforts} key={data} mark={<BotIcon className="size-3.5 text-muted-foreground" />} models={sample(data, agentModels, worstAgentModels)} shortcut="mod+." />
    </div>
  );
}
