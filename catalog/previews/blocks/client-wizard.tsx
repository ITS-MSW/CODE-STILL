"use client";

import * as React from "react";
import { ClientWizard, type NewClient } from "@/components/blocks/client-wizard";
import { Button } from "@/components/base/button";
import { GradientAvatar } from "@/components/base/gradient-avatar";
import { PlusIcon } from "@/components/base/icons";
import { clientWizard } from "@/demo/client-wizard";

export default function ClientWizardPreview() {
  const [open, setOpen] = React.useState(false);
  const [made, setMade] = React.useState<NewClient[]>([]);
  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setOpen(true)} variant="outline">
        <PlusIcon variant="stroke" />
        New client
      </Button>
      {made.map((c) => (
        <span className="flex items-center gap-2 text-sm" key={`${c.name}-${c.start}`}>
          <GradientAvatar aria-label={c.name} name={c.logo} shape="square" size="md" />
          {c.name}
          <span className="text-muted-foreground">
            {c.seats} · {c.plan}
          </span>
        </span>
      ))}
      <ClientWizard {...clientWizard} onCreate={(c) => setMade((all) => [...all, c])} onOpenChange={setOpen} open={open} />
    </div>
  );
}
