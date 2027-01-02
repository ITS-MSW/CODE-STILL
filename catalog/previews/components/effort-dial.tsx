"use client";

import * as React from "react";
import { EffortDial } from "@/components/base/effort-dial";
import type { ModelEffort } from "@/components/base/model-picker";
import type { PreviewProps } from "@/catalog/types";
import { agentEfforts, worstAgentEfforts } from "@/demo/agent-composer";
import { sample } from "../sample";

export default function EffortDialPreview({ data }: PreviewProps) {
  return <Dials key={data} levels={sample(data, agentEfforts, worstAgentEfforts)} />;
}

/** Every size on one level, so a change in one shows in the others. */
function Dials({ levels }: { levels: ModelEffort[] }) {
  const [effort, setEffort] = React.useState(levels[2]?.id ?? "");
  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3 rounded-xl border bg-card px-4 py-6">
      <EffortDial label="Effort, large" levels={levels} onValueChange={setEffort} size="lg" value={effort} />
      <EffortDial levels={levels} onValueChange={setEffort} value={effort} />
      <EffortDial label="Effort, small" levels={levels} onValueChange={setEffort} size="sm" value={effort} />
    </div>
  );
}
