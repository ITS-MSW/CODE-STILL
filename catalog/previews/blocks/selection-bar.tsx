"use client";

import * as React from "react";
import { Button } from "@/components/base/button";
import { Checkbox } from "@/components/base/checkbox";
import { SelectionBar } from "@/components/blocks/selection-bar";

const DESKS = ["Desk A1 · Atlas House", "Desk A2 · Atlas House", "Desk R7 · Riverside", "Desk R8 · Riverside", "Desk C2 · Canal Studio"];

export default function SelectionBarPreview() {
  const [picked, setPicked] = React.useState<string[]>(DESKS.slice(1, 3));
  return (
    <div className="flex w-full max-w-md flex-col gap-1 rounded-xl border bg-card p-3">
      {DESKS.map((d) => (
        // oxlint-disable-next-line jsx-a11y/label-has-associated-control -- the checkbox is inside the label
        <label className="flex items-center gap-3 rounded-md px-2 py-1.5 text-sm hover:bg-accent/50" key={d}>
          <Checkbox checked={picked.includes(d)} onCheckedChange={(c) => setPicked((p) => (c ? [...p, d] : p.filter((x) => x !== d)))} />
          {d}
        </label>
      ))}
      <SelectionBar className="mt-2" count={picked.length} noun="desk" onClear={() => setPicked([])} summary={`€${picked.length * 320} a month`}>
        <Button size="sm" variant="outline">
          Move
        </Button>
        <Button size="sm">Assign</Button>
      </SelectionBar>
    </div>
  );
}
