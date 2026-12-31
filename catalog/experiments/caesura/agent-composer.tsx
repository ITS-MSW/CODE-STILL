"use client";

import * as React from "react";
import { BotIcon, SparklesIcon } from "@/components/base/icons";
import { ModelPicker } from "@/components/base/model-picker";
import { AgentComposer, type AgentComposerMessage } from "@/components/blocks/agent-composer";
import { sample } from "@/catalog/previews/sample";
import type { PreviewProps } from "@/catalog/types";
import {
  agentEfforts,
  agentExample,
  agentModels,
  agentRecords,
  agentSkills,
  agentSuggestions,
  worstAgentModels,
  worstAgentRecords,
  worstAgentSkills,
  worstAgentSuggestions,
} from "@/demo/agent-composer";
import { type AgentScriptStep, emptyRun, playAgentScript, reduceAgentRun } from "@/lib/agent";
import { cn } from "@/lib/utils";

/** Promoted: the trial is now the real AgentComposer. */
export { AgentComposer as AgentComposerTrial };

const listOf = (names: string[]) => (names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

function replyTo(message: AgentComposerMessage) {
  const names = message.mentions.map((m) => m.label);
  const start = names.length ? `Reading ${listOf(names)} first.` : "Looking through this month's records.";
  return `${start} Anything that goes out waits here for your approval.`;
}

/** The trial beside the current preview: the same thread, records, skills and model picker. */
export function AgentComposerTrialDemo({ data = "demo" }: Partial<PreviewProps>) {
  const [sent, setSent] = React.useState<AgentComposerMessage | null>(null);
  const [run, dispatch] = React.useReducer(reduceAgentRun, emptyRun);
  const [busy, setBusy] = React.useState(false);
  const [model, setModel] = React.useState<string>();
  const stopPlay = React.useRef<(() => void) | null>(null);
  React.useEffect(() => () => stopPlay.current?.(), []);

  const send = (message: AgentComposerMessage) => {
    stopPlay.current?.();
    setSent(message);
    setBusy(true);
    const script: AgentScriptStep[] = [
      { event: { model, type: "run.start" }, wait: 0 },
      { event: { id: "reply", text: replyTo(message), type: "text.delta" }, wait: 1400 },
      { event: { id: "reply", type: "text.end" }, wait: 0 },
      { event: { stop: "done", type: "run.end" }, wait: 0 },
    ];
    stopPlay.current = playAgentScript(script, dispatch, { onEnd: () => setBusy(false), wordMs: 60 });
  };
  const stop = () => {
    stopPlay.current?.();
    dispatch({ at: Date.now(), stop: "stopped", type: "run.end" });
    setBusy(false);
  };

  const reply = run.parts.find((p) => p.kind === "text");
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <div aria-live="polite" className="flex min-h-36 flex-col justify-end gap-2 text-sm">
        {sent && (
          <div className="flex max-w-[85%] flex-col items-end gap-1 self-end">
            {sent.skill && (
              <span className="flex items-center gap-1 text-muted-foreground text-xs">
                <SparklesIcon className="size-3" /> {sent.skill.name}
              </span>
            )}
            <p className="whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-secondary px-3 py-2">{sent.text || sent.skill?.name}</p>
            {sent.files.length > 0 && <span className="text-muted-foreground text-xs tabular-nums">{sent.files.length === 1 ? sent.files[0]?.name : `${sent.files.length} files`}</span>}
          </div>
        )}
        {sent && (
          <p className={cn("flex min-h-6 gap-2 text-pretty", run.stop === "stopped" && "text-muted-foreground")}>
            <BotIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <span>
              {reply?.text}
              {run.stop === "stopped" && <span className="text-muted-foreground text-xs"> Stopped</span>}
            </span>
          </p>
        )}
      </div>
      <AgentComposer
        busy={busy}
        example={agentExample}
        key={data}
        maxFileSize={10 * 1024 ** 2}
        modelSlot={<ModelPicker efforts={agentEfforts} models={sample(data, agentModels, worstAgentModels)} onValueChange={setModel} side="top" />}
        onSend={send}
        onStop={stop}
        records={sample(data, agentRecords, worstAgentRecords)}
        skills={sample(data, agentSkills, worstAgentSkills)}
        suggestions={sample(data, agentSuggestions, worstAgentSuggestions)}
      />
    </div>
  );
}
