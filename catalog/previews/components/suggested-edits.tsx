"use client";

import { SuggestedEdits } from "@/components/base/suggested-edits";

export default function SuggestedEditsPreview() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <p className="font-medium text-sm">House rules · event space</p>
        <p className="text-muted-foreground text-xs">3 edits suggested by Lena Fischer</p>
      </div>
      <SuggestedEdits
        segments={[
          { kind: "text", text: "Members can book the event space " },
          { id: "e1", insert: "up to 60 days", kind: "edit", remove: "a month", why: "Matches the booking limit" },
          { kind: "text", text: " ahead. Please leave the room as you found it and " },
          { id: "e2", insert: "stack the chairs by the windows", kind: "edit", remove: "tidy up", why: "Clearer for guests" },
          { kind: "text", text: ". Music stops at 22:00" },
          { id: "e3", insert: " so the residents upstairs can sleep", kind: "edit", why: "Explains the rule" },
          { kind: "text", text: "." },
        ]}
      />
    </div>
  );
}
