"use client";

import * as React from "react";
import { type NewWorkflow, WorkflowWizard } from "@/components/blocks/workflow-wizard";
import { Button } from "@/components/base/button";
import { PlusIcon, WorkflowIcon } from "@/components/base/icons";
import { workflowWizard } from "@/demo/workflow-wizard";

export default function WorkflowWizardPreview() {
  const [open, setOpen] = React.useState(false);
  const [made, setMade] = React.useState<NewWorkflow[]>([]);
  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setOpen(true)}>
        <PlusIcon variant="stroke" />
        New workflow
      </Button>
      {made.map((w) => (
        <span className="flex items-center gap-2 text-sm" key={w.id}>
          <WorkflowIcon className={w.enabled ? "size-4 text-primary" : "size-4 text-muted-foreground"} />
          {w.name}
          <span className="text-muted-foreground tabular-nums">
            {w.steps.length} {w.steps.length === 1 ? "step" : "steps"} · {w.location}
          </span>
        </span>
      ))}
      <WorkflowWizard {...workflowWizard} onCreate={(w) => setMade((all) => [...all, w])} onOpenChange={setOpen} open={open} />
    </div>
  );
}
