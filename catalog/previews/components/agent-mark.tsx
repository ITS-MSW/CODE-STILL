"use client";

import * as React from "react";
import { AgentMark, type AgentMarkState, AURAS } from "@/components/base/agent-mark";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";

const STATES: AgentMarkState[] = ["idle", "working", "waiting"];

export default function AgentMarkPreview() {
  const [state, setState] = React.useState<AgentMarkState>("idle");
  return (
    <div className="flex flex-col items-center gap-10">
      <AgentMark aura="violet" label="Ledger" size="xl" state={state} />
      <div className="flex items-center gap-5">
        {AURAS.map((aura) => (
          <AgentMark aura={aura} key={aura} size="md" state={state} />
        ))}
      </div>
      <SegmentedControl aria-label="State" onValueChange={(v) => v && setState(v as AgentMarkState)} value={state}>
        {STATES.map((s) => (
          <SegmentedControlItem key={s} size="sm" value={s}>
            {s === "idle" ? "Idle" : s === "working" ? "Working" : "Waiting"}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </div>
  );
}
