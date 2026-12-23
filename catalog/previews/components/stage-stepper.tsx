"use client";

import * as React from "react";
import { StageStepper } from "@/components/base/stage-stepper";
import type { PreviewProps } from "@/catalog/types";
import { sample } from "../sample";

export default function StageStepperPreview({ data }: PreviewProps) {
  const stages = sample(
    data,
    ["New", "Qualified", "Proposal", "Negotiation", "Won"],
    ["New", "Benachrichtigungseinstellungen", "Proposal", "Negotiation", "Legal review", "Procurement", "Won"],
  );
  const [stage, setStage] = React.useState(stages[1]);
  return (
    <div className="flex w-full max-w-xl flex-col gap-3">
      <StageStepper onChange={setStage} stages={stages} value={stage} />
      <p className="text-muted-foreground text-xs">Click a stage to move the lead there.</p>
    </div>
  );
}
