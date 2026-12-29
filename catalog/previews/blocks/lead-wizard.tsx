"use client";

import * as React from "react";
import { LeadWizard, type NewLead } from "@/components/blocks/lead-wizard";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { PlusIcon } from "@/components/base/icons";
import { leadWizard } from "@/demo/lead-wizard";

export default function LeadWizardPreview() {
  const [open, setOpen] = React.useState(false);
  const [made, setMade] = React.useState<NewLead[]>([]);
  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setOpen(true)} variant="outline">
        <PlusIcon variant="stroke" />
        New lead
      </Button>
      {made.map((l) => (
        <span className="flex items-center gap-2 text-sm" key={`${l.name}-${l.contact.email}`}>
          <GradientAvatar aria-label={l.name} name={l.logo} shape={l.kind === "company" ? "square" : "circle"} size="md" />
          {l.name}
          <span className="text-muted-foreground tabular-nums">
            {l.needs.teamSize} · {l.owner}
          </span>
        </span>
      ))}
      <LeadWizard {...leadWizard} onCreate={(l) => setMade((all) => [...all, l])} onOpenChange={setOpen} open={open} />
    </div>
  );
}
