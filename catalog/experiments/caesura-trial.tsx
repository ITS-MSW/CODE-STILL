"use client";

import { AgentComposerTrialDemo } from "@/catalog/experiments/caesura/agent-composer";
import { AgentThinkingTrialDemo } from "@/catalog/experiments/caesura/agent-thinking";
import { CaesuraChartTrialDemo } from "@/catalog/experiments/caesura/chart";
import { ProgressTrialDemo } from "@/catalog/experiments/caesura/progress";
import { SliderTrialDemo } from "@/catalog/experiments/caesura/slider";
import { TabsTrialDemo } from "@/catalog/experiments/caesura/tabs";
import AgentComposerPreview from "@/catalog/previews/blocks/agent-composer";
import AgentThinkingPreview from "@/catalog/previews/blocks/agent-thinking";
import AreaChartPreview from "@/catalog/previews/charts/area-chart";
import ProgressPreview from "@/catalog/previews/components/progress";
import SliderPreview from "@/catalog/previews/components/slider";
import TabsPreview from "@/catalog/previews/components/tabs";

const ROWS = [
  { id: "slider", name: "Slider", now: <SliderPreview />, trial: <SliderTrialDemo /> },
  { id: "progress", name: "Progress", now: <ProgressPreview />, trial: <ProgressTrialDemo /> },
  { id: "tabs", name: "Tabs", now: <TabsPreview />, trial: <TabsTrialDemo /> },
  { id: "thinking", name: "Agent Thinking", now: <AgentThinkingPreview data="demo" />, trial: <AgentThinkingTrialDemo data="demo" /> },
  { id: "composer", name: "Agent Composer", now: <AgentComposerPreview data="demo" />, trial: <AgentComposerTrialDemo data="demo" /> },
  { id: "chart", name: "Area Chart", now: <AreaChartPreview />, trial: <CaesuraChartTrialDemo data="demo" /> },
];

/** The six pieces as they are, beside the Caesura trial: the cut and the beat. */
export function CaesuraTrial() {
  return (
    <div className="mx-auto flex w-full max-w-[90rem] flex-col gap-12 px-3 py-10 sm:px-6">
      <h1 className="font-semibold text-xl tracking-tight">Caesura trial</h1>
      {ROWS.map((row) => (
        <section aria-labelledby={`${row.id}-title`} className="flex flex-col gap-3" id={row.id} key={row.id}>
          <h2 className="font-medium text-sm" id={`${row.id}-title`}>
            {row.name}
          </h2>
          <div className="grid gap-4 lg:grid-cols-2">
            <Pane label="Now">{row.now}</Pane>
            <Pane label="Trial">{row.trial}</Pane>
          </div>
        </section>
      ))}
    </div>
  );
}

function Pane({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="text-muted-foreground text-xs">{label}</span>
      <div className="flex min-h-56 min-w-0 items-center justify-center rounded-2xl border bg-card p-3 sm:p-6 [&>*]:w-full">{children}</div>
    </div>
  );
}
