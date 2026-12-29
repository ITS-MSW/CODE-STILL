"use client";

import * as React from "react";
import { MeetingWizard, type NewMeeting } from "@/components/blocks/meeting-wizard";
import { Button } from "@/components/base/button";
import { AvatarStack } from "@/components/base/gradient-avatar";
import { PlusIcon } from "@/components/base/icons";
import { meetingWizard } from "@/demo/meeting-wizard";

const name = (id: string) => meetingWizard.people.find((p) => p.id === id)?.name ?? id;

export default function MeetingWizardPreview() {
  const [open, setOpen] = React.useState(false);
  const [made, setMade] = React.useState<NewMeeting[]>([]);
  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setOpen(true)} variant="outline">
        <PlusIcon variant="stroke" />
        New meeting
      </Button>
      {made.map((m) => (
        <span className="flex items-center gap-2 text-sm" key={`${m.date}-${m.start}-${m.title}`}>
          <AvatarStack max={3} names={m.attendees.map(name)} size="sm" />
          {m.title}
          <span className="text-muted-foreground tabular-nums">
            {m.date} · {m.start}–{m.end}
          </span>
        </span>
      ))}
      <MeetingWizard {...meetingWizard} onCreate={(m) => setMade((all) => [...all, m])} onOpenChange={setOpen} open={open} />
    </div>
  );
}
