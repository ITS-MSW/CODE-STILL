"use client";

import * as React from "react";
import { StepDialog } from "@/components/blocks/step-dialog";
import { Button } from "@/components/base/button";
import { Field, FieldLabel } from "@/components/base/field";
import { LayersIcon, PlusIcon, UsersIcon } from "@/components/base/icons";
import { Input } from "@/components/base/input";
import { NumberInput } from "@/components/base/number-input";
import { SegmentedControl, SegmentedControlItem } from "@/components/base/segmented-control";
import { Switch } from "@/components/base/switch";

const KINDS = ["Meeting room", "Phone booth", "Event space"] as const;

export default function StepDialogPreview() {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [kind, setKind] = React.useState<string>(KINDS[0]);
  const [seats, setSeats] = React.useState<number | null>(6);
  const [screen, setScreen] = React.useState(true);
  const [rooms, setRooms] = React.useState<string[]>([]);
  const reset = () => {
    setName("");
    setKind(KINDS[0]);
    setSeats(6);
    setScreen(true);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <Button onClick={() => setOpen(true)} variant="outline">
        <PlusIcon variant="stroke" />
        New room
      </Button>
      {rooms.length > 0 && <p className="text-muted-foreground text-xs">{rooms.join(" · ")}</p>}
      <StepDialog
        completeLabel="Add room"
        dirty={name.trim() !== ""}
        onComplete={() => {
          setRooms((r) => [...r, name.trim()]);
          reset();
        }}
        onDiscard={reset}
        onOpenChange={setOpen}
        open={open}
        preview={
          <div className="flex w-full max-w-60 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <span className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <LayersIcon className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate font-medium text-sm">{name.trim() || "Untitled room"}</p>
              <p className="text-muted-foreground text-xs">{kind}</p>
            </div>
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs tabular-nums">
              <UsersIcon className="size-3.5" />
              {seats ?? 0} seats{screen ? " · Screen" : ""}
            </p>
          </div>
        }
        steps={[
          {
            content: (
              <>
                <Field>
                  <FieldLabel>Name</FieldLabel>
                  <Input onChange={(e) => setName(e.target.value)} placeholder="Harbour room" value={name} />
                </Field>
                <SegmentedControl aria-label="Kind" className="self-start" onValueChange={(v) => v && setKind(String(v))} value={kind}>
                  {KINDS.map((k) => (
                    <SegmentedControlItem key={k} size="sm" value={k}>
                      {k}
                    </SegmentedControlItem>
                  ))}
                </SegmentedControl>
              </>
            ),
            id: "name",
            title: "Name the room",
            valid: name.trim().length > 1,
          },
          {
            content: (
              <Field>
                <FieldLabel>Seats</FieldLabel>
                <NumberInput className="w-32" max={80} min={1} onValueChange={setSeats} value={seats} />
              </Field>
            ),
            id: "size",
            title: "How many seats",
            valid: (seats ?? 0) > 0,
          },
          {
            content: (
              <Field className="flex-row items-center justify-between rounded-lg border bg-card px-3 py-2.5">
                <FieldLabel>Screen</FieldLabel>
                <Switch checked={screen} onCheckedChange={setScreen} />
              </Field>
            ),
            id: "kit",
            optional: true,
            title: "Equipment",
          },
        ]}
        title="New room"
      />
    </div>
  );
}
