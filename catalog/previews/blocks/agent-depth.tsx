"use client";

import * as React from "react";
import { AgentMark } from "@/components/base/agent-mark";
import { AgentComposer } from "@/components/blocks/agent-composer";
import type { PreviewProps } from "@/catalog/types";
import { agentSources } from "@/demo/agent-composer";
import { type DepthId, depthIndex } from "@/lib/agent-depth";
import { sample } from "../sample";

const PROMPTS = ["Is Room 3B free at 4?", "Chase what Fjord owes", "Why is revenue down at Canal Studio?", "Audit every contract this year"];
const WORST = ["?", "Reply", "Why why why why why why why why why why why why why why why why why why why why why", "Audit every single invoice, contract, booking and mail thread across all three locations for the whole of last year"];

export default function AgentDepthPreview({ data }: PreviewProps) {
  const [text, setText] = React.useState("");
  const [depth, setDepth] = React.useState<DepthId>("quick");
  const prompts = sample(data, PROMPTS, WORST);
  return (
    <div className="flex w-full max-w-lg flex-col items-center gap-5">
      <AgentMark aura="violet" depth={text.trim() ? depthIndex(depth) : undefined} label={`Thinking ${depth}`} size="xl" />
      <div className="flex max-w-full flex-wrap justify-center gap-1.5">
        {prompts.map((p) => (
          <button
            className="focus-ring max-w-full cursor-pointer truncate rounded-full border bg-background px-2.5 py-1 text-muted-foreground text-xs transition-colors duration-(--duration-fast) hover:bg-accent hover:text-foreground"
            key={p}
            onClick={() => setText(p)}
            type="button"
          >
            {p}
          </button>
        ))}
      </div>
      <AgentComposer className="w-full" depthSources={agentSources} key={data} onDepthChange={setDepth} onSend={() => undefined} onTextChange={setText} text={text} />
    </div>
  );
}
